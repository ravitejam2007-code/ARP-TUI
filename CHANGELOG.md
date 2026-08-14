# Changelog

All notable changes to ARPCODE will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2026-08-14

### Added
- **Standardized Error System**: `AppError`, `ProviderError`, `ToolError`, `SessionError`, and `SecurityError` with central `normalizeError()` handling.
- **Provider Health & Retry**: `ProviderHealthManager` circuit breaking, exponential backoff retries, and transparent fallbacks across OpenRouter, Ollama, Groq, and Gemini.
- **Streaming Manager**: `StreamingManager` with state lifecycle management, `AbortController` cancellation, and stall detection.
- **Context Compaction**: `ContextManager` threshold monitoring (70%/80%/90%) and intelligent message compaction.
- **Tool Execution Reliability**: Execution duration tracking (`durationMs`), tool call correlation IDs, and disk verification.
- **Atomic Session Persistence**: `AtomicJSONFileAdapter` with `.tmp` writing, `.bak` backup, and corruption recovery via LowDB.
- **Structured Logger & Diagnostics**: `Logger` with secret scrubbing and `CrashDiagnostics` for process error safety.
- **Config Migration**: `ConfigMigrator` for deterministic configuration upgrades.
- **CI/CD Pipeline**: GitHub Actions workflows for testing, typechecking, linting, building, and automated release validation.
- Ink TUI interface with Header, Chat, Input, Sidebar, Model Picker, and Overlays.
- Extensible Plugin and MCP (Model Context Protocol) platform architecture.

### Added
- Initial MVP release of ARPCODE terminal AI assistant.
- Ink TUI interface with Header, Chat, Input, Sidebar, and Overlays.
- Support for OpenRouter, Ollama, Groq, and Gemini AI providers.
- Built-in tools: `read_file`, `write_file`, `edit_file`, `search_files`, `list_dir`, `run_command`.
- Project analysis & `AGENTS.md` generation.
- Session persistence via LowDB.
