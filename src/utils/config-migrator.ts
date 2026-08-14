import { z } from 'zod';
import { ConfigSchema, Config } from './config.js';
import { AppError } from '../core/errors/AppError.js';
import { logger } from './logger.js';

export const ConfigSchemaV1 = z.object({
  version: z.string().optional().default('1.0.0'),
  defaultProvider: z.string().optional().default('openrouter'),
  openrouterKey: z.string().optional().default(''),
  theme: z.string().optional().default('dark'),
});

export type ConfigV1 = z.infer<typeof ConfigSchemaV1>;

export interface MigrationResult {
  migrated: boolean;
  fromVersion: string;
  toVersion: string;
  config: Config;
}

export class ConfigMigrator {
  public static CURRENT_VERSION = '1.1.0';

  public static isMigrationNeeded(rawConfig: Record<string, unknown>): boolean {
    const version = (rawConfig.version as string) || '1.0.0';
    return version !== this.CURRENT_VERSION;
  }

  public static migrate(rawConfig: Record<string, unknown>): MigrationResult {
    const fromVersion = (rawConfig.version as string) || '1.0.0';

    try {
      const working = { ...rawConfig };

      // V1 -> V1.1.0 / V2 migration logic
      if (fromVersion === '1.0.0' || !rawConfig.version) {
        if (rawConfig.openrouterKey && typeof rawConfig.openrouterKey === 'string') {
          working.openrouter = {
            ...(working.openrouter as object || {}),
            apiKey: rawConfig.openrouterKey,
          };
          delete working.openrouterKey;
        }

        working.version = this.CURRENT_VERSION;
        logger.info(`[ConfigMigrator] Migrated config from ${fromVersion} to ${this.CURRENT_VERSION}`);
      }

      const validated = ConfigSchema.parse(working);

      return {
        migrated: true,
        fromVersion,
        toVersion: this.CURRENT_VERSION,
        config: validated,
      };
    } catch (err: unknown) {
      logger.error(`[ConfigMigrator] Config migration failed for version ${fromVersion}`, { error: String(err) });
      throw new AppError({
        code: 'CONFIG_MIGRATION_FAILED',
        message: `Failed to migrate configuration from version ${fromVersion}`,
        userMessage: 'Configuration migration failed. Your original configuration file was preserved.',
        cause: err,
      });
    }
  }
}
