import { describe, it, expect } from 'vitest';
import { ConfigManager } from '../src/core/config-manager.js';
import { getConfig, updateProviderSettings } from '../src/utils/config.js';

describe('ConfigManager & Config Persistence Unit Tests', () => {
  it('should load TUI config with default values', async () => {
    const cfg = await ConfigManager.loadTuiConfig();
    expect(cfg).toBeDefined();
    expect(cfg.theme).toBeDefined();
  });

  it('should persist provider settings across providers', () => {
    updateProviderSettings('openai', { apiKey: 'sk-test-openai-key', defaultModel: 'gpt-4o' });
    const current = getConfig();
    expect(current.openai.apiKey).toBe('sk-test-openai-key');
    expect(current.openai.defaultModel).toBe('gpt-4o');
  });
});
