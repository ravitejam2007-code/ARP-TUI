import { CommandRegistry, type CommandContext, type CommandResult } from './command-registry.js';
import { initCommandRegistry } from './commands-init.js';
import { ToolManager } from './tool-manager.js';

export type { CommandContext, CommandResult };

export class CommandDispatcher {
  public static async dispatch(
    input: string,
    context: CommandContext
  ): Promise<CommandResult> {
    initCommandRegistry();

    const trimmed = input.trim();

    // Handle ! Shell execution
    if (trimmed.startsWith('!')) {
      const shellCmd = trimmed.slice(1).trim();
      if (!shellCmd) {
        return { handled: true, message: 'Usage: !<shell_command> (e.g. !npm test)' };
      }

      const isDestructive = ToolManager.isDestructiveCommand(shellCmd);
      if (isDestructive) {
        return {
          handled: true,
          message: `⚠ Destructive shell command detected: '!${shellCmd}'. Execution requires user confirmation.`,
        };
      }

      const res = await ToolManager.executeShellCommand(shellCmd);
      return {
        handled: true,
        message: ToolManager.formatShellOutput(res),
        actionTaken: 'SHELL_EXEC',
      };
    }

    if (!trimmed.startsWith('/')) {
      return { handled: false };
    }

    const parts = trimmed.split(/\s+/);
    const commandName = parts[0].toLowerCase();
    const args = parts.slice(1);

    const cmdDef = CommandRegistry.findCommand(commandName);
    if (!cmdDef) {
      return {
        handled: true,
        message: `Unknown command '${commandName}'. Type /help for available commands or press Ctrl+P for palette.`,
      };
    }

    try {
      return await cmdDef.handler(args, context);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        handled: true,
        message: `Error executing command ${cmdDef.name}: ${msg}`,
      };
    }
  }
}
