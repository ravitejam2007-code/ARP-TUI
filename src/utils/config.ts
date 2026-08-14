import Conf from 'conf';
import { z } from 'zod';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { encryptSecret, decryptSecret } from './crypto.js';

export const ProviderSettingsSchema = z.object({
  apiKey: z.string().default(''),
  defaultModel: z.string().default(''),
  timeout: z.number().default(30000),
  baseUrl: z.string().default(''),
});

export type ProviderSettings = z.infer<typeof ProviderSettingsSchema>;

export const ConfigSchema = z.object({
  version: z.string().default('1.0.1'),
  defaultProvider: z.string().default('openrouter'),
  openrouter: ProviderSettingsSchema.default({
    apiKey: '',
    defaultModel: '',
    timeout: 30000,
    baseUrl: 'https://openrouter.ai/api/v1',
  }),
  openai: ProviderSettingsSchema.default({
    apiKey: '',
    defaultModel: 'gpt-4o',
    timeout: 30000,
    baseUrl: 'https://api.openai.com/v1',
  }),
  anthropic: ProviderSettingsSchema.default({
    apiKey: '',
    defaultModel: 'claude-3-5-sonnet-20241022',
    timeout: 30000,
    baseUrl: 'https://api.anthropic.com/v1',
  }),
  gemini: ProviderSettingsSchema.default({
    apiKey: '',
    defaultModel: 'gemini-1.5-flash',
    timeout: 30000,
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  }),
  groq: ProviderSettingsSchema.default({
    apiKey: '',
    defaultModel: 'llama-3.1-70b-versatile',
    timeout: 30000,
    baseUrl: 'https://api.groq.com/openai/v1',
  }),
  ollama: ProviderSettingsSchema.default({
    apiKey: '',
    defaultModel: 'llama3.1',
    timeout: 60000,
    baseUrl: 'http://localhost:11434',
  }),
  onboarded: z.boolean().default(false),
  theme: z.enum(['dark', 'light', 'dracula', 'solarized']).default('dark'),
  animations: z.boolean().default(true),
  sidebarVisible: z.boolean().default(true),
  confirmDestructive: z.boolean().default(true),
  maxContextWindow: z.number().default(128000),
  temperature: z.number().min(0).max(2).default(0.7),
  commandTimeout: z.number().default(30000),
});

export type Config = z.infer<typeof ConfigSchema>;

export const ARP_CONFIG_DIR = path.join(os.homedir(), '.arp-code');

function migrateLegacyConfigs(): void {
  const legacyDirs = [
    path.join(os.homedir(), '.arppcode'),
    path.join(os.homedir(), '.opencode'),
  ];

  if (!fs.existsSync(ARP_CONFIG_DIR)) {
    fs.mkdirSync(ARP_CONFIG_DIR, { recursive: true });
  }

  for (const legacyDir of legacyDirs) {
    if (fs.existsSync(legacyDir)) {
      try {
        const files = fs.readdirSync(legacyDir);
        for (const file of files) {
          const srcPath = path.join(legacyDir, file);
          const destPath = path.join(ARP_CONFIG_DIR, file);
          if (!fs.existsSync(destPath)) {
            fs.copyFileSync(srcPath, destPath);
          }
        }
      } catch {
        // Silently skip if non-fatal
      }
    }
  }
}

migrateLegacyConfigs();

const conf = new Conf<Config>({
  configName: 'config',
  cwd: ARP_CONFIG_DIR,
  projectName: 'arp-code',
  defaults: ConfigSchema.parse({}),
});

function decryptKeyIfNeeded(key?: string): string {
  if (!key) return '';
  if (key.includes(':')) {
    try {
      const decrypted = decryptSecret(key);
      if (decrypted) return decrypted;
    } catch {
      // Fallback
    }
  }
  return key;
}

export function getConfig(): Config {
  const data = conf.store;
  const parsed = ConfigSchema.safeParse(data);
  const rawConfig = parsed.success ? parsed.data : ConfigSchema.parse({});

  const openrouterKey = decryptKeyIfNeeded(rawConfig.openrouter.apiKey) || process.env.OPENROUTER_API_KEY || '';
  const openaiKey = decryptKeyIfNeeded(rawConfig.openai.apiKey) || process.env.OPENAI_API_KEY || '';
  const anthropicKey = decryptKeyIfNeeded(rawConfig.anthropic.apiKey) || process.env.ANTHROPIC_API_KEY || '';
  const geminiKey = decryptKeyIfNeeded(rawConfig.gemini.apiKey) || process.env.GEMINI_API_KEY || '';
  const groqKey = decryptKeyIfNeeded(rawConfig.groq.apiKey) || process.env.GROQ_API_KEY || '';

  return {
    ...rawConfig,
    openrouter: { ...rawConfig.openrouter, apiKey: openrouterKey },
    openai: { ...rawConfig.openai, apiKey: openaiKey },
    anthropic: { ...rawConfig.anthropic, apiKey: anthropicKey },
    gemini: { ...rawConfig.gemini, apiKey: geminiKey },
    groq: { ...rawConfig.groq, apiKey: groqKey },
  };
}

export function updateConfig(updates: Partial<Config>): void {
  const current = getConfig();
  const next = { ...current, ...updates };

  const providerKeys: Array<keyof Config> = ['openrouter', 'openai', 'anthropic', 'gemini', 'groq'];
  for (const p of providerKeys) {
    const prov = next[p] as ProviderSettings | undefined;
    if (prov && prov.apiKey && !prov.apiKey.includes(':')) {
      (next[p] as ProviderSettings).apiKey = encryptSecret(prov.apiKey);
    }
  }

  const validated = ConfigSchema.parse(next);
  conf.store = validated;
}

export function updateOpenRouterSettings(settings: Partial<ProviderSettings>): void {
  const current = getConfig();
  const updated = { ...current.openrouter, ...settings };
  updateConfig({ openrouter: updated });
}

export function updateProviderSettings(
  provider: string,
  settings: { apiKey?: string; defaultModel?: string; baseUrl?: string }
): void {
  const current = getConfig();
  const key = provider.toLowerCase() as keyof Config;
  if (['openrouter', 'openai', 'anthropic', 'gemini', 'groq', 'ollama'].includes(key)) {
    const existing = (current[key] as ProviderSettings) || {};
    const updated = { ...existing, ...settings };
    updateConfig({ [key]: updated } as Partial<Config>);
  }
}
