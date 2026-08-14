import { describe, it, expect } from 'vitest';
import { readFileTool, listDirTool, runCommandTool } from '../src/core/tool-registry.js';

describe('Tool Registry Module', () => {
  it('reads package.json file successfully', async () => {
    const res = await readFileTool.execute({ path: 'package.json' });
    expect(res.success).toBe(true);
    expect(res.output).toContain('arp-code');
  });

  it('lists current directory contents', async () => {
    const res = await listDirTool.execute({ path: '.' });
    expect(res.success).toBe(true);
    expect(res.output).toContain('package.json');
  });

  it('executes safe echo command', async () => {
    const res = await runCommandTool.execute({ command: 'node -v' });
    expect(res.success).toBe(true);
    expect(res.output).toMatch(/v\d+/);
  });

  it('blocks dangerous runCommand attempt', async () => {
    const res = await runCommandTool.execute({ command: 'rm -rf /' });
    expect(res.success).toBe(false);
    expect(res.error).toContain('Security Violation');
  });

  it('normalizes native tool calls correctly', async () => {
    const { normalizeToolCalls } = await import('../src/core/tool-parser.js');
    const calls = normalizeToolCalls({
      nativeToolCalls: [
        { id: 'call_1', name: 'read_file', arguments: { path: 'package.json' } },
      ],
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].name).toBe('read_file');
    expect(calls[0].arguments).toEqual({ path: 'package.json' });
  });

  it('normalizes bracket and json block text tool calls', async () => {
    const { normalizeToolCalls } = await import('../src/core/tool-parser.js');
    const textBracket = 'Please run [write_file] {"path": "test.txt", "content": "hi"}';
    const callsBracket = normalizeToolCalls(textBracket);
    expect(callsBracket).toHaveLength(1);
    expect(callsBracket[0].name).toBe('write_file');

    const textJson = '```json {"tool": "list_dir", "arguments": {"path": "."}} ```';
    const callsJson = normalizeToolCalls(textJson);
    expect(callsJson).toHaveLength(1);
    expect(callsJson[0].name).toBe('list_dir');
  });
});
