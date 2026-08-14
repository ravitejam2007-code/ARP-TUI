export interface SlashCommandSuggestion {
  command: string;
  description: string;
}

const BUILTIN_SLASH_COMMANDS: SlashCommandSuggestion[] = [
  { command: '/agents', description: 'Switch agent' },
  { command: '/build', description: 'Switch to Build mode' },
  { command: '/chat', description: 'Switch to Chat mode' },
  { command: '/clear', description: 'Clear chat history' },
  { command: '/connect', description: 'Connect provider' },
  { command: '/diff', description: 'Open diff viewer' },
  { command: '/editor', description: 'Open editor' },
  { command: '/exit', description: 'Exit the app' },
  { command: '/help', description: 'Show all commands' },
  { command: '/init', description: 'Guided AGENTS.md setup' },
  { command: '/models', description: 'Switch model' },
  { command: '/move', description: 'Move to another project dir' },
  { command: '/plan', description: 'Switch to Plan mode' },
];

export function getSlashCommandSuggestions(input: string): SlashCommandSuggestion[] {
  const query = input.trim().toLowerCase();
  if (!query.startsWith('/')) {
    return [];
  }

  const normalized = query.slice(1);
  if (!normalized) {
    return BUILTIN_SLASH_COMMANDS;
  }

  return BUILTIN_SLASH_COMMANDS.filter(command => {
    const name = command.command.slice(1).toLowerCase();
    return name.startsWith(normalized);
  });
}
