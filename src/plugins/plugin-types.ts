import { LLMProvider } from '../core/llm.js';
import { CommandDefinition } from '../core/command-registry.js';
import { ToolResult } from '../core/tools.js';

export type PluginPermission =
  | 'tools:register'
  | 'commands:register'
  | 'providers:register'
  | 'themes:register'
  | 'network:outbound'
  | 'filesystem:read'
  | 'filesystem:write';

export interface PluginMetadata {
  id: string;
  name: string;
  version: string;
  description?: string;
  author?: string;
  permissions?: PluginPermission[];
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  isDestructive?: boolean;
  execute(args: Record<string, unknown>): Promise<ToolResult | string>;
}

export interface ProviderDefinition {
  id: string;
  name: string;
  createProvider: (config: Record<string, unknown>) => LLMProvider;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  colors: Record<string, string>;
}

export interface ARPPlugin {
  metadata: PluginMetadata;

  onInit?(): Promise<void> | void;
  onShutdown?(): Promise<void> | void;

  registerTools?(): ToolDefinition[] | Promise<ToolDefinition[]>;
  registerCommands?(): CommandDefinition[] | Promise<CommandDefinition[]>;
  registerProviders?(): ProviderDefinition[] | Promise<ProviderDefinition[]>;
  registerThemes?(): ThemeDefinition[] | Promise<ThemeDefinition[]>;
}

export interface PluginState {
  plugin: ARPPlugin;
  status: 'loaded' | 'enabled' | 'disabled' | 'error';
  error?: string;
  loadedAt: Date;
}

export interface MCPServerConfig {
  id: string;
  name: string;
  transport: 'stdio' | 'http' | 'websocket';
  command?: string;
  args?: string[];
  url?: string;
  env?: Record<string, string>;
  enabled: boolean;
}

export interface MCPToolSchema {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  serverId: string;
}

export interface MCPContentItem {
  type: 'text' | 'image' | 'resource';
  text?: string;
  data?: string;
}

export interface MCPCallResult {
  content: MCPContentItem[];
  isError?: boolean;
}
