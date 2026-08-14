import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  requestConfirmation,
  registerConfirmationHandler,
  unregisterConfirmationHandler,
} from '../src/core/confirmation.js';

describe('Confirmation Service Unit Tests', () => {
  afterEach(() => {
    unregisterConfirmationHandler();
  });

  it('should auto-approve if confirmDestructive is false', async () => {
    const res = await requestConfirmation('delete file', true, false);
    expect(res).toBe(true);
  });

  it('should auto-approve non-destructive actions', async () => {
    const res = await requestConfirmation('read file', false, true);
    expect(res).toBe(true);
  });

  it('should trigger custom confirmation handler when destructive and enabled', async () => {
    let prompted = false;
    registerConfirmationHandler(async () => {
      prompted = true;
      return false;
    });

    const res = await requestConfirmation('rm -rf /', true, true, 'DANGEROUS');
    expect(prompted).toBe(true);
    expect(res).toBe(false);
  });

  it('should classify tool risks correctly', async () => {
    const { classifyToolRisk } = await import('../src/core/confirmation.js');
    expect(classifyToolRisk('read_file')).toBe('SAFE');
    expect(classifyToolRisk('write_file')).toBe('CONFIRM');
    expect(classifyToolRisk('run_command', { command: 'rm -rf /tmp/foo' })).toBe('DANGEROUS');
    expect(classifyToolRisk('run_command', { command: 'mkfs /dev/sda' })).toBe('BLOCKED');
  });

  it('should deny execution when confirmation is required but no handler registered', async () => {
    const res = await requestConfirmation('write_file src/index.ts', true, true, 'CONFIRM');
    expect(res).toBe(false);
  });
});
