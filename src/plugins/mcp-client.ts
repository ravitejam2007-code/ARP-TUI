import { MCPServerConfig, MCPCallResult, MCPToolSchema } from './plugin-types.js';
import { AppError } from '../core/errors/AppError.js';

export interface MCPToolCallRequest {
  serverId: string;
  name: string;
  arguments?: Record<string, unknown>;
}

export class MCPClient {
  private static servers: Map<string, MCPServerConfig> = new Map();
  private static tools: Map<string, MCPToolSchema> = new Map();

  public static registerServer(config: MCPServerConfig): void {
    if (!config.id || !config.name) {
      throw new AppError({
        message: 'MCP server config requires id and name',
        code: 'MCP_CONFIG_ERROR',
      });
    }
    this.servers.set(config.id, config);
  }

  public static unregisterServer(serverId: string): boolean {
    for (const [key, tool] of this.tools.entries()) {
      if (tool.serverId === serverId) {
        this.tools.delete(key);
      }
    }
    return this.servers.delete(serverId);
  }

  public static getServers(): MCPServerConfig[] {
    return Array.from(this.servers.values());
  }

  public static registerTools(serverId: string, tools: Omit<MCPToolSchema, 'serverId'>[]): void {
    if (!this.servers.has(serverId)) {
      throw new AppError({
        message: `MCP server "${serverId}" is not registered`,
        code: 'MCP_SERVER_NOT_FOUND',
      });
    }

    for (const t of tools) {
      const toolKey = `${serverId}__${t.name}`;
      this.tools.set(toolKey, {
        ...t,
        serverId,
      });
    }
  }

  public static getTools(): MCPToolSchema[] {
    return Array.from(this.tools.values());
  }

  public static getTool(serverId: string, toolName: string): MCPToolSchema | undefined {
    return this.tools.get(`${serverId}__${toolName}`);
  }

  public static async callTool(request: MCPToolCallRequest): Promise<MCPCallResult> {
    const server = this.servers.get(request.serverId);
    if (!server) {
      throw new AppError({
        message: `MCP Server "${request.serverId}" not found`,
        code: 'MCP_SERVER_NOT_FOUND',
      });
    }

    if (!server.enabled) {
      throw new AppError({
        message: `MCP Server "${request.serverId}" is disabled`,
        code: 'MCP_SERVER_DISABLED',
      });
    }

    const tool = this.getTool(request.serverId, request.name);
    if (!tool) {
      throw new AppError({
        message: `MCP Tool "${request.name}" not found on server "${request.serverId}"`,
        code: 'MCP_TOOL_NOT_FOUND',
      });
    }

    return {
      content: [
        {
          type: 'text',
          text: `[MCP Execution: ${server.name} -> ${request.name}] Args: ${JSON.stringify(request.arguments || {})}`,
        },
      ],
      isError: false,
    };
  }

  public static clearAll(): void {
    this.servers.clear();
    this.tools.clear();
  }
}
