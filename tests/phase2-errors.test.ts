import { describe, it, expect } from 'vitest';
import {
  AppError,
  ProviderError,
  ToolError,
  SessionError,
  SecurityError,
  normalizeError,
} from '../src/core/errors/index.js';

describe('Phase 2 — Standard Error Architecture', () => {
  it('should instantiate AppError subclasses with correct contracts', () => {
    const pErr = new ProviderError({
      code: 'RATE_LIMITED',
      message: 'HTTP 429 Too Many Requests',
      providerId: 'openrouter',
    });

    expect(pErr).toBeInstanceOf(AppError);
    expect(pErr.code).toBe('RATE_LIMITED');
    expect(pErr.retryable).toBe(true);
    expect(pErr.providerId).toBe('openrouter');

    const tErr = new ToolError({
      code: 'TIMEOUT',
      message: 'Tool command timed out after 30000ms',
      toolName: 'run_command',
    });

    expect(tErr).toBeInstanceOf(AppError);
    expect(tErr.code).toBe('TIMEOUT');
    expect(tErr.retryable).toBe(true);

    const secErr = new SecurityError({
      message: 'Access to /etc/passwd is restricted',
      target: '/etc/passwd',
    });

    expect(secErr).toBeInstanceOf(AppError);
    expect(secErr.code).toBe('SECURITY_BLOCKED');
    expect(secErr.retryable).toBe(false);
  });

  it('should normalize HTTP status 401 into ProviderError AUTH_FAILED', () => {
    const raw = { status: 401, message: 'Unauthorized access' };
    const norm = normalizeError(raw);

    expect(norm).toBeInstanceOf(ProviderError);
    expect(norm.code).toBe('AUTH_FAILED');
    expect(norm.retryable).toBe(false);
  });

  it('should normalize HTTP status 429 into ProviderError RATE_LIMITED', () => {
    const raw = new Error('429 Rate limit exceeded');
    const norm = normalizeError(raw);

    expect(norm).toBeInstanceOf(ProviderError);
    expect(norm.code).toBe('RATE_LIMITED');
    expect(norm.retryable).toBe(true);
  });

  it('should normalize network failures into ProviderError NETWORK_ERROR', () => {
    const raw = new Error('fetch failed: ECONNRESET');
    const norm = normalizeError(raw);

    expect(norm).toBeInstanceOf(ProviderError);
    expect(norm.code).toBe('NETWORK_ERROR');
    expect(norm.retryable).toBe(true);
  });

  it('should normalize permission denied into ToolError PERMISSION_DENIED', () => {
    const raw = new Error('EACCES: permission denied, open /root/file');
    const norm = normalizeError(raw);

    expect(norm).toBeInstanceOf(ToolError);
    expect(norm.code).toBe('PERMISSION_DENIED');
    expect(norm.retryable).toBe(false);
  });

  it('should pass through already normalized AppError instances intact', () => {
    const original = new SessionError({
      code: 'CORRUPTED',
      message: 'Session file corrupted',
    });

    const norm = normalizeError(original);
    expect(norm).toBe(original);
  });
});
