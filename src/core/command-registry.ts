import { Message } from './llm.js';

export interface CommandContext {
  activeSessionId: string | null;
  messages: Message[];
  setActiveSessionId: (id: string | null) => void;
  setMessages: (messages: Message[] | ((prev: Message[]) => Message[])) => void;
  resetRuntimeState: () => void;
  openModelPicker: () => Promise<void>;
  openAgentPalette: () => void;
  setMode: (mode: 'CHAT' | 'PLAN' | 'BUILD') => void;
  exitApp?: () => void;
  store?: Record<string, unknown>;
}

export interface CommandResult {
  handled: boolean;
  message?: string;
  actionTaken?: string;
  exitApp?: boolean;
}

export type CommandCategory =
  | 'general'
  | 'session'
  | 'model'
  | 'provider'
  | 'editor'
  | 'terminal'
  | 'git'
  | 'developer';

export interface CommandDefinition {
  name: string;
  aliases: string[];
  description: string;
  category: CommandCategory;
  usage?: string;
  riskLevel?: 'safe' | 'confirm' | 'dangerous';
  permissions?: 'none' | 'confirm' | 'admin';
  keyboardShortcut?: string;
  autocompleteMetadata?: {
    hint?: string;
    options?: string[];
  };
  helpText?: string;
  examples?: string[];
  handler: (args: string[], context: CommandContext) => Promise<CommandResult> | CommandResult;
}

export class CommandRegistry {
  private static commands: Map<string, CommandDefinition> = new Map();
  private static aliasMap: Map<string, string> = new Map();

  public static register(command: CommandDefinition): void {
    const canonicalName = command.name.toLowerCase();
    this.commands.set(canonicalName, command);

    for (const alias of command.aliases) {
      this.aliasMap.set(alias.toLowerCase(), canonicalName);
    }
  }

  public static unregister(nameOrAlias: string): boolean {
    const name = nameOrAlias.toLowerCase();
    const canonical = this.aliasMap.get(name) || name;
    const cmd = this.commands.get(canonical);
    if (!cmd) return false;

    for (const alias of cmd.aliases) {
      this.aliasMap.delete(alias.toLowerCase());
    }
    return this.commands.delete(canonical);
  }

  public static findCommand(nameOrAlias: string): CommandDefinition | undefined {
    const input = nameOrAlias.toLowerCase();
    const canonical = this.aliasMap.get(input) || input;
    return this.commands.get(canonical);
  }

  public static getAllCommands(): CommandDefinition[] {
    return Array.from(this.commands.values());
  }

  public static getCommandsByCategory(category: CommandCategory): CommandDefinition[] {
    return this.getAllCommands().filter(cmd => cmd.category === category);
  }

  public static searchCommands(query: string): CommandDefinition[] {
    const q = query.toLowerCase().trim();
    if (!q) return this.getAllCommands();

    return this.getAllCommands().filter(cmd => {
      const matchName = cmd.name.toLowerCase().includes(q);
      const matchDesc = cmd.description.toLowerCase().includes(q);
      const matchAlias = cmd.aliases.some(a => a.toLowerCase().includes(q));
      const matchCat = cmd.category.toLowerCase().includes(q);
      return matchName || matchDesc || matchAlias || matchCat;
    });
  }

  public static clear(): void {
    this.commands.clear();
    this.aliasMap.clear();
  }
}
