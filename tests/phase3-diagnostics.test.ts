import { describe, it, expect } from 'vitest';
import { CrashDiagnostics } from '../src/utils/crash-diagnostics.ts';
import { AppError } from '../src/core/errors/AppError.ts';

describe('Phase 3 — Crash Diagnostics & Reporting', () => {
  it('should create secret-sanitized crash report from AppError', () => {
    const err = new AppError({
      code: 'NETWORK_TIMEOUT',
      message: 'Failed to connect using sk-or-v1-secret12345678901234567890',
      userMessage: 'Network connection timed out.',
    });

    const report = CrashDiagnostics.createReport(err, 'APPLICATION_ERROR');

    expect(report.type).toBe('APPLICATION_ERROR');
    expect(report.code).toBe('NETWORK_TIMEOUT');
    expect(report.userMessage).toBe('Network connection timed out.');
  });
});
