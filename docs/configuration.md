# Configuration Documentation — ARPCODE

ARPCODE stores user settings in `~/.arp-code/config.json`, managed via `conf` and validated with `Zod` (`ConfigSchema`).

---

## ⚙️ Configuration Schema

```ts
export const ConfigSchema = z.object({
  version: z.string().default('1.1.0'),
  defaultProvider: z.string().default('openrouter'),
  openrouter: ProviderSettingsSchema,
  openai: ProviderSettingsSchema,
  anthropic: ProviderSettingsSchema,
  gemini: ProviderSettingsSchema,
  groq: ProviderSettingsSchema,
  ollama: ProviderSettingsSchema,
  onboarded: z.boolean().default(false),
  theme: z.enum(['dark', 'light', 'dracula', 'solarized']).default('dark'),
  animations: z.boolean().default(true),
  sidebarVisible: z.boolean().default(true),
  confirmDestructive: z.boolean().default(true),
  maxContextWindow: z.number().default(128000),
  temperature: z.number().min(0).max(2).default(0.7),
  commandTimeout: z.number().default(30000),
});
```

---

## 🔑 Secret Storage & Environment Variable Overrides

1. **AES-256-GCM Encryption**: API keys saved to `config.json` are automatically encrypted (`encryptSecret()`) at rest.
2. **Environment Variable Fallback**: Environment variables override configuration files:
   - `OPENROUTER_API_KEY`
   - `OPENAI_API_KEY`
   - `ANTHROPIC_API_KEY`
   - `GEMINI_API_KEY`
   - `GROQ_API_KEY`
   - `LOG_LEVEL` (`DEBUG`, `INFO`, `WARN`, `ERROR`)

---

## 🔄 Versioning & Migrations

Configuration upgrades are handled deterministically by `ConfigMigrator` (`src/utils/config-migrator.ts`). If migration fails, your original file is preserved safely.
