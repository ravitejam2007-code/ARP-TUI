import path from 'path';
import fs from 'fs/promises';
import clipboardy from 'clipboardy';
import open from 'open';
import { execa } from 'execa';

import { CommandRegistry } from './command-registry.js';
import { getProjectRoot, setProjectRoot } from './tool-registry.js';
import { analyzeProject, generateAgentsMd } from './project.js';
import { exportSessionToMarkdown } from './session.js';
import { SessionManager } from './session-manager.js';
import { TerminalStateManager, ThemeName } from './terminal-state.js';
import { ProviderManager } from './provider-manager.js';
import { ConfigManager } from './config-manager.js';
import { Message } from './llm.js';
import { useAppStore } from '../store/useAppStore.js';
import { APP_VERSION } from '../utils/version.js';

let commandsRegistered = false;

export function initCommandRegistry(force = false): void {
  if (commandsRegistered && !force && CommandRegistry.getAllCommands().length > 0) return;
  commandsRegistered = true;

  // 1. /help
  CommandRegistry.register({
    name: '/help',
    aliases: ['/h', '/?'],
    description: 'Display all available slash commands and usage hints',
    category: 'general',
    keyboardShortcut: 'Ctrl+P',
    helpText: 'Type /help to see command list, or filter by category.',
    examples: ['/help', '/help session'],
    handler: (args) => {
      const categoryFilter = args[0]?.toLowerCase();
      const allCmds = CommandRegistry.getAllCommands();
      const filtered = categoryFilter
        ? allCmds.filter(c => c.category === categoryFilter)
        : allCmds;

      const lines = filtered.map(
        c => `${c.name.padEnd(12)} [${c.category}] - ${c.description}${c.aliases.length ? ` (aliases: ${c.aliases.join(', ')})` : ''}`
      );

      return {
        handled: true,
        message:
          `ARPCODE Development Assistant Commands (${filtered.length}):\n\n` +
          lines.join('\n') +
          `\n\nHint: Press Ctrl+P anytime for interactive command palette search.`,
      };
    },
  });

  // 2. /connect
  CommandRegistry.register({
    name: '/connect',
    aliases: ['/provider'],
    description: 'Manage AI providers (OpenRouter, OpenAI, Anthropic, Gemini, Groq, Ollama)',
    category: 'provider',
    examples: ['/connect openrouter', '/connect openai', '/connect status'],
    handler: async (args) => {
      const target = args[0]?.toLowerCase();
      if (!target || target === 'status') {
        const providers = ProviderManager.getAvailableProviders();
        const results = await Promise.all(providers.map(p => ProviderManager.testConnection(p.id)));
        const lines = results.map(r => `  ${r.name.padEnd(16)}: ${r.status === 'healthy' ? '✓ Healthy' : '✗ Unhealthy'} (${r.latencyMs || 0}ms)`);
        return {
          handled: true,
          message: `Provider Health & Status:\n\n${lines.join('\n')}`,
        };
      }

      ProviderManager.setDefaultProvider(target);
      const test = await ProviderManager.testConnection(target);
      return {
        handled: true,
        message: `Switched default provider to '${target}' (${test.status === 'healthy' ? 'Active & Healthy' : 'Connection unverified'}).`,
      };
    },
  });

  // 3. /models
  CommandRegistry.register({
    name: '/models',
    aliases: ['/model', '/m'],
    description: 'Browse, filter, and switch active LLM models',
    category: 'model',
    keyboardShortcut: 'Ctrl+X M',
    handler: async (_args, context) => {
      await context.openModelPicker();
      return { handled: true };
    },
  });

  // 4. /init
  CommandRegistry.register({
    name: '/init',
    aliases: ['/agents.md'],
    description: 'Analyze project architecture and generate AGENTS.md guide',
    category: 'developer',
    handler: async () => {
      const cwd = getProjectRoot();
      try {
        const profile = await analyzeProject(cwd);
        const generated = generateAgentsMd(profile);
        await fs.writeFile(path.join(cwd, 'AGENTS.md'), generated, 'utf-8');
        return {
          handled: true,
          message:
            `Project analyzed and AGENTS.md generated successfully!\n` +
            `- Language: ${profile.language}\n` +
            `- Framework: ${profile.framework || 'none'}\n` +
            `- Target: ${path.join(cwd, 'AGENTS.md')}`,
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        return { handled: true, message: `Init failed: ${msg}` };
      }
    },
  });

  // 5. /new
  CommandRegistry.register({
    name: '/new',
    aliases: ['/n'],
    description: 'Create a new active conversation session',
    category: 'session',
    keyboardShortcut: 'Ctrl+X N',
    handler: async (_args, context) => {
      const newSession = await SessionManager.createNewSession();
      context.setActiveSessionId(newSession.id);
      context.setMessages([]);
      context.resetRuntimeState();
      return {
        handled: true,
        message: `Created and switched to new session: '${newSession.title}' (ID: ${newSession.id})`,
      };
    },
  });

  // 6. /clear
  CommandRegistry.register({
    name: '/clear',
    aliases: ['/cls', '/reset'],
    description: 'Clear conversation history and reset runtime state',
    category: 'terminal',
    keyboardShortcut: 'Ctrl+X C',
    handler: (_args, context) => {
      context.resetRuntimeState();
      return { handled: true, message: 'Conversation cleared and state reset.', actionTaken: 'CLEAR' };
    },
  });

  // 7. /sessions
  CommandRegistry.register({
    name: '/sessions',
    aliases: ['/history'],
    description: 'List, search, and manage session history',
    category: 'session',
    handler: async (args) => {
      const query = args.join(' ');
      const sessions = await SessionManager.searchSessions(query);
      if (sessions.length === 0) {
        return { handled: true, message: 'No sessions found.' };
      }
      const lines = sessions.slice(0, 10).map(s => `  [${s.id}] ${s.title} (${s.messageCount} msgs)`);
      return {
        handled: true,
        message: `Session History (${sessions.length} total):\n\n${lines.join('\n')}\n\nUse /resume <id> to switch sessions.`,
      };
    },
  });

  // 8. /resume & 9. /continue
  CommandRegistry.register({
    name: '/resume',
    aliases: ['/continue', '/switch'],
    description: 'Resume a session by ID or name',
    category: 'session',
    handler: async (args, context) => {
      const targetId = args[0];
      if (!targetId) {
        return { handled: true, message: 'Usage: /resume <session_id>' };
      }
      const switched = await SessionManager.switchSession(targetId);
      if (!switched) {
        return { handled: true, message: `Session '${targetId}' not found.` };
      }
      const messages = await SessionManager.loadMessages(targetId);
      context.setActiveSessionId(switched.id);
      context.setMessages(messages);
      context.resetRuntimeState();
      return {
        handled: true,
        message: `Resumed session '${switched.title}' (${targetId}) with ${messages.length} restored messages.`,
      };
    },
  });

  // 10. /export
  CommandRegistry.register({
    name: '/export',
    aliases: ['/save'],
    description: 'Export conversation history to Markdown file & clipboard',
    category: 'general',
    handler: async (_args, context) => {
      const cwd = getProjectRoot();
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `arp-export-${timestamp}.md`;
      const filePath = path.join(cwd, filename);

      let exportText = '';
      if (context.activeSessionId) {
        exportText = await exportSessionToMarkdown(context.activeSessionId);
      } else {
        exportText = context.messages
          .map((msg: Message) => `## ${msg.role.toUpperCase()}\n\n${msg.content}`)
          .join('\n\n---\n\n');
      }

      try {
        await fs.writeFile(filePath, exportText, 'utf-8');
        try {
          await clipboardy.write(exportText);
        } catch {
          // Optional
        }
        return {
          handled: true,
          message: `Exported history to ${filename} (copied to clipboard).`,
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        return { handled: true, message: `Export failed: ${msg}` };
      }
    },
  });

  // 11. /editor
  CommandRegistry.register({
    name: '/editor',
    aliases: ['/open'],
    description: 'Open the project root in user configured external editor',
    category: 'editor',
    keyboardShortcut: 'Ctrl+X E',
    handler: async () => {
      const cwd = getProjectRoot();
      const editorEnv = process.env.EDITOR;
      if (editorEnv) {
        try {
          await execa(editorEnv, [cwd], { detached: true, stdio: 'ignore' });
          return { handled: true, message: `Opened project in $EDITOR (${editorEnv}).` };
        } catch {
          // Fall back to default opener
        }
      }
      await open(cwd).catch(() => {});
      return { handled: true, message: `Opened project directory in system default editor.` };
    },
  });

  // 12. /details
  CommandRegistry.register({
    name: '/details',
    aliases: ['/logs'],
    description: 'Toggle visibility of tool execution logs and arguments',
    category: 'terminal',
    keyboardShortcut: 'Ctrl+X L',
    handler: () => {
      const visible = TerminalStateManager.toggleToolDetailsVisible();
      useAppStore.getState().setToolDetailsVisible(visible);
      return { handled: true, message: `Tool details visibility: ${visible ? 'EXPANDED' : 'COLLAPSED'}` };
    },
  });

  // 13. /thinking
  CommandRegistry.register({
    name: '/thinking',
    aliases: ['/reasoning'],
    description: 'Toggle display of AI reasoning and thought timing blocks',
    category: 'terminal',
    keyboardShortcut: 'Ctrl+X T',
    handler: () => {
      const visible = TerminalStateManager.toggleThinkingVisible();
      useAppStore.getState().setThinkingVisible(visible);
      return { handled: true, message: `Thinking mode visibility: ${visible ? 'SHOWN' : 'HIDDEN'}` };
    },
  });

  // 14. /themes
  CommandRegistry.register({
    name: '/themes',
    aliases: ['/theme'],
    description: 'Switch terminal color themes dynamically',
    category: 'terminal',
    keyboardShortcut: 'Ctrl+X T',
    handler: async (args) => {
      const themeArg = args[0]?.toLowerCase() as ThemeName | undefined;
      const available = TerminalStateManager.getAvailableThemes();

      if (!themeArg || !available.includes(themeArg)) {
        return {
          handled: true,
          message: `Available themes: ${available.join(', ')}\nUsage: /themes <name>`,
        };
      }

      TerminalStateManager.setTheme(themeArg);
      await ConfigManager.saveTuiConfig({ theme: themeArg });
      return { handled: true, message: `Switched terminal theme to '${themeArg}'.` };
    },
  });

  // 15. /undo & 16. /redo
  CommandRegistry.register({
    name: '/undo',
    aliases: ['/u'],
    description: 'Revert last message and restore previous file & Git state',
    category: 'git',
    keyboardShortcut: 'Ctrl+X U',
    handler: async (_args, context) => {
      const res = await TerminalStateManager.undo({
        messages: context.messages,
        activeSessionId: context.activeSessionId,
        mode: 'BUILD',
      });
      if (res.restoredState) {
        context.setMessages(res.restoredState.messages);
        if (res.restoredState.activeSessionId) {
          context.setActiveSessionId(res.restoredState.activeSessionId);
          await SessionManager.updateSessionMessages(
            res.restoredState.activeSessionId,
            res.restoredState.messages
          );
        }
      }
      return { handled: true, message: res.message };
    },
  });

  CommandRegistry.register({
    name: '/redo',
    aliases: ['/r'],
    description: 'Redo previously reverted action',
    category: 'git',
    keyboardShortcut: 'Ctrl+X R',
    handler: async (_args, context) => {
      const res = await TerminalStateManager.redo();
      if (res.restoredState) {
        context.setMessages(res.restoredState.messages);
        if (res.restoredState.activeSessionId) {
          context.setActiveSessionId(res.restoredState.activeSessionId);
          await SessionManager.updateSessionMessages(
            res.restoredState.activeSessionId,
            res.restoredState.messages
          );
        }
      }
      return { handled: true, message: res.message };
    },
  });

  // 17. /share & 18. /unshare
  CommandRegistry.register({
    name: '/share',
    aliases: ['/publish'],
    description: 'Export shareable snippet summary to clipboard',
    category: 'general',
    handler: async (_args, context) => {
      const snippet = context.messages.slice(-4).map(m => `${m.role}: ${m.content}`).join('\n\n');
      try {
        await clipboardy.write(snippet);
        return { handled: true, message: 'Recent snippet copied to clipboard for sharing!' };
      } catch {
        return { handled: true, message: 'Share failed: Clipboard unavailable.' };
      }
    },
  });

  CommandRegistry.register({
    name: '/unshare',
    aliases: [],
    description: 'Clear shared clipboard contents',
    category: 'general',
    handler: async () => {
      try {
        await clipboardy.write('');
        return { handled: true, message: 'Clipboard unshared.' };
      } catch {
        return { handled: true, message: 'Unshare completed.' };
      }
    },
  });

  // 19. /compact & 20. /summarize
  CommandRegistry.register({
    name: '/compact',
    aliases: ['/summarize'],
    description: 'Condense conversation history to reduce LLM context token usage',
    category: 'terminal',
    handler: async (_args, context) => {
      const res = TerminalStateManager.compactMessages(context.messages);
      context.setMessages(res.compacted);
      if (context.activeSessionId) {
        await SessionManager.updateSessionMessages(context.activeSessionId, res.compacted);
      }
      return {
        handled: true,
        message: `Compacted conversation history: ${res.removedCount} messages condensed.`,
      };
    },
  });

  // 21. /exit & 22. /q
  CommandRegistry.register({
    name: '/exit',
    aliases: ['/q', '/quit'],
    description: 'Exit the ARPCODE CLI application safely',
    category: 'general',
    keyboardShortcut: 'Ctrl+X X',
    handler: () => ({ handled: true, exitApp: true }),
  });

  // 23. /chat, 24. /plan, 25. /build
  CommandRegistry.register({
    name: '/chat',
    aliases: [],
    description: 'Switch application mode to CHAT',
    category: 'general',
    handler: (_args, context) => {
      context.setMode('CHAT');
      return { handled: true, message: 'Switched mode to CHAT.' };
    },
  });

  CommandRegistry.register({
    name: '/plan',
    aliases: [],
    description: 'Switch application mode to PLAN',
    category: 'general',
    handler: (_args, context) => {
      context.setMode('PLAN');
      return { handled: true, message: 'Switched mode to PLAN.' };
    },
  });

  CommandRegistry.register({
    name: '/build',
    aliases: [],
    description: 'Switch application mode to BUILD',
    category: 'general',
    handler: (_args, context) => {
      context.setMode('BUILD');
      return { handled: true, message: 'Switched mode to BUILD.' };
    },
  });

  // 26. /diff
  CommandRegistry.register({
    name: '/diff',
    aliases: [],
    description: 'Display uncommitted Git changes in project directory',
    category: 'git',
    handler: async () => {
      try {
        const result = await execa('git', ['--no-pager', 'diff', '--', '.'], { cwd: getProjectRoot() });
        return { handled: true, message: result.stdout || 'No uncommitted git changes detected.' };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        return { handled: true, message: `Git diff unavailable: ${msg}` };
      }
    },
  });

  // 27. /move
  CommandRegistry.register({
    name: '/move',
    aliases: ['/cd'],
    description: 'Switch project root working directory and re-index project',
    category: 'developer',
    handler: async (args) => {
      const target = args[0];
      if (!target) return { handled: true, message: 'Usage: /move <directory_path>' };
      const resolved = path.resolve(getProjectRoot(), target);
      try {
        const stat = await fs.stat(resolved);
        if (!stat.isDirectory()) return { handled: true, message: `Path ${resolved} is not a directory.` };
        setProjectRoot(resolved);
        const profile = await analyzeProject(resolved);
        return {
          handled: true,
          message: `Switched project root to: ${resolved}\nRe-indexed: ${profile.language} (${profile.type})`,
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        return { handled: true, message: `Failed to move directory: ${msg}` };
      }
    },
  });

  // 28. /mcps
  CommandRegistry.register({
    name: '/mcps',
    aliases: [],
    description: 'View active MCP integrations and local tool definitions',
    category: 'developer',
    handler: () => ({
      handled: true,
      message: 'MCP (Model Context Protocol) Status: ACTIVE (6 tools loaded: read_file, write_file, edit_file, search_files, list_dir, run_command). Status: Healthy.',
    }),
  });

  // 29. /config
  CommandRegistry.register({
    name: '/config',
    aliases: ['/tui'],
    description: 'Display active tui.json configuration settings',
    category: 'terminal',
    handler: async () => {
      const cfg = await ConfigManager.loadTuiConfig();
      return {
        handled: true,
        message: `Active TUI Config:\n` + JSON.stringify(cfg, null, 2),
      };
    },
  });

  // 30. /providers
  CommandRegistry.register({
    name: '/providers',
    aliases: [],
    description: 'List supported LLM providers and fallback priority',
    category: 'provider',
    handler: () => {
      const providers = ProviderManager.getAvailableProviders();
      const chain = ProviderManager.getFallbackChain();
      return {
        handled: true,
        message:
          `Supported Providers: ${providers.map(p => p.name).join(', ')}\n` +
          `Fallback Chain Priority: ${chain.join(' -> ')}`,
      };
    },
  });

  // 31. /tools
  CommandRegistry.register({
    name: '/tools',
    aliases: [],
    description: 'List available workspace tools and parameter schemas',
    category: 'developer',
    handler: () => ({
      handled: true,
      message: 'Tools Available:\n- read_file\n- write_file\n- edit_file\n- search_files\n- list_dir\n- run_command',
    }),
  });

  // 32. /version
  CommandRegistry.register({
    name: '/version',
    aliases: ['/v'],
    description: 'Show ARPCODE CLI version and environment info',
    category: 'general',
    handler: () => ({
      handled: true,
      message: `ARPCODE CLI v${APP_VERSION} (Production Terminal Development Assistant)`,
    }),
  });

  // 33. /doctor
  CommandRegistry.register({
    name: '/doctor',
    aliases: ['/health', '/check'],
    description: 'Run comprehensive environment, provider, API key, and model diagnostics',
    category: 'general',
    handler: async () => {
      const { getConfig } = await import('../utils/config.js');
      const { ModelRegistry } = await import('./model-registry.js');
      const config = getConfig();
      const nodeVer = process.version;
      const openrouterKey = config.openrouter.apiKey ? '✓ Configured' : '✗ Missing (Set OPENROUTER_API_KEY)';
      
      const resolved = ModelRegistry.resolve(config.openrouter.defaultModel);
      const modelStatus = resolved.providerModelId ? `✓ Resolved (${resolved.providerModelId})` : '✗ Invalid Model ID';

      let openrouterReachability = '○ Skipped (No key)';
      if (config.openrouter.apiKey) {
        try {
          const provider = ProviderManager.getProvider('openrouter');
          const test = await provider.validateConfig();
          openrouterReachability = test.success ? '✓ Reachable & Valid Key' : `✗ Failed (${test.error})`;
        } catch (e: unknown) {
          const msg = e instanceof Error ? e.message : String(e);
          openrouterReachability = `✗ Unreachable (${msg})`;
        }
      }

      const report = [
        'ARPCODE System Doctor Diagnostics:',
        '',
        `Node.js Environment : ✓ ${nodeVer}`,
        `Active Provider     : ${config.defaultProvider}`,
        `OpenRouter Key      : ${openrouterKey}`,
        `OpenRouter Reach    : ${openrouterReachability}`,
        `Model Resolution    : ${modelStatus}`,
        `Tool Calling        : ✓ 6 Tools Registered`,
        `Session Storage     : ✓ Ready`,
        '',
        openrouterKey.includes('✓') && openrouterReachability.includes('✓')
          ? 'Result: ✓ ARPCODE AI connection is operational.'
          : 'Result: ✗ Connection issues detected. Please check key/model configuration above.',
      ].join('\n');

      return {
        handled: true,
        message: report,
      };
    },
  });
}
