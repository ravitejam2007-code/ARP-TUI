import path from 'path';
import fs from 'fs/promises';
import { globby } from 'globby';
import { CommandRegistry } from './command-registry.js';
import { getProjectRoot } from './tool-registry.js';
import { THEMES } from './terminal-state.js';

export interface AutocompleteSuggestion {
  text: string;
  display: string;
  description: string;
  category: 'command' | 'file' | 'shell' | 'provider' | 'model' | 'session' | 'theme';
  preview?: string;
}

export class AutocompleteEngine {
  private static fileCache: string[] = [];
  private static lastCacheTime = 0;
  private static CACHE_TTL = 10000; // 10 seconds

  public static async indexFiles(cwd: string = getProjectRoot()): Promise<string[]> {
    const now = Date.now();
    if (this.fileCache.length > 0 && now - this.lastCacheTime < this.CACHE_TTL) {
      return this.fileCache;
    }

    try {
      const files = await globby(['**/*'], {
        cwd,
        ignore: ['node_modules/**', 'dist/**', '.git/**', 'coverage/**', 'build/**', '.next/**'],
        dot: true,
        onlyFiles: true,
      });

      this.fileCache = files;
      this.lastCacheTime = now;
      return files;
    } catch {
      return this.fileCache;
    }
  }

  public static async getFilePreview(filePath: string, cwd: string = getProjectRoot()): Promise<string | undefined> {
    try {
      const fullPath = path.resolve(cwd, filePath);
      const content = await fs.readFile(fullPath, 'utf-8');
      const lines = content.split('\n').slice(0, 5);
      return lines.join('\n');
    } catch {
      return undefined;
    }
  }

  public static async getSuggestions(
    input: string,
    context?: {
      availableModels?: string[];
      providers?: string[];
      sessions?: string[];
      cwd?: string;
    }
  ): Promise<AutocompleteSuggestion[]> {
    const trimmed = input.trimStart();
    const suggestions: AutocompleteSuggestion[] = [];
    const cwd = context?.cwd || getProjectRoot();

    // 1. Specific sub-command autocomplete: /themes <query>
    if (trimmed.startsWith('/themes ')) {
      const q = trimmed.slice(8).toLowerCase();
      const themeList = Object.keys(THEMES);
      for (const t of themeList) {
        if (!q || t.includes(q)) {
          suggestions.push({
            text: `/themes ${t}`,
            display: t,
            description: `Switch terminal theme to ${t}`,
            category: 'theme',
          });
        }
      }
      return suggestions;
    }

    // 2. Specific sub-command autocomplete: /connect <provider>
    if (trimmed.startsWith('/connect ')) {
      const q = trimmed.slice(9).toLowerCase();
      const providers = context?.providers || ['openrouter', 'openai', 'anthropic', 'gemini', 'groq', 'ollama'];
      for (const p of providers) {
        if (!q || p.includes(q)) {
          suggestions.push({
            text: `/connect ${p}`,
            display: p,
            description: `Connect provider ${p}`,
            category: 'provider',
          });
        }
      }
      return suggestions;
    }

    // 3. Specific sub-command autocomplete: /models <model>
    if (trimmed.startsWith('/models ')) {
      const q = trimmed.slice(8).toLowerCase();
      const models = context?.availableModels || [];
      for (const m of models) {
        if (!q || m.toLowerCase().includes(q)) {
          suggestions.push({
            text: `/models ${m}`,
            display: m,
            description: 'Select model',
            category: 'model',
          });
        }
      }
      return suggestions.slice(0, 10);
    }

    // 4. Specific sub-command autocomplete: /resume <session>
    if (trimmed.startsWith('/resume ') || trimmed.startsWith('/sessions ')) {
      const parts = trimmed.split(' ');
      const q = parts.slice(1).join(' ').toLowerCase();
      const sessions = context?.sessions || [];
      for (const s of sessions) {
        if (!q || s.toLowerCase().includes(q)) {
          suggestions.push({
            text: `/resume ${s}`,
            display: s,
            description: 'Resume session',
            category: 'session',
          });
        }
      }
      return suggestions.slice(0, 10);
    }

    // 5. File references: @
    const atIndex = trimmed.lastIndexOf('@');
    if (atIndex !== -1) {
      const fileQuery = trimmed.slice(atIndex + 1);
      const files = await this.indexFiles(cwd);

      const matches = files.filter(f => !fileQuery || f.toLowerCase().includes(fileQuery.toLowerCase()));

      for (const file of matches.slice(0, 10)) {
        const preview = await this.getFilePreview(file, cwd);
        suggestions.push({
          text: `@${file}`,
          display: `@${file}`,
          description: `Project file (${path.extname(file) || 'file'})`,
          category: 'file',
          preview,
        });
      }

      return suggestions;
    }

    // 6. Shell commands: !
    if (trimmed.startsWith('!')) {
      const shellCmd = trimmed.slice(1);
      const commonShellCommands = ['npm test', 'npm run build', 'npm run lint', 'git status', 'git diff', 'ls', 'pwd'];

      for (const cmd of commonShellCommands) {
        if (!shellCmd || cmd.toLowerCase().includes(shellCmd.toLowerCase())) {
          suggestions.push({
            text: `!${cmd}`,
            display: `!${cmd}`,
            description: 'Run shell command',
            category: 'shell',
          });
        }
      }
      return suggestions;
    }

    // 7. General Slash commands: /
    if (trimmed.startsWith('/')) {
      const query = trimmed.slice(1).toLowerCase();
      const commands = CommandRegistry.getAllCommands();

      for (const cmd of commands) {
        if (!query || cmd.name.slice(1).toLowerCase().includes(query) || cmd.aliases.some(a => a.slice(1).toLowerCase().includes(query))) {
          suggestions.push({
            text: cmd.name,
            display: cmd.name,
            description: `${cmd.description}${cmd.keyboardShortcut ? ` (${cmd.keyboardShortcut})` : ''}`,
            category: 'command',
          });
        }
      }
      return suggestions.slice(0, 10);
    }

    return suggestions;
  }
}
