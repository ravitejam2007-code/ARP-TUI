import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { PluginValidator } from '../src/plugins/plugin-validator.js';
import { PluginManager } from '../src/plugins/plugin-manager.js';
import { ProviderPluginRegistry } from '../src/plugins/provider-plugin-registry.js';
import { ThemePluginRegistry } from '../src/plugins/theme-plugin-registry.js';
import { ProviderFactory } from '../src/providers/factory.js';
import { TerminalStateManager } from '../src/core/terminal-state.js';
import { ARPPlugin } from '../src/plugins/plugin-types.js';

describe('Phase 6 — Plugin System Unit Tests', () => {
  beforeEach(() => {
    PluginManager.clearAll();
    ProviderPluginRegistry.clearAll();
    ThemePluginRegistry.clearAll();
  });

  afterEach(() => {
    PluginManager.clearAll();
    ProviderPluginRegistry.clearAll();
    ThemePluginRegistry.clearAll();
  });

  it('validates plugin metadata and permission manifests correctly', () => {
    const validResult = PluginValidator.validateMetadata({
      id: 'test-plugin',
      name: 'Test Plugin',
      version: '1.0.0',
      permissions: ['tools:register', 'themes:register'],
    });
    expect(validResult.valid).toBe(true);
    expect(validResult.errors.length).toBe(0);

    const invalidResult = PluginValidator.validateMetadata({
      id: 'invalid id with spaces',
      name: '',
      version: 'bad-ver',
    });
    expect(invalidResult.valid).toBe(false);
    expect(invalidResult.errors.length).toBeGreaterThan(0);
  });

  it('registers and initializes a valid ARPPlugin', async () => {
    let initialized = false;

    const samplePlugin: ARPPlugin = {
      metadata: {
        id: 'sample-plugin',
        name: 'Sample Plugin',
        version: '1.0.0',
        permissions: ['tools:register'],
      },
      onInit() {
        initialized = true;
      },
    };

    const state = await PluginManager.registerPlugin(samplePlugin);
    expect(state.status).toBe('enabled');
    expect(initialized).toBe(true);
    expect(PluginManager.getPlugins().length).toBe(1);
  });

  it('allows dynamic registration of custom themes', () => {
    ThemePluginRegistry.registerTheme({
      id: 'synthwave',
      name: 'Synthwave 84',
      colors: {
        background: '#241b2f',
        foreground: '#fdfdfd',
        primary: '#ff7edb',
        secondary: '#36f9f6',
        accent: '#fe4450',
        border: '#ff7edb',
        muted: '#848bbd',
        error: '#fe4450',
        success: '#72f1b8',
      },
    });

    const themes = TerminalStateManager.getAvailableThemes();
    expect(themes).toContain('synthwave');

    const themeColors = TerminalStateManager.setTheme('synthwave');
    expect(themeColors.background).toBe('#241b2f');
    expect(themeColors.primary).toBe('#ff7edb');
  });

  it('allows dynamic registration and instantiation of provider plugins', () => {
    let customProviderCalled = false;

    ProviderPluginRegistry.registerProvider({
      id: 'custom-llm',
      name: 'Custom LLM Provider',
      createProvider: () => {
        customProviderCalled = true;
        return {
          id: 'custom-llm',
          name: 'Custom LLM Provider',
          defaultModel: 'custom-v1',
          supportedModels: ['custom-v1'],
          chat: async () => ({ content: 'custom output' }),
          async *streamChat() {
            yield { content: 'custom output' };
          },
          validateConfig: async () => ({ success: true }),
        };
      },
    });

    const provider = ProviderFactory.getProvider('custom-llm');
    expect(customProviderCalled).toBe(true);
    expect(provider.id).toBe('custom-llm');
  });
});
