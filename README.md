# ARP Code

Terminal AI Assistant — open source, free, lives in your CLI.

[![npm version](https://img.shields.io/npm/v/arp-code.svg)](https://www.npmjs.com/package/arp-code)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen.svg)](https://nodejs.org)

## Features

- **Rich TUI** — Beautiful terminal interface with React + Ink
- **Multi-Provider** — OpenRouter, Ollama (local), Groq, and Gemini
- **Plan/Build/Chat Modes** — Structured workflows for code generation
- **6 Built-in Tools** — read_file, write_file, edit_file, search_files, list_dir, run_command
- **Free Tier** — No subscription fees, multiple free provider options
- **Privacy-First** — Run locally with Ollama, no data leaves your machine
- **Cross-Platform** — Works on macOS, Windows, and Linux

## Installation

```bash
npm install -g arp-code
```

## Quick Start

```bash
# Launch ARP Code
arp-code

# Or use the short alias
arpcode
```

### First Run

On first launch, ARP Code will guide you through:
1. Selecting an AI provider (OpenRouter, Ollama, Groq, or Gemini)
2. Entering your API key (if using cloud providers)
3. Testing the connection

### CLI Options

```bash
arp-code --help              # Show help
arp-code --version           # Show version
arp-code --api-key <key>     # Set OpenRouter API key
arp-code --model <model>     # Set default model
```

## Slash Commands

| Command | Description |
|---------|-------------|
| `/help` | Show help overlay |
| `/models` | Open model picker |
| `/chat` | Switch to Chat mode |
| `/plan` | Switch to Plan mode |
| `/build` | Switch to Build mode |
| `/init` | Analyze project & generate AGENTS.md |
| `/clear` | Clear conversation |
| `/export` | Export to Markdown |
| `/connect` | Configure provider |
| `/exit` | Quit |

## Providers

### OpenRouter (Default)
- Free-tier models available
- Sign up at [openrouter.ai](https://openrouter.ai)

### Ollama (Local)
- 100% private, runs on your machine
- Install from [ollama.com](https://ollama.com)

### Groq
- Free-tier with fast inference
- Get API key at [groq.com](https://groq.com)

### Gemini
- Google's AI models
- Free tier available

## Configuration

ARP Code stores configuration at `~/.arp-code/config.json`. You can:

- Change themes (`/theme`)
- Toggle sidebar visibility
- Configure provider settings
- Adjust temperature and other parameters

## Development

```bash
# Clone the repository
git clone https://github.com/ravitejam2007-code/ARP-TUI.git
cd ARP-TUI

# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Lint code
npm run lint

# Type check
npm run typecheck
```

## Architecture

```
src/
├── cli.ts                 # CLI entry point
├── components/            # React/Ink UI components
│   ├── App.tsx           # Main application
│   ├── Chat.tsx          # Chat interface
│   ├── Input.tsx         # User input
│   ├── Sidebar.tsx       # Stats & status
│   └── ...
├── core/                  # Business logic
│   ├── llm.ts           # LLM interface
│   ├── tools.ts         # Tool implementations
│   ├── store.ts         # Zustand state
│   └── ...
├── providers/             # LLM provider implementations
│   ├── openrouter.ts
│   ├── ollama.ts
│   ├── groq.ts
│   └── gemini.ts
└── utils/                 # Utilities
    ├── config.ts         # Configuration
    └── ...
```

## Documentation

Explore our comprehensive production documentation:

- 🏗️ **[Architecture Overview](ARCHITECTURE.md)** — High-level diagram and component breakdown
- 📖 **[User & Slash Commands Guide](docs/commands.md)** — Slash commands and mode navigation
- ⚙️ **[Configuration & Migration Guide](docs/configuration.md)** — Config schema, encryption, and environment overrides
- 🌐 **[AI Providers Documentation](docs/providers.md)** — Setup, rate limits, health tracking, and failover
- 🛠️ **[Tools & Safety Reference](docs/tools.md)** — Built-in tool parameters and security safeguards
- 🎭 **[Agent Modes & Workflows](docs/agents.md)** — Chat, Plan, and Build mode execution flows
- 💻 **[Development & Debugging](docs/development.md)** — Local setup, test scripts, and CI guidelines
- 🔧 **[Troubleshooting Guide](TROUBLESHOOTING.md)** — Common error codes, diagnostic solutions, and fixes
- 🔒 **[Security Policy](SECURITY.md)** — Secret scrubbing, path protection, and vulnerability reporting
- 📝 **[Changelog](CHANGELOG.md)** — Release history and semantic versioning notes

## Roadmap

See our detailed [Master Roadmap](ROADMAP.md) for current phase status and release plans.

- **Phase 0 — Safety & Honesty**: ✅ Complete
- **Phase 1 — Architecture Unification**: ✅ Complete
- **Phase 2 — Reliability, Performance & Context Intelligence**: ✅ Complete
- **Phase 3 — Production Engineering & Release Infrastructure**: ✅ Complete
- **Phase 4 — Distribution & Ecosystem**: ✅ Complete
- **Phase 5 — Advanced AI & Developer Intelligence**: ✅ Complete
- **Phase 6 — Extensibility / Plugin & MCP Platform**: 🔵 Next

## Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) first.

## License

MIT © ARPCODE Contributors

## Support

- [GitHub Issues](https://github.com/ravitejam2007-code/ARP-TUI/issues)
- [Discord Community](https://discord.gg/arpcode)
