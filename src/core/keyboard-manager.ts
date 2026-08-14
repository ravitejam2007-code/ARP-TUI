import { ConfigManager } from './config-manager.js';

export interface KeyCombination {
  leaderKey: string;
  subKey: string;
  action: string;
}

export class KeyboardManager {
  private static activeLeader = false;
  private static leaderTimer: NodeJS.Timeout | null = null;

  public static handleInput(
    input: string,
    key: { ctrl?: boolean; meta?: boolean; shift?: boolean; name?: string },
    actions: Record<string, () => void>
  ): boolean {
    const config = ConfigManager.getTuiConfigSync();
    const leaderKey = config.leaderKey || 'Ctrl+X';
    const timeout = config.leaderTimeout || 1000;

    // Check Ctrl+P command palette shortcut
    if (key.ctrl && input.toLowerCase() === 'p') {
      if (actions.commandPalette) actions.commandPalette();
      return true;
    }

    // Check if leader key pressed (Ctrl+x)
    if (key.ctrl && input.toLowerCase() === 'x') {
      this.activeLeader = true;
      if (this.leaderTimer) clearTimeout(this.leaderTimer);

      this.leaderTimer = setTimeout(() => {
        this.activeLeader = false;
      }, timeout);

      return true;
    }

    if (this.activeLeader && input) {
      this.activeLeader = false;
      if (this.leaderTimer) clearTimeout(this.leaderTimer);

      const subKey = input.toUpperCase();
      const chord = `${leaderKey} ${subKey}`;
      const mappedAction = config.keybindings[chord];

      if (mappedAction && actions[mappedAction]) {
        actions[mappedAction]();
        return true;
      }
    }

    return false;
  }
}
