# ARPCODE Plugin Architecture Specification

> **Version**: 1.0.0  
> **Status**: Active (Phase 6 Extensibility Platform)

---

## 1. Overview

ARPCODE supports dynamic extensibility through the `ARPPlugin` interface. Third-party developers can extend ARPCODE with:
- **Custom Tools**: Domain-specific action handlers.
- **Custom Commands**: New slash commands and TUI keyboard actions.
- **Custom LLM Providers**: Additional AI model integrations.
- **Custom Themes**: Visual color palettes for the Ink TUI interface.

---

## 2. Plugin Contract

Every plugin must export an object implementing the `ARPPlugin` interface:

```typescript
import { ARPPlugin } from 'arp-code/plugins';

export const MyPlugin: ARPPlugin = {
  metadata: {
    id: 'my-custom-plugin',
    name: 'My Custom Plugin',
    version: '1.0.0',
    permissions: ['tools:register', 'themes:register'],
  },

  async onInit() {
    console.log('Plugin initialized');
  },

  async onShutdown() {
    console.log('Plugin shutting down');
  },

  registerTools() {
    return [
      {
        name: 'custom_tool',
        description: 'Performs a custom action',
        parameters: {},
        execute: async (args) => 'Result',
      },
    ];
  },

  registerThemes() {
    return [
      {
        id: 'neon',
        name: 'Neon Cyber',
        colors: {
          background: '#090a0f',
          foreground: '#f0f0f0',
          primary: '#00ffcc',
          secondary: '#ff007f',
          accent: '#ffe600',
          border: '#00ffcc',
          muted: '#4a4e69',
          error: '#ff2a6d',
          success: '#05ffa1',
        },
      },
    ];
  },
};

export default MyPlugin;
```

---

## 3. Plugin Discovery & Placement

ARPCODE automatically discovers plugins placed in:
- Project-local directory: `.arp/plugins/<plugin-id>/`
- Global home directory: `~/.arp/plugins/<plugin-id>/`

Each plugin directory must contain a valid `package.json` or `index.js` exporting the plugin.

---

## 4. Security & Permissions

Plugins must explicitly declare their required permissions in `metadata.permissions`:
- `tools:register`: Register new tools with ARPCODE.
- `commands:register`: Add slash commands.
- `providers:register`: Add dynamic LLM providers.
- `themes:register`: Add user UI color themes.
- `network:outbound`: Perform outbound HTTP/WebSocket requests.
- `filesystem:read`: Read project workspace files.
- `filesystem:write`: Write or edit project workspace files.
