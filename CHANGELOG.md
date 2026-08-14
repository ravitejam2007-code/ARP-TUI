# Changelog

All notable changes to ARPCODE will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.1.0] - 2026-08-13

### Added
- **Standardized Error System**: Introduced `AppError`, `ProviderError`, `ToolError`, `SessionError`, and `SecurityError` with central `normalizeError()` handling.
- **Provider Health & Retry**: Implemented `ProviderHealthManager` circuit breaking, exponential backoff retries, and transparent user notifications during fallback.
- **Streaming Manager**: Added `StreamingManager` with state lifecycle management, `AbortController` cancellation, and stall detection.
- **Context Compaction**: Added `ContextManager` threshold monitoring (70%/80%/90%) and intelligent message compaction.
- **Tool Execution Reliability**: Added execution duration tracking (`durationMs`), tool call correlation IDs, and disk verification (`existsSync`).
- **Atomic Session Persistence**: Implemented `AtomicJSONFileAdapter` with `.tmp` writing, `.bak` backup, and corruption recovery.
- **Structured Logger & Diagnostics**: Added `Logger` with secret scrubbing and `CrashDiagnostics` for process error safety.
- **Config Migration**: Introduced `ConfigMigrator` for deterministic configuration upgrades.
- **CI/CD Pipeline**: GitHub Actions workflows for testing, typechecking, linting, building, and automated release validation.

### Changed
- Refactored `ProviderResilienceService` to integrate `ProviderHealthManager` and explicit user fallback messages.
- Updated documentation suite (`ARCHITECTURE.md`, `TROUBLESHOOTING.md`, `SECURITY.md`, `CONTRIBUTING.md`, `docs/*`).

---

## [1.0.0] - 2026-06-12

### Added
- Initial MVP release of ARPCODE terminal AI assistant.
- Ink TUI interface with Header, Chat, Input, Sidebar, and Overlays.
- Support for OpenRouter, Ollama, Groq, and Gemini AI providers.
- Built-in tools: `read_file`, `write_file`, `edit_file`, `search_files`, `list_dir`, `run_command`.
- Project analysis & `AGENTS.md` generation.
- Session persistence via LowDB.
