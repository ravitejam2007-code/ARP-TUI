import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { writeFileTool, editFileTool, setProjectRoot } from '../src/core/tool-registry.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

describe('Phase 2 — Tool Execution Reliability & Verification', () => {
  let tmpDir: string;
  let oldRoot: string;

  beforeEach(() => {
    oldRoot = process.cwd();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arp-tool-test-'));
    setProjectRoot(tmpDir);
  });

  afterEach(() => {
    setProjectRoot(oldRoot);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('should verify file write on disk before claiming success', async () => {
    const targetFile = 'test_output.txt';
    const result = await writeFileTool.execute({ path: targetFile, content: 'Phase 2 Verified' });

    expect(result.success).toBe(true);
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
    const fullPath = path.join(tmpDir, targetFile);
    expect(fs.existsSync(fullPath)).toBe(true);
    expect(fs.readFileSync(fullPath, 'utf-8')).toBe('Phase 2 Verified');
  });

  it('should verify edit_file replacement on disk', async () => {
    const targetFile = 'edit_test.txt';
    const fullPath = path.join(tmpDir, targetFile);
    fs.writeFileSync(fullPath, 'const x = 1;', 'utf-8');

    const result = await editFileTool.execute({
      path: targetFile,
      oldString: 'const x = 1;',
      newString: 'const x = 2;',
    });

    expect(result.success).toBe(true);
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
    expect(fs.readFileSync(fullPath, 'utf-8')).toBe('const x = 2;');
  });
});
