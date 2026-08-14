import { AppError, AppErrorOptions } from './AppError.js';

export type ToolErrorCode =
  | 'INVALID_ARGUMENTS'
  | 'PERMISSION_DENIED'
  | 'EXECUTION_FAILED'
  | 'TIMEOUT'
  | 'SECURITY_BLOCKED';

export interface ToolErrorOptions extends Omit<AppErrorOptions, 'code'> {
  code: ToolErrorCode;
  toolName?: string;
  toolCallId?: string;
}

export class ToolError extends AppError {
  public readonly toolName?: string;
  public readonly toolCallId?: string;

  constructor(options: ToolErrorOptions) {
    super({
      ...options,
      retryable: options.retryable ?? (options.code === 'TIMEOUT'),
    });

    this.toolName = options.toolName;
    this.toolCallId = options.toolCallId;
  }
}
