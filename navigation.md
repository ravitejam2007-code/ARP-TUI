# Navigation & User Flow — ARPCODE

> **Project**: ARPCODE — Terminal AI Assistant  
> **Date**: 2026-06-12

---

## 1. Application States

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   LAUNCH        │────▶│   ONBOARDING    │────▶│   MAIN TUI      │
│  (CLI parse)    │     │  (First run)    │     │  (Interactive)  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                                        │
                              ┌─────────────────────────┼─────────────────────────┐
                              ▼                         ▼                         ▼
                        ┌─────────┐              ┌─────────┐              ┌─────────┐
                        │  CHAT   │              │  PLAN   │              │  BUILD  │
                        │  Mode   │◄────────────▶│  Mode   │◄────────────▶│  Mode   │
                        └─────────┘              └─────────┘              └─────────┘
                              │                         │                         │
                              ▼                         ▼                         ▼
                        ┌─────────┐              ┌─────────┐              ┌─────────┐
                        │ /share  │              │ /undo   │              │ /redo   │
                        │ /init   │              │ /reset  │              │ /export │
                        │ /connect│              │ /diff   │              │ /commit │
                        └─────────┘              └─────────┘              └─────────┘
```

---

## 2. Launch Flow

### 2.1 CLI Entry Points

```bash
# Direct launch (current directory)
arppcode

# Initialize new project
arppcode init
arppcode /init

# Connect provider
arppcode connect <provider>
arppcode /connect

# With specific provider
arppcode --provider ollama --model llama3.1

# Version
arppcode --version
arppcode -v

# Help
arppcode --help
arppcode -h
```

### 2.2 Launch Sequence

```
1. Parse CLI args (Commander.js)
   ├── If --version → Print version & exit
   ├── If --help → Print help & exit
   ├── If init → Run initialization flow
   └── Else → Continue to TUI

2. Load Config (~/.arppcode/config.json)
   ├── If missing → Trigger Onboarding
   └── If present → Validate with Zod schema

3. Check Provider Connection
   ├── If no API keys configured → Show /connect prompt
   └── If configured → Test connectivity

4. Initialize Ink TUI
   ├── Detect terminal capabilities (colors, images, mouse)
   ├── Load theme
   └── Render App component
```

---

## 3. Onboarding Flow (First Run)

```
┌─────────────────────────────────────────────────────────────┐
│  🎉 Welcome to ARPCODE!                                   │
│                                                             │
│  Let's get you set up in 3 steps:                           │
│                                                             │
│  Step 1/3: Choose your AI Provider                          │
│  ┌─────────────────────────────────────────┐                │
│  │ ○ Ollama (Local, Free, Private)        │                │
│  │ ○ Groq (Fast, Free tier)               │                │
│  │ ○ Google Gemini (1,500 req/day free)   │                │
│  │ ○ GitHub Models (Free beta)            │                │
│  │ ○ OpenRouter (Universal access)        │                │
│  │ ○ Custom (Bring your own API)          │                │
│  └─────────────────────────────────────────┘                │
│                                                             │
│  [↑/↓ Navigate] [Enter Select] [q Quit]                     │
└─────────────────────────────────────────────────────────────┘
```

### 3.1 Provider Setup Steps

| Provider | Step 2 | Step 3 |
|----------|--------|--------|
| **Ollama** | Check `localhost:11434` | Pull recommended model |
| **Groq** | Paste API key | Verify key |
| **Gemini** | Paste API key | Verify key |
| **GitHub Models** | Paste GitHub token | Verify token |
| **OpenRouter** | Paste API key | Verify key |
| **Custom** | Enter base URL + key | Test endpoint |

### 3.2 Completion

```
┌─────────────────────────────────────────────────────────────┐
│  ✅ Setup Complete!                                         │
│                                                             │
│  Provider: Ollama                                           │
│  Model: llama3.1                                           │
│  Status: Connected ✓                                      │
│                                                             │
│  Quick tips:                                                │
│  • Press TAB to toggle Plan/Build mode                      │
│  • Type /help for all commands                              │
│  • Press ESC to interrupt the AI                            │
│  • Drag images into terminal for vision analysis            │
│                                                             │
│  Press Enter to start coding...                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 4. Main TUI Layout Navigation

### 4.1 Layout Grid

```
┌──────────────────────────────────────────────────────────────┐
│ [R1] Header: ARPCODE Brand + Current Project               │
├──────────────────────────────────────────────────────────────┤
│ [R2-R(n-3)]                                                  │
│  ┌──────────────────────────┐  ┌─────────────────────────┐   │
│  │                          │  │                         │   │
│  │    Chat / Messages       │  │    Sidebar / Context    │   │
│  │    (70% width)           │  │    (30% width)          │   │
│  │                          │  │    - File tree          │   │
│  │                          │  │    - Active tools       │   │
│  │                          │  │    - Token usage        │   │
│  │                          │  │    - Model info         │   │
│  └──────────────────────────┘  └─────────────────────────┘   │
├──────────────────────────────────────────────────────────────┤
│ [R(n-2)] Input Bar                                          │
│  ❯ [User input here...]                    [PLAN] [BUILD]   │
├──────────────────────────────────────────────────────────────┤
│ [R(n-1)] Status Bar                                         │
│  ESC:interrupt  TAB:mode  CTRL+T:variants  CTRL+P:commands│
└──────────────────────────────────────────────────────────────┘
```

### 4.2 Focus Navigation

| Key | Action | Context |
|-----|--------|---------|
| `Tab` | Toggle Plan ↔ Build mode | Global |
| `↑/↓` | Scroll chat history | Chat focus |
| `Ctrl+L` | Clear chat | Global |
| `Ctrl+T` | Switch model variant | Global |
| `Ctrl+P` | Command palette | Global |
| `Esc` | Interrupt AI / Cancel | Global |
| `Ctrl+C` | Quit application | Global |
| `Ctrl+S` | Save conversation | Global |
| `/` | Focus input + prefix `/` | Global |
| `?` | Show help overlay | Global |

---

## 5. Chat Mode Navigation

### 5.1 Message Types

```
┌─────────────────────────────────────────────────────────────┐
│  💬 User Message                                            │
│  How do I implement auth in this project?                   │
├─────────────────────────────────────────────────────────────┤
│  🤖 AI Response                                             │
│  I'll analyze the codebase to understand the auth setup.    │
│                                                             │
│  🔧 Using tool: search_files                                │
│  Pattern: "auth|login|session"                              │
│  Results: 3 matches found                                   │
│                                                             │
│  📄 Reading file: src/middleware/auth.ts                    │
│  ```typescript                                              │
│  export const authenticate = (req, res, next) => {          │
│    // ... implementation                                    │
│  }                                                          │
│  ```                                                        │
│                                                             │
│  Based on the existing pattern, here's how to add auth...   │
└─────────────────────────────────────────────────────────────┘
```

### 5.2 Message Interactions

| Action | Key / Gesture | Result |
|--------|--------------|--------|
| Copy message | `c` (on selected) | Copy to clipboard |
| Edit message | `e` (user msg) | Edit and resend |
| Delete message | `d` | Remove from history |
| Expand code | `Enter` (on code block) | Full-screen code view |
| Copy code | `y` (on code block) | Copy code snippet |
| Image view | `Enter` (on image) | Full-screen image |
| Scroll up | `↑` / `PgUp` | Previous messages |
| Scroll down | `↓` / `PgDown` | Next messages |
| Jump to bottom | `End` / `G` | Latest message |
| Jump to top | `Home` / `gg` | First message |

---

## 6. Plan Mode Navigation

### 6.1 Plan Mode UI

```
┌─────────────────────────────────────────────────────────────┐
│  📋 PLAN MODE (Read-only)              [TAB to switch]      │
├──────────────────────────────────────────────────────────────┤
│  User: Add a user profile page                                │
├──────────────────────────────────────────────────────────────┤
│  🤖 Plan:                                                    │
│                                                             │
│  1. Create route `/profile` in router                        │
│  2. Add ProfilePage component                                │
│  3. Create profile API endpoint                              │
│  4. Add navigation link in header                            │
│                                                             │
│  Estimated files: 4                                          │
│  Estimated tokens: ~2,500                                    │
│                                                             │
│  [A]pprove plan  [M]odify plan  [C]ancel  [V]iew details     │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 Plan Mode Actions

| Key | Action | Description |
|-----|--------|-------------|
| `a` | Approve | Switch to Build mode and execute |
| `m` | Modify | Edit the plan with feedback |
| `c` | Cancel | Discard plan, return to chat |
| `v` | View | Show detailed file changes preview |
| `1-9` | Toggle step | Enable/disable specific steps |
| `s` | Save plan | Export plan to markdown file |

---

## 7. Build Mode Navigation

### 7.1 Build Mode UI

```
┌─────────────────────────────────────────────────────────────┐
│  🔨 BUILD MODE (Read/Write)            [TAB to switch]      │
├──────────────────────────────────────────────────────────────┤
│  🤖 Executing plan...                                         │
│                                                             │
│  ✅ Step 1/4: Create route `/profile`                        │
│     → Modified: src/router.ts                               │
│                                                             │
│  ⏳ Step 2/4: Add ProfilePage component                      │
│     → Creating: src/pages/ProfilePage.tsx                    │
│     ████████████░░░░░░░░  45%                               │
│                                                             │
│  ⏸ Step 3/4: Pending                                        │
│  ⏸ Step 4/4: Pending                                        │
│                                                             │
│  [ESC] Pause  [CTRL+C] Cancel  [ENTER] Continue             │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 Build Mode Actions

| Key | Action | Description |
|-----|--------|-------------|
| `Esc` | Pause | Pause execution, review changes |
| `Ctrl+C` | Cancel | Abort all changes, git reset |
| `Enter` | Continue | Resume after pause |
| `s` | Skip step | Skip current step, continue next |
| `r` | Retry | Retry failed step |
| `d` | Diff | Show diff of current changes |
| `u` | Undo | Revert last file change |

---

## 8. Command Palette (Ctrl+P)

```
┌─────────────────────────────────────────────────────────────┐
│  Command Palette                              [↑/↓ Navigate] │
│  ❯ __                                                       │
├──────────────────────────────────────────────────────────────┤
│  📁 File Operations                                         │
│    /init          Initialize project                         │
│    /open <file>   Open file in editor                      │
│    /search        Search in codebase                         │
│                                                             │
│  🤖 AI Controls                                             │
│    /plan          Switch to plan mode                        │
│    /build         Switch to build mode                        │
│    /model         Change active model                        │
│    /provider      Switch LLM provider                        │
│    /temperature   Set creativity level                       │
│                                                             │
│  🔄 History & State                                         │
│    /undo          Undo last changes                          │
│    /redo          Redo changes                               │
│    /history       Show conversation history                  │
│    /clear         Clear current chat                         │
│    /save          Save conversation                          │
│    /load          Load conversation                          │
│                                                             │
│  ⚙️  Settings                                               │
│    /theme         Change color theme                         │
│    /config        Edit configuration                         │
│    /connect       Configure provider                         │
│                                                             │
│  📤 Export & Share                                          │
│    /share         Share conversation link                    │
│    /export        Export to markdown                         │
│    /copy          Copy last response                         │
│                                                             │
│  ❓ Help                                                    │
│    /help          Show all commands                          │
│    /shortcuts     Show keyboard shortcuts                    │
│    /about         Show version info                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 9. Sidebar Navigation

### 9.1 Sidebar Sections

```
┌─────────────────────────┐
│ 📂 Project              │
│ ├── src/                │
│ │   ├── components/     │
│ │   ├── pages/          │
│ │   └── utils/          │
│ ├── package.json        │
│ └── AGENTS.md           │
├─────────────────────────┤
│ 🔧 Active Tools           │
│ • read_file (3x)        │
│ • write_file (1x)       │
│ • search_files (2x)     │
├─────────────────────────┤
│ 📊 Token Usage            │
│ Input:  2,341 tokens    │
│ Output: 1,892 tokens    │
│ Total:  4,233 tokens    │
│ Context: 45% used       │
├─────────────────────────┤
│ 🧠 Model Info             │
│ Provider: Ollama        │
│ Model: llama3.1         │
│ Mode: BUILD             │
│ Temperature: 0.7        │
└─────────────────────────┘
```

### 9.2 Sidebar Navigation Keys

| Key | Action |
|-----|--------|
| `→` / `l` | Expand sidebar (if collapsed) |
| `←` / `h` | Collapse sidebar |
| `Tab` (in sidebar) | Cycle through sections |
| `Enter` (on file) | Read file into context |
| `Space` (on file) | Add file to context |
| `o` (on file) | Open in system editor |

---

## 10. Image Input Flow

```
User drags image into terminal
        │
        ▼
┌─────────────────────────┐
│ Detect image file       │
│ Validate format         │
│ (png, jpg, gif, webp)   │
└─────────────────────────┘
        │
        ▼
┌─────────────────────────┐
│ Convert to base64       │
│ Or upload to temp URL   │
│ (if provider requires)  │
└─────────────────────────┘
        │
        ▼
┌─────────────────────────┐
│ Attach to message       │
│ Show thumbnail in chat  │
│ Send with prompt        │
└─────────────────────────┘
```

---

## 11. Undo/Redo Flow

```
┌─────────────────────────────────────────────────────────────┐
│  🔄 Undo/Redo History                                       │
├──────────────────────────────────────────────────────────────┤
│                                                             │
│  [Current State] ◄── You are here                           │
│       │                                                     │
│  ┌────┴────┐                                                │
│  ▼         ▼                                                │
│ [Undo]   [Redo]                                             │
│  │         │                                                 │
│  ▼         ▼                                                 │
│ Git      Git                                                 │
│ commit   reset                                               │
│ HEAD~1   HEAD@{1}                                            │
│                                                             │
│  Commands:                                                  │
│  /undo  → Revert to previous checkpoint                     │
│  /redo  → Reapply reverted changes                          │
│  /diff  → Show changes between states                       │
│                                                             │
│  Note: Each AI operation creates a git checkpoint           │
└─────────────────────────────────────────────────────────────┘
```

---

## 12. Conversation Sharing Flow

```
User types /share
        │
        ▼
┌─────────────────────────┐
│ Serialize conversation  │
│ Strip sensitive data    │
│ (API keys, env vars)    │
└─────────────────────────┘
        │
        ▼
┌─────────────────────────┐
│ Option A: Local export  │
│ Save as .19s file       │
│ Copy to clipboard       │
└─────────────────────────┘
        │
        ▼
┌─────────────────────────┐
│ Option B: Cloud share   │
│ Upload to gist/pastebin │
│ Generate shareable URL  │
│ Copy to clipboard       │
└─────────────────────────┘
```

---

## 13. Keyboard Shortcuts Reference

### 13.1 Global Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+C` | Quit application |
| `Ctrl+D` | Quit (Unix convention) |
| `Esc` | Interrupt AI / Close overlay |
| `Tab` | Toggle Plan/Build mode |
| `Ctrl+T` | Model variant selector |
| `Ctrl+P` | Command palette |
| `Ctrl+L` | Clear screen |
| `Ctrl+S` | Save conversation |
| `Ctrl+O` | Open file in editor |
| `Ctrl+F` | Search in conversation |
| `?` | Show help overlay |
| `/` | Focus input with `/` prefix |

### 13.2 Chat Shortcuts

| Shortcut | Action |
|----------|--------|
| `↑` | Previous message (in history) |
| `↓` | Next message |
| `PgUp` | Scroll up |
| `PgDown` | Scroll down |
| `Home` / `gg` | Jump to first message |
| `End` / `G` | Jump to latest message |
| `c` | Copy selected message |
| `y` | Copy code block |
| `Enter` | Expand selected item |

### 13.3 Input Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+A` | Beginning of line |
| `Ctrl+E` | End of line |
| `Ctrl+U` | Clear line |
| `Ctrl+K` | Delete to end of line |
| `Ctrl+W` | Delete previous word |
| `Ctrl+R` | Search input history |
| `↑` | Previous input history |
| `↓` | Next input history |
| `Tab` | Autocomplete (if suggestions) |

---

## 14. Error & Recovery Flows

```
┌─────────────────────────────────────────────────────────────┐
│  Error Types & Recovery Paths                                │
├──────────────────────────────────────────────────────────────┤
│                                                             │
│  ⚠️  API Error                                              │
│  ├── Rate limited → Auto-retry with backoff                 │
│  ├── Invalid key → Prompt to re-run /connect              │
│  ├── Model unavailable → Suggest alternative model          │
│  └── Timeout → Offer to retry or cancel                   │
│                                                             │
│  ⚠️  Tool Error                                             │
│  ├── File not found → Ask user for correct path             │
│  ├── Permission denied → Suggest sudo or chmod            │
│  ├── Parse error → Show raw output, ask for guidance        │
│  └── Tool timeout → Cancel tool, continue chat            │
│                                                             │
│  ⚠️  Terminal Error                                         │
│  ├── Resize too small → Show compact mode                 │
│  ├── Color unsupported → Fallback to basic colors         │
│  ├── Mouse unsupported → Show keyboard alternatives         │
│  └── Image protocol missing → Show ASCII fallback         │
│                                                             │
│  ⚠️  Git Error                                              │
│  ├── No git repo → Initialize git or skip undo              │
│  ├── Merge conflict → Show conflict, ask to resolve         │
│  └── Dirty working tree → Stash changes or abort          │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

*Document Version: 1.0.0*  
*Last Updated: 2026-06-12*
