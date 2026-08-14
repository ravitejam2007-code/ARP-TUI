import { ToolCall } from './llm.js';
import { ToolExecutionResult } from './tools.js';
import { classifyToolRisk, requestConfirmation } from './confirmation.js';

const BRACKET_TOOL_REGEX = /\[(\w+)\]\s*(\{[\s\S]*?\})/g;
const JSON_BLOCK_REGEX = /```json\s*(\{\s*"tool"[\s\S]*?\})\s*```/g;

export interface RawToolResponse {
  text?: string;
  nativeToolCalls?: Array<{
    id?: string;
    name: string;
    arguments: Record<string, unknown> | string;
  }>;
}

export function normalizeToolCalls(response: RawToolResponse | string): ToolCall[] {
  const calls: ToolCall[] = [];

  if (typeof response !== 'string' && response.nativeToolCalls && response.nativeToolCalls.length > 0) {
    for (const [index, call] of response.nativeToolCalls.entries()) {
      try {
        const parsedArgs = typeof call.arguments === 'string' ? JSON.parse(call.arguments) : call.arguments;
        calls.push({
          id: call.id || `call_native_${Date.now()}_${index}`,
          name: call.name,
          arguments: parsedArgs || {},
          status: 'pending',
        });
      } catch {
        // Skip invalid arguments
      }
    }
    return calls;
  }

  const rawText = typeof response === 'string' ? response : response.text || '';
  if (!rawText) return calls;

  let match: RegExpExecArray | null;

  // Bracket syntax: [write_file] {"path": "foo.txt", "content": "hello"}
  while ((match = BRACKET_TOOL_REGEX.exec(rawText)) !== null) {
    const [, name, argsStr] = match;
    try {
      const args = JSON.parse(argsStr);
      calls.push({
        id: `call_text_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        name,
        arguments: args,
        status: 'pending',
      });
    } catch {
      // Skip invalid JSON
    }
  }

  // Fallback JSON block syntax: ```json {"tool": "write_file", "arguments": {...}} ```
  if (calls.length === 0) {
    while ((match = JSON_BLOCK_REGEX.exec(rawText)) !== null) {
      try {
        const parsed = JSON.parse(match[1]);
        if (parsed.tool && typeof parsed.tool === 'string') {
          calls.push({
            id: `call_json_${Date.now()}_${Math.random().toString(36).slice(2)}`,
            name: parsed.tool,
            arguments: parsed.arguments || {},
            status: 'pending',
          });
        }
      } catch {
        // Skip invalid JSON
      }
    }
  }

  return calls;
}

export function parseToolCalls(text: string): ToolCall[] {
  return normalizeToolCalls(text);
}

export async function executeToolCalls(
  calls: ToolCall[],
  cwd: string,
  confirmDestructive: boolean
): Promise<ToolExecutionResult[]> {
  const { TOOL_REGISTRY } = await import('./tool-registry.js');
  const results: ToolExecutionResult[] = [];

  for (const call of calls) {
    const tool = TOOL_REGISTRY[call.name];
    if (!tool) {
      results.push({
        tool: call.name,
        success: false,
        error: `Unknown tool '${call.name}'`,
        toolCallId: call.id,
      });
      continue;
    }

    const risk = classifyToolRisk(call.name, call.arguments);
    const actionDesc = `${call.name} ${JSON.stringify(call.arguments)}`;
    const allowed = await requestConfirmation(actionDesc, tool.isDestructive, confirmDestructive, risk);

    if (!allowed) {
      results.push({
        tool: call.name,
        success: false,
        error: `Permission Denied: User declined or blocked tool execution for '${call.name}' (Risk: ${risk})`,
        toolCallId: call.id,
      });
      continue;
    }

    try {
      const startTime = Date.now();
      const result = await tool.execute(call.arguments);
      results.push({
        tool: call.name,
        success: result.success,
        data: result.output,
        error: result.error,
        durationMs: result.durationMs || Date.now() - startTime,
        toolCallId: result.toolCallId || call.id,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      results.push({
        tool: call.name,
        success: false,
        error: message,
        toolCallId: call.id,
      });
    }
  }

  return results;
}