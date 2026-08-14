export type RiskLevel = 'SAFE' | 'CONFIRM' | 'DANGEROUS' | 'BLOCKED';

export type ConfirmationHandler = (
  message: string,
  isDestructive: boolean,
  riskLevel?: RiskLevel
) => Promise<boolean>;

let currentHandler: ConfirmationHandler | null = null;

export function registerConfirmationHandler(handler: ConfirmationHandler): void {
  currentHandler = handler;
}

export function unregisterConfirmationHandler(): void {
  currentHandler = null;
}

export function classifyToolRisk(toolName: string, args?: Record<string, unknown>): RiskLevel {
  if (['read_file', 'list_dir', 'search_files'].includes(toolName)) {
    return 'SAFE';
  }

  if (toolName === 'write_file' || toolName === 'edit_file') {
    return 'CONFIRM';
  }

  if (toolName === 'run_command') {
    const cmd = String(args?.command || '').trim();
    if (!cmd) return 'SAFE';
    if (/\b(rm|del|rd|rmdir)\s+-[rRfF]*/i.test(cmd)) return 'DANGEROUS';
    if (/\b(mkfs|dd|fdisk|poweroff|shutdown|reboot)\b/i.test(cmd)) return 'BLOCKED';
    return 'CONFIRM';
  }

  return 'CONFIRM';
}

export async function requestConfirmation(
  actionDescription: string,
  isDestructive: boolean,
  confirmDestructiveConfig: boolean,
  riskLevel: RiskLevel = isDestructive ? 'CONFIRM' : 'SAFE'
): Promise<boolean> {
  if (riskLevel === 'BLOCKED') {
    return false;
  }

  if (riskLevel === 'SAFE' || !isDestructive || !confirmDestructiveConfig) {
    return true;
  }

  if (currentHandler) {
    return await currentHandler(actionDescription, isDestructive, riskLevel);
  }

  // Safety Gate: If confirmation is required by config but no UI handler is registered, deny action.
  return false;
}
