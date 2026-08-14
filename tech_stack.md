# Tech Stack — ARPCODE

> **Project**: ARPCODE — Terminal AI Assistant  
> **Language**: Node.js (TypeScript)  
> **License**: MIT (Open Source)  
> **Platforms**: macOS, Windows, Linux  
> **Date**: 2026-06-12

---

## 1. Runtime & Language

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **Runtime** | Node.js | >= 20.0.0 | Event-driven I/O, native ESM support |
| **Language** | TypeScript | ^5.5.0 | Type safety, modern JS features |
| **Module System** | ESM | — | Native `import/export`, tree-shaking |
| **Build Tool** | `tsx` | ^4.0.0 | Zero-config TS execution & watch mode |
| **Bundler** | `esbuild` | ^0.23.0 | Fast binary compilation for distribution |

---

## 2. Terminal UI Framework

| Technology | Purpose | Why It Was Chosen |
|-----------|---------|-------------------|
| **Ink** | React for terminals | Component-based TUI, hooks, reconciler |
| **Pastel** | File-based CLI routing | Next.js-like structure for CLI commands |
| **ink-use-stdout-dimensions** | Responsive layout | Detect terminal resize in real-time |
| **ink-text-input** | Text input component | Built-in cursor, history, autocomplete hooks |
| **ink-spinner** | Loading animations | Multiple spinner types (dots, line, arrow) |
| **ink-gradient** | Gradient text | Rainbow/brand gradients for headers |
| **ink-big-text** | ASCII banners | Large "ARPCODE" branding in terminal |
| **ink-select-input** | Menu selections | Arrow-key navigable lists |
| **ink-link** | Clickable URLs | OSC 8 hyperlinks in supported terminals |
| **ink-image** | Terminal image rendering | Sixel/iTerm2 image protocols |
| **chalk** | ANSI color utilities | 256/truecolor support, chained API |
| **boxen** | Bordered boxes | Styled containers with padding |
| **cli-spinners** | Spinners collection | 50+ spinner animations |
| **log-update** | In-place logging | Animated progress bars without scroll |
| **term-size** | Terminal dimensions | Cross-platform size detection |
| **terminal-kit** | Advanced terminal I/O | Mouse events, drag-and-drop, image input |

---

## 3. AI / LLM Layer

### 3.1 Provider SDKs & Clients

| Provider | SDK / Client | Free Tier | Best For |
|----------|-------------|-----------|----------|
| **Ollama** | Native HTTP (`fetch`) | Unlimited (local) | Privacy, offline, zero cost |
| **Groq** | Native HTTP (`fetch`) | 20 req/min, 1M tokens/day | Blazing fast inference |
| **Google Gemini** | `@google/generative-ai` | 1,500 req/day | Strong coding (2.5 Pro) |
| **GitHub Models** | Native HTTP (`fetch`) | Free (beta) | Azure-hosted OSS models |
| **OpenRouter** | Native HTTP (`fetch`) | Pay-what-you-want | Universal model access |
| **Hugging Face** | `@huggingface/inference` | Free tier | Community models via API |

### 3.2 Local Inference (Optional)

| Technology | Purpose |
|-----------|---------|
| **node-llama-cpp** | Bindings for llama.cpp (GGUF models) |
| **transformers.js** | ONNX Runtime for browser/Node.js inference |
| **vectra** | Lightweight vector DB with local embeddings |

### 3.3 Prompt Engineering

| Technology | Purpose |
|-----------|---------|
| **handlebars** | Template engine for system prompts |
| **zod** | Schema validation for structured LLM outputs |
| **zod-to-json-schema** | Convert Zod schemas to JSON Schema for function calling |

---

## 4. Core Application Logic

| Technology | Purpose | Why It Was Chosen |
|-----------|---------|-------------------|
| **Commander.js** | CLI argument parsing | Industry standard, middleware support |
| **conf** | Config storage | JSON-based, respects XDG spec |
| **chokidar** | File watching | FSEvents integration, stable |
| **globby** | File globbing | Fast, gitignore-aware |
| **ignore** | `.gitignore` parsing | Standard-compliant ignore patterns |
| **diff** | Text diffing | Unified diff generation for changes |
| **micromatch** | Pattern matching | Glob matching for file filtering |
| **p-queue** | Promise queue | Concurrency control for tool calls |
| **p-retry** | Retry logic | Exponential backoff for API calls |
| **execa** | Process execution | Better `child_process` with promises |
| **strip-ansi** | ANSI stripping | Clean text for clipboard/export |
| **clipboardy** | Clipboard access | Cross-platform copy/paste |
| **open** | Open URLs/files | Cross-platform `xdg-open` equivalent |

---

## 5. Project Intelligence & Context

| Technology | Purpose |
|-----------|---------|
| **tree-sitter** | Incremental code parsing |
| **tree-sitter-javascript** | JS/TS AST parsing |
| **tree-sitter-python** | Python AST parsing |
| **tree-sitter-rust** | Rust AST parsing |
| **vectra** | Local vector database for embeddings |
| **tiktoken** | Token counting (OpenAI-compatible) |
| **gpt-tokenizer** | Token estimation for all providers |
| **js-tiktoken** | Fast WASM tokenizer |

---

## 6. File Operations & Version Control

| Technology | Purpose |
|-----------|---------|
| **simple-git** | Git automation (commit, reset, diff) |
| **fs-extra** | Enhanced file system operations |
| **tmp** | Temporary file/directory management |
| **glob** | File pattern matching (legacy fallback) |
| **fast-glob** | High-performance globbing |
| **path-exists** | Async path existence check |

---

## 7. Data & State Management

| Technology | Purpose |
|-----------|---------|
| **zustand** | Lightweight state management (if needed outside Ink) |
| **immer** | Immutable state updates |
| **superjson** | Serialization with Date/Map/Set support |
| **lowdb** | JSON-based local database for conversation history |
| **keyv** | Simple key-value storage with TTL |

---

## 8. Networking & API

| Technology | Purpose |
|-----------|---------|
| **node-fetch** | HTTP client (if native fetch unavailable) |
| **undici** | High-performance HTTP client (Node 18+ built-in) |
| **ws** | WebSocket client for streaming providers |
| **eventsource** | SSE (Server-Sent Events) client |
| **form-data** | Multipart form uploads (image input) |

---

## 9. Testing & Quality

| Technology | Purpose | Phase |
|-----------|---------|-------|
| **Vitest** | Unit testing | P1 |
| **ink-testing-library** | TUI component testing | P1 |
| **msw** | Mock Service Worker (API mocking) | P1 |
| **c8** | Code coverage | P2 |
| **eslint** | Linting | P0 |
| **prettier** | Code formatting | P0 |
| **husky** | Git hooks | P1 |
| **lint-staged** | Pre-commit linting | P1 |
| **type-coverage** | TypeScript coverage | P2 |

---

## 10. Documentation

| Technology | Purpose |
|-----------|---------|
| **VitePress** | Documentation site (if web docs needed) |
| **ink-markdown** | Render markdown in terminal |
| **marked** | Markdown parser |
| **highlight.js** | Syntax highlighting for code blocks |
| **cli-highlight** | Terminal syntax highlighting |

---

## 11. Distribution & Packaging

| Technology | Purpose | Platform |
|-----------|---------|----------|
| **pkg** | Binary compilation | All |
| **nexe** | Alternative binary compiler | All |
| **caxa** | Package Node.js apps | All |
| **npm** | Package registry | All |
| **Homebrew** | macOS/Linux package manager | macOS, Linux |
| **Chocolatey** | Windows package manager | Windows |
| **Scoop** | Windows CLI installer | Windows |
| **pacman** | Arch Linux package | Arch |
| **Docker** | Containerized distribution | All |
| **Snap** | Universal Linux package | Linux |
| **AppImage** | Portable Linux binary | Linux |

---

## 12. DevOps & CI/CD

| Technology | Purpose |
|-----------|---------|
| **GitHub Actions** | CI/CD pipeline |
| **semantic-release** | Automated versioning & changelog |
| **changesets** | Version management for monorepos |
| **release-it** | Interactive release tool |
| **np** | Better `npm publish` |

---

## 13. Analytics & Monitoring (Optional)

| Technology | Purpose | Privacy |
|-----------|---------|---------|
| **posthog** | Product analytics | Self-hostable |
| **sentry** | Error tracking | Self-hostable |
| **umami** | Lightweight analytics | Self-hostable, privacy-first |

---

## 14. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    ARPCODE Terminal UI                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │   Header     │  │   Chat Area  │  │   Sidebar    │       │
│  │  (Gradient)  │  │  (Messages)  │  │  (File Tree) │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Input Bar (Plan/Build Toggle)            │    │
│  └─────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Status Bar (Model/Provider)            │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Agent Controller                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  Plan Mode   │  │  Build Mode  │  │  Tool Router │       │
│  │  (Read-only) │  │  (Read/Write)│  │  (Dispatch)  │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│   LLM Providers │ │   Tool Engine   │ │   Project Intel│
│  ┌───────────┐  │ │  ┌───────────┐  │ │  ┌───────────┐  │
│  │  Ollama   │  │ │  │ read_file │  │ │  │  Vectra   │  │
│  │  Groq     │  │ │  │ write_file│  │ │  │  AST      │  │
│  │  Gemini   │  │ │  │ search    │  │ │  │  AGENTS.md│  │
│  │  OpenRouter│  │ │  │ list_dir  │  │ │  └───────────┘  │
│  └───────────┘  │ │  └───────────┘  │ └─────────────────┘
└─────────────────┘ └─────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Persistence Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │   Config     │  │  Conversations│  │    Git      │       │
│  │   (conf)     │  │   (lowdb)     │  │ (simple-git)│       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

---

## 15. Dependencies Summary

### Production Dependencies (P0)
```json
{
  "react": "^18.3.0",
  "ink": "^5.0.0",
  "ink-text-input": "^6.0.0",
  "ink-spinner": "^5.0.0",
  "ink-gradient": "^3.0.0",
  "ink-big-text": "^2.0.0",
  "chalk": "^5.3.0",
  "boxen": "^8.0.0",
  "commander": "^12.0.0",
  "conf": "^13.0.0",
  "globby": "^14.0.0",
  "simple-git": "^3.25.0",
  "fs-extra": "^11.2.0",
  "zod": "^3.23.0",
  "execa": "^9.0.0",
  "p-queue": "^8.0.0",
  "p-retry": "^6.0.0",
  "diff": "^5.2.0",
  "clipboardy": "^4.0.0",
  "open": "^10.0.0",
  "lowdb": "^7.0.0",
  "tiktoken": "^1.0.0",
  "tree-sitter": "^0.21.0"
}
```

### Dev Dependencies (P0)
```json
{
  "typescript": "^5.5.0",
  "tsx": "^4.0.0",
  "esbuild": "^0.23.0",
  "vitest": "^2.0.0",
  "ink-testing-library": "^4.0.0",
  "eslint": "^9.0.0",
  "prettier": "^3.3.0",
  "@types/react": "^18.3.0",
  "@types/node": "^20.0.0",
  "@types/diff": "^5.2.0",
  "@types/fs-extra": "^11.0.0"
}
```

---

*Document Version: 1.0.0*  
*Last Updated: 2026-06-12*
