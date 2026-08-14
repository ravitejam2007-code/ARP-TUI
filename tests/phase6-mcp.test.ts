import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { MCPClient } from '../src/plugins/mcp-client.js';
import { MCPNormalizer } from '../src/plugins/mcp-normalizer.js';
import { TerminalStateManager } from '../src/core/terminal-state.js';

describe('Phase 6 — MCP System Unit & Security Tests', () => {
  beforeEach(() => {
    MCPClient.clearAll();
    TerminalStateManager.clearSnapshots();
  });

  afterEach(() => {
    MCPClient.clearAll();
    TerminalStateManager.clearSnapshots();
  });

  it('registers MCP server and discovers tool schemas', () => {
    MCPClient.registerServer({
      id: 'fs-server',
      name: 'Filesystem MCP Server',
      transport: 'stdio',
      command: 'npx',
      args: ['@mcp/server-filesystem'],
      enabled: true,
    });

    MCPClient.registerTools('fs-server', [
      {
        name: 'read_text',
        description: 'Read text file content',
        inputSchema: { type: 'object', properties: { path: { type: 'string' } } },
      },
      {
        name: 'delete_file',
        description: 'Delete target file',
        inputSchema: { type: 'object', properties: { path: { type: 'string' } } },
      },
    ]);

    const tools = MCPClient.getTools();
    expect(tools.length).toBe(2);
    expect(tools.some(t => t.name === 'read_text')).toBe(true);
  });

  it('classifies risk levels for MCP tools accurately', () => {
    expect(MCPNormalizer.classifyRisk('read_file')).toBe('low');
    expect(MCPNormalizer.classifyRisk('list_directory')).toBe('low');
    expect(MCPNormalizer.classifyRisk('write_file')).toBe('high');
    expect(MCPNormalizer.classifyRisk('update_record')).toBe('high');
    expect(MCPNormalizer.classifyRisk('delete_database')).toBe('critical');
    expect(MCPNormalizer.classifyRisk('exec_command')).toBe('critical');
  });

  it('normalizes MCP tool schemas into ARPCODE ToolDefinitions with security pipeline', async () => {
    MCPClient.registerServer({
      id: 'db-server',
      name: 'Database MCP Server',
      transport: 'http',
      url: 'http://localhost:8080',
      enabled: true,
    });

    MCPClient.registerTools('db-server', [
      {
        name: 'delete_table',
        description: 'Drop or delete database table',
        inputSchema: { type: 'object', properties: { table: { type: 'string' } } },
      },
    ]);

    const normalizedTools = MCPNormalizer.normalizeAllTools();
    expect(normalizedTools.length).toBe(1);

    const tool = normalizedTools[0];
    expect(tool.name).toBe('mcp_db-server_delete_table');
    expect(tool.description).toContain('[MCP: db-server]');

    // Execute critical risk tool to verify security pipeline triggers terminal snapshot
    const output = await tool.execute({ table: 'users' });
    expect(output).toContain('[MCP Execution: Database MCP Server -> delete_table]');
  });
});
