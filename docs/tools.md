# Tools Documentation — ARPCODE

ARPCODE equips LLM agents with 6 schema-validated core tools to inspect, modify, search, and build code inside your local workspace.

---

## 🛠️ Built-in Tools

### 1. `read_file`
- **Description**: Reads content from a file within the project directory.
- **Parameters**: `path` (string), `offset` (optional number), `limit` (optional number).
- **Risk Level**: Low (non-destructive).

### 2. `write_file`
- **Description**: Creates a new file or overwrites an existing file.
- **Parameters**: `path` (string), `content` (string).
- **Risk Level**: High (destructive). Requires confirmation prompt and verifies file write on disk (`existsSync`).

### 3. `edit_file`
- **Description**: Edits a file by replacing target strings.
- **Parameters**: `path` (string), `oldString` (string), `newString` (string).
- **Risk Level**: High (destructive). Verifies replaced content on disk.

### 4. `search_files`
- **Description**: Fast pattern-based search across workspace files respecting `.gitignore`.
- **Parameters**: `pattern` (string), `path` (optional string).
- **Risk Level**: Low (non-destructive).

### 5. `list_dir`
- **Description**: Lists directory entries (files and subdirectories).
- **Parameters**: `path` (string).
- **Risk Level**: Low (non-destructive).

### 6. `run_command`
- **Description**: Executes shell commands within the project root directory.
- **Parameters**: `command` (string), `cwd` (optional string).
- **Risk Level**: Critical (destructive). Sanitized via `sanitizeCommand` and requires user permission confirmation.

---

## 🔒 Security & Verification Pipeline

```text
Tool Request
     ↓
Path Safety Check (safePath)
     ↓
Command Sanitization (sanitizeCommand)
     ↓
Risk Classification (classifyToolRisk)
     ↓
User Confirmation Prompt (confirmation.ts)
     ↓
Execution (execa / fs)
     ↓
Disk Verification (existsSync / readback)
     ↓
ToolResult returned with durationMs & toolCallId
```
