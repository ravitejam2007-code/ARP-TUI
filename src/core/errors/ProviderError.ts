import { AppError, AppErrorOptions } from './AppError.js';

export type ProviderErrorCode =
  | 'AUTH_FAILED'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'MODEL_NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'INVALID_RESPONSE';

export interface ProviderErrorOptions extends Omit<AppErrorOptions, 'code'> {
  code: ProviderErrorCode;
  providerId?: string;
}

export class ProviderError extends AppError {
  public readonly providerId?: string;

  constructor(options: ProviderErrorOptions) {
    const isRetryable =
      options.retryable ??
      (options.code === 'RATE_LIMITED' ||
        options.code === 'TIMEOUT' ||
        options.code === 'NETWORK_ERROR');

    super({
      ...options,
      retryable: isRetryable,
    });

    this.providerId = options.providerId;
  }
}
