import { AppError, AppErrorOptions } from './AppError.js';

export type SecurityErrorCode =
  | 'PATH_TRAVERSAL'
  | 'COMMAND_INJECTION'
  | 'RESTRICTED_ACCESS'
  | 'PERMISSION_DENIED';

export interface SecurityErrorOptions extends Omit<AppErrorOptions, 'code'> {
  code?: SecurityErrorCode;
  target?: string;
}

export class SecurityError extends AppError {
  public readonly target?: string;

  constructor(options: SecurityErrorOptions) {
    super({
      code: options.code || 'SECURITY_BLOCKED',
      message: options.message,
      userMessage: options.userMessage || `Security Violation: ${options.message}`,
      retryable: false,
      cause: options.cause,
    });

    this.target = options.target;
  }
}
