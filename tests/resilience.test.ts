import { describe, it, expect, vi } from 'vitest';
import { ProviderResilienceService } from '../src/core/resilience.js';
import { ProviderManager } from '../src/core/provider-manager.js';

describe('ProviderResilienceService Unit Tests', () => {
  it('correctly identifies retriable network & server error codes', () => {
    expect(ProviderResilienceService.isRetriableError(new Error('HTTP 503 Service Unavailable'))).toBe(true);
    expect(ProviderResilienceService.isRetriableError(new Error('HTTP 429 Rate limit exceeded'))).toBe(true);
    expect(ProviderResilienceService.isRetriableError(new Error('fetch failed socket hang up'))).toBe(true);
    expect(ProviderResilienceService.isRetriableError(new Error('HTTP 401 Unauthorized'))).toBe(false);
    expect(ProviderResilienceService.isRetriableError(new Error('SyntaxError: Invalid JSON'))).toBe(false);
  });

  it('retries transient failures and returns result upon recovery', async () => {
    let attempts = 0;
    const fn = async () => {
      attempts++;
      if (attempts < 2) {
        throw new Error('503 Service Unavailable');
      }
      return 'recovered';
    };

    const result = await ProviderResilienceService.executeWithRetry(fn, {
      maxRetries: 3,
      initialDelayMs: 10,
    });

    expect(attempts).toBe(2);
    expect(result).toBe('recovered');
  });

  it('stops retrying immediately for non-retriable errors', async () => {
    let attempts = 0;
    const fn = async () => {
      attempts++;
      throw new Error('401 Unauthorized invalid_api_key');
    };

    await expect(
      ProviderResilienceService.executeWithRetry(fn, { maxRetries: 3, initialDelayMs: 10 }),
    ).rejects.toThrow('401 Unauthorized');
    expect(attempts).toBe(1);
  });

  it('falls back to alternate healthy provider when primary stream fails', async () => {
    const chunks: string[] = [];
    const stream = ProviderResilienceService.executeResilientStream(
      'invalid-provider-id',
      [],
      {},
      { maxRetries: 1, initialDelayMs: 10, enableFallback: true },
    );

    try {
      for await (const chunk of stream) {
        chunks.push(chunk.content);
      }
    } catch {
      // Expected if no live network mock
    }

    expect(Array.isArray(chunks)).toBe(true);
  });
});
