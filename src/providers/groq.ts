import { LLMProvider, Message, ChatOptions, ChatChunk, ModelInfo, ProviderCapabilities, ValidationResult } from '../core/llm.js';

export interface GroqSettings {
  apiKey?: string;
  defaultModel?: string;
}

export class GroqProvider implements LLMProvider {
  readonly name = 'Groq';
  readonly id = 'groq';
  readonly capabilities: ProviderCapabilities = {
    streaming: true,
    functionCalling: true,
    vision: false,
    maxContextWindow: 128000,
    supportsSystemMessages: true,
  };

  private apiKey: string;
  private defaultModel: string;

  constructor(settings: GroqSettings = {}) {
    this.apiKey = settings.apiKey || '';
    this.defaultModel = settings.defaultModel || 'llama-3.1-70b-versatile';
  }

  async *chat(messages: Message[], options: ChatOptions): AsyncGenerator<ChatChunk, void, unknown> {
    const model = options.model || this.defaultModel;
    if (!this.apiKey) throw new Error('Groq API key is required');

    const formatted = messages.map(m => ({ role: m.role, content: m.content }));
    if (options.systemPrompt) {
      formatted.unshift({ role: 'system', content: options.systemPrompt });
    }

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: formatted,
        stream: true,
        temperature: options.temperature ?? 0.7,
      }),
      signal: options.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Groq API error ${response.status}: ${errText}`);
    }

    if (!response.body) throw new Error('Groq response body is empty');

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
          if (data === '[DONE]') {
            yield { content: '', done: true };
            return;
          }
          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) yield { content, done: false };
          } catch {
            // Ignore partial data
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  async listModels(): Promise<ModelInfo[]> {
    return [
      { id: 'llama-3.1-70b-versatile', name: 'Llama 3.1 70B Versatile', contextWindow: 128000 },
      { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant', contextWindow: 128000 },
      { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B', contextWindow: 32768 },
    ];
  }

  async validateConfig(): Promise<ValidationResult> {
    if (!this.apiKey) return { success: false, error: 'Groq API key is missing' };
    try {
      const res = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { 'Authorization': `Bearer ${this.apiKey}` },
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) return { success: true };
      return { success: false, error: `Groq validation failed (Status ${res.status})` };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, error: msg };
    }
  }
}
