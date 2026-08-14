import { LLMProvider } from '../core/llm.js';
import { OpenRouterProvider } from './openrouter.js';
import { OllamaProvider } from './ollama.js';
import { GeminiProvider } from './gemini.js';
import { GroqProvider } from './groq.js';
import { OpenAIProvider } from './openai.js';
import { AnthropicProvider } from './anthropic.js';
import { getConfig } from '../utils/config.js';
import { ProviderPluginRegistry } from '../plugins/provider-plugin-registry.js';

export interface ProviderConfigSettings {
  apiKey?: string;
  defaultModel?: string;
  baseUrl?: string;
}

export class ProviderFactory {
  static getProvider(type?: string, settingsOverrides?: ProviderConfigSettings): LLMProvider {
    const config = getConfig();
    const providerType = (type || config.defaultProvider || 'openrouter').toLowerCase();

    switch (providerType) {
      case 'openai':
        return new OpenAIProvider({
          apiKey: settingsOverrides?.apiKey || config.openai.apiKey,
          defaultModel: settingsOverrides?.defaultModel || config.openai.defaultModel,
          baseUrl: settingsOverrides?.baseUrl || config.openai.baseUrl,
        });

      case 'anthropic':
        return new AnthropicProvider({
          apiKey: settingsOverrides?.apiKey || config.anthropic.apiKey,
          defaultModel: settingsOverrides?.defaultModel || config.anthropic.defaultModel,
        });

      case 'ollama':
        return new OllamaProvider({
          baseUrl: settingsOverrides?.baseUrl || config.ollama.baseUrl,
          defaultModel: settingsOverrides?.defaultModel || config.ollama.defaultModel,
        });

      case 'gemini':
        return new GeminiProvider({
          apiKey: settingsOverrides?.apiKey || config.gemini.apiKey,
          defaultModel: settingsOverrides?.defaultModel || config.gemini.defaultModel,
        });

      case 'groq':
        return new GroqProvider({
          apiKey: settingsOverrides?.apiKey || config.groq.apiKey,
          defaultModel: settingsOverrides?.defaultModel || config.groq.defaultModel,
        });

      case 'openrouter':
        return new OpenRouterProvider({
          apiKey: settingsOverrides?.apiKey || config.openrouter.apiKey,
          defaultModel: settingsOverrides?.defaultModel || config.openrouter.defaultModel,
          baseUrl: settingsOverrides?.baseUrl || config.openrouter.baseUrl,
        });

      default: {
        const pluginDef = ProviderPluginRegistry.getProviderDefinition(providerType);
        if (pluginDef) {
          return pluginDef.createProvider((settingsOverrides as Record<string, unknown>) || {});
        }
        return new OpenRouterProvider({
          apiKey: settingsOverrides?.apiKey || config.openrouter.apiKey,
          defaultModel: settingsOverrides?.defaultModel || config.openrouter.defaultModel,
          baseUrl: settingsOverrides?.baseUrl || config.openrouter.baseUrl,
        });
      }
    }
  }
}
