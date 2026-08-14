import { describe, it, expect, vi } from 'vitest';
import { ApiKeySetupWizard } from '../src/cli/setup-wizard.js';
import { getConfig, updateConfig } from '../src/utils/config.js';

describe('ApiKeySetupWizard Unit Tests', () => {
  it('masks API keys safely without exposing middle secrets', () => {
    const wizard = new ApiKeySetupWizard();
    const masked = wizard.maskKey('sk-or-v1-abcdef12345678901234567890ghijkl');
    expect(masked).toBe('sk-or-v1-****************ijkl');
    expect(masked).not.toContain('abcdef1234567890');
  });

  it('rejects validation for empty API key', async () => {
    const wizard = new ApiKeySetupWizard();
    const res = await wizard.validateKey('');
    expect(res.success).toBe(false);
    expect(res.error).toBe('API key cannot be empty');
  });

  it('rejects validation for invalid API key', async () => {
    const wizard = new ApiKeySetupWizard();
    const res = await wizard.validateKey('invalid-key-xyz');
    expect(res.success).toBe(false);
  }, 10000);

  it('saves API key securely to configuration', async () => {
    const wizard = new ApiKeySetupWizard();
    await wizard.saveKey('sk-or-v1-valid-test-key-12345678');
    const config = getConfig();
    expect(config.openrouter.apiKey).toBe('sk-or-v1-valid-test-key-12345678');
    expect(config.onboarded).toBe(true);

    // Clean up test config
    await wizard.saveKey('');
    updateConfig({ onboarded: false });
  });
});
