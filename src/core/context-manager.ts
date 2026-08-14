import { Message } from './llm.js';

export interface ModelContextConfig {
  maxContextTokens: number;
  targetPromptTokens: number;
}

export interface ContextWindow {
  messages: Message[];
  summary?: string;
  estimatedTokens: number;
  maxTokens: number;
  status: 'normal' | 'warning' | 'compact' | 'aggressive';
}

export class ContextManager {
  private static DEFAULT_CONTEXT_LIMIT = 32000;
  private static DEFAULT_TARGET_PROMPT_LIMIT = 8000;

  private static MODEL_LIMITS: Record<string, ModelContextConfig> = {
    'gpt-4o': { maxContextTokens: 128000, targetPromptTokens: 16000 },
    'gpt-4o-mini': { maxContextTokens: 128000, targetPromptTokens: 16000 },
    'claude-3-5-sonnet': { maxContextTokens: 200000, targetPromptTokens: 24000 },
    'gemini-1.5-pro': { maxContextTokens: 1000000, targetPromptTokens: 32000 },
    'llama-3.3-70b': { maxContextTokens: 128000, targetPromptTokens: 16000 },
  };

  public static getContextLimits(modelId: string): ModelContextConfig {
    const lower = (modelId || '').toLowerCase();
    for (const [key, config] of Object.entries(this.MODEL_LIMITS)) {
      if (lower.includes(key)) {
        return config;
      }
    }
    return {
      maxContextTokens: this.DEFAULT_CONTEXT_LIMIT,
      targetPromptTokens: this.DEFAULT_TARGET_PROMPT_LIMIT,
    };
  }

  public static estimateTokens(messages: Message[], extraText = ''): number {
    let charCount = extraText.length;
    for (const msg of messages) {
      charCount += (msg.content || '').length;
    }
    return Math.max(1, Math.ceil(charCount / 4));
  }

  public static checkThreshold(
    estimatedTokens: number,
    maxTokens: number
  ): 'normal' | 'warning' | 'compact' | 'aggressive' {
    if (maxTokens <= 0) return 'normal';
    const ratio = estimatedTokens / maxTokens;
    if (ratio >= 0.9) return 'aggressive';
    if (ratio >= 0.8) return 'compact';
    if (ratio >= 0.7) return 'warning';
    return 'normal';
  }

  public static summarizeOlderMessages(messages: Message[]): string {
    if (messages.length === 0) return '';
    const keyActions: string[] = [];

    for (const msg of messages) {
      const text = msg.content || '';
      if (text.includes('Tool Call:') || text.includes('write_file') || text.includes('edit_file') || text.includes('run_command')) {
        const firstLine = text.split('\n')[0].slice(0, 100);
        keyActions.push(`- Action: ${firstLine}`);
      } else if (msg.role === 'user') {
        const snippet = text.slice(0, 80).replace(/\n/g, ' ');
        keyActions.push(`- User intent: "${snippet}..."`);
      }
    }

    if (keyActions.length === 0) {
      return `Summary of ${messages.length} earlier conversation steps.`;
    }

    return `Summary of earlier context (${messages.length} messages):\n${keyActions.slice(0, 10).join('\n')}`;
  }

  public static compactContext(
    messages: Message[],
    maxTokens: number = this.DEFAULT_TARGET_PROMPT_LIMIT
  ): { window: ContextWindow; compacted: boolean } {
    const estimated = this.estimateTokens(messages);
    const status = this.checkThreshold(estimated, maxTokens);

    if (status === 'normal' || status === 'warning' || messages.length <= 4) {
      return {
        window: {
          messages,
          estimatedTokens: estimated,
          maxTokens,
          status,
        },
        compacted: false,
      };
    }

    const systemMessages = messages.filter(m => m.role === 'system');
    const nonSystem = messages.filter(m => m.role !== 'system');

    // Keep the most recent 4 messages intact
    const recentCount = status === 'aggressive' ? 2 : 4;
    const toKeepRecent = nonSystem.slice(-recentCount);
    const toSummarize = nonSystem.slice(0, -recentCount);

    const summaryText = this.summarizeOlderMessages(toSummarize);
    const summaryMessage: Message = {
      id: `msg_summary_${Date.now()}`,
      role: 'system',
      content: `[Context Summary: ${summaryText}]`,
      timestamp: new Date(),
    };

    const finalMessages: Message[] = [...systemMessages, summaryMessage, ...toKeepRecent];
    const newEstimated = this.estimateTokens(finalMessages);

    return {
      window: {
        messages: finalMessages,
        summary: summaryText,
        estimatedTokens: newEstimated,
        maxTokens,
        status: this.checkThreshold(newEstimated, maxTokens),
      },
      compacted: true,
    };
  }

  public static truncateHistory(
    messages: Message[],
    maxPromptTokens: number = this.DEFAULT_TARGET_PROMPT_LIMIT
  ): Message[] {
    if (messages.length === 0) return [];

    const systemMessages = messages.filter(m => m.role === 'system');
    const nonSystemMessages = messages.filter(m => m.role !== 'system');

    let currentTokens = this.estimateTokens(systemMessages);
    const result: Message[] = [...systemMessages];

    const reversedToKeep: Message[] = [];
    for (let i = nonSystemMessages.length - 1; i >= 0; i--) {
      const msg = nonSystemMessages[i];
      const msgTokens = this.estimateTokens([msg]);

      if (currentTokens + msgTokens > maxPromptTokens && reversedToKeep.length > 0) {
        break;
      }

      reversedToKeep.unshift(msg);
      currentTokens += msgTokens;
    }

    return [...result, ...reversedToKeep];
  }
}
