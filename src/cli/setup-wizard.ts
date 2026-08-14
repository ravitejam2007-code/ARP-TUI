import chalk from 'chalk';
import boxen from 'boxen';
import readline from 'readline';
import { OpenRouterProvider } from '../providers/openrouter.js';
import { updateOpenRouterSettings, updateConfig, getConfig } from '../utils/config.js';
import { printExitSummary } from '../utils/exit-summary.js';
import { parseError } from '../utils/error-handler.js';

export class ApiKeySetupWizard {
  private baseUrl: string;

  constructor(baseUrl?: string) {
    const config = getConfig();
    this.baseUrl = baseUrl || config.openrouter.baseUrl || 'https://openrouter.ai/api/v1';
  }

  public maskKey(key: string): string {
    if (!key || key.length <= 8) return '********';
    const prefix = key.slice(0, 8);
    const suffix = key.slice(-4);
    return `${prefix}-${'*'.repeat(16)}${suffix}`;
  }

  public async promptForKey(): Promise<string> {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    return new Promise<string>((resolve) => {
      let resolved = false;

      const handleSigint = async () => {
        if (!resolved) {
          resolved = true;
          rl.close();
          await printExitSummary();
          process.exit(0);
        }
      };

      process.once('SIGINT', handleSigint);

      process.stdout.write(chalk.bold.cyan('> '));

      rl.on('line', (line: string) => {
        if (!resolved) {
          resolved = true;
          process.removeListener('SIGINT', handleSigint);
          rl.close();
          resolve(line.trim());
        }
      });

      rl.on('close', () => {
        if (!resolved) {
          resolved = true;
          process.removeListener('SIGINT', handleSigint);
          resolve('');
        }
      });
    });
  }

  public async validateKey(apiKey: string): Promise<{ success: boolean; error?: string }> {
    if (!apiKey) {
      return { success: false, error: 'API key cannot be empty' };
    }

    try {
      const provider = new OpenRouterProvider({ apiKey, baseUrl: this.baseUrl });
      return await provider.validateConfig();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, error: msg };
    }
  }

  public async saveKey(apiKey: string): Promise<void> {
    updateOpenRouterSettings({
      apiKey,
      baseUrl: this.baseUrl,
    });
    updateConfig({
      defaultProvider: 'openrouter',
      onboarded: true,
    });
  }

  public printBanner(): void {
    console.log(
      chalk.cyan(
        boxen('Welcome to ARPCODE CLI', {
          padding: 1,
          margin: 0,
          borderStyle: 'double',
          borderColor: 'cyan',
          width: 72,
          textAlignment: 'center',
        })
      )
    );
    console.log('');
    console.log(chalk.yellow('No OpenRouter API key was found.'));
    console.log('');
    console.log('To use ARPCODE you must provide your own OpenRouter API key.');
    console.log('');
    console.log('Get one from:');
    console.log(chalk.underline.blue('https://openrouter.ai/keys'));
    console.log('');
  }

  public async run(): Promise<boolean> {
    this.printBanner();

    let firstPrompt = true;

    while (true) {
      if (firstPrompt) {
        console.log('Paste your API key:');
        firstPrompt = false;
      } else {
        console.log('');
        console.log('Paste your API key:');
      }

      const inputKey = await this.promptForKey();

      if (!inputKey) {
        console.log('');
        console.log(chalk.red('✗ API key cannot be empty.'));
        console.log(chalk.yellow('Please try again.'));
        continue;
      }

      console.log('');
      console.log(chalk.gray(`Validating key ${this.maskKey(inputKey)}...`));

      const validation = await this.validateKey(inputKey);

      if (validation.success) {
        console.log('');
        console.log(chalk.green('✓ API key verified successfully.'));
        console.log('');
        console.log(chalk.gray('Saving configuration...'));
        await this.saveKey(inputKey);
        console.log('');
        console.log(chalk.green('Launching ARPCODE...'));
        console.log('');
        return true;
      } else {
        console.log('');
        const userErr = parseError(validation.error || 'Invalid API key');
        console.log(chalk.red(userErr.formatted));
        if (userErr.suggestion) {
          console.log(chalk.gray(`💡 ${userErr.suggestion}`));
        }
        console.log(chalk.yellow('\nPlease try again.'));
      }
    }
  }
}
