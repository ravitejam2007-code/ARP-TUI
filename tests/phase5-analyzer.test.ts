import { describe, it, expect } from 'vitest';
import { RepositoryAnalyzer } from '../src/core/repository-analyzer.js';

describe('Phase 5 — Repository Analyzer & Profile', () => {
  it('should analyze repository structure and extract languages, package manager, and configs', async () => {
    RepositoryAnalyzer.clearCache();
    const profile = await RepositoryAnalyzer.analyzeRepository();

    expect(profile.root).toBeDefined();
    expect(profile.languages).toContain('TypeScript');
    expect(profile.packageManager).toBe('npm');
    expect(profile.configFiles).toContain('package.json');
    expect(profile.testFrameworks).toContain('Vitest');
    expect(profile.buildSystem).toBe('esbuild');
  });
});
