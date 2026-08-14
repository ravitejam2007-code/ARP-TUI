import { describe, it, expect } from 'vitest';
import { ConfigMigrator } from '../src/utils/config-migrator.ts';

describe('Phase 3 — Configuration Migration Subsystem', () => {
  it('should detect migration requirement correctly', () => {
    expect(ConfigMigrator.isMigrationNeeded({ version: '1.0.0' })).toBe(true);
    expect(ConfigMigrator.isMigrationNeeded({ version: '1.1.0' })).toBe(false);
  });

  it('should migrate legacy V1 config structure safely', () => {
    const legacy = {
      version: '1.0.0',
      defaultProvider: 'openrouter',
      openrouterKey: 'sk-or-v1-legacy-key-1234567890',
    };

    const result = ConfigMigrator.migrate(legacy);

    expect(result.migrated).toBe(true);
    expect(result.toVersion).toBe('1.1.0');
    expect(result.config.openrouter.apiKey).toBe('sk-or-v1-legacy-key-1234567890');
    expect(result.config.version).toBe('1.1.0');
  });
});
