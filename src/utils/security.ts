import { resolve, relative, isAbsolute } from 'path';

const DANGEROUS_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\b(rm|del|rd|rmdir)\s+-[rRfF]*\s+[/\\\\]/i, reason: 'Recursive root directory deletion is blocked' },
  { pattern: /\brm\s+-[rRfF]+\s+(\/|\\|\*|\.\.)/i, reason: 'Recursive directory wildcard or path traversal deletion is blocked' },
  { pattern: /\bdel\s+.*[/\\][sS][/\\][qQ]\s+([a-zA-Z]:\\|\*)/i, reason: 'Recursive root directory deletion is blocked' },
  { pattern: /\bRemove-Item\b.*-Recurse\s+.*[/\\]/i, reason: 'PowerShell recursive directory deletion is blocked' },
  { pattern: /\b(mkfs|dd|fdisk|parted|format)\b/i, reason: 'Disk formatting and raw block device writes are blocked' },
  { pattern: /:\(\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;/i, reason: 'Fork bombs are blocked' },
  { pattern: /\b(shutdown|reboot|init\s+0|poweroff)\b/i, reason: 'System shutdown/reboot commands are blocked' },
  { pattern: />\s*[/\\\\](boot|etc|windows|system32)/i, reason: 'Overwriting critical system directories is blocked' },
];

/**
  Checks that an input file path remains safely within the given root directory.
  Prevents path traversal attempts (e.g. `../../etc/passwd`).
 */
export function safePath(inputPath: string, rootDir: string = process.cwd()): string {
  const absoluteRoot = resolve(rootDir);
  const resolved = resolve(absoluteRoot, inputPath);
  const rel = relative(absoluteRoot, resolved);

  if (rel.startsWith('..') || isAbsolute(rel)) {
    throw new Error(`Security Violation: Path traversal blocked for path '${inputPath}'`);
  }

  return resolved;
}

/**
  Tokenizes a shell command into string argument tokens.
 */
export function tokenizeCommand(command: string): string[] {
  const matches = command.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g);
  return matches ? matches.map(m => m.replace(/^['"]|['"]$/g, '')) : [];
}

/**
  Validates a shell command for dangerous execution patterns, injection risks, or path traversal.
 */
export function sanitizeCommand(command: string): { safe: boolean; reason?: string } {
  const trimmed = command.trim();
  if (!trimmed) {
    return { safe: false, reason: 'Command line is empty' };
  }

  const tokens = tokenizeCommand(trimmed);
  if (tokens.length > 0) {
    const firstToken = tokens[0].toLowerCase();
    if (['format', 'mkfs', 'fdisk', 'parted', 'poweroff', 'shutdown', 'reboot'].includes(firstToken)) {
      return { safe: false, reason: `Security Violation: Prohibited executable command '${firstToken}'` };
    }
  }

  for (const item of DANGEROUS_PATTERNS) {
    if (item.pattern.test(trimmed)) {
      return { safe: false, reason: `Security Violation: ${item.reason}` };
    }
  }

  return { safe: true };
}
