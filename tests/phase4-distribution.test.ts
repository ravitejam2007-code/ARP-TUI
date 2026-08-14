import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import path from 'path';
import { APP_VERSION } from '../src/utils/version.js';
import { getConfig } from '../src/utils/config.js';

describe('Phase 4 — Distribution & Developer Experience', () => {
  it('should maintain single source of truth for package version', () => {
    const pkgPath = path.resolve(__dirname, '../package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));

    expect(pkg.version).toBe('1.0.0');
    expect(APP_VERSION).toBe('1.0.0');
  });

  it('should configure canonical executable and compatibility alias in package.json', () => {
    const pkgPath = path.resolve(__dirname, '../package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));

    expect(pkg.bin).toBeDefined();
    expect(pkg.bin.arpcode).toBe('dist/index.js');
    expect(pkg.bin['arp-code']).toBe('dist/index.js');
  });

  it('should enforce explicit package files allowlist excluding private secrets', () => {
    const pkgPath = path.resolve(__dirname, '../package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));

    expect(pkg.files).toContain('dist');
    expect(pkg.files).toContain('LICENSE');
    expect(pkg.files).toContain('README.md');
    expect(pkg.files).toContain('CHANGELOG.md');
    expect(pkg.files).toContain('ROADMAP.md');
    expect(pkg.files).not.toContain('.env');
    expect(pkg.files).not.toContain('tests');
  });

  it('should detect existing configuration and support onboarding skip', () => {
    const config = getConfig();
    expect(config).toBeDefined();
    expect(config.openrouter).toBeDefined();
    expect(config.defaultProvider).toBe('openrouter');
  });
});
