import { LLMProvider, Message, ChatOptions, ChatChunk, ModelInfo, ProviderCapabilities } from '../core/llm.js';

export class OpenAIProvider implements LLMProvider {
  readonly name = 'OpenAI';
  readonly id = 'openai';
  readonly capabilities: ProviderCapabilities = {
    streaming: true,
    functionCalling: true,
    vision: true,
    maxContextWindow: 128000,
    supportsSystemMessages: true,
  };

  private apiKey: string;
  private defaultModel: string;
  private baseUrl: string;

  constructor(settings: { apiKey?: string; defaultModel?: string; baseUrl?: string } = {}) {
    this.apiKey = settings.apiKey || process.env.OPENAI_API_KEY || '';
    this.defaultModel = settings.defaultModel || 'gpt-4o';
    this.baseUrl = (settings.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
  }

  async *chat(messages: Message[], options: ChatOptions): AsyncGenerator<ChatChunk, void, unknown> {
    const model = options.model || this.defaultModel;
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

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: options.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`OpenAI API error ${response.status}: ${errText}`);
    }

    if (!response.body) throw new Error('OpenAI response body is empty');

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

  async listModels(): Promise<ModelInfo[]> {
    return [
      { id: 'gpt-4o', name: 'GPT-4o', contextWindow: 128000 },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini', contextWindow: 128000 },
      { id: 'o1-mini', name: 'o1-mini', contextWindow: 128000 },
      { id: 'o3-mini', name: 'o3-mini', contextWindow: 200000 },
    ];
  }

  async validateConfig(): Promise<{ success: boolean; error?: string }> {
    if (!this.apiKey) return { success: false, error: 'OpenAI API key required' };
    try {
      const res = await fetch(`${this.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${this.apiKey}` },
        signal: AbortSignal.timeout(5000),
      });
      return res.ok ? { success: true } : { success: false, error: `Status ${res.status}` };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      return { success: false, error: msg };
    }
  }
}
