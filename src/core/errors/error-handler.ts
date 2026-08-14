import { AppError } from './AppError.js';
import { ProviderError } from './ProviderError.js';
import { ToolError } from './ToolError.js';
import { SecurityError } from './SecurityError.js';

export function normalizeError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err;
  }

  const message = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number; statusCode?: number })?.status ||
                 (err as { statusCode?: number })?.statusCode;
  const lowerMsg = message.toLowerCase();

  // Authentication errors
  if (status === 401 || lowerMsg.includes('401') || lowerMsg.includes('unauthorized') || lowerMsg.includes('invalid api key')) {
    return new ProviderError({
      code: 'AUTH_FAILED',
      message,
      userMessage: 'API authentication failed. Please check your API key in configuration.',
      retryable: false,
      cause: err,
    });
  }

  // Rate limiting errors
  if (status === 429 || lowerMsg.includes('429') || lowerMsg.includes('rate limit') || lowerMsg.includes('too many requests')) {
    return new ProviderError({
      code: 'RATE_LIMITED',
      message,
      userMessage: 'Provider rate limit reached. Retrying or switching fallback provider...',
      retryable: true,
      cause: err,
    });
  }

  // Server / Unavailable errors (500, 502, 503, 504)
  if (
    status === 500 || status === 502 || status === 503 || status === 504 ||
    lowerMsg.includes('500') || lowerMsg.includes('502') || lowerMsg.includes('503') || lowerMsg.includes('504') ||
    lowerMsg.includes('service unavailable')
  ) {
    return new ProviderError({
      code: 'NETWORK_ERROR',
      message,
      userMessage: 'AI service is temporarily unavailable.',
      retryable: true,
      cause: err,
    });
  }

  // Timeout errors
  if (status === 408 || lowerMsg.includes('timeout') || lowerMsg.includes('etimedout')) {
    return new ProviderError({
      code: 'TIMEOUT',
      message,
      userMessage: 'Connection to AI service timed out.',
      retryable: true,
      cause: err,
    });
  }

  // Network / Connection errors
  if (
    lowerMsg.includes('fetch failed') ||
    lowerMsg.includes('network error') ||
    lowerMsg.includes('econnrefused') ||
    lowerMsg.includes('econnreset') ||
    lowerMsg.includes('socket hang up') ||
    lowerMsg.includes('enotfound')
  ) {
    return new ProviderError({
      code: 'NETWORK_ERROR',
      message,
      userMessage: 'Network connection error while contacting AI service.',
      retryable: true,
      cause: err,
    });
  }

  // Security / Permission errors
  if (lowerMsg.includes('security') || lowerMsg.includes('blocked') || lowerMsg.includes('restricted path')) {
    return new SecurityError({
      message,
      userMessage: `Security violation: ${message}`,
      cause: err,
    });
  }

  if (lowerMsg.includes('eperm') || lowerMsg.includes('eacces') || lowerMsg.includes('permission denied')) {
    return new ToolError({
      code: 'PERMISSION_DENIED',
      message,
      userMessage: 'Permission denied for system operation.',
      retryable: false,
      cause: err,
    });
  }

  // File not found / session corrupt
  if (lowerMsg.includes('enoent') || lowerMsg.includes('no such file')) {
    return new ToolError({
      code: 'EXECUTION_FAILED',
      message,
      userMessage: 'Requested file or tool target was not found.',
      retryable: false,
      cause: err,
    });
  }

  return new AppError({
    code: 'UNKNOWN_ERROR',
    message,
    userMessage: 'An unexpected system error occurred.',
    retryable: false,
    cause: err,
  });
}
