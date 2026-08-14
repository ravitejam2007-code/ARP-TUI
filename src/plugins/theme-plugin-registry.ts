import { ThemeDefinition } from './plugin-types.js';
import { AppError } from '../core/errors/AppError.js';

export class ThemePluginRegistry {
  private static themes: Map<string, ThemeDefinition> = new Map();

  public static registerTheme(theme: ThemeDefinition): void {
    if (!theme.id || !theme.name || !theme.colors) {
      throw new AppError({
        message: 'Theme definition must include id, name, and colors object',
        code: 'THEME_REGISTRATION_ERROR',
      });
    }

    this.themes.set(theme.id, theme);
  }

  public static unregisterTheme(id: string): boolean {
    return this.themes.delete(id);
  }

  public static getTheme(id: string): ThemeDefinition | undefined {
    return this.themes.get(id);
  }

  public static getAllThemes(): ThemeDefinition[] {
    return Array.from(this.themes.values());
  }

  public static clearAll(): void {
    this.themes.clear();
  }
}
