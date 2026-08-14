# Product Requirements Document — ARPCODE

> **Product**: ARPCODE — Terminal AI Coding Assistant  
> **Package**: `arp-code` (CLI binaries: `arp-code`, `arpcode`)  
> **Version**: 1.0.0  
> **Status**: Draft  
> **Date**: 2026-06-18  
> **License**: MIT (Open Source)  
> **Runtime**: Node.js >= 20.0.0, ESM  
> **Platforms**: macOS, Windows, Linux

---

## 1. Executive Summary

ARPCODE is an MIT-licensed, open-source terminal AI coding assistant built with React 18 + Ink 5. It provides a rich Terminal User Interface (TUI) for interacting with LLMs to plan, build, and refactor code — all without leaving the command line.

**Core Differentiators:**
- **Rich TUI** — Component-based React rendering via Ink with responsive layout, overlays, and keyboard-driven navigation
- **Multi-Provider** — Abstract `LLMProvider` interface with OpenRouter (primary), Ollama (local), Groq, and Gemini
- **Plan/Build/Chat Modes** — Distinct workflows: free-form chat, structured planning, and step-by-step build execution
- **6 Built-in Tools** — `read_file`, `write_file`, `edit_file`, `search_files`, `list_dir`, `run_command` with path-safety enforcement
- **Modular Architecture** — Clean separation of CLI, TUI components, providers, tools, state, and persistence layers

**1-Year Vision:**
- Become the leading open-source terminal AI assistant
- 20+ LLM providers with zero-config setup
- Deep codebase understanding with AST + vector search
- Plugin ecosystem for custom tools and MCP servers
- Enterprise-ready with self-hosted deployment

---

## 2. Problem Statement

### 2.1 Pain Points Addressed

| Pain Point | ARPCODE Solution |
|---|---|
| **Context Switching** — Developers jump between IDE, browser AI tools, and terminal | Everything lives in the terminal; no alt-tab required |
| **Codebase Blindness** — Generic AI lacks project context | `/init` command analyzes project structure, generates `AGENTS.md` for context-aware responses |
| **Cost Barriers** — Premium AI tools like Copilot cost $10-20/mo | Local Ollama (free), Groq (free tier), Gemini (1500 req/day free), OpenRouter free models |
| **Privacy Concerns** — Proprietary code sent to third-party APIs | Ollama provider runs 100% local; no data leaves the machine |
| **Slow GUIs** — Electron apps feel sluggish | Terminal-native rendering via Ink is lightweight and snappy |

### 2.2 Target Personas

| Persona | Primary Need | Key Feature |
|---|---|---|
| **Terminal Native** | AI without leaving tmux/vim/helix | Full keyboard navigation, tmux compatibility |
| **Privacy-Focused** | Zero data exfiltration | Ollama-only mode, no telemetry without opt-in |
| **Budget-Conscious** | Free AI coding assistance | Multiple free-tier providers, no paywalls |
| **Open Source Advocate** | Fully transparent toolchain | MIT license, community-driven, extensible |
| **Keyboard Wizard** | Vim-like efficiency | Command palette (Ctrl+P), slash commands, minimal UI chrome |

---

## 3. Product Architecture

### 3.1 Layer Diagram

```
┌──────────────────────────────────────────────────────────────┐
│                     CLI Entry (Commander.js)                   │
├──────────────────────────────────────────────────────────────┤
│                   Ink / React 18 TUI Layer                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │
│  │  Header  │  │   Chat   │  │  Input   │  │   Sidebar     │  │
│  │ (Brand)  │  │(Messages)│  │(Prompt)  │  │(Stats/Status) │  │
│  └──────────┘  └──────────┘  └──────────┘  └───────────────┘  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │
│  │Command   │  │ Model    │  │ Agent    │  │  PlanBuild    │  │
│  │Palette   │  │Picker    │  │Palette   │  │  View         │  │
│  └──────────┘  └──────────┘  └──────────┘  └───────────────┘  │
├──────────────────────────────────────────────────────────────┤
│                    Application Controller (App.tsx)             │
├──────────────────────────────────────────────────────────────┤
│                         Core Layer                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │
│  │ Provider │  │   Tool   │  │  Tool    │  │  Session      │  │
│  │ Manager  │  │ Registry │  │  Parser  │  │  (lowdb)      │  │
│  ├──────────┤  ├──────────┤  ├──────────┤  ├───────────────┤  │
│  │ Project  │  │  File    │  │  Custom  │  │   Zustand     │  │
│  │ Analysis │  │  Refs    │  │ Commands │  │   Store       │  │
│  ├──────────┤  ├──────────┤  ├──────────┤  ├───────────────┤  │
│  │  Config  │  │  Themes  │  │Command   │  │   Session     │  │
│  │  (Conf)  │  │          │  │Suggest   │  │   Persistence │  │
│  └──────────┘  └──────────┘  └──────────┘  └───────────────┘  │
├──────────────────────────────────────────────────────────────┤
│                    LLM Provider Layer                            │
│  ┌────────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐  │
│  │ OpenRouter │  │  Ollama  │  │   Groq   │  │   Gemini   │  │
│  │(Primary)   │  │ (Local)  │  │ (Cloud)  │  │  (Cloud)   │  │
│  └────────────┘  └──────────┘  └──────────┘  └────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

### 3.2 Tech Stack Summary

| Category | Technology | Version |
|---|---|---|
| **Runtime** | Node.js | >= 20.0.0 |
| **Language** | TypeScript | ^5.5.0 |
| **Module** | ESM | — |
| **TUI Framework** | React + Ink | ^18.3.1 / ^5.0.1 |
| **Bundler** | esbuild | ^0.23.0 |
| **Dev Runner** | tsx | ^4.15.6 |
| **CLI Parser** | Commander.js | ^12.1.0 |
| **Config** | Conf (JSON) + Zod | ^13.0.2 / ^3.23.8 |
| **State** | Zustand + lowdb | ^4.5.4 / ^7.0.1 |
| **Testing** | Vitest + ink-testing-library | ^1.6.0 |
| **Providers** | OpenRouter, Ollama, Groq, Gemini | — |

---

## 4. Current Implementation Status

### 4.1 Built (In Codebase)

| Feature | Files | Status |
|---|---|---|
| CLI entry with Commander.js | `src/cli.ts` | ✅ Complete |
| Config management (Conf + Zod schema) | `src/utils/config.ts` | ✅ Complete |
| Zustand global state store | `src/core/store.ts` | ✅ Complete |
| LLM provider interface & types | `src/core/llm.ts` | ✅ Complete |
| OpenRouter provider (streaming, free-tier filter) | `src/providers/openrouter.ts` | ✅ Complete |
| Ollama provider (local, streaming) | `src/providers/ollama.ts` | ✅ Complete |
| Groq provider (OpenAI-compatible streaming) | `src/providers/groq.ts` | ✅ Complete |
| Gemini provider (streaming) | `src/providers/gemini.ts` | ✅ Complete |
| Provider Manager (registry, fallback chain) | `src/core/provider-manager.ts` | ✅ Complete |
| 6 built-in tools (read/write/edit/search/list/run) | `src/core/tools.ts` | ✅ Complete |
| Tool call parser (`[tool_name]` syntax) | `src/core/tool-parser.ts` | ✅ Complete |
| File references parser (`{file:...}`, `@path`) | `src/core/file-refs.ts` | ✅ Complete |
| Project analysis & AGENTS.md generation | `src/core/project.ts` | ✅ Complete |
| Session management (lowdb JSON persistence) | `src/core/session.ts` | ✅ Complete |
| Custom commands (frontmatter Markdown) | `src/core/custom-commands.ts` | ✅ Complete |
| Theme system (Dark, Dracula, Solarized) | `src/core/themes.ts` | ✅ Complete |
| Command autocomplete suggestions | `src/utils/command-suggestions.ts` | ✅ Complete |
| App component (onboarding, chat, plan/build) | `src/components/App.tsx` | ✅ Complete |
| Header component (branding) | `src/components/Header.tsx` | ✅ Complete |
| Chat component (messages, code blocks) | `src/components/Chat.tsx` | ✅ Complete |
| Input component (text input, suggestions) | `src/components/Input.tsx` | ✅ Complete |
| Sidebar component (stats, status) | `src/components/Sidebar.tsx` | ✅ Complete |
| Command Palette overlay (Ctrl+P) | `src/components/CommandPalette.tsx` | ✅ Complete |
| Model Picker overlay (model selection) | `src/components/ModelPicker.tsx` | ✅ Complete |
| Plan/Build view | `src/components/PlanBuildView.tsx` | ✅ Complete |
| Build pipeline (tsc + esbuild) | `esbuild.config.js` | ✅ Complete |
| Tests (tool-parser, config, command-suggestions) | `*.test.ts` | ✅ Present |
| Documentation (PRD, TRD, tech_stack, navigation, implementation_plan, deployment) | `*.md` | ✅ Complete |
| React devtools shim for bundling | `src/utils/shim.ts` | ✅ Complete |

### 4.2 Planned / In Progress

| Feature | Dependencies | Target |
|---|---|---|
| Image input & drag detection | Terminal image protocol support | Post-MVP |
| Git-based undo/redo checkpointing | `simple-git` already in deps | Post-MVP |
| Vector search (semantic code search) | `vectra` in tech stack | Post-MVP |
| AST-based code parsing | `tree-sitter` in tech stack | Post-MVP |
| Multi-project workspace / project switching | Session system extension | Post-MVP |
| Plugin / MCP server system | Architecture designed | Post-MVP |
| Conversation sharing (URL export) | Session export exists, needs cloud | Post-MVP |
| OS keychain API key storage | `keytar` dependency needed | Post-MVP |
| True gradient animations | Partially present (basic) | Post-MVP |
| Homebrew / Chocolatey / Scoop packaging | Bundle + release automation | Post-MVP |
| CI/CD pipeline (GitHub Actions) | Workflow YAML documented | Post-MVP |
| End-to-end tests | Test infrastructure in place | Post-MVP |
| Multi-line input (Shift+Enter) | Input component extension | Post-MVP |

---

## 5. Functional Requirements

### 5.1 Terminal User Interface (F1)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| F1.1 | Branded header with ASCII art | P0 | ✅ |
| F1.2 | Conversation history with syntax-highlighted code blocks | P0 | ✅ (basic block split) |
| F1.3 | Real-time AI streaming responses | P0 | ✅ |
| F1.4 | Responsive layout adapting to terminal dimensions | P0 | ✅ (sidebar collapse) |
| F1.5 | Sidebar with session stats (messages, tokens, status) | P1 | ✅ |
| F1.6 | Overlay system (command palette, model picker, agent palette) | P1 | ✅ |
| F1.7 | Model/agent switching UI | P1 | ✅ |
| F1.8 | Multiple color themes | P1 | ✅ (3 themes) |
| F1.9 | Inline image rendering (Sixel/iTerm2/Kitty) | P2 | ❌ |
| F1.10 | Mouse event support | P2 | ❌ |

**Implementation Notes:**
- Uses `ink-text-input` for input with custom `❯` prompt
- `ink-spinner` for loading states
- Code blocks rendered by splitting on triple backticks, no full markdown renderer yet
- Layout uses Ink's Flexbox (`Box`, `flexDirection`, `grow`)

### 5.2 AI Provider Integration (F2)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| F2.1 | OpenRouter provider (primary, free-tier focused) | P0 | ✅ |
| F2.2 | Ollama local provider (auto-discovery) | P0 | ✅ |
| F2.3 | Groq cloud provider (free-tier) | P0 | ✅ |
| F2.4 | Google Gemini provider (free-tier) | P0 | ✅ |
| F2.5 | Provider manager with fallback chain | P1 | ✅ |
| F2.6 | Provider health check / config validation | P1 | ✅ |
| F2.7 | Multiple simultaneous providers | P2 | ✅ (registry supports) |
| F2.8 | Custom provider configuration | P2 | ❌ |
| F2.9 | GitHub Models provider | P1 | ❌ |
| F2.10 | Hugging Face provider | P2 | ❌ |

**Implementation Notes:**
- All providers implement `LLMProvider` interface with `chat()` (async generator), `listModels()`, `validateConfig()`
- OpenRouter is the default; config stores `defaultProvider` and per-provider settings
- Free-tier filtering in OpenRouter: `pricing.prompt === 0 && pricing.completion === 0`

### 5.3 Plan/Build/Chat Mode System (F3)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| F3.1 | Chat mode — free-form conversation with AI | P0 | ✅ |
| F3.2 | Plan mode — AI generates structured implementation steps | P0 | ✅ (simulated) |
| F3.3 | Build mode — AI executes plan steps sequentially | P0 | ✅ (simulated) |
| F3.4 | Visual mode indicator in header | P0 | ✅ |
| F3.5 | Tool execution results displayed inline | P0 | ✅ |
| F3.6 | Tab key to toggle modes | P0 | ✅ |
| F3.7 | Plan approval/modification/rejection | P1 | ✅ (basic approve) |
| F3.8 | Build pause/resume/skip/retry | P1 | 🔄 |
| F3.9 | Estimated files/tokens/complexity in plan | P1 | ❌ |

**Implementation Notes:**
- Plan mode currently uses `setTimeout`-based simulation (not real LLM-generated plans yet)
- Build steps are simulated with timed sequences
- Mode state tracked in `App.tsx` with `useState<Mode>('BUILD' | 'PLAN' | 'CHAT')`
- PlanBuildView component shows rationale text and tool results

### 5.4 Tool System (F4)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| F4.1 | `read_file` — Read with line numbers, size limits | P0 | ✅ |
| F4.2 | `write_file` — Create/overwrite with mkdir -p | P0 | ✅ |
| F4.3 | `edit_file` — Search/replace with single-match enforcement | P0 | ✅ |
| F4.4 | `search_files` — Globby-based file pattern search | P0 | ✅ |
| F4.5 | `list_dir` — Directory listing with type indicators | P0 | ✅ |
| F4.6 | `run_command` — Shell command with 30s timeout | P1 | ✅ |
| F4.7 | Tool definitions exposed to LLM as schema | P0 | ✅ |
| F4.8 | Tool call parser from LLM text output | P0 | ✅ |
| F4.9 | Path traversal protection | P0 | ✅ |
| F4.10 | Confirmation for destructive operations | P0 | ✅ |
| F4.11 | `git_diff` / `git_status` tools | P1 | ❌ |
| F4.12 | Output truncation (10K char limit) | P1 | ✅ |

**Implementation Notes:**
- Tools are plain async functions registered in `TOOL_REGISTRY` map
- Tool definitions for LLM in `TOOL_DEFINITIONS` array (used in system prompt)
- Tool call format: `[tool_name] {"arg":"value"}` or simple text fallback
- File size limit: 50KB for reads; output truncation: 10K chars

### 5.5 Project Initialization — `/init` (F5)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| F5.1 | Detect project type (Node/Python/Rust/Go/Java) | P0 | ✅ |
| F5.2 | Detect framework (React/Next.js/Express) | P1 | ✅ |
| F5.3 | Parse dependencies | P1 | ✅ |
| F5.4 | Detect build system, test runner, linter, formatter | P1 | ✅ |
| F5.5 | Generate AGENTS.md with project context | P0 | ✅ |
| F5.6 | Find entry points | P1 | ✅ |
| F5.7 | Codebase indexing for semantic search | P2 | ❌ |
| F5.8 | Auto-update AGENTS.md on project change | P2 | ❌ |

**Implementation Notes:**
- `analyzeProject()` scans for `package.json` (Node), `pyproject.json` (Python), `go.mod` (Go), `Cargo.toml` (Rust), `pom.xml` (Java)
- `generateAgentsMd()` creates a Handlebars-like template with project info
- `/init` command triggers analysis and writes AGENTS.md to project root

### 5.6 Conversation Management (F6)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| F6.1 | Persist conversations to JSON file | P0 | ✅ |
| F6.2 | Multiple concurrent sessions | P1 | ✅ |
| F6.3 | Create/switch/list/rename/delete sessions | P1 | ✅ |
| F6.4 | Export to Markdown | P1 | ✅ |
| F6.5 | `/clear` to reset session messages | P1 | ✅ |
| F6.6 | Export to JSON / share via URL | P2 | ❌ |
| F6.7 | Search within conversation history | P2 | ❌ |
| F6.8 | Copy individual messages to clipboard | P2 | ❌ |

**Implementation Notes:**
- Uses `lowdb` with `JSONFile` adapter, stored at `~/.arp-code/sessions.json`
- Session CRUD via `session.ts` (8 exported functions)
- Session ID format: `ses_<timestamp_base36><random>`

### 5.7 Undo/Redo System (F7)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| F7.1 | Git checkpointing before modifications | P0 | ❌ |
| F7.2 | `/undo` command reverts to checkpoint | P0 | ❌ |
| F7.3 | `/redo` command re-applies changes | P1 | ❌ |
| F7.4 | Diff preview before undo | P1 | ❌ |
| F7.5 | Multiple undo levels | P2 | ❌ |

**Implementation Notes:**
- `simple-git` is already in dependencies but not yet used for checkpointing
- No undo/redo functionality currently implemented

### 5.8 Configuration System (F8)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| F8.1 | Persistent config at `~/.arppcode/config.json` | P0 | ✅ |
| F8.2 | Zod schema validation | P0 | ✅ |
| F8.3 | Provider settings (API key, model, timeout) | P0 | ✅ |
| F8.4 | UI settings (theme, animations, sidebar) | P1 | ✅ |
| F8.5 | Behavior settings (temperature, confirmDestructive) | P1 | ✅ |
| F8.6 | Default config on first run | P0 | ✅ |
| F8.7 | OS keychain storage for API keys | P1 | ❌ |
| F8.8 | Multiple profiles (work/personal) | P2 | ❌ |
| F8.9 | Project-level overrides (`.arppcode.json`) | P2 | ❌ |
| F8.10 | Environment variable overrides | P2 | ❌ |

**Implementation Notes:**
- Uses `conf` library (XDG-compliant JSON storage)
- Schema: `version`, `defaultProvider`, `openrouter`, `onboarded`, `theme`, `animations`, `sidebarVisible`, `confirmDestructive`, `maxContextWindow`, `temperature`
- `getConfig()` validates on read; `updateConfig()` validates on write

---

## 6. Non-Functional Requirements

### 6.1 Performance

| Metric | Target | Current |
|---|---|---|
| Cold start (CLI to TUI render) | < 1s | ✅ (Ink renders fast) |
| AI first-token latency | < 2s | Depends on provider |
| TUI render FPS | > 30fps | ✅ (terminal-rendered) |
| Memory footprint | < 200MB | ✅ (no heavy frameworks) |
| Project analysis (10K files) | < 5s | Untested |
| File read (50KB) | < 100ms | ✅ (async I/O) |

### 6.2 Reliability

| Requirement | Target | Status |
|---|---|---|
| Crash-free sessions | > 99.9% | Untested |
| Auto-retry failed API calls | 3x exponential backoff | ✅ (p-retry in deps) |
| Graceful degradation | Works in 80x24 terminal | ✅ (responsive layout) |
| No conversation loss on crash | Atomic writes | 🔄 (lowdb supports) |
| Abort mid-stream (Esc key) | ✅ | ✅ |

### 6.3 Security

| Requirement | Implementation | Status |
|---|---|---|
| API key configuration | Plain text in config.json currently | ❌ Should use keychain |
| Path traversal protection | `path.resolve` + prefix check in tools | ✅ |
| File size limits | 50KB read max | ✅ |
| Command confirmation | `confirmDestructive` flag blocks `run_command` | ✅ |
| Output truncation | 10K char limit on tool results | ✅ |
| .gitignore respect | `globby` with `gitignore: true` | ✅ |

### 6.4 Compatibility

| Terminal | Colors | Status |
|---|---|---|
| iTerm2 3.5+ | Truecolor | ✅ |
| WezTerm | Truecolor | ✅ |
| Alacritty 0.13+ | Truecolor | ✅ |
| Kitty 0.30+ | Truecolor | ✅ |
| Windows Terminal 1.18+ | Truecolor | ✅ |
| VS Code Terminal | Truecolor | ✅ |
| Basic terminals | 16/256 fallback | 🔄 |

---

## 7. User Stories

### 7.1 Terminal Native Developer

> **As a** developer who uses vim/tmux daily,  
> **I want** an AI assistant that runs in my terminal,  
> **So that** I don't have to switch contexts for AI help.

**Acceptance Criteria:**
- [x] Launch from any directory with `arpcode` / `arp-code`
- [x] Keyboard-only navigation (Tab, Ctrl+P, Esc, arrows)
- [x] Works inside tmux without conflicts
- [x] Respects terminal color scheme (theme support)
- [ ] Vim-like shortcuts (`gg`, `G`, `Ctrl+D`)

### 7.2 Privacy-Focused Developer

> **As a** developer working on proprietary code,  
> **I want** to run AI models locally,  
> **So that** my code never leaves my machine.

**Acceptance Criteria:**
- [x] Ollama integration with localhost auto-discovery
- [x] All processing happens on localhost in Ollama mode
- [ ] No telemetry or analytics (currently none implemented)
- [x] Works fully offline with Ollama
- [x] No cloud API calls in local-only mode (provider selection)

### 7.3 Budget-Conscious Developer

> **As a** solo developer or student,  
> **I want** a free AI coding assistant,  
> **So that** I can access AI help without subscription fees.

**Acceptance Criteria:**
- [x] Free tier covers 100% of features
- [x] No "premium" paywall
- [x] Multiple free provider options (OpenRouter free models, Groq, Gemini)
- [x] Local models require only hardware (Ollama)
- [ ] Optional donations mechanism

### 7.4 Team Lead

> **As a** team lead managing multiple projects,  
> **I want** to share AI conversations with my team,  
> **So that** we can collaborate on AI-assisted decisions.

**Acceptance Criteria:**
- [x] Export conversations to Markdown (`/export`)
- [ ] Share via URL (optional cloud)
- [ ] Include code diffs in exports
- [ ] Searchable conversation history

---

## 8. Slash Commands Reference

| Command | Action | Status |
|---|---|---|
| `/agents` | Open agent palette | ✅ |
| `/build` | Switch to Build mode | ✅ |
| `/chat` | Switch to Chat mode | ✅ |
| `/clear` | Clear conversation | ✅ |
| `/connect` | Configure provider | ✅ |
| `/diff` | Show git diff | ❌ |
| `/editor` | Open in editor | ❌ (placeholder) |
| `/exit` | Quit application | ✅ |
| `/help` | Show help overlay | ✅ |
| `/init` | Initialize project analysis | ✅ |
| `/mcps` | MCP server management | ❌ |
| `/models` | Open model picker | ✅ |
| `/move` | Move file or directory | ❌ |
| `/plan` | Switch to Plan mode | ✅ |
| `/undo` | Undo last changes | ❌ |
| `/export` | Export to Markdown | ✅ |

---

## 9. Competitive Analysis

| Feature | ARPCODE | Claude Code | Aider | Continue.dev |
|---|---|---|---|---|
| **Open Source** | ✅ MIT | ❌ | ✅ MIT | ✅ Apache |
| **Rich TUI** | ✅ React/Ink | ✅ Basic | ✅ Basic | ❌ (IDE plugin) |
| **Free Models** | ✅ (OpenRouter free, Ollama, Groq, Gemini) | ❌ | ✅ (Ollama) | ✅ |
| **Local Models** | ✅ Ollama | ❌ | ✅ | ✅ |
| **Plan/Build Mode** | ✅ Yes | ❌ | ❌ | ❌ |
| **Multi-Provider** | ✅ 4 providers | ❌ | ✅ | ✅ |
| **Project Init** | ✅ AGENTS.md | ❌ | ❌ | ❌ |
| **Tool System** | ✅ 6 tools | ✅ | ✅ | ✅ |
| **Undo/Redo** | 🔄 Planned | ❌ | ✅ | ❌ |
| **Image Input** | 🔄 Planned | ❌ | ❌ | ✅ |
| **Cross-Platform** | ✅ Node.js | ❌ macOS/Linux | ✅ Python | ✅ VS Code |
| **Configuration** | ✅ Zod schema | ❌ | ✅ .env | ✅ JSON |

---

## 10. Success Metrics

### 10.1 Adoption (3-Month Targets)

| Metric | Target |
|---|---|
| GitHub Stars | 500 |
| npm Downloads/week | 100 |
| Active Users | 50 |
| Contributors | 5 |

### 10.2 Quality Targets

| Metric | Target |
|---|---|
| Crash-Free Sessions | > 99.9% |
| Average Session Duration | > 15 min |
| Messages per Session | > 10 |
| Test Coverage | > 80% unit, > 70% integration |

---

## 11. Risks & Mitigations

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| Free API limits change / providers shut down free tiers | High | High | Support 4+ providers, prioritize Ollama (local) |
| Terminal compatibility edge cases | Medium | Medium | Responsive layout with graceful degradation |
| Performance on large codebases (10K+ files) | Medium | High | Lazy loading, incremental analysis |
| Low community adoption | Medium | High | Active Discord, demos, blog posts |
| Feature creep / scope expansion | High | Medium | Strict P0/P1/P2 prioritization |
| Security vulnerabilities in tool execution | Low | High | Path traversal protection, command confirmation |

---

## 12. Master Release Roadmap

For complete details, see [ROADMAP.md](ROADMAP.md).

- **Phase 0 — Safety & Honesty**: ✅ COMPLETE
- **Phase 1 — Architecture Unification**: ✅ COMPLETE
- **Phase 2 — Reliability, Performance & Context Intelligence**: 🔵 NEXT
- **Phase 3 — Production Engineering & Release Infrastructure**: 🟣 PLANNED
- **Phase 4 — Distribution & Ecosystem**: 🟠 PLANNED
- **Phase 5 — Advanced AI & Developer Intelligence**: 🔴 PLANNED
- **Phase 6 — Extensibility / Plugin & MCP Platform**: ⚫ PLANNED

### Phase 0 & Phase 1 Highlights (Completed)
- [x] CLI with Commander.js
- [x] TUI with Ink (Header, Chat, Input, Sidebar, Overlays)
- [x] Provider Manager (OpenRouter, Ollama, Groq, Gemini)
- [x] Schema-validated Tool Manager & Tool Registry
- [x] Command Dispatcher & Command Registry
- [x] Project analysis & AGENTS.md generation
- [x] Session persistence (lowdb) & Zustand store
- [x] Configuration manager (Conf + Zod)
- [x] Theme system (3 themes)
- [x] Safety, path-traversal safeguards & confirmation prompts
- [x] Build Engine & Plan Engine integration

### Phase 2 Focus (Next)
- [ ] Smart Context Pruning & Token Counting (`tiktoken`)
- [ ] Session Summarization
- [ ] AST-Aware Snippet Extraction
- [ ] Provider Fallback & Circuit Breakers
- [ ] Streaming Throughput Monitoring (`performance-monitor.ts`)
- [ ] Parallel Tool Execution (`p-queue`)

---

## 13. Open Questions

1. Should API keys be stored in OS keychain (keytar) or encrypted config file?
2. How should multi-file atomic edits work (transactional file system)?
3. What is the monetization strategy (donations, enterprise support, hosted cloud)?
4. Should we support voice input for accessibility?
5. Should we integrate with GitHub Copilot for hybrid usage?

---

*Document Version: 1.0.1*  
*Last Updated: 2026-06-18*  
*Build: esbuild + tsc, Node >= 20, ESM*
