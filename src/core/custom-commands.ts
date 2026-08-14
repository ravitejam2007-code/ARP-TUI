import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { execa } from 'execa';

export interface CustomCommandDefinition {
  name: string;
  description: string;
  template: string;
  agent?: string;
  model?: string;
  subtask?: boolean;
}

interface ParsedFrontmatter {
  data: Record<string, string>;
  body: string;
}

function parseFrontmatter(text: string): ParsedFrontmatter {
  const normalized = text.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n') && !normalized.startsWith('---\r\n')) {
    return { data: {}, body: normalized.trim() };
  }

  const parts = normalized.split('\n---\n');
  if (parts.length < 2) {
    const alt = normalized.split('\r\n---\r\n');
    if (alt.length < 2) {
      return { data: {}, body: normalized.trim() };
    }
    const [rawFrontmatter, ...rest] = alt;
    return {
      data: parseFrontmatterFields(rawFrontmatter.replace(/^---\r\n?/, '')),
      body: rest.join('\r\n---\r\n').trim(),
    };
  }

  const [rawFrontmatter, ...rest] = parts;
  return {
    data: parseFrontmatterFields(rawFrontmatter.replace(/^---\n?/, '')),
    body: rest.join('\n---\n').trim(),
  };
}

function parseFrontmatterFields(raw: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes(':')) continue;
    const separatorIndex = trimmed.indexOf(':');
    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key) fields[key] = value;
  }
  return fields;
}

async function readMarkdownFile(filePath: string): Promise<CustomCommandDefinition | null> {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    const { data, body } = parseFrontmatter(content);
    const name = path.basename(filePath).replace(/\.md$/, '');
    if (!body.trim()) return null;
    return {
      name,
      description: data.description || `Custom command: ${name}`,
      template: body,
      agent: data.agent,
      model: data.model,
      subtask: data.subtask === 'true' || data.subtask === '1',
    };
  } catch {
    return null;
  }
}

async function loadFromDir(dirPath: string): Promise<CustomCommandDefinition[]> {
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const files = entries
      .filter(entry => entry.isFile() && entry.name.endsWith('.md'))
      .map(entry => path.join(dirPath, entry.name));

    const definitions = await Promise.all(files.map(readMarkdownFile));
    return definitions.filter((value): value is CustomCommandDefinition => Boolean(value));
  } catch {
    return [];
  }
}

export async function loadCustomCommands(rootDir?: string): Promise<CustomCommandDefinition[]> {
  const dirs = [
    path.join(rootDir || process.cwd(), '.opencode', 'commands'),
    path.join(os.homedir(), '.config', 'opencode', 'commands'),
  ];

  const results = await Promise.all(dirs.map(loadFromDir));
  const merged = results.flat();

  const seen = new Map<string, CustomCommandDefinition>();
  for (const item of merged) {
    seen.set(item.name, item);
  }

  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}

import { safePath, sanitizeCommand } from '../utils/security.js';

async function readTextFileIfPossible(filePath: string, rootDir: string): Promise<string> {
  try {
    const safe = safePath(filePath, rootDir);
    const content = await fs.readFile(safe, 'utf-8');
    return content;
  } catch {
    return '[Access Denied: Path traversal or unreadable file]';
  }
}

async function resolveShellOutput(input: string, rootDir: string): Promise<string> {
  const shellPattern = /!`([^`]+)`/g;
  let output = input;
  const matches = Array.from(input.matchAll(shellPattern));

  for (const match of matches) {
    const command = match[1];
    const validation = sanitizeCommand(command);
    if (!validation.safe) {
      output = output.replace(
        match[0],
        `[Security Violation: Command blocked - ${validation.reason || 'unauthorized pattern'}]`
      );
      continue;
    }

    try {
      const safeCwd = safePath('.', rootDir);
      const result = await execa(command, { cwd: safeCwd, shell: true });
      output = output.replace(match[0], result.stdout.trim());
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      output = output.replace(match[0], `[Command Failed: ${errorMsg}]`);
    }
  }

  return output;
}

export async function resolveCustomCommandPrompt(
  command: CustomCommandDefinition,
  args: string[],
  rootDir: string,
): Promise<string> {
  let template = command.template;

  template = template.replace(/\$ARGUMENTS/g, args.join(' '));
  template = template.replace(/\$1/g, args[0] || '');
  template = template.replace(/\$2/g, args[1] || '');
  template = template.replace(/\$3/g, args[2] || '');
  template = template.replace(/\$4/g, args[3] || '');
  template = template.replace(/\$5/g, args[4] || '');

  const fileRefRegex = /@([^\s`]+)/g;
  const fileRefs = Array.from(template.matchAll(fileRefRegex));
  for (const match of fileRefs) {
    const filePath = match[1];
    const content = await readTextFileIfPossible(filePath, rootDir);
    if (content) {
      template = template.replace(match[0], `\n\nFile: ${filePath}\n${content}`);
    }
  }

  template = await resolveShellOutput(template, rootDir);
  return template.trim();
}
