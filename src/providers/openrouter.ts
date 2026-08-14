import { LLMProvider, Message, ChatOptions, ChatChunk, ModelInfo, ProviderCapabilities } from '../core/llm.js';

export const DEFAULT_OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
export const OPENROUTER_DEFAULT_BASE_URL = DEFAULT_OPENROUTER_BASE_URL;
export const OPENROUTER_KEYS_URL = 'https://openrouter.ai/keys';

export function isValidOpenRouterBaseUrl(baseUrl: string): boolean {
  try {
    const parsed = new URL(baseUrl.trim());
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}


export interface OpenRouterModel {
  id: string;
  name: string;
  context_length?: number;
  pricing?: {
    prompt: string;
    completion: string;
  };
}

export class OpenRouterProvider implements LLMProvider {
  readonly name = 'OpenRouter';
  readonly id = 'openrouter';
  readonly capabilities: ProviderCapabilities = {
    streaming: true,
    functionCalling: true,
    vision: false,
    maxContextWindow: 128000,
    supportsSystemMessages: true,
  };

  private apiKey: string;
  private defaultModel: string;
  private baseUrl: string;

  constructor(settings: { apiKey?: string; defaultModel?: string; baseUrl?: string } = {}) {
    this.apiKey = settings.apiKey || '';
    this.defaultModel = settings.defaultModel || '';
    this.baseUrl = (settings.baseUrl || 'https://openrouter.ai/api/v1').replace(/\/$/, '');
  }

  private endpoint(path: string): string {
    return `${this.baseUrl}${path}`;
  }

  async *chat(messages: Message[], options: ChatOptions): AsyncGenerator<ChatChunk, void, unknown> {
    const model = options.model || this.defaultModel;
    if (!model) throw new Error('No model selected. Run /models to choose one.');

    const formattedMessages: { role: string; content: string }[] = [];

    if (options.systemPrompt) {
      formattedMessages.push({ role: 'system', content: options.systemPrompt });
    }

    for (const msg of messages) {
      formattedMessages.push({ role: msg.role, content: msg.content });
    }

    const payload = {
      model,
      messages: formattedMessages,
      stream: true,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 4096,
    };

    const response = await fetch(this.endpoint('/chat/completions'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
        'HTTP-Referer': 'https://github.com/arpcode',
        'X-Title': 'ARPCODE Terminal Assistant',
      },
      body: JSON.stringify(payload),
      signal: options.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`OpenRouter API error ${response.status}: ${errText}`);
    }

    if (!response.body) {
      throw new Error('OpenRouter response body is empty');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;
          const data = trimmed.slice(6);
          if (data === '[DONE]') {
            yield { content: '', done: true };
            return;
          }
          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta;
            if (delta?.content) {
              yield { content: delta.content, done: false };
            }
          } catch {
            // Ignore malformed chunks
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  /**
   * Fetches ALL models from OpenRouter and filters to free-tier only
   * (free models have pricing.prompt === "0" and pricing.completion === "0")
   */
  async listModels(): Promise<ModelInfo[]> {
    try {
      const response = await fetch(this.endpoint('/models'), {
        headers: { 'Authorization': `Bearer ${this.apiKey}` },
      });
      if (!response.ok) return this.getDefaultFallbackModels();
      const data = (await response.json()) as { data?: OpenRouterModel[] };
      const models = data.data || [];

      const filtered = models
        .filter(m => {
          const promptPrice = parseFloat(m.pricing?.prompt || '1');
          const completionPrice = parseFloat(m.pricing?.completion || '1');
          return promptPrice === 0 && completionPrice === 0;
        })
        .map(m => ({
          id: m.id,
          name: m.name || m.id,
          contextWindow: m.context_length,
        }));

      return filtered.length > 0 ? filtered : this.getDefaultFallbackModels();
    } catch {
      return this.getDefaultFallbackModels();
    }
  }

  private getDefaultFallbackModels(): ModelInfo[] {
    return [
      { id: 'google/gemini-2.5-flash', name: 'Google Gemini 2.5 Flash', contextWindow: 1048576 },
      { id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B Instruct (Free)', contextWindow: 128000 },
      { id: 'deepseek/deepseek-r1:free', name: 'DeepSeek R1 (Free)', contextWindow: 128000 },
    ];
  }

  async validateConfig(): Promise<{ success: boolean; error?: string }> {
    if (!this.apiKey) {
      return { success: false, error: 'API key is required for OpenRouter' };
    }
    try {
      const response = await fetch(this.endpoint('/auth/key'), {
        headers: { 'Authorization': `Bearer ${this.apiKey}` },
        signal: AbortSignal.timeout(8000),
      });
      if (response.ok) return { success: true };
      if (response.status === 401) {
        return { success: false, error: 'Invalid API key. Please check your OpenRouter key.' };
      }
      return { success: false, error: `OpenRouter returned status ${response.status}` };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (e: any) {
      return { success: false, error: e.message || 'Cannot connect to OpenRouter API' };
    }
  }
}
