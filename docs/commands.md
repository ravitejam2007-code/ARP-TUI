# Commands Documentation — ARPCODE

ARPCODE features an interactive TUI command system managed by `CommandRegistry` (`src/core/command-registry.ts`) and executed via `CommandDispatcher` (`src/core/dispatcher.ts`).

---

## 💻 Available Slash Commands

| Command | Usage | Description |
|---------|-------|-------------|
| `/help` | `/help` | Display command help and keyboard shortcut overlay |
| `/models` | `/models` | Open interactive model selection picker |
| `/chat` | `/chat` | Switch TUI to Chat mode (conversational coding) |
| `/plan` | `/plan` | Switch TUI to Plan mode (architectural planning) |
| `/build` | `/build` | Switch TUI to Build mode (automated multi-step code generation) |
| `/init` | `/init` | Analyze current project structure and generate `AGENTS.md` |
| `/connect` | `/connect [provider]` | Configure AI provider credentials and test API connection |
| `/clear` | `/clear` | Clear current chat conversation history |
| `/export` | `/export` | Export active session to Markdown file |
| `/theme` | `/theme [name]` | Cycle or set UI theme (`dark`, `light`, `dracula`, `solarized`) |
| `/exit` | `/exit` or `/quit` | Quit ARPCODE session |

---

## ⌨️ Tab Autocomplete

Pressing `Tab` while typing a slash command (e.g. `/c` + `Tab`) automatically triggers suggestions via `CommandAutocomplete` (`src/core/autocomplete.ts`).
