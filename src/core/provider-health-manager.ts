import { normalizeError } from './errors/error-handler.js';
import { getConfig } from '../utils/config.js';

export interface ProviderHealthRecord {
  providerId: string;
  status: 'healthy' | 'unhealthy' | 'degraded';
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  lastTested?: number;
  lastFailureTime?: number;
  lastError?: string;
  latencyMs?: number;
}

export class ProviderHealthManager {
  private static healthMap: Map<string, ProviderHealthRecord> = new Map();
  private static MAX_CONSECUTIVE_FAILURES = 3;
  private static COOLDOWN_MS = 60000; // 1 minute cooldown before re-testing unhealthy provider

  public static getHealth(providerId: string): ProviderHealthRecord {
    const existing = this.healthMap.get(providerId);
    if (existing) return { ...existing };
    return {
      providerId,
      status: 'healthy',
      consecutiveFailures: 0,
      consecutiveSuccesses: 0,
    };
  }

  public static recordSuccess(providerId: string, latencyMs?: number): void {
    const record = this.healthMap.get(providerId) || {
      providerId,
      status: 'healthy',
      consecutiveFailures: 0,
      consecutiveSuccesses: 0,
    };

    record.status = 'healthy';
    record.consecutiveFailures = 0;
    record.consecutiveSuccesses += 1;
    record.lastTested = Date.now();
    if (latencyMs !== undefined) record.latencyMs = latencyMs;

    this.healthMap.set(providerId, record);
  }

  public static recordFailure(providerId: string, err: unknown): void {
    const norm = normalizeError(err);
    const record = this.healthMap.get(providerId) || {
      providerId,
      status: 'healthy',
      consecutiveFailures: 0,
      consecutiveSuccesses: 0,
    };

    record.consecutiveFailures += 1;
    record.consecutiveSuccesses = 0;
    record.lastFailureTime = Date.now();
    record.lastError = norm.message;
    record.lastTested = Date.now();

    if (record.consecutiveFailures >= this.MAX_CONSECUTIVE_FAILURES) {
      record.status = 'unhealthy';
    } else {
      record.status = 'degraded';
    }

    this.healthMap.set(providerId, record);
  }

  public static isConfigured(providerId: string): boolean {
    try {
      const config = getConfig();
      const id = providerId.toLowerCase();

      if (id === 'ollama') return Boolean(config.ollama?.baseUrl);
      if (id === 'openrouter') return Boolean(config.openrouter?.apiKey);
      if (id === 'openai') return Boolean(config.openai?.apiKey);
      if (id === 'anthropic') return Boolean(config.anthropic?.apiKey);
      if (id === 'gemini') return Boolean(config.gemini?.apiKey);
      if (id === 'groq') return Boolean(config.groq?.apiKey);
      return false;
    } catch {
      return false;
    }
  }

  public static isAvailable(providerId: string): boolean {
    const record = this.healthMap.get(providerId);
    if (!record) return true;

    if (record.status === 'unhealthy') {
      if (record.lastFailureTime && Date.now() - record.lastFailureTime > this.COOLDOWN_MS) {
        return true;
      }
      return false;
    }
    return true;
  }

  public static resetHealth(providerId?: string): void {
    if (providerId) {
      this.healthMap.delete(providerId);
    } else {
      this.healthMap.clear();
    }
  }

  public static getAllHealth(): ProviderHealthRecord[] {
    return Array.from(this.healthMap.values()).map(r => ({ ...r }));
  }
}
