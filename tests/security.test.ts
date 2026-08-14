import { describe, it, expect } from 'vitest';
import { safePath, sanitizeCommand, tokenizeCommand } from '../src/utils/security.js';
import path from 'path';

describe('Security Utility Module', () => {
  it('allows safe paths inside working directory', () => {
    const root = process.cwd();
    const safe = safePath('src/utils/config.ts', root);
    expect(safe).toBe(path.resolve(root, 'src/utils/config.ts'));
  });

  it('rejects path traversal attempts', () => {
    const root = process.cwd();
    expect(() => safePath('../../etc/passwd', root)).toThrow(/Security Violation/);
  });

  it('sanitizes safe shell commands', () => {
    const res = sanitizeCommand('npm run test');
    expect(res.safe).toBe(true);
  });

  it('blocks dangerous commands like rm -rf /', () => {
    const res = sanitizeCommand('rm -rf /');
    expect(res.safe).toBe(false);
    expect(res.reason).toContain('directory deletion is blocked');
  });

  it('blocks disk formatting commands', () => {
    const res = sanitizeCommand('mkfs /dev/sda1');
    expect(res.safe).toBe(false);
  });

  it('tokenizes command arguments correctly', () => {
    const tokens = tokenizeCommand('git commit -m "initial commit"');
    expect(tokens).toEqual(['git', 'commit', '-m', 'initial commit']);
  });

  it('blocks path traversal and dangerous shell execution in custom commands', async () => {
    const { resolveCustomCommandPrompt } = await import('../src/core/custom-commands.js');
    const root = process.cwd();

    const cmdDef = {
      name: 'test-sec',
      description: 'Security test custom command',
      template: 'File content: @../../etc/passwd\nShell output: !`rm -rf /`',
    };

    const resolved = await resolveCustomCommandPrompt(cmdDef, [], root);
    expect(resolved).toContain('Access Denied');
    expect(resolved).toContain('Security Violation: Command blocked');
  });
});
