import { LLMProvider } from './llm.js';
import { ProviderFactory, ProviderConfigSettings } from '../providers/factory.js';
import { getConfig, updateConfig } from '../utils/config.js';

export interface ProviderHealth {
  providerId: string;
  name: string;
  status: 'healthy' | 'unhealthy' | 'untested';
  latencyMs?: number;
  lastTested?: number;
  error?: string;
}

export class ProviderManager {
  private static healthCache: Map<string, ProviderHealth> = new Map();
  private static fallbackChain: string[] = ['openrouter', 'groq', 'gemini', 'ollama'];

  public static getProvider(type?: string, settings?: ProviderConfigSettings): LLMProvider {
    return ProviderFactory.getProvider(type, settings);
  }

  public static getFallbackChain(): string[] {
    return this.fallbackChain;
  }

  public static setFallbackChain(chain: string[]): void {
    this.fallbackChain = chain;
  }

  public static async testConnection(providerId: string): Promise<ProviderHealth> {
    const startTime = Date.now();
    try {
      const provider = ProviderFactory.getProvider(providerId);
      const validation = await provider.validateConfig();
      const latencyMs = Date.now() - startTime;

      const health: ProviderHealth = {
        providerId,
        name: provider.name,
        status: validation.success ? 'healthy' : 'unhealthy',
        latencyMs,
        lastTested: Date.now(),
        error: validation.error,
      };

      this.healthCache.set(providerId, health);
      return health;
    } catch (err: unknown) {
      const latencyMs = Date.now() - startTime;
      const errorMsg = err instanceof Error ? err.message : String(err);
      const health: ProviderHealth = {
        providerId,
        name: providerId,
        status: 'unhealthy',
        latencyMs,
        lastTested: Date.now(),
        error: errorMsg,
      };
      this.healthCache.set(providerId, health);
      return health;
    }
  }

  public static async getHealthyProvider(preferredId?: string): Promise<LLMProvider> {
    const config = getConfig();
    const primary = preferredId || config.defaultProvider || 'openrouter';

    const health = await this.testConnection(primary);
    if (health.status === 'healthy') {
      return ProviderFactory.getProvider(primary);
    }

    // Try fallback chain
    for (const fallbackId of this.fallbackChain) {
      if (fallbackId === primary) continue;
      const fbHealth = await this.testConnection(fallbackId);
      if (fbHealth.status === 'healthy') {
        return ProviderFactory.getProvider(fallbackId);
      }
    }

    // Return primary provider as best effort
    return ProviderFactory.getProvider(primary);
  }

  public static setDefaultProvider(providerId: string): void {
    updateConfig({ defaultProvider: providerId });
  }

  public static getAvailableProviders(): { id: string; name: string }[] {
    return [
      { id: 'openrouter', name: 'OpenRouter' },
      { id: 'openai', name: 'OpenAI' },
      { id: 'anthropic', name: 'Anthropic' },
      { id: 'gemini', name: 'Google Gemini' },
      { id: 'groq', name: 'Groq' },
      { id: 'ollama', name: 'Ollama (Local)' },
    ];
  }
}
