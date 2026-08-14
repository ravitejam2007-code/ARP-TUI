import { describe, it, expect } from 'vitest';
import { parseError } from '../src/utils/error-handler.js';

describe('Centralized Error Handler Unit Tests', () => {
  it('categorizes 401 and invalid API key errors as Authentication', () => {
    const err = parseError(new Error('401 Unauthorized: Invalid API key'));
    expect(err.category).toBe('Authentication');
    expect(err.formatted).toContain('Your OpenRouter API key is invalid');
  });

  it('categorizes 429 and rate limit errors as Provider', () => {
    const err = parseError({ status: 429, message: 'Too Many Requests' });
    expect(err.category).toBe('Provider');
    expect(err.formatted).toContain('Rate limit reached');
  });

  it('categorizes 503 and server errors as Provider', () => {
    const err = parseError(new Error('503 Service Unavailable'));
    expect(err.category).toBe('Provider');
    expect(err.formatted).toContain('temporarily unavailable');
  });

  it('categorizes fetch failed as Network', () => {
    const err = parseError(new Error('fetch failed'));
    expect(err.category).toBe('Network');
    expect(err.formatted).toContain('Unable to connect to the AI service');
  });

  it('categorizes ETIMEDOUT as Timeout', () => {
    const err = parseError(new Error('ETIMEDOUT request deadline exceeded'));
    expect(err.category).toBe('Timeout');
    expect(err.formatted).toContain('Connection timed out');
  });

  it('categorizes ENOENT as FileSystem', () => {
    const err = parseError(new Error('ENOENT: no such file or directory'));
    expect(err.category).toBe('FileSystem');
    expect(err.formatted).toContain('File or directory not found');
  });

  it('categorizes EPERM as Permission', () => {
    const err = parseError(new Error('EPERM: operation not permitted'));
    expect(err.category).toBe('Permission');
    expect(err.formatted).toContain('Permission denied');
  });

  it('handles unknown errors gracefully without raw stack traces', () => {
    const err = parseError(new Error('Random unexpected internal error'));
    expect(err.category).toBe('Unknown');
    expect(err.formatted).toContain('Something went wrong');
    expect(err.formatted).not.toContain('Random unexpected internal error');
  });
});
