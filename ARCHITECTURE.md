# ARPCODE Architecture Overview

> **Project**: ARPCODE — Terminal AI Assistant  
> **Status**: Production Ready (Phase 3 Complete)  
> **Runtime**: Node.js (>= 20.0.0, ESM) · TypeScript 5.x

---

## 🏗️ High-Level System Architecture

```text
                    ARPCODE TUI
                         │
                     App / TUI (React / Ink)
                         │
                    Zustand Store (useAppStore)
                         │
              ┌──────────┴──────────┐
              │                     │
         Mode Controller       Command System
              │
              ▼
          Agent Layer
              │
        Context Manager
              │
        Provider Manager
              │
       ┌──────┼─────────┐
       │      │         │
   OpenRouter Ollama   Gemini ...
       │
       ▼
  Streaming Manager
       │
       ▼
  Tool Manager
       │
       ├── Permission Gate (confirmation.ts)
       ├── Security Safeguard (security.ts)
       └── Tool Executor (tool-registry.ts)
```

---

## 🧩 Core Component Responsibilities

### 1. Terminal UI Layer (`src/components/`, `src/cli.ts`)
Built with **React 18** and **Ink 5**. Renders responsive header, message history, input bar, sidebar stats, and command overlays.

### 2. State & Dispatcher (`src/store/`, `src/core/dispatcher.ts`)
Reactive application state managed with **Zustand** (`useAppStore.ts`). Command dispatcher handles slash commands (`/help`, `/connect`, `/models`, `/clear`, `/export`, etc.) and delegates actions to core managers.

### 3. LLM Provider Layer (`src/providers/`, `src/core/provider-manager.ts`)
Unified provider interface (`LLMProvider`) supporting OpenRouter, Ollama (local), Groq, Gemini, OpenAI, and Anthropic. `ProviderHealthManager` tracks health state and circuit breaking. `ProviderResilienceService` executes bounded retries and failover routing.

### 4. Streaming Manager (`src/core/streaming-manager.ts`)
Manages stream lifecycle, processes text chunks and tool call payloads, enforces activity timeouts, and guarantees clean `AbortController` cancellation without dangling timers.

### 5. Context Manager (`src/core/context-manager.ts`)
Tracks context window size, evaluates context usage thresholds (70%/80%/90%), and executes non-destructive message compaction to maintain LLM token limits while preserving system prompts, active user intents, and file edits.

### 6. Tool Execution Engine (`src/core/tool-manager.ts`, `src/core/tools.ts`, `src/core/tool-registry.ts`)
Provides 6 core tools (`read_file`, `write_file`, `edit_file`, `search_files`, `list_dir`, `run_command`). Enforces workspace root path safety (`safePath`), command sanitization, and disk write verification before returning results.

### 7. Session & Persistence Subsystem (`src/core/session.ts`, `src/core/session-manager.ts`)
LowDB JSON persistence powered by `AtomicJSONFileAdapter`. Guarantees atomic writes (`.tmp` rename), schema validation, and automatic backup recovery (`.bak`).

### 8. Error Architecture & Logging (`src/core/errors/`, `src/utils/logger.ts`, `src/utils/crash-diagnostics.ts`)
Domain error hierarchy (`AppError`, `ProviderError`, `ToolError`, `SessionError`, `SecurityError`) with central `normalizeError()`. Secret-sanitized structured logger and crash diagnostics.
