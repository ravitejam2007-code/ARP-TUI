import { z } from 'zod';

export interface Tool {
  name: string;
  description: string;
  parameters: z.ZodSchema;
  execute(args: unknown): Promise<ToolResult>;
  isDestructive: boolean;
}

export interface ToolResult {
  toolCallId?: string;
  toolName?: string;
  success: boolean;
  output: string;
  error?: string;
  filesModified?: string[];
  durationMs?: number;
}

export interface ToolExecutionResult {
  toolCallId?: string;
  tool: string;
  success: boolean;
  data?: string;
  error?: string;
  durationMs?: number;
}

export const ToolResultSchema = z.object({
  toolCallId: z.string().optional(),
  toolName: z.string().optional(),
  success: z.boolean(),
  output: z.string(),
  error: z.string().optional(),
  filesModified: z.array(z.string()).optional(),
  durationMs: z.number().optional(),
});

export const ReadFileArgs = z.object({
  path: z.string(),
  offset: z.number().optional(),
  limit: z.number().optional(),
});

export const WriteFileArgs = z.object({
  path: z.string(),
  content: z.string(),
});

export const EditFileArgs = z.object({
  path: z.string(),
  oldString: z.string(),
  newString: z.string(),
});

export const SearchFilesArgs = z.object({
  pattern: z.string(),
  path: z.string().optional(),
});

export const ListDirArgs = z.object({
  path: z.string(),
});

export const RunCommandArgs = z.object({
  command: z.string(),
  cwd: z.string().optional(),
});