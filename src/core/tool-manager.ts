import { ToolCall } from './llm.js';
import { execa } from 'execa';
import { getProjectRoot } from './tool-registry.js';
import { sanitizeCommand } from '../utils/security.js';
import { getConfig } from '../utils/config.js';

export interface ShellExecutionResult {
  command: string;
  stdout: string;
  stderr: string;
  exitCode: number;
  durationMs: number;
  cwd: string;
  error?: string;
  isDestructive?: boolean;
}

export class ToolManager {
  private static DESTRUCTIVE_PATTERNS = [
    /\brm\s+-[rf]/i,
    /\bdel\s+/i,
    /\brdir\s+/i,
    /\bgit\s+reset\s+--hard/i,
    /\bgit\s+clean\s+-[fdx]/i,
    /\bformat\b/i,
    /\bdd\s+if=/i,
    /\bdrop\s+database\b/i,
  ];

  public static isDestructiveCommand(command: string): boolean {
    return this.DESTRUCTIVE_PATTERNS.some(pattern => pattern.test(command));
  }

  public static async executeShellCommand(
    command: string,
    options?: { cwd?: string; timeout?: number }
  ): Promise<ShellExecutionResult> {
    const cwd = options?.cwd || getProjectRoot();
    const timeout = options?.timeout || getConfig().commandTimeout || 30000;

    const isDestructive = this.isDestructiveCommand(command);
    const validation = sanitizeCommand(command);
    if (!validation.safe) {
      return {
        command,
        stdout: '',
        stderr: '',
        exitCode: 1,
        durationMs: 0,
        cwd,
        error: validation.reason || 'Command execution blocked by security policy.',
        isDestructive,
      };
    }

    const startTime = Date.now();
    try {
      const result = await execa(command, {
        shell: true,
        cwd,
        timeout,
        reject: false,
      });

      const durationMs = Date.now() - startTime;
      return {
        command,
        stdout: result.stdout || '',
        stderr: result.stderr || '',
        exitCode: result.exitCode ?? 0,
        durationMs,
        cwd,
        isDestructive,
      };
    } catch (err: unknown) {
      const durationMs = Date.now() - startTime;
      const message = err instanceof Error ? err.message : String(err);
      return {
        command,
        stdout: '',
        stderr: message,
        exitCode: 1,
        durationMs,
        cwd,
        error: message,
        isDestructive,
      };
    }
  }

  public static formatShellOutput(result: ShellExecutionResult): string {
    const status = result.exitCode === 0 ? '✓ Success' : `✗ Failed (Exit code: ${result.exitCode})`;
    const header = `! ${result.command} [${status} in ${result.durationMs}ms]`;
    const body = result.stdout ? result.stdout : result.stderr ? `Error Output:\n${result.stderr}` : 'No output.';
    return `${header}\n${body}`;
  }

  public static async parseToolCalls(text: string) {
    const { parseToolCalls } = await import('./tool-parser.js');
    return parseToolCalls(text);
  }

  public static async executeToolCalls(calls: ToolCall[], cwd?: string, confirmDestructive?: boolean) {
    const { executeToolCalls } = await import('./tool-parser.js');
    const root = cwd || getProjectRoot();
    const confirm = confirmDestructive ?? getConfig().confirmDestructive;
    return executeToolCalls(calls, root, confirm);
  }
}
