import fs from 'fs';
import path from 'path';
import { ARPPlugin, PluginState } from './plugin-types.js';
import { PluginValidator } from './plugin-validator.js';
import { AppError } from '../core/errors/AppError.js';

export class PluginManager {
  private static plugins: Map<string, PluginState> = new Map();

  public static getPlugins(): PluginState[] {
    return Array.from(this.plugins.values());
  }

  public static getPlugin(id: string): PluginState | undefined {
    return this.plugins.get(id);
  }

  public static async registerPlugin(plugin: ARPPlugin): Promise<PluginState> {
    const validation = PluginValidator.validatePlugin(plugin);
    if (!validation.valid) {
      throw new AppError({
        message: `Invalid plugin implementation for "${plugin?.metadata?.id || 'unknown'}": ${validation.errors.join('; ')}`,
        code: 'PLUGIN_VALIDATION_ERROR',
      });
    }

    const id = plugin.metadata.id;
    if (this.plugins.has(id)) {
      throw new AppError({
        message: `Plugin with ID "${id}" is already registered.`,
        code: 'PLUGIN_ALREADY_EXISTS',
      });
    }

    const state: PluginState = {
      plugin,
      status: 'loaded',
      loadedAt: new Date(),
    };

    this.plugins.set(id, state);

    if (plugin.onInit) {
      try {
        await plugin.onInit();
        state.status = 'enabled';
      } catch (err: unknown) {
        state.status = 'error';
        state.error = err instanceof Error ? err.message : String(err);
        throw new AppError({
          message: `Plugin "${id}" failed to initialize: ${state.error}`,
          code: 'PLUGIN_INIT_ERROR',
        });
      }
    } else {
      state.status = 'enabled';
    }

    return state;
  }

  public static async unloadPlugin(id: string): Promise<boolean> {
    const state = this.plugins.get(id);
    if (!state) return false;

    if (state.plugin.onShutdown) {
      try {
        await state.plugin.onShutdown();
      } catch {
        // Suppress shutdown errors during cleanup
      }
    }

    this.plugins.delete(id);
    return true;
  }

  public static async enablePlugin(id: string): Promise<boolean> {
    const state = this.plugins.get(id);
    if (!state) return false;
    if (state.status === 'enabled') return true;

    if (state.plugin.onInit) {
      try {
        await state.plugin.onInit();
      } catch (err: unknown) {
        state.status = 'error';
        state.error = err instanceof Error ? err.message : String(err);
        return false;
      }
    }

    state.status = 'enabled';
    state.error = undefined;
    return true;
  }

  public static async disablePlugin(id: string): Promise<boolean> {
    const state = this.plugins.get(id);
    if (!state) return false;
    if (state.status === 'disabled') return true;

    if (state.plugin.onShutdown) {
      try {
        await state.plugin.onShutdown();
      } catch {
        // Suppress shutdown errors
      }
    }

    state.status = 'disabled';
    return true;
  }

  public static async discoverPlugins(targetDir: string): Promise<string[]> {
    const discovered: string[] = [];
    if (!fs.existsSync(targetDir)) return discovered;

    try {
      const entries = fs.readdirSync(targetDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          const pluginPkg = path.join(targetDir, entry.name, 'package.json');
          const pluginIndex = path.join(targetDir, entry.name, 'index.js');
          if (fs.existsSync(pluginPkg) || fs.existsSync(pluginIndex)) {
            discovered.push(path.join(targetDir, entry.name));
          }
        }
      }
    } catch {
      // Ignore discovery errors on non-existent or inaccessible dirs
    }

    return discovered;
  }

  public static clearAll(): void {
    for (const state of this.plugins.values()) {
      if (state.plugin.onShutdown) {
        try {
          state.plugin.onShutdown();
        } catch {
          // Suppress
        }
      }
    }
    this.plugins.clear();
  }
}
