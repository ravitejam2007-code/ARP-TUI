import { describe, it, expect } from 'vitest';
import { ToolManager } from '../src/core/tool-manager.js';

describe('ToolManager & Shell Execution', () => {
  it('should identify destructive shell commands', () => {
    expect(ToolManager.isDestructiveCommand('rm -rf src')).toBe(true);
    expect(ToolManager.isDestructiveCommand('git reset --hard HEAD')).toBe(true);
    expect(ToolManager.isDestructiveCommand('del /f /q *')).toBe(true);
    expect(ToolManager.isDestructiveCommand('npm test')).toBe(false);
    expect(ToolManager.isDestructiveCommand('git status')).toBe(false);
  });

  it('should safely execute non-destructive shell commands and capture output', async () => {
    const res = await ToolManager.executeShellCommand('echo hello_arpcode');
    expect(res.exitCode).toBe(0);
    expect(res.stdout).toContain('hello_arpcode');
    expect(res.durationMs).toBeGreaterThanOrEqual(0);
  });
});
