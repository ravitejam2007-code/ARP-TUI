import { ARPPlugin, PluginMetadata, PluginPermission } from './plugin-types.js';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export class PluginValidator {
  private static VALID_PERMISSIONS: Set<PluginPermission> = new Set([
    'tools:register',
    'commands:register',
    'providers:register',
    'themes:register',
    'network:outbound',
    'filesystem:read',
    'filesystem:write',
  ]);

  public static validateMetadata(metadata: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!metadata || typeof metadata !== 'object') {
      return { valid: false, errors: ['Plugin metadata must be a non-null object'], warnings };
    }

    const meta = metadata as Partial<PluginMetadata>;

    if (!meta.id || typeof meta.id !== 'string' || meta.id.trim() === '') {
      errors.push('Plugin metadata.id is required and must be a non-empty string');
    } else if (!/^[a-z0-9-_]+$/i.test(meta.id)) {
      errors.push('Plugin metadata.id may only contain alphanumeric characters, hyphens, and underscores');
    }

    if (!meta.name || typeof meta.name !== 'string' || meta.name.trim() === '') {
      errors.push('Plugin metadata.name is required and must be a non-empty string');
    }

    if (!meta.version || typeof meta.version !== 'string' || meta.version.trim() === '') {
      errors.push('Plugin metadata.version is required');
    } else if (!/^\d+\.\d+\.\d+(-[a-z0-9.]+)?$/i.test(meta.version)) {
      warnings.push(`Plugin version "${meta.version}" does not strictly follow semver (x.y.z)`);
    }

    if (meta.permissions) {
      if (!Array.isArray(meta.permissions)) {
        errors.push('Plugin metadata.permissions must be an array');
      } else {
        for (const perm of meta.permissions) {
          if (!this.VALID_PERMISSIONS.has(perm)) {
            errors.push(`Invalid plugin permission: "${perm}"`);
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  public static validatePlugin(plugin: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!plugin || typeof plugin !== 'object') {
      return { valid: false, errors: ['Plugin must be an object'], warnings };
    }

    const arpPlugin = plugin as Partial<ARPPlugin>;

    const metaResult = this.validateMetadata(arpPlugin.metadata);
    errors.push(...metaResult.errors);
    warnings.push(...metaResult.warnings);

    if (arpPlugin.registerTools && typeof arpPlugin.registerTools !== 'function') {
      errors.push('Plugin registerTools must be a function if defined');
    }

    if (arpPlugin.registerCommands && typeof arpPlugin.registerCommands !== 'function') {
      errors.push('Plugin registerCommands must be a function if defined');
    }

    if (arpPlugin.registerProviders && typeof arpPlugin.registerProviders !== 'function') {
      errors.push('Plugin registerProviders must be a function if defined');
    }

    if (arpPlugin.registerThemes && typeof arpPlugin.registerThemes !== 'function') {
      errors.push('Plugin registerThemes must be a function if defined');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }
}
