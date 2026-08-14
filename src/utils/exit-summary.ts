import chalk from 'chalk';
import { getActiveSession } from '../core/session.js';

export const ARPCODE_ASCII = [
  '   _    ____  ____   ____ ___  ____  _____ ',
  '  / \\  |  _ \\|  _ \\ / ___/ _ \\|  _ \\| ____|',
  ' / _ \\ | |_) | |_) | |  | | | | | | |  _|  ',
  '/ ___ \\|  _ <|  __/| |__| |_| | |_| | |___ ',
  '/_/   \\_\\_| \\_\\_|    \\____\\___/|____/|_____|',
].join('\n');

export async function printExitSummary(
  sessionId?: string,
  sessionName?: string,
  createdAt?: string,
  isCancelled: boolean = true
): Promise<void> {
  let activeId = sessionId;
  let title = sessionName;
  let dateStr = createdAt;

  if (!activeId) {
    try {
      const active = await getActiveSession();
      if (active) {
        activeId = active.id;
        title = active.name;
        dateStr = active.createdAt;
      }
    } catch {
      // Fallback
    }
  }

  const finalTitle = title || 'New session';
  const finalDate = dateStr || new Date().toISOString();
  const finalId = activeId || `ses_${Date.now().toString(36)}`;

  console.log('\n' + chalk.bold.gray(ARPCODE_ASCII));

  if (isCancelled) {
    console.log(chalk.yellow('\n🛑 Operation cancelled.'));
    console.log(chalk.gray('Thank you for using ARPCODE CLI.'));
    console.log(chalk.gray('Goodbye!\n'));
  }

  console.log(`${chalk.gray('Session ')}  ${chalk.bold.white(finalTitle)} – ${chalk.gray(finalDate)}`);
  console.log(`${chalk.gray('Continue')}  ${chalk.bold.cyan(`arpcode -s ${finalId}`)}\n`);
}
