import { Tool, ReadFileArgs, WriteFileArgs, EditFileArgs, SearchFilesArgs, ListDirArgs, RunCommandArgs } from './tools.js';
import { readFile, writeFile, readdir } from 'fs/promises';
import { existsSync } from 'fs';
import { globby } from 'globby';
import { execa } from 'execa';
import { safePath, sanitizeCommand } from '../utils/security.js';
import { getConfig } from '../utils/config.js';
import { getProjectRoot, setProjectRoot } from './project-root.js';

export { getProjectRoot, setProjectRoot };

export const readFileTool: Tool = {
  name: 'read_file',
  description: 'Read a file from the project',
  parameters: ReadFileArgs,
  isDestructive: false,
  async execute(args) {
    const start = Date.now();
    const { path, offset = 0, limit = 50000 } = ReadFileArgs.parse(args);
    const safe = safePath(path, getProjectRoot());
    const content = await readFile(safe, 'utf-8');
    const lines = content.split('\n').slice(offset, offset + limit);
    return { success: true, output: lines.join('\n'), durationMs: Date.now() - start };
  },
};

export const writeFileTool: Tool = {
  name: 'write_file',
  description: 'Create or overwrite a file',
  parameters: WriteFileArgs,
  isDestructive: true,
  async execute(args) {
    const start = Date.now();
    const { path, content } = WriteFileArgs.parse(args);
    const safe = safePath(path, getProjectRoot());
    await writeFile(safe, content, 'utf-8');

    if (!existsSync(safe)) {
      return {
        success: false,
        output: '',
        error: `Verification failed: file '${path}' was not verified on disk after write.`,
        durationMs: Date.now() - start,
      };
    }

    return {
      success: true,
      output: `Created/updated ${path}`,
      filesModified: [path],
      durationMs: Date.now() - start,
    };
  },
};

export const editFileTool: Tool = {
  name: 'edit_file',
  description: 'Edit a file by replacing a string',
  parameters: EditFileArgs,
  isDestructive: true,
  async execute(args) {
    const start = Date.now();
    const { path, oldString, newString } = EditFileArgs.parse(args);
    const safe = safePath(path, getProjectRoot());
    const content = await readFile(safe, 'utf-8');
    if (!content.includes(oldString)) {
      return { success: false, output: '', error: 'String not found in file', durationMs: Date.now() - start };
    }
    const updated = content.replace(oldString, newString);
    await writeFile(safe, updated, 'utf-8');

    const verified = await readFile(safe, 'utf-8');
    if (!verified.includes(newString)) {
      return {
        success: false,
        output: '',
        error: `Verification failed: replaced content was not found on disk after write.`,
        durationMs: Date.now() - start,
      };
    }

    return {
      success: true,
      output: `Edited ${path}`,
      filesModified: [path],
      durationMs: Date.now() - start,
    };
  },
};

export const searchFilesTool: Tool = {
  name: 'search_files',
  description: 'Search files by pattern',
  parameters: SearchFilesArgs,
  isDestructive: false,
  async execute(args) {
    const start = Date.now();
    const { pattern, path = '.' } = SearchFilesArgs.parse(args);
    const safe = safePath(path, getProjectRoot());
    const files = await globby(pattern, { cwd: safe, absolute: true, gitignore: true });
    return { success: true, output: files.join('\n') || 'No matches', durationMs: Date.now() - start };
  },
};

export const listDirTool: Tool = {
  name: 'list_dir',
  description: 'List directory contents',
  parameters: ListDirArgs,
  isDestructive: false,
  async execute(args) {
    const start = Date.now();
    const { path } = ListDirArgs.parse(args);
    const safe = safePath(path, getProjectRoot());
    const entries = await readdir(safe, { withFileTypes: true });
    const output = entries.map(e => `${e.isDirectory() ? '📁' : '📄'} ${e.name}`).join('\n');
    return { success: true, output: output || 'Empty directory', durationMs: Date.now() - start };
  },
};

export const runCommandTool: Tool = {
  name: 'run_command',
  description: 'Execute a safe shell command within project directory',
  parameters: RunCommandArgs,
  isDestructive: true,
  async execute(args) {
    const start = Date.now();
    const { command, cwd = getProjectRoot() } = RunCommandArgs.parse(args);

    const safeCwd = safePath(cwd, getProjectRoot());
    const validation = sanitizeCommand(command);
    if (!validation.safe) {
      return {
        success: false,
        output: '',
        error: validation.reason || 'Command execution blocked by security policy.',
        durationMs: Date.now() - start,
      };
    }

    try {
      const timeout = getConfig().commandTimeout || 30000;
      const result = await execa(command, { shell: true, cwd: safeCwd, timeout });
      return { success: true, output: result.stdout, durationMs: Date.now() - start };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      return { success: false, output: '', error: message, durationMs: Date.now() - start };
    }
  },
};

export const TOOL_REGISTRY: Record<string, Tool> = {
  read_file: readFileTool,
  write_file: writeFileTool,
  edit_file: editFileTool,
  search_files: searchFilesTool,
  list_dir: listDirTool,
  run_command: runCommandTool,
};

export function registerTool(tool: Tool): void {
  TOOL_REGISTRY[tool.name] = tool;
}

export function getTool(name: string): Tool | undefined {
  return TOOL_REGISTRY[name];
}

export const TOOL_DEFINITIONS = Object.values(TOOL_REGISTRY).map(t => ({
  name: t.name,
  description: t.description,
  parameters: t.parameters,
}));