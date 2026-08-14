# TROUBLESHOOTING Guide — ARPCODE

This guide provides solutions for common issues, operational errors, network degradation, and configuration recovery.

---

## 🔍 Common Issues & Solutions

### 1. Provider Authentication Failure (`AUTH_FAILED`)
- **Problem**: Message `API authentication failed. Please check your API key in configuration.`
- **Cause**: Invalid or expired API key configured for OpenRouter, Groq, Gemini, OpenAI, or Anthropic.
- **Solution**: Run `/connect` in TUI or update your key directly via `arp-code --api-key <key>`.

### 2. Rate Limiting (`RATE_LIMITED`)
- **Problem**: Provider returns HTTP 429 or rate limit warning.
- **Cause**: Exceeded request or token quota for the selected model tier.
- **Solution**: Switch to another model (`/models`), wait 60 seconds, or let ARPCODE automatically failover to a backup provider (e.g. Gemini / Ollama).

### 3. Local Ollama Connection Refused (`NETWORK_ERROR`)
- **Problem**: Unable to connect to `http://localhost:11434`.
- **Cause**: Ollama service is not running locally.
- **Solution**: Ensure Ollama is installed and run `ollama serve` in a terminal window before selecting the Ollama provider.

### 4. Path Traversal Blocked (`SECURITY_BLOCKED`)
- **Problem**: Tool execution error `Security Violation: Path traversal blocked`.
- **Cause**: A tool tried to access a path outside the active project root directory.
- **Solution**: Ensure your target files reside within the project directory.

### 5. Session File Corruption (`CORRUPTED`)
- **Problem**: `Session database file failed schema validation` or load failure on startup.
- **Cause**: Unexpected terminal process termination during disk write.
- **Solution**: ARPCODE automatically restores state from `~/.arp-code/sessions.json.bak`. If manual cleanup is needed, inspect `~/.arp-code/`.

### 6. Permission Denied on Tool Execution (`PERMISSION_DENIED`)
- **Problem**: Tool execution cancelled with `User declined or blocked tool execution`.
- **Cause**: You selected "No" on the interactive confirmation prompt for a destructive command or file write.
- **Solution**: Approve the tool execution prompt when prompted, or disable strict confirmations in configuration if safe (`confirmDestructive: false`).
