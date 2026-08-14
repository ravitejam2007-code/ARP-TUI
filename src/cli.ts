import React from 'react';
import { render } from 'ink';
import { Command } from 'commander';
import { App } from './components/App.js';
import { ApiKeySetupWizard } from './cli/setup-wizard.js';
import { getConfig, updateOpenRouterSettings } from './utils/config.js';
import { ProviderManager } from './core/provider-manager.js';
import { initCommandRegistry } from './core/commands-init.js';
import { APP_VERSION } from './utils/version.js';
import { printExitSummary } from './utils/exit-summary.js';

async function main(): Promise<void> {
  initCommandRegistry();
  const program = new Command();

  program
    .name('arpcode')
    .description('Terminal AI Assistant — open source, free, lives in your CLI')
    .version(`ARPCODE TUI v${APP_VERSION}`, '-v, --version', 'Output the current version')
    .option('-k, --api-key <key>', 'Set OpenRouter API key')
    .option('-m, --model <model>', 'Set default model ID')
    .option('--command <value>', 'Run a command on launch (/help, /models, /plan, /build, /chat)')
    .option('--prompt <value>', 'Run a prompt immediately on startup')
    .option('--update', 'Show package update instructions')
    .action(async (options) => {
      if (options.update) {
        console.log(`\nARPCODE TUI v${APP_VERSION}`);
        console.log(`ARPCODE is installed via npm.\n`);
        console.log(`To update to the latest release, run:\n  npm install -g arp-code\n`);
        process.exit(0);
      }

      if (options.apiKey) {
        updateOpenRouterSettings({ apiKey: options.apiKey });
      }
      if (options.model) {
        updateOpenRouterSettings({ defaultModel: options.model });
      }

      let config = getConfig();
      let keyIsValid = false;

      if (config.onboarded) {
        const activeProvider = config.defaultProvider || 'openrouter';
        const health = await ProviderManager.testConnection(activeProvider);
        if (health.status === 'healthy') {
          keyIsValid = true;
        }
      }

      if (!keyIsValid) {
        const wizard = new ApiKeySetupWizard();
        await wizard.run();
        config = getConfig();
      }

      const instance = render(
        React.createElement(App, {
          initialCommand: options.command,
          initialPrompt: options.prompt,
        })
      );

      await instance.waitUntilExit();
      await printExitSummary();
    });

  program.parse(process.argv);
}

void main();
