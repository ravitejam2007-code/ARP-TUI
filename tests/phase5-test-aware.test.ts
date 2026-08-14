import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestAwareCoding } from '../src/core/test-aware-coding.js';
import { setProjectRoot } from '../src/core/project-root.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

describe('Phase 5 — Test-Aware Coding & Verification', () => {
  let tmpDir: string;
  let oldRoot: string;

  beforeEach(() => {
    oldRoot = process.cwd();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arp-testaware-'));
    setProjectRoot(tmpDir);

    // Create dummy test file
    fs.mkdirSync(path.join(tmpDir, 'tests'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'tests', 'auth.test.ts'), '// test file', 'utf-8');
  });

  afterEach(() => {
    setProjectRoot(oldRoot);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('should detect affected test files for modified source code', () => {
    const testAware = new TestAwareCoding();
    const affected = testAware.detectAffectedTests(['src/auth.ts'], tmpDir);

    expect(affected.length).toBeGreaterThan(0);
    expect(affected[0]).toContain('auth.test.ts');
  });
});
