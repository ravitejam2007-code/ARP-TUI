import { LLMProvider, Message, ChatOptions, ChatChunk, ModelInfo, ProviderCapabilities, ValidationResult } from '../core/llm.js';

export interface GeminiSettings {
  apiKey?: string;
  defaultModel?: string;
}

export class GeminiProvider implements LLMProvider {
  readonly name = 'Google Gemini';
  readonly id = 'gemini';
  readonly capabilities: ProviderCapabilities = {
    streaming: true,
    functionCalling: true,
    vision: true,
    maxContextWindow: 1000000,
    supportsSystemMessages: true,
  };

  private apiKey: string;
  private defaultModel: string;

  constructor(settings: GeminiSettings = {}) {
    this.apiKey = settings.apiKey || '';
    this.defaultModel = settings.defaultModel || 'gemini-1.5-flash';
  }

  async *chat(messages: Message[], options: ChatOptions): AsyncGenerator<ChatChunk, void, unknown> {
    const model = options.model || this.defaultModel;
    if (!this.apiKey) throw new Error('Gemini API key is required');

    const systemMsg = options.systemPrompt || messages.find(m => m.role === 'system')?.content;
    const contents = messages
      .filter(m => m.role !== 'system')
      .map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    const bodyPayload: Record<string, unknown> = { contents };
    if (systemMsg) {
      bodyPayload.systemInstruction = {
        parts: [{ text: systemMsg }],
      };
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': this.apiKey,
      },
      body: JSON.stringify(bodyPayload),
      signal: options.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Gemini API error ${response.status}: ${errText}`);
    }

    if (!response.body) throw new Error('Gemini response body is empty');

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
          const jsonStr = trimmed.slice(6);
          try {
            const parsed = JSON.parse(jsonStr);
            const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) yield { content: text, done: false };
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
    try {
      const url = 'https://generativelanguage.googleapis.com/v1beta/models';
      const res = await fetch(url, {
        headers: { 'x-goog-api-key': this.apiKey },
      });
      if (res.ok) {
        const data = (await res.json()) as { models?: Array<{ name: string; displayName?: string; inputTokenLimit?: number }> };
        if (data.models && data.models.length > 0) {
          return data.models.map(m => {
            const id = m.name.replace(/^models\//, '');
            return {
              id,
              name: m.displayName || id,
              contextWindow: m.inputTokenLimit || 1000000,
            };
          });
        }
      }
    } catch {
      // Fallback
    }

    return [
      { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', contextWindow: 1000000 },
      { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', contextWindow: 2000000 },
      { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', contextWindow: 1000000 },
    ];
  }

  async validateConfig(): Promise<ValidationResult> {
    if (!this.apiKey) return { success: false, error: 'Gemini API key is missing' };
    try {
      const url = 'https://generativelanguage.googleapis.com/v1beta/models';
      const res = await fetch(url, {
        headers: { 'x-goog-api-key': this.apiKey },
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) return { success: true };
      return { success: false, error: `Gemini key validation failed (Status ${res.status})` };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, error: msg };
    }
  }
}
