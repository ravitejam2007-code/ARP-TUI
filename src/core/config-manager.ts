import fs from 'fs/promises';
import path from 'path';
import { z } from 'zod';
import { getProjectRoot } from './tool-registry.js';
import { ARP_CONFIG_DIR, updateConfig } from '../utils/config.js';

export const TuiConfigSchema = z.object({
  theme: z.string().default('dark'),
  leaderKey: z.string().default('Ctrl+X'),
  leaderTimeout: z.number().default(1000),
  mouse: z.boolean().default(true),
  scrollSpeed: z.number().default(3),
  diffStyle: z.enum(['unified', 'side-by-side']).default('unified'),
  notifications: z.boolean().default(true),
  sound: z.boolean().default(false),
  volume: z.number().min(0).max(100).default(50),
  attention: z.boolean().default(true),
  typingSpeed: z.number().default(30),
  cursorStyle: z.enum(['block', 'underline', 'bar']).default('block'),
  commandPaletteShortcut: z.string().default('Ctrl+P'),
  keybindings: z
    .record(z.string())
    .default({
      'Ctrl+P': 'commandPalette',
      'Ctrl+X C': 'clear',
      'Ctrl+X N': 'newSession',
      'Ctrl+X M': 'models',
      'Ctrl+X T': 'themes',
      'Ctrl+X U': 'undo',
      'Ctrl+X R': 'redo',
      'Ctrl+X E': 'editor',
      'Ctrl+X X': 'exit',
      'Ctrl+X L': 'details',
    }),
});

export type TuiConfig = z.infer<typeof TuiConfigSchema>;

export class ConfigManager {
  private static cachedConfig: TuiConfig | null = null;

  public static getTuiConfigPath(): string {
    const projectPath = path.join(getProjectRoot(), 'tui.json');
    return projectPath;
  }

  public static getGlobalTuiConfigPath(): string {
    return path.join(ARP_CONFIG_DIR, 'tui.json');
  }

  public static async loadTuiConfig(): Promise<TuiConfig> {
    if (this.cachedConfig) return this.cachedConfig;

    const projectFile = this.getTuiConfigPath();
    const globalFile = this.getGlobalTuiConfigPath();

    let rawData: unknown = {};

    try {
      const content = await fs.readFile(projectFile, 'utf-8');
      rawData = JSON.parse(content);
    } catch {
      try {
        const content = await fs.readFile(globalFile, 'utf-8');
        rawData = JSON.parse(content);
      } catch {
        // Fall back to default
      }
    }

    const parsed = TuiConfigSchema.safeParse(rawData);
    const validConfig = parsed.success ? parsed.data : TuiConfigSchema.parse({});
    this.cachedConfig = validConfig;
    return validConfig;
  }

  public static getTuiConfigSync(): TuiConfig {
    if (this.cachedConfig) return this.cachedConfig;
    return TuiConfigSchema.parse({});
  }

  public static async saveTuiConfig(updates: Partial<TuiConfig>): Promise<TuiConfig> {
    const current = await this.loadTuiConfig();
    const merged = { ...current, ...updates };
    const validated = TuiConfigSchema.parse(merged);
    this.cachedConfig = validated;

    const targetFile = this.getTuiConfigPath();
    try {
      await fs.writeFile(targetFile, JSON.stringify(validated, null, 2), 'utf-8');
    } catch {
      // Fallback to global config dir
      const globalFile = this.getGlobalTuiConfigPath();
      await fs.mkdir(ARP_CONFIG_DIR, { recursive: true }).catch(() => {});
      await fs.writeFile(globalFile, JSON.stringify(validated, null, 2), 'utf-8');
    }

    if (updates.theme) {
      updateConfig({ theme: updates.theme as 'dark' | 'light' | 'dracula' | 'solarized' });
    }

    return validated;
  }

  public static resetCache(): void {
    this.cachedConfig = null;
  }
}
