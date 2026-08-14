import { LLMProvider, Message, ChatOptions, ChatChunk, ModelInfo, ProviderCapabilities } from '../core/llm.js';

export class AnthropicProvider implements LLMProvider {
  readonly name = 'Anthropic';
  readonly id = 'anthropic';
  readonly capabilities: ProviderCapabilities = {
    streaming: true,
    functionCalling: true,
    vision: true,
    maxContextWindow: 200000,
    supportsSystemMessages: true,
  };

  private apiKey: string;
  private defaultModel: string;

  constructor(settings: { apiKey?: string; defaultModel?: string } = {}) {
    this.apiKey = settings.apiKey || process.env.ANTHROPIC_API_KEY || '';
    this.defaultModel = settings.defaultModel || 'claude-3-5-sonnet-20241022';
  }

  async *chat(messages: Message[], options: ChatOptions): AsyncGenerator<ChatChunk, void, unknown> {
    const model = options.model || this.defaultModel;

    const systemMsg = options.systemPrompt || messages.find(m => m.role === 'system')?.content;

    const formattedMessages = messages
      .filter(m => m.role !== 'system')
      .map(m => {
        if (m.role === 'tool') {
          return { role: 'user', content: `[Tool Output]: ${m.content}` };
        }
        return { role: m.role, content: m.content };
      });

    const payload: Record<string, unknown> = {
      model,
      messages: formattedMessages,
      max_tokens: options.maxTokens ?? 4096,
      stream: true,
    };
    if (systemMsg) {
      payload.system = systemMsg;
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(payload),
      signal: options.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Anthropic API error ${response.status}: ${errText}`);
    }

    if (!response.body) throw new Error('Anthropic response body is empty');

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
          if (!trimmed.startsWith('data: ')) continue;
          const data = trimmed.slice(6);
          try {
            const parsed = JSON.parse(data);
            if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
              yield { content: parsed.delta.text, done: false };
            }
          } catch {
            // Ignore non-json chunk
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  async listModels(): Promise<ModelInfo[]> {
    return [
      { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', contextWindow: 200000 },
      { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku', contextWindow: 200000 },
      { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', contextWindow: 200000 },
    ];
  }

  async validateConfig(): Promise<{ success: boolean; error?: string }> {
    if (!this.apiKey) return { success: false, error: 'Anthropic API key required' };
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.defaultModel,
          max_tokens: 1,
          messages: [{ role: 'user', content: 'ping' }],
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok || res.status === 400) {
        return { success: true };
      }
      return { success: false, error: `Anthropic validation failed (Status ${res.status})` };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      return { success: false, error: msg };
    }
  }
}
