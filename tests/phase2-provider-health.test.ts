import { describe, it, expect, beforeEach } from 'vitest';
import { ProviderHealthManager } from '../src/core/provider-health-manager.js';
import { ProviderResilienceService } from '../src/core/resilience.ts';
import { ProviderError } from '../src/core/errors/ProviderError.ts';

describe('Phase 2 — Provider Health & Retry System', () => {
  beforeEach(() => {
    ProviderHealthManager.resetHealth();
  });

  it('should track healthy status and successes', () => {
    ProviderHealthManager.recordSuccess('openrouter', 120);
    const health = ProviderHealthManager.getHealth('openrouter');

    expect(health.status).toBe('healthy');
    expect(health.consecutiveSuccesses).toBe(1);
    expect(health.consecutiveFailures).toBe(0);
    expect(health.latencyMs).toBe(120);
    expect(ProviderHealthManager.isAvailable('openrouter')).toBe(true);
  });

  it('should degrade and mark unhealthy after consecutive failures', () => {
    ProviderHealthManager.recordFailure('groq', new Error('503 Service Unavailable'));
    expect(ProviderHealthManager.getHealth('groq').status).toBe('degraded');

    ProviderHealthManager.recordFailure('groq', new Error('503 Service Unavailable'));
    expect(ProviderHealthManager.getHealth('groq').status).toBe('degraded');

    ProviderHealthManager.recordFailure('groq', new Error('503 Service Unavailable'));
    const health = ProviderHealthManager.getHealth('groq');

    expect(health.status).toBe('unhealthy');
    expect(health.consecutiveFailures).toBe(3);
    expect(ProviderHealthManager.isAvailable('groq')).toBe(false);
  });

  it('should retry transient errors with bounded backoff and succeed', async () => {
    let attempts = 0;
    const result = await ProviderResilienceService.executeWithRetry(
      async () => {
        attempts++;
        if (attempts < 3) {
          throw new ProviderError({ code: 'RATE_LIMITED', message: 'Rate limit' });
        }
        return 'success';
      },
      'openrouter',
      { maxRetries: 3, initialDelayMs: 10 }
    );

    expect(result).toBe('success');
    expect(attempts).toBe(3);
  });

  it('should NOT retry non-retryable authentication errors', async () => {
    let attempts = 0;
    await expect(
      ProviderResilienceService.executeWithRetry(
        async () => {
          attempts++;
          throw new ProviderError({ code: 'AUTH_FAILED', message: 'Invalid key' });
        },
        'openrouter',
        { maxRetries: 3, initialDelayMs: 10 }
      )
    ).rejects.toThrow();

    expect(attempts).toBe(1);
  });
});
