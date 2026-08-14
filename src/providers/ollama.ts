import { LLMProvider, Message, ChatOptions, ChatChunk, ModelInfo, ProviderCapabilities, ValidationResult } from '../core/llm.js';

export interface OllamaSettings {
  baseUrl?: string;
  defaultModel?: string;
}

export class OllamaProvider implements LLMProvider {
  readonly name = 'Ollama';
  readonly id = 'ollama';
  readonly capabilities: ProviderCapabilities = {
    streaming: true,
    functionCalling: true,
    vision: false,
    maxContextWindow: 32768,
    supportsSystemMessages: true,
  };

  private baseUrl: string;
  private defaultModel: string;

  constructor(settings: OllamaSettings = {}) {
    this.baseUrl = (settings.baseUrl || 'http://localhost:11434').replace(/\/$/, '');
    this.defaultModel = settings.defaultModel || 'llama3';
  }

  async *chat(messages: Message[], options: ChatOptions): AsyncGenerator<ChatChunk, void, unknown> {
    const model = options.model || this.defaultModel;
    const formatted = messages.map(m => ({ role: m.role, content: m.content }));

    if (options.systemPrompt) {
      formatted.unshift({ role: 'system', content: options.systemPrompt });
    }

    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: formatted,
        stream: true,
        options: { temperature: options.temperature ?? 0.7 },
      }),
      signal: options.signal,
    });

    if (!response.ok) {
      throw new Error(`Ollama API error ${response.status}`);
    }

    if (!response.body) {
      throw new Error('Ollama response body is empty');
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
          if (!line.trim()) continue;
          try {
            const parsed = JSON.parse(line);
            if (parsed.message?.content) {
              yield { content: parsed.message.content, done: parsed.done || false };
            }
          } catch {
            // Ignore partial lines
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  async listModels(): Promise<ModelInfo[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      if (!response.ok) return [];
      const data = (await response.json()) as { models?: Array<{ name: string }> };
      return (data.models || []).map(m => ({
        id: m.name,
        name: m.name,
        contextWindow: 32768,
      }));
    } catch {
      return [];
    }
  }

  async validateConfig(): Promise<ValidationResult> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) return { success: true };
      return { success: false, error: `Ollama returned status ${response.status}` };
    } catch {
      return { success: false, error: 'Cannot connect to local Ollama instance at ' + this.baseUrl };
    }
  }
}
