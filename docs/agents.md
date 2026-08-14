# Agent & Workflow Documentation — ARPCODE

ARPCODE supports three primary operating modes for software engineering tasks: Chat Mode, Plan Mode, and Build Mode.

---

## 🎭 Agent Modes

```text
┌─────────┐              ┌─────────┐              ┌─────────┐
│  CHAT   │              │  PLAN   │              │  BUILD  │
│  Mode   │◄────────────▶│  Mode   │◄────────────▶│  Mode   │
└─────────┘              └─────────┘              └─────────┘
```

### 1. Chat Mode
Interactive conversational agent for code explanation, Q&A, refactoring advice, and small quick edits.

### 2. Plan Mode
Driven by `PlanEngine` (`src/core/plan-engine.ts`). Generates structured implementation plans (`implementation_plan.md`) outlining file changes, user reviews, risks, and verification criteria before code is modified.

### 3. Build Mode
Driven by `BuildEngine` (`src/core/build-engine.ts`). Executes multi-step plan directives, calls tool registry actions (`write_file`, `edit_file`, `run_command`), performs automated compilation checks, and applies self-correction loops on build errors.

---

## 📄 AGENTS.md Integration

Running `/init` analyzes your project structure and generates an `AGENTS.md` file detailing codebase architecture, technology stack, build commands, and coding guidelines for AI assistant context alignment.
