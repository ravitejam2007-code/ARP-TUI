# Technical Requirements Document — ARPCODE

> **Project**: ARPCODE — Terminal AI Assistant  
> **Version**: 1.0.0  
> **Status**: Draft  
> **Date**: 2026-06-12  
> **Author**: Engineering Team  
> **License**: MIT

---

## 1. Technical Overview

ARPCODE is a terminal-based AI assistant built on Node.js with a React-based TUI (Terminal User Interface) using Ink. It communicates with LLM providers via HTTP APIs, manages local project context through file system operations, and provides a rich interactive experience with animations and real-time streaming.

**Architecture Pattern**: Event-driven, reactive TUI with async agent loop  
**Concurrency Model**: Single-threaded event loop with async I/O  
**State Management**: React hooks (Ink) + local JSON persistence  
**Data Flow**: Unidirectional (User Input → Agent → LLM → Tools → UI Update)

---

## 2. System Architecture

### 2.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         User Interface Layer                          │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐    │
│  │   Header    │ │   Chat      │ │   Sidebar   │ │   Status    │    │
│  │  Component  │ │  Component  │ │  Component  │ │    Bar      │    │
│  └──────┬──────┘ └──────┬──────┘ └──────┬──────┘ └──────┬──────┘    │
│         └─────────────────┴───────────────┴─────────────────┘         │
│                              Ink (React)                              │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        Application Controller                         │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐    │
│  │   Router    │ │   State     │ │   Command   │ │   Config    │    │
│  │   (Pastel)  │ │   Manager   │ │   Parser    │ │   Manager   │    │
│  └──────┬──────┘ └──────┬──────┘ └──────┬──────┘ └──────┬──────┘    │
│         └─────────────────┴───────────────┴─────────────────┘         │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                           Agent Engine                                │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐    │
│  │   Plan      │ │   Build     │ │   Tool      │ │   Context   │    │
│  │   Engine    │ │   Engine    │ │   Router    │ │   Manager   │    │
│  └──────┬──────┘ └──────┬──────┘ └──────┬──────┘ └──────┬──────┘    │
│         └─────────────────┴───────────────┴─────────────────┘         │
└─────────────────────────────────────────────────────────────────────┘
                                    │
              ┌─────────────────────┼─────────────────────┐
              ▼                     ▼                     ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   LLM Provider  │     │   Tool Engine   │     │  Project Intel  │
│     Layer       │     │                 │     │                 │
│  ┌───────────┐  │     │  ┌───────────┐  │     │  ┌───────────┐  │
│  │  Ollama   │  │     │  │ File Ops  │  │     │  │  Parser   │  │
│  │  Groq     │  │     │  │  Search   │  │     │  │  Vectra   │  │
│  │  Gemini   │  │     │  │  Git Ops  │  │     │  │  AGENTS   │  │
│  │  + more   │  │     │  │  Shell    │  │     │  │   .md     │  │
│  └───────────┘  │     │  └───────────┘  │     │  └───────────┘  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        Persistence Layer                              │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐    │
│  │   Config    │ │   Convers.  │ │    Git      │ │   Cache     │    │
│  │   (JSON)    │ │   (lowdb)   │ │  (simple-   │ │   (Keyv)    │    │
│  │             │ │             │ │   git)      │ │             │    │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
```

### 2.2 Component Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                           CLI Entry                                   │
│                              │                                        │
│                              ▼                                        │
│                    ┌─────────────────┐                                │
│                    │  Pastel Router  │                                │
│                    │  (File-based)   │                                │
│                    └────────┬────────┘                                │
│                             │                                         │
│         ┌───────────────────┼───────────────────┐                     │
│         ▼                   ▼                   ▼                     │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐               │
│  │   init.tsx  │    │  connect.tsx│    │  default    │               │
│  │  (/init)    │    │  (/connect) │    │  (TUI)      │               │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘               │
│         │                  │                  │                       │
│         └──────────────────┴──────────────────┘                       │
│                            │                                         │
│                            ▼                                         │
│                   ┌─────────────────┐                                │
│                   │   App.tsx       │                                │
│                   │   (Ink Root)    │                                │
│                   └────────┬────────┘                                │
│                            │                                         │
│         ┌──────────────────┼──────────────────┐                      │
│         ▼                  ▼                  ▼                      │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐              │
│  │   Chat.tsx   │   │  Sidebar.tsx │   │  Input.tsx   │              │
│  │  Messages    │   │  File Tree   │   │  User Input  │              │
│  │  Streaming   │   │  Token Usage │   │  Autocomplete│              │
│  └─────────────┘   └─────────────┘   └─────────────┘              │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 3. Technology Stack Requirements

### 3.1 Runtime Requirements

| Requirement | Specification | Justification |
|-------------|---------------|---------------|
| **Node.js Version** | >= 20.0.0 | Native `fetch`, ESM, `structuredClone`, `AbortController` |
| **Package Manager** | npm (primary), pnpm (dev) | Widest compatibility |
| **Module System** | ESM only | Tree-shaking, top-level await, cleaner imports |
| **TypeScript** | >= 5.5.0 | Decorators, `satisfies`, improved inference |
| **Target** | ES2022 | Modern features without transpilation overhead |

### 3.2 Core Dependencies

#### TUI Framework (P0)

| Package | Version | Purpose | Constraints |
|---------|---------|---------|-------------|
| `react` | ^18.3.0 | UI framework | Must support concurrent features |
| `ink` | ^5.0.0 | Terminal React renderer | Requires React 18+ |
| `ink-text-input` | ^6.0.0 | Input component | Must support history |
| `ink-spinner` | ^5.0.0 | Loading states | Custom spinner support |
| `ink-gradient` | ^3.0.0 | Gradient text | Truecolor terminal required |
| `chalk` | ^5.3.0 | ANSI colors | ESM only |
| `boxen` | ^8.0.0 | Bordered boxes | Unicode box-drawing |

#### LLM Integration (P0)

| Package | Version | Purpose | Constraints |
|---------|---------|---------|-------------|
| `zod` | ^3.23.0 | Schema validation | Runtime type safety |
| `eventsource` | ^2.0.0 | SSE parsing | For streaming providers |
| `ws` | ^8.0.0 | WebSocket | For real-time providers |

#### File System & Tools (P0)

| Package | Version | Purpose | Constraints |
|---------|---------|---------|-------------|
| `globby` | ^14.0.0 | File globbing | Gitignore-aware |
| `simple-git` | ^3.25.0 | Git automation | Promise-based API |
| `fs-extra` | ^11.2.0 | Enhanced FS | Drop-in replacement |
| `diff` | ^5.2.0 | Text diffing | Unified diff format |
| `execa` | ^9.0.0 | Process execution | Promise API, timeout support |

#### State & Config (P0)

| Package | Version | Purpose | Constraints |
|---------|---------|---------|-------------|
| `conf` | ^13.0.0 | Config storage | XDG Base Directory spec |
| `lowdb` | ^7.0.0 | JSON database | Atomic writes |
| `p-queue` | ^8.0.0 | Concurrency control | Max concurrency limit |
| `p-retry` | ^6.0.0 | Retry logic | Exponential backoff |

---

## 4. Functional Technical Requirements

### 4.1 TUI Rendering Engine

#### FTR-1: Terminal Capability Detection

```typescript
interface TerminalCapabilities {
  colors: 16 | 256 | 'truecolor' | 'none';
  images: 'sixel' | 'iterm' | 'kitty' | 'none';
  mouse: boolean;
  unicode: boolean;
  hyperlinks: boolean;
  size: { columns: number; rows: number };
}
```

**Requirements:**
- Detect color support via `process.env.COLORTERM` and `tput colors`
- Detect image protocols via terminal environment variables (`TERM_PROGRAM`, `KITTY_WINDOW_ID`)
- Graceful degradation: if truecolor unavailable, fall back to 256 colors, then 16, then none
- Dynamic re-detection on terminal resize

#### FTR-2: Responsive Layout System

**Requirements:**
- Minimum supported terminal size: 80 columns × 24 rows
- Layout adapts dynamically to terminal resize events
- Sidebar collapses automatically below 100 columns
- Header simplifies to text-only below 60 columns
- Chat area maintains minimum 40 columns for readability
- Use `ink-use-stdout-dimensions` for real-time dimension tracking

#### FTR-3: Animation System

**Requirements:**
- Frame rate target: 30fps minimum, 60fps ideal
- Spinner animations: 12+ variants (dots, line, arrow, bounce, etc.)
- Typing animation for AI responses: configurable speed (chars/sec)
- Progress bars for file operations with block/line characters
- Gradient animations: color cycling for active indicators
- All animations must be interruptible (Esc key)
- Disable animations if terminal reports reduced motion preference

#### FTR-4: Input System

**Requirements:**
- Multi-line input support (Shift+Enter for new line)
- Command history with fuzzy search (Ctrl+R)
- Tab completion for:
  - File paths (relative to project root)
  - Slash commands (`/init`, `/connect`, etc.)
  - Provider names
  - Model names
- Syntax highlighting in input for code blocks (backtick detection)
- Paste handling for large text (chunking for terminal buffer)
- Image paste detection (file path or base64)

### 4.2 LLM Provider Abstraction

#### FTR-5: Provider Interface

```typescript
interface LLMProvider {
  readonly name: string;
  readonly id: string;
  readonly capabilities: ProviderCapabilities;

  chat(
    messages: Message[],
    options: ChatOptions
  ): AsyncIterable<ChatChunk>;

  listModels(): Promise<ModelInfo[]>;
  validateConfig(): Promise<ValidationResult>;
}

interface ProviderCapabilities {
  streaming: boolean;
  functionCalling: boolean;
  vision: boolean;
  maxContextWindow: number;
  supportsSystemMessages: boolean;
}
```

**Requirements:**
- All providers implement uniform interface
- Streaming support mandatory (fallback to polling for non-streaming)
- Timeout handling: 30s default, configurable per provider
- Rate limit handling: automatic retry with exponential backoff (1s, 2s, 4s, 8s)
- Circuit breaker: disable provider after 5 consecutive failures, retry after 60s
- Provider health check on startup (ping endpoint)

#### FTR-6: Message Format

```typescript
interface Message {
  id: string;           // UUID v4
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  timestamp: Date;
  metadata?: {
    model?: string;
    tokens?: number;
    latency?: number;
    toolCalls?: ToolCall[];
    images?: ImageAttachment[];
  };
}

interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  result?: string;
  status: 'pending' | 'running' | 'success' | 'error';
}
```

**Requirements:**
- Message IDs for referencing and threading
- Metadata tracking for analytics and debugging
- Tool call lifecycle tracking (pending → running → success/error)
- Image attachments stored as base64 or temporary file paths

### 4.3 Agent Engine

#### FTR-7: Agent State Machine

```
States:
  IDLE ──[user input]──▶ PLANNING
  PLANNING ──[plan complete]──▶ PLAN_REVIEW
  PLAN_REVIEW ──[approve]──▶ BUILDING
  PLAN_REVIEW ──[modify]──▶ PLANNING
  PLAN_REVIEW ──[reject]──▶ IDLE
  BUILDING ──[complete]──▶ IDLE
  BUILDING ──[pause]──▶ PAUSED
  PAUSED ──[resume]──▶ BUILDING
  PAUSED ──[cancel]──▶ IDLE
  BUILDING ──[error]──▶ ERROR_RECOVERY
  ERROR_RECOVERY ──[retry]──▶ BUILDING
  ERROR_RECOVERY ──[abort]──▶ IDLE
```

**Requirements:**
- State transitions are atomic and logged
- Each state has associated UI representation
- Interrupt signals (Esc) trigger graceful state transition
- Build state persists tool execution progress
- Error recovery allows retry of failed step or full abort

#### FTR-8: Tool System

```typescript
interface Tool {
  name: string;
  description: string;
  parameters: z.ZodSchema;
  execute(args: unknown): Promise<ToolResult>;
  isDestructive: boolean;  // Requires confirmation
}

interface ToolResult {
  success: boolean;
  output: string;
  error?: string;
  filesModified?: string[];
}
```

**Built-in Tools (P0):**

| Tool | Parameters | Destructive | Confirmation |
|------|-----------|-------------|--------------|
| `read_file` | `{ path: string, offset?: number, limit?: number }` | No | No |
| `write_file` | `{ path: string, content: string }` | Yes | Yes |
| `edit_file` | `{ path: string, oldString: string, newString: string }` | Yes | Yes |
| `search_files` | `{ pattern: string, path?: string }` | No | No |
| `list_dir` | `{ path: string }` | No | No |
| `run_command` | `{ command: string, cwd?: string }` | Yes | Yes |
| `git_diff` | `{ path?: string }` | No | No |
| `git_status` | `{}` | No | No |

**Tool Execution Requirements:**
- All file paths resolved relative to project root
- Path traversal prevention (`../` blocked)
- File size limits: read max 100KB, write max 500KB
- Command execution: whitelist of safe commands (git, npm, ls, cat, etc.)
- Command timeout: 30s default, 5m max
- Sandboxing: execute in project directory only

#### FTR-9: Context Management

**Requirements:**
- Context window tracking per provider
- Automatic truncation strategy: oldest messages first, preserve system prompt
- Token counting using provider-specific tokenizers (tiktoken for OpenAI, native for others)
- Project context injection via `AGENTS.md` as system prompt suffix
- File context: auto-include referenced files in message history
- Context compression: summarize old messages when window exceeds 80%

### 4.4 Project Intelligence

#### FTR-10: Project Analysis

```typescript
interface ProjectProfile {
  name: string;
  type: 'node' | 'python' | 'rust' | 'go' | 'java' | 'unknown';
  framework?: string;
  language: string;
  dependencies: Dependency[];
  buildSystem?: string;
  testRunner?: string;
  linter?: string;
  formatter?: string;
  entryPoints: string[];
  conventions: CodeConventions;
}
```

**Analysis Requirements:**
- Detect project type from file signatures (package.json, Cargo.toml, etc.)
- Parse dependency files for version information
- Identify framework from imports and file structure
- Detect testing framework from config files
- Generate `AGENTS.md` with:
  - Project overview
  - Technology stack
  - Coding conventions
  - File structure map
  - Build/test commands
  - Important files to know

#### FTR-11: Vector Search (P2)

**Requirements:**
- Index codebase on `/init` or on demand
- Use `vectra` with local embeddings (transformers.js)
- Support semantic search: "find auth middleware" → matches `authenticate.ts`
- Incremental updates: only re-index changed files
- Search API for agent: `semantic_search({ query: string, topK: number })`

### 4.5 Undo/Redo System

#### FTR-12: Git-Based Checkpointing

**Requirements:**
- Auto-initialize git repo if not present (with user confirmation)
- Create checkpoint commit before every AI file modification
- Commit message format: `[arppcode] <operation>: <file_list>`
- Tag checkpoints: `arppcode-checkpoint-<timestamp>`
- Undo: `git reset --hard HEAD~1` (with confirmation)
- Redo: `git reset --hard <tag>` (from reflog)
- Diff preview before undo: show unified diff
- Handle dirty working tree: stash → undo → unstash
- Branch protection: never modify non-working branches

### 4.6 Configuration System

#### FTR-13: Config Schema

```typescript
const configSchema = z.object({
  version: z.string().default('1.0.0'),

  // Provider settings
  defaultProvider: z.string().default('ollama'),
  providers: z.record(z.object({
    apiKey: z.string().optional(),
    baseUrl: z.string().optional(),
    defaultModel: z.string().optional(),
    timeout: z.number().default(30000),
  })),

  // UI settings
  theme: z.enum(['dark', 'light', 'dracula', 'solarized']).default('dark'),
  animations: z.boolean().default(true),
  sidebarVisible: z.boolean().default(true),

  // Behavior settings
  autoFormat: z.boolean().default(true),
  confirmDestructive: z.boolean().default(true),
  maxContextWindow: z.number().default(128000),
  temperature: z.number().min(0).max(2).default(0.7),

  // Keybindings
  keybindings: z.record(z.string()).default({}),
});
```

**Requirements:**
- Config stored in `~/.arppcode/config.json` (XDG compliant)
- API keys stored in OS keychain, not plain text
- Schema validation on load and save
- Migration path for config version upgrades
- Project-level overrides via `.arppcode.json` in project root
- Environment variable overrides: `ARPPCODE_PROVIDER`, `ARPPCODE_API_KEY`

---

## 5. Non-Functional Technical Requirements

### 5.1 Performance Requirements

| Metric | Target | Measurement Method |
|--------|--------|-------------------|
| **Cold Start** | < 1s | `time arppcode --version` |
| **TUI Render** | < 100ms | First paint after React mount |
| **AI First Token** | < 2s | Time from submit to first streamed chunk |
| **Streaming FPS** | > 30fps | Frame rate during response streaming |
| **File Search** | < 1s | `search_files` in 10k file project |
| **Project Init** | < 5s | `/init` on 10k file project |
| **Memory Usage** | < 200MB | `process.memoryUsage().heapUsed` |
| **Undo Operation** | < 1s | `git reset` execution time |

### 5.2 Reliability Requirements

| Requirement | Target | Implementation |
|-------------|--------|----------------|
| **Crash Rate** | < 0.1% | Sentry error tracking |
| **Graceful Degradation** | 100% | Feature flags for advanced capabilities |
| **Data Loss** | 0% | Atomic writes, WAL for conversations |
| **API Resilience** | 99.9% | Retry, circuit breaker, fallback providers |
| **Git Safety** | 100% | Pre-flight checks, dry-run mode |

### 5.3 Security Requirements

| Requirement | Implementation |
|-------------|---------------|
| **API Key Storage** | OS keychain via `keytar` or `node-keychain` |
| **Path Traversal** | Resolve all paths with `path.resolve`, check prefix |
| **Command Injection** | Whitelist commands, no shell interpolation |
| **Code Execution** | Require explicit confirmation, timeout limits |
| **Sensitive Data** | Regex scrubbing for env vars, passwords in exports |
| **Network** | HTTPS only, certificate validation |
| **File Access** | Respect `.gitignore`, sandbox to project root |

### 5.4 Compatibility Matrix

| Terminal | Version | Colors | Images | Mouse | Unicode | Priority |
|----------|---------|--------|--------|-------|---------|----------|
| iTerm2 | 3.5+ | Truecolor | Sixel/iTerm | Yes | Yes | P0 |
| WezTerm | Latest | Truecolor | Sixel/iTerm/Kitty | Yes | Yes | P0 |
| Alacritty | 0.13+ | Truecolor | Sixel | No | Yes | P0 |
| Ghostty | Latest | Truecolor | Kitty | Yes | Yes | P0 |
| Kitty | 0.30+ | Truecolor | Kitty | Yes | Yes | P0 |
| Windows Terminal | 1.18+ | Truecolor | No | Yes | Yes | P0 |
| VS Code Terminal | Latest | Truecolor | No | Yes | Yes | P1 |
| Terminal.app | Latest | 256 | No | No | Yes | P1 |
| PuTTY | Latest | 256 | No | No | No | P2 |
| Basic Linux | Any | 16 | No | No | No | P2 |

---

## 6. Data Models

### 6.1 Conversation Schema

```typescript
interface Conversation {
  id: string;                    // UUID
  title: string;                 // Auto-generated or user-defined
  createdAt: Date;
  updatedAt: Date;
  projectPath?: string;          // Associated project
  provider: string;
  model: string;
  messages: Message[];
  metadata: {
    totalTokens: number;
    totalCost?: number;
    status: 'active' | 'archived' | 'shared';
  };
}
```

### 6.2 Project Schema

```typescript
interface Project {
  path: string;
  name: string;
  profile: ProjectProfile;
  agentsMd: string;              // AGENTS.md content
  lastAnalyzed: Date;
  vectorIndex?: string;          // Path to vector DB
  conversations: string[];       // Conversation IDs
}
```

### 6.3 Tool Execution Log

```typescript
interface ToolExecution {
  id: string;
  conversationId: string;
  messageId: string;
  toolName: string;
  arguments: Record<string, unknown>;
  result: ToolResult;
  executedAt: Date;
  duration: number;              // ms
  gitCommit?: string;            // Checkpoint commit hash
}
```

---

## 7. API Specifications

### 7.1 Internal APIs

#### Agent API

```typescript
class Agent {
  constructor(provider: LLMProvider, project: Project, mode: Mode);

  // Plan mode
  async plan(request: string): Promise<Plan>;

  // Build mode
  async build(plan: Plan, onProgress: ProgressCallback): Promise<BuildResult>;

  // Chat mode (no tools)
  async chat(messages: Message[], onChunk: ChunkCallback): Promise<Message>;

  // Interrupt
  interrupt(): void;

  // State
  getState(): AgentState;
  onStateChange(callback: StateCallback): void;
}
```

#### Tool API

```typescript
class ToolRegistry {
  register(tool: Tool): void;
  unregister(name: string): void;
  list(): Tool[];
  get(name: string): Tool | undefined;
  execute(name: string, args: unknown): Promise<ToolResult>;
}
```

### 7.2 External APIs (Provider Implementations)

#### Ollama API

```
POST http://localhost:11434/api/chat
Content-Type: application/json

{
  "model": "llama3.1",
  "messages": [
    {"role": "system", "content": "..."},
    {"role": "user", "content": "..."}
  ],
  "stream": true,
  "options": {
    "temperature": 0.7,
    "num_ctx": 4096
  }
}
```

#### Groq API

```
POST https://api.groq.com/openai/v1/chat/completions
Authorization: Bearer ${API_KEY}
Content-Type: application/json

{
  "model": "llama-3.1-70b-versatile",
  "messages": [...],
  "stream": true,
  "temperature": 0.7,
  "max_tokens": 4096
}
```

---

## 8. Error Handling

### 8.1 Error Categories

| Category | Examples | Handling Strategy |
|----------|----------|-------------------|
| **API Errors** | Rate limit, invalid key, timeout | Retry with backoff, prompt re-auth |
| **Tool Errors** | File not found, permission denied | Show error inline, ask for correction |
| **Git Errors** | No repo, merge conflict, dirty tree | Initialize repo, stash changes, abort |
| **TUI Errors** | Resize too small, color unsupported | Compact mode, fallback colors |
| **System Errors** | Out of memory, disk full | Graceful shutdown, save state |
| **User Errors** | Invalid command, bad path | Suggest corrections, show help |

### 8.2 Error Response Format

```typescript
interface AppError {
  code: string;           // Machine-readable (e.g., 'PROVIDER_RATE_LIMIT')
  message: string;        // User-friendly
  details?: string;       // Technical details for debugging
  recoverable: boolean;   // Can user recover from this?
  action?: string;        // Suggested action (e.g., '/connect')
}
```

---

## 9. Testing Requirements

### 9.1 Test Coverage Targets

| Layer | Target Coverage | Tools |
|-------|----------------|-------|
| Unit Tests | 80% | Vitest |
| Integration Tests | 70% | Vitest + MSW |
| TUI Tests | 60% | ink-testing-library |
| E2E Tests | 50% | Custom CLI runner |

### 9.2 Test Categories

#### Unit Tests
- Provider client initialization
- Tool argument validation
- Config schema validation
- Token counting accuracy
- Path resolution and sanitization
- Git operations (mocked)

#### Integration Tests
- Full agent loop (mocked LLM)
- Tool execution with temp file system
- Provider API mocking with MSW
- Config load/save roundtrip
- Conversation persistence

#### TUI Tests
- Component rendering with ink-testing-library
- Keyboard input handling
- Resize behavior
- Theme switching
- Animation states

#### E2E Tests
- CLI argument parsing
- Full conversation flow
- Init → Chat → Build → Undo flow
- Cross-platform smoke tests (CI matrix)

### 9.3 CI/CD Pipeline

```yaml
# GitHub Actions Workflow
on: [push, pull_request]

jobs:
  test:
    strategy:
      matrix:
        os: [ubuntu-latest, macos-latest, windows-latest]
        node: [20, 22]
    steps:
      - checkout
      - setup-node
      - install dependencies
      - run lint
      - run type-check
      - run unit tests
      - run integration tests
      - upload coverage

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - build binaries (pkg)
      - test binary execution
      - upload artifacts
```

---

## 10. Documentation Requirements

### 10.1 Code Documentation

- JSDoc for all public APIs
- README for each major module
- Architecture Decision Records (ADRs) for significant choices
- Inline comments for complex algorithms

### 10.2 User Documentation

| Document | Content | Priority |
|----------|---------|----------|
| `README.md` | Installation, quick start, features | P0 |
| `INSTALL.md` | Detailed OS-specific installation | P0 |
| `CONFIG.md` | Configuration options and examples | P0 |
| `PROVIDERS.md` | Provider setup guides | P0 |
| `COMMANDS.md` | All slash commands reference | P1 |
| `SHORTCUTS.md` | Keyboard shortcuts cheat sheet | P1 |
| `THEMES.md` | Theme customization guide | P2 |
| `PLUGINS.md` | Plugin development guide | P2 |
| `CONTRIBUTING.md` | Development setup, PR guidelines | P0 |
| `SECURITY.md` | Security policy, reporting | P1 |

---

## 11. Deployment & Distribution

### 11.1 Distribution Channels

| Channel | Format | Priority |
|---------|--------|----------|
| npm | `npm install -g arppcode` | P0 |
| Homebrew | `brew install arppcode` | P0 |
| Chocolatey | `choco install arppcode` | P1 |
| Scoop | `scoop install arppcode` | P1 |
| Arch AUR | `yay -S arppcode` | P2 |
| Snap | `snap install arppcode` | P2 |
| Docker | `docker run arppcode` | P2 |
| Binary | Direct download from GitHub Releases | P0 |

### 11.2 Build Pipeline

```
Source (TypeScript)
    │
    ▼
esbuild (transpile + bundle)
    │
    ▼
Test (Vitest)
    │
    ▼
pkg (binary compilation)
    │
    ▼
GitHub Release (attach binaries)
    │
    ├────▶ npm publish
    ├────▶ Homebrew formula update
    ├────▶ Chocolatey package update
    └────▶ Docker Hub push
```

---

## 12. Monitoring & Observability

### 12.1 Metrics

| Metric | Type | Collection |
|--------|------|------------|
| Session duration | Histogram | On exit |
| Messages per session | Counter | Per message |
| Tool execution count | Counter | Per tool call |
| Provider latency | Histogram | Per API call |
| Error rate | Counter | Per error |
| Active users | Gauge | Daily unique |

### 12.2 Logging

```typescript
interface LogEntry {
  timestamp: ISOString;
  level: 'debug' | 'info' | 'warn' | 'error';
  component: string;
  message: string;
  metadata?: Record<string, unknown>;
  sessionId?: string;
}
```

**Requirements:**
- Log levels: debug, info, warn, error
- Log file: `~/.arppcode/logs/arppcode-<date>.log`
- Log rotation: 7 days, max 100MB
- Sensitive data redaction in logs
- Structured JSON logging option

---

## 13. Future Technical Considerations

### 13.1 Scalability

- **Multi-project support**: Switch between projects without restart
- **Team mode**: Shared context, real-time collaboration
- **Remote execution**: SSH into servers, run arppcode remotely
- **Daemon mode**: Background process for faster startup

### 13.2 AI Improvements

- **Multi-agent**: Specialist agents (frontend, backend, DevOps)
- **Agent memory**: Long-term memory across conversations
- **Self-improvement**: Agent learns from user corrections
- **Voice interface**: Speech-to-text input option

### 13.3 Platform Extensions

- **IDE plugins**: VS Code, Neovim, JetBrains extensions
- **Web interface**: Browser-based version for non-terminal users
- **Mobile**: SSH-based mobile interface
- **API server**: REST API for third-party integrations

---

*Document Version: 1.0.0*  
*Last Updated: 2026-06-12*
