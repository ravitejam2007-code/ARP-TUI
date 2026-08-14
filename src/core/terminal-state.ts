import { simpleGit } from 'simple-git';
import { Message } from './llm.js';
import { getProjectRoot } from './tool-registry.js';
import { ThemePluginRegistry } from '../plugins/theme-plugin-registry.js';

export interface StateSnapshot {
  timestamp: number;
  messages: Message[];
  activeSessionId: string | null;
  mode: 'CHAT' | 'PLAN' | 'BUILD';
  gitStashHash?: string;
  description: string;
}

export type ThemeName = 'dark' | 'light' | 'dracula' | 'solarized' | 'monokai' | 'nord' | 'cyberpunk';

export interface ThemeColors {
  name: ThemeName;
  background: string;
  foreground: string;
  primary: string;
  secondary: string;
  accent: string;
  border: string;
  muted: string;
  error: string;
  success: string;
}

export const THEMES: Record<ThemeName, ThemeColors> = {
  dark: {
    name: 'dark',
    background: '#121212',
    foreground: '#FFFFFF',
    primary: '#4A9EFF',
    secondary: '#8B7CF7',
    accent: '#FF8C00',
    border: '#4A9EFF',
    muted: '#555555',
    error: '#FF4D4D',
    success: '#4caf50',
  },
  light: {
    name: 'light',
    background: '#FFFFFF',
    foreground: '#000000',
    primary: '#0066CC',
    secondary: '#6B46C1',
    accent: '#D97706',
    border: '#0066CC',
    muted: '#888888',
    error: '#DC2626',
    success: '#16A34A',
  },
  dracula: {
    name: 'dracula',
    background: '#282a36',
    foreground: '#f8f8f2',
    primary: '#8be9fd',
    secondary: '#bd93f9',
    accent: '#ff79c6',
    border: '#bd93f9',
    muted: '#6272a4',
    error: '#ff5555',
    success: '#50fa7b',
  },
  solarized: {
    name: 'solarized',
    background: '#002b36',
    foreground: '#839496',
    primary: '#268bd2',
    secondary: '#6c71c4',
    accent: '#b58900',
    border: '#268bd2',
    muted: '#586e75',
    error: '#dc322f',
    success: '#859900',
  },
  monokai: {
    name: 'monokai',
    background: '#272822',
    foreground: '#f8f8f2',
    primary: '#66d9ef',
    secondary: '#ae81ff',
    accent: '#fd971f',
    border: '#66d9ef',
    muted: '#75715e',
    error: '#f92672',
    success: '#a6e22e',
  },
  nord: {
    name: 'nord',
    background: '#2e3440',
    foreground: '#eceff4',
    primary: '#88c0d0',
    secondary: '#b48ead',
    accent: '#ebcb8b',
    border: '#81a1c1',
    muted: '#4c566a',
    error: '#bf616a',
    success: '#a3be8c',
  },
  cyberpunk: {
    name: 'cyberpunk',
    background: '#1a1c23',
    foreground: '#00ff9f',
    primary: '#00b8ff',
    secondary: '#ff007f',
    accent: '#ffe600',
    border: '#ff007f',
    muted: '#718096',
    error: '#ff0055',
    success: '#00ff9f',
  },
};

export class TerminalStateManager {
  private static thinkingVisible = true;
  private static toolDetailsVisible = true;
  private static currentTheme: ThemeName = 'dark';

  private static undoStack: StateSnapshot[] = [];
  private static redoStack: StateSnapshot[] = [];

  public static clearSnapshots(): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  // Thinking Mode
  public static isThinkingVisible(): boolean {
    return this.thinkingVisible;
  }

  public static setThinkingVisible(visible: boolean): void {
    this.thinkingVisible = visible;
  }

  public static toggleThinkingVisible(): boolean {
    this.thinkingVisible = !this.thinkingVisible;
    return this.thinkingVisible;
  }

  // Tool Details
  public static isToolDetailsVisible(): boolean {
    return this.toolDetailsVisible;
  }

  public static setToolDetailsVisible(visible: boolean): void {
    this.toolDetailsVisible = visible;
  }

  public static toggleToolDetailsVisible(): boolean {
    this.toolDetailsVisible = !this.toolDetailsVisible;
    return this.toolDetailsVisible;
  }

  // Themes
  public static getCurrentTheme(): ThemeColors {
    if (THEMES[this.currentTheme]) {
      return THEMES[this.currentTheme];
    }
    const pluginTheme = ThemePluginRegistry.getTheme(this.currentTheme);
    if (pluginTheme) {
      return {
        name: pluginTheme.id as ThemeName,
        background: pluginTheme.colors.background || '#121212',
        foreground: pluginTheme.colors.foreground || '#FFFFFF',
        primary: pluginTheme.colors.primary || '#4A9EFF',
        secondary: pluginTheme.colors.secondary || '#8B7CF7',
        accent: pluginTheme.colors.accent || '#FF8C00',
        border: pluginTheme.colors.border || '#4A9EFF',
        muted: pluginTheme.colors.muted || '#555555',
        error: pluginTheme.colors.error || '#FF4D4D',
        success: pluginTheme.colors.success || '#4caf50',
      };
    }
    return THEMES.dark;
  }

  public static setTheme(theme: string): ThemeColors {
    if (THEMES[theme as ThemeName] || ThemePluginRegistry.getTheme(theme)) {
      this.currentTheme = theme as ThemeName;
    }
    return this.getCurrentTheme();
  }

  public static getAvailableThemes(): string[] {
    const builtIn = Object.keys(THEMES);
    const pluginThemes = ThemePluginRegistry.getAllThemes().map(t => t.id);
    return Array.from(new Set([...builtIn, ...pluginThemes]));
  }

  // Undo / Redo State
  public static async pushSnapshot(
    description: string,
    state: { messages: Message[]; activeSessionId: string | null; mode: 'CHAT' | 'PLAN' | 'BUILD' }
  ): Promise<void> {
    let stashHash: string | undefined;

    try {
      const git = simpleGit(getProjectRoot());
      const isRepo = await git.checkIsRepo();
      if (isRepo) {
        const stashResult = await git.stash(['push', '-m', `ARPCODE snapshot: ${description}`]);
        if (!stashResult.includes('No local changes to save')) {
          stashHash = 'stashed';
        }
      }
    } catch {
      // Git optional
    }

    const snapshot: StateSnapshot = {
      timestamp: Date.now(),
      messages: [...state.messages],
      activeSessionId: state.activeSessionId,
      mode: state.mode,
      gitStashHash: stashHash,
      description,
    };

    this.undoStack.push(snapshot);
    if (this.undoStack.length > 20) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  public static async undo(
    currentState: { messages: Message[]; activeSessionId: string | null; mode: 'CHAT' | 'PLAN' | 'BUILD' }
  ): Promise<{ restoredState: StateSnapshot | null; message: string }> {
    if (this.undoStack.length === 0) {
      return { restoredState: null, message: 'Nothing to undo.' };
    }

    const previous = this.undoStack.pop()!;

    // Save current to redo stack
    this.redoStack.push({
      timestamp: Date.now(),
      messages: [...currentState.messages],
      activeSessionId: currentState.activeSessionId,
      mode: currentState.mode,
      description: 'Pre-undo state',
    });

    if (previous.gitStashHash) {
      try {
        const git = simpleGit(getProjectRoot());
        await git.stash(['pop']);
      } catch {
        // Ignored
      }
    }

    return {
      restoredState: previous,
      message: `Undid action: ${previous.description}`,
    };
  }

  public static async redo(): Promise<{ restoredState: StateSnapshot | null; message: string }> {
    if (this.redoStack.length === 0) {
      return { restoredState: null, message: 'Nothing to redo.' };
    }

    const nextState = this.redoStack.pop()!;
    this.undoStack.push(nextState);

    return {
      restoredState: nextState,
      message: `Redid action: ${nextState.description}`,
    };
  }

  // Conversation Compacting
  public static compactMessages(messages: Message[]): { compacted: Message[]; removedCount: number } {
    if (messages.length <= 6) {
      return { compacted: messages, removedCount: 0 };
    }

    const recent = messages.slice(-4);
    const older = messages.slice(0, messages.length - 4);

    const userSummary = older
      .filter(m => m.role === 'user')
      .map(m => m.content.slice(0, 100))
      .join(' | ');

    const condensedSummaryMsg: Message = {
      id: `compact-${Date.now()}`,
      role: 'system',
      content: `[Condensed Conversation History (${older.length} messages summarized)] Context summary: User discussed: ${userSummary}`,
      timestamp: new Date(),
    };

    return {
      compacted: [condensedSummaryMsg, ...recent],
      removedCount: older.length - 1,
    };
  }
}
