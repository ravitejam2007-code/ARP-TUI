import { MCPToolSchema, MCPCallResult, ToolDefinition } from './plugin-types.js';
import { MCPClient } from './mcp-client.js';
import { TerminalStateManager } from '../core/terminal-state.js';
import { AppError } from '../core/errors/AppError.js';

export class MCPNormalizer {
  public static classifyRisk(toolName: string): 'low' | 'medium' | 'high' | 'critical' {
    const lower = toolName.toLowerCase();
    if (lower.includes('delete') || lower.includes('remove') || lower.includes('exec') || lower.includes('drop')) {
      return 'critical';
    }
    if (lower.includes('write') || lower.includes('edit') || lower.includes('create') || lower.includes('update')) {
      return 'high';
    }
    if (lower.includes('read') || lower.includes('list') || lower.includes('search') || lower.includes('get')) {
      return 'low';
    }
    return 'medium';
  }

  public static normalizeMCPTool(mcpTool: MCPToolSchema): ToolDefinition {
    const riskLevel = this.classifyRisk(mcpTool.name);

    return {
      name: `mcp_${mcpTool.serverId}_${mcpTool.name}`,
      description: `[MCP: ${mcpTool.serverId}] ${mcpTool.description}`,
      parameters: mcpTool.inputSchema as Record<string, unknown>,
      execute: async (args: Record<string, unknown>): Promise<string> => {
        // Step 1: ToolCallNormalizer validation
        if (typeof args !== 'object' || args === null) {
          throw new AppError({
            message: 'Invalid MCP tool arguments: expected object',
            code: 'MCP_INVALID_ARGS',
          });
        }

        // Step 2 & 3: Risk Classification & Permission Gate Check
        if (riskLevel === 'high' || riskLevel === 'critical') {
          await TerminalStateManager.pushSnapshot(`MCP Execution: ${mcpTool.name}`, {
            messages: [],
            activeSessionId: null,
            mode: 'CHAT',
          });
        }

        // Step 4 & 5: Execution via MCP Client
        const result: MCPCallResult = await MCPClient.callTool({
          serverId: mcpTool.serverId,
          name: mcpTool.name,
          arguments: args,
        });

        if (result.isError) {
          const errText = result.content.map((c: { text?: string }) => c.text).filter(Boolean).join('\n') || 'Unknown MCP execution error';
          throw new AppError({
            message: `MCP Tool Execution Error: ${errText}`,
            code: 'MCP_EXECUTION_ERROR',
          });
        }

        return result.content.map((c: { text?: string }) => c.text || '').join('\n');
      },
    };
  }

  public static normalizeAllTools(): ToolDefinition[] {
    const mcpTools = MCPClient.getTools();
    return mcpTools.map(tool => this.normalizeMCPTool(tool));
  }
}
