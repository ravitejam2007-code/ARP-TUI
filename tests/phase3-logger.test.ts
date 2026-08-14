import { describe, it, expect } from 'vitest';
import { Logger, sanitizeLogText } from '../src/utils/logger.ts';

describe('Phase 3 — Structured Logger & Secret Scrubbing', () => {
  it('should scrub API keys, Bearer tokens, and secrets from log text', () => {
    const raw = 'Connecting with sk-or-v1-abcdef12345678901234567890ghijkl and Bearer token_secret_1234567890';
    const sanitized = sanitizeLogText(raw);

    expect(sanitized).not.toContain('sk-or-v1-abcdef12345678901234567890ghijkl');
    expect(sanitized).not.toContain('token_secret_1234567890');
    expect(sanitized).toContain('[REDACTED_SECRET]');
  });

  it('should format structured log entries with sanitized context metadata', () => {
    const logger = new Logger();
    logger.setLevel('DEBUG');

    const entry = logger.info('Provider request initialized', {
      provider: 'openrouter',
      apiKey: 'sk-or-v1-secretkey1234567890123456',
      durationMs: 120,
    });

    expect(entry).not.toBeNull();
    expect(entry?.level).toBe('INFO');
    expect(entry?.context?.provider).toBe('openrouter');
    expect(entry?.context?.apiKey).toBe('[REDACTED_SECRET]');
    expect(entry?.context?.durationMs).toBe(120);
  });
});
