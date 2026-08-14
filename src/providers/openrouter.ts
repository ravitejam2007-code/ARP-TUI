import { LLMProvider, Message, ChatOptions, ChatChunk, ModelInfo, ProviderCapabilities } from '../core/llm.js';
import { ModelRegistry } from '../core/model-registry.js';
import { ProviderError } from '../core/errors/ProviderError.js';
import { logger } from '../utils/logger.js';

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
    if (!this.apiKey) {
      throw new ProviderError({
        code: 'AUTH_FAILED',
        providerId: this.id,
        message: 'OpenRouter API key is missing. Set OPENROUTER_API_KEY or configure API key in /connect.',
        userMessage: 'OpenRouter API key is missing. Set OPENROUTER_API_KEY or configure API key in /connect.',
        status: 401,
        retryable: false,
        fallbackEligible: false,
      });
    }

    const rawModel = options.model || this.defaultModel;
    const resolved = ModelRegistry.resolve(rawModel);
    const modelId = resolved.providerModelId;

    if (!modelId) {
      throw new ProviderError({
        code: 'MODEL_NOT_FOUND',
        providerId: this.id,
        message: `No model selected or invalid model identifier '${rawModel}'.`,
        userMessage: `No model selected or invalid model identifier '${rawModel}'. Run /models to select a valid model.`,
        status: 400,
        retryable: false,
        fallbackEligible: false,
      });
    }

    const formattedMessages: { role: string; content: string }[] = [];

    if (options.systemPrompt) {
      formattedMessages.push({ role: 'system', content: options.systemPrompt });
    }

    for (const msg of messages) {
      formattedMessages.push({ role: msg.role, content: msg.content });
    }

    const payload = {
      model: modelId,
      messages: formattedMessages,
      stream: true,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 4096,
    };

    logger.debug(`[OpenRouter] Sending chat stream request`, {
      endpoint: this.endpoint('/chat/completions'),
      model: modelId,
      messageCount: formattedMessages.length,
    });

    const startTime = Date.now();
    let response: Response;
    try {
      response = await fetch(this.endpoint('/chat/completions'), {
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
    } catch (netErr: unknown) {
      const msg = netErr instanceof Error ? netErr.message : String(netErr);
      logger.error(`[OpenRouter] Fetch network error`, { error: msg, model: modelId });
      throw new ProviderError({
        code: 'NETWORK_ERROR',
        providerId: this.id,
        message: `Failed to connect to OpenRouter endpoint (${this.baseUrl}): ${msg}`,
        userMessage: `Unable to connect to OpenRouter endpoint (${this.baseUrl}). Check network/proxy settings.`,
        retryable: true,
        fallbackEligible: true,
        cause: netErr,
      });
    }

    logger.debug(`[OpenRouter] Response received`, {
      status: response.status,
      durationMs: Date.now() - startTime,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      let parsedMessage = errText;
      try {
        const parsedJson = JSON.parse(errText);
        if (parsedJson.error?.message) {
          parsedMessage = parsedJson.error.message;
        }
      } catch {
        // Raw text fallback
      }

      logger.error(`[OpenRouter] API Error ${response.status}`, {
        status: response.status,
        message: parsedMessage,
        model: modelId,
      });

      if (response.status === 401) {
        throw new ProviderError({
          code: 'AUTH_FAILED',
          providerId: this.id,
          status: 401,
          message: `OpenRouter authentication failed (401): ${parsedMessage}`,
          userMessage: `OpenRouter Authentication Failed (401). Please check your OPENROUTER_API_KEY.`,
          retryable: false,
          fallbackEligible: false,
        });
      }

      if (response.status === 400 || response.status === 404) {
        throw new ProviderError({
          code: 'MODEL_NOT_FOUND',
          providerId: this.id,
          status: response.status,
          message: `OpenRouter model or request error (${response.status}): ${parsedMessage}`,
          userMessage: `OpenRouter Model/Request Error (${response.status}): ${parsedMessage}. Check model configuration.`,
          retryable: false,
          fallbackEligible: false,
        });
      }

      if (response.status === 429) {
        throw new ProviderError({
          code: 'RATE_LIMITED',
          providerId: this.id,
          status: 429,
          message: `OpenRouter rate limit reached (429): ${parsedMessage}`,
          userMessage: `OpenRouter Rate Limit Exceeded (429). Please wait a moment before retrying.`,
          retryable: true,
          fallbackEligible: true,
        });
      }

      throw new ProviderError({
        code: 'NETWORK_ERROR',
        providerId: this.id,
        status: response.status,
        message: `OpenRouter API error ${response.status}: ${parsedMessage}`,
        userMessage: `OpenRouter API error ${response.status}: ${parsedMessage}`,
        retryable: response.status >= 500,
        fallbackEligible: response.status >= 500,
      });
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
