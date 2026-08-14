import { AppError, AppErrorOptions } from './AppError.js';

export type SessionErrorCode =
  | 'LOAD_FAILED'
  | 'SAVE_FAILED'
  | 'CORRUPTED'
  | 'INVALID_SCHEMA'
  | 'RECOVERY_FAILED';

export interface SessionErrorOptions extends Omit<AppErrorOptions, 'code'> {
  code: SessionErrorCode;
  sessionId?: string;
}

export class SessionError extends AppError {
  public readonly sessionId?: string;

  constructor(options: SessionErrorOptions) {
    super({
      ...options,
      retryable: options.retryable ?? (options.code === 'SAVE_FAILED' || options.code === 'LOAD_FAILED'),
    });

    this.sessionId = options.sessionId;
  }
}
