# Model Context Protocol (MCP) Integration Specification

> **Version**: 1.0.0  
> **Status**: Active (Phase 6 Extensibility Platform)

---

## 1. Executive Summary

ARPCODE integrates the **Model Context Protocol (MCP)**, allowing local LLMs and terminal workflows to seamlessly interface with external data sources, databases, repositories, and documentation servers.

---

## 2. Security Pipeline Architecture

To prevent unauthorized access or accidental file deletion, MCP tools CANNOT bypass ARPCODE's security controls. All MCP tool invocations strictly pass through the 5-stage security pipeline:

$$\text{MCP Tool} \longrightarrow \text{ToolCallNormalizer} \longrightarrow \text{PermissionGate} \longrightarrow \text{RiskClassifier} \longrightarrow \text{SnapshotManager} \longrightarrow \text{Execution}$$

### Security Stage Responsibilities:
1. **ToolCallNormalizer**: Validates input arguments against the tool's JSON schema and sanitizes input arguments.
2. **PermissionGate**: Enforces path-traversal limits and requests interactive confirmation when required.
3. **RiskClassifier**: Categorizes action risk (`low`, `medium`, `high`, `critical`).
4. **SnapshotManager**: Automatically records a git stash / state snapshot before high-risk or state-mutating operations.
5. **Execution**: Safe execution via `MCPClient`.

---

## 3. Configuration

MCP servers are configured in `.arp/config.json` or `~/.arp/config.json`:

```json
{
  "mcpServers": [
    {
      "id": "filesystem",
      "name": "Local Filesystem Server",
      "transport": "stdio",
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/workspace"],
      "enabled": true
    },
    {
      "id": "github",
      "name": "GitHub Integration Server",
      "transport": "stdio",
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "ghp_xxx"
      },
      "enabled": true
    }
  ]
}
```
