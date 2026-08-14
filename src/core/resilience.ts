import { LLMProvider, Message, ChatOptions, ChatChunk } from './llm.js';
import { ProviderManager } from './provider-manager.js';
import { ProviderHealthManager } from './provider-health-manager.js';
import { normalizeError } from './errors/error-handler.js';
import { ProviderError } from './errors/ProviderError.js';

export interface ResilienceConfig {
  maxRetries?: number;
  initialDelayMs?: number;
  enableFallback?: boolean;
  onRetry?: (attempt: number, delayMs: number, error: unknown) => void;
  onFallback?: (fromProvider: string, toProvider: string, reason: string) => void;
}

export class ProviderResilienceService {
  private static DEFAULT_MAX_RETRIES = 3;
  private static DEFAULT_INITIAL_DELAY_MS = 300;

  public static isRetriableError(err: unknown): boolean {
    const norm = normalizeError(err);
    return norm.retryable;
  }

  public static async executeWithRetry<T>(
    fn: () => Promise<T>,
    providerId?: string,
    config?: ResilienceConfig,
  ): Promise<T> {
    const maxRetries = config?.maxRetries ?? this.DEFAULT_MAX_RETRIES;
    const initialDelay = config?.initialDelayMs ?? this.DEFAULT_INITIAL_DELAY_MS;

    let lastError: unknown;

    for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
      const startTime = Date.now();
      try {
        const result = await fn();
        if (providerId) {
          ProviderHealthManager.recordSuccess(providerId, Date.now() - startTime);
        }
        return result;
      } catch (err: unknown) {
        lastError = err;
        if (providerId) {
          ProviderHealthManager.recordFailure(providerId, err);
        }

        const normalized = normalizeError(err);
        if (attempt > maxRetries || !normalized.retryable) {
          throw normalized;
        }

        const delay = initialDelay * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 50);
        if (config?.onRetry) {
          config.onRetry(attempt, delay, normalized);
        }
        await new Promise(res => setTimeout(res, delay));
      }
    }

    throw normalizeError(lastError);
  }

  public static async *executeResilientStream(
    providerOrId: string | LLMProvider,
    messages: Message[],
    options: ChatOptions,
    config?: ResilienceConfig,
  ): AsyncIterable<ChatChunk> {
    const enableFallback = config?.enableFallback ?? true;
    const primaryId = typeof providerOrId === 'string' ? providerOrId : providerOrId.id;
    const fallbackChain = [primaryId, ...ProviderManager.getFallbackChain().filter(p => p !== primaryId)];

    let primaryError: unknown;
    let lastError: unknown;
    let activeProviderId = primaryId;

    for (const currentId of enableFallback ? fallbackChain : [primaryId]) {
      if ((!ProviderHealthManager.isAvailable(currentId) || !ProviderHealthManager.isConfigured(currentId)) && currentId !== primaryId) {
        continue;
      }

      let provider: LLMProvider;
      try {
        provider = typeof providerOrId !== 'string' && providerOrId.id === currentId
          ? providerOrId
          : ProviderManager.getProvider(currentId);
      } catch {
        continue;
      }

      if (currentId !== activeProviderId) {
        const reason = lastError instanceof Error ? lastError.message : 'Primary provider unavailable';
        if (config?.onFallback) {
          config.onFallback(activeProviderId, currentId, reason);
        } else {
          console.log(`\n⚠️ Provider ${activeProviderId} unavailable. Fallback provider ${currentId} selected.`);
        }
        activeProviderId = currentId;
      }

      try {
        const stream = await this.executeWithRetry(
          async () => provider.chat(messages, options),
          currentId,
          config,
        );

        for await (const chunk of stream) {
          yield chunk;
        }
        ProviderHealthManager.recordSuccess(currentId);
        return;
      } catch (err: unknown) {
        if (currentId === primaryId) {
          primaryError = err;
        }
        lastError = err;
        ProviderHealthManager.recordFailure(currentId, err);

        if (err instanceof ProviderError && err.fallbackEligible === false) {
          throw err;
        }
      }
    }

    throw normalizeError(
      primaryError || lastError || new ProviderError({
        code: 'NETWORK_ERROR',
        message: `All providers in resilience failover chain failed for provider '${primaryId}'.`,
      })
    );
  }
}
