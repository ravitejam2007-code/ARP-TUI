import { ProviderDefinition } from './plugin-types.js';
import { LLMProvider } from '../core/llm.js';
import { AppError } from '../core/errors/AppError.js';

export class ProviderPluginRegistry {
  private static providers: Map<string, ProviderDefinition> = new Map();

  public static registerProvider(def: ProviderDefinition): void {
    if (!def.id || !def.name || typeof def.createProvider !== 'function') {
      throw new AppError({
        message: 'Invalid provider definition',
        code: 'PROVIDER_REGISTRATION_ERROR',
      });
    }

    if (this.providers.has(def.id)) {
      throw new AppError({
        message: `Provider plugin with ID "${def.id}" is already registered`,
        code: 'PROVIDER_ALREADY_EXISTS',
      });
    }

    this.providers.set(def.id, def);
  }

  public static unregisterProvider(id: string): boolean {
    return this.providers.delete(id);
  }

  public static getProviderDefinition(id: string): ProviderDefinition | undefined {
    return this.providers.get(id);
  }

  public static createProviderInstance(id: string, config: Record<string, unknown> = {}): LLMProvider {
    const def = this.providers.get(id);
    if (!def) {
      throw new AppError({
        message: `Custom provider plugin "${id}" not found`,
        code: 'PROVIDER_NOT_FOUND',
      });
    }
    return def.createProvider(config);
  }

  public static getAllProviders(): ProviderDefinition[] {
    return Array.from(this.providers.values());
  }

  public static clearAll(): void {
    this.providers.clear();
  }
}
