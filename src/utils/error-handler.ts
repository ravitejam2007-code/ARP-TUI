import chalk from 'chalk';

export type ErrorCategory =
  | 'Authentication'
  | 'Network'
  | 'Validation'
  | 'Configuration'
  | 'FileSystem'
  | 'Permission'
  | 'Provider'
  | 'Timeout'
  | 'Unknown';

export interface UserFriendlyError {
  category: ErrorCategory;
  title: string;
  explanation: string;
  suggestion?: string;
  formatted: string;
}

export function parseError(err: unknown): UserFriendlyError {
  const message = err instanceof Error ? err.message : String(err);
  const userMessage = (err as { userMessage?: string })?.userMessage;
  const status = (err as { status?: number; statusCode?: number })?.status || (err as { statusCode?: number })?.statusCode;

  if (userMessage) {
    return {
      category: status === 401 ? 'Authentication' : status === 400 || status === 404 ? 'Configuration' : 'Provider',
      title: userMessage,
      explanation: message,
      suggestion: status === 401 ? 'Set OPENROUTER_API_KEY or configure API key in /connect.' : status === 400 || status === 404 ? 'Run /models to select a valid OpenRouter model.' : 'Run /doctor to check system health.',
      formatted: `${userMessage}\n${message !== userMessage ? message : ''}`.trim(),
    };
  }

  if (
    status === 401 ||
    message.includes('401') ||
    message.toLowerCase().includes('unauthorized') ||
    message.toLowerCase().includes('invalid api key')
  ) {
    return {
      category: 'Authentication',
      title: '❌ Your OpenRouter API key is invalid.',
      explanation: 'Please verify your API key and try again.',
      suggestion: 'Run /connect or update your key in configuration.',
      formatted: '❌ Your OpenRouter API key is invalid.\nPlease verify your API key and try again.',
    };
  }

  if (
    status === 429 ||
    message.includes('429') ||
    message.toLowerCase().includes('rate limit') ||
    message.toLowerCase().includes('too many requests')
  ) {
    return {
      category: 'Provider',
      title: '❌ Rate limit reached.',
      explanation: 'Please wait a moment before trying again.',
      suggestion: 'Switch to a different model using /models or wait 60 seconds.',
      formatted: '❌ Rate limit reached.\nPlease wait a moment before trying again.',
    };
  }

  if (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    message.includes('500') ||
    message.includes('503') ||
    message.toLowerCase().includes('service unavailable')
  ) {
    return {
      category: 'Provider',
      title: '❌ The AI service is temporarily unavailable.',
      explanation: 'Please try again in a few minutes.',
      suggestion: 'Check status.openrouter.ai or try again shortly.',
      formatted: '❌ The AI service is temporarily unavailable.\nPlease try again in a few minutes.',
    };
  }

  if (
    message.toLowerCase().includes('fetch failed') ||
    message.toLowerCase().includes('networkerror') ||
    message.toLowerCase().includes('econnrefused') ||
    message.toLowerCase().includes('enotfound')
  ) {
    return {
      category: 'Network',
      title: '❌ Unable to connect to the AI service.',
      explanation: 'Please check your internet connection and try again.',
      suggestion: 'Verify network connectivity and proxy configurations.',
      formatted: '❌ Unable to connect to the AI service.\nPlease check your internet connection and try again.',
    };
  }

  if (
    message.toLowerCase().includes('timeout') ||
    message.toLowerCase().includes('etimedout') ||
    status === 408
  ) {
    return {
      category: 'Timeout',
      title: '❌ Connection timed out.',
      explanation: 'The request took too long to complete.',
      suggestion: 'Try again or increase timeout in configuration.',
      formatted: '❌ Connection timed out.\nThe request took too long to complete.',
    };
  }

  if (message.toLowerCase().includes('enoent') || message.toLowerCase().includes('no such file')) {
    return {
      category: 'FileSystem',
      title: '❌ File or directory not found.',
      explanation: 'The specified path does not exist.',
      formatted: '❌ File or directory not found.\nThe specified path does not exist.',
    };
  }

  if (
    message.toLowerCase().includes('eperm') ||
    message.toLowerCase().includes('eacces') ||
    message.toLowerCase().includes('permission denied')
  ) {
    return {
      category: 'Permission',
      title: '❌ Permission denied.',
      explanation: 'Insufficient file or directory permissions.',
      formatted: '❌ Permission denied.\nInsufficient file or directory permissions.',
    };
  }

  return {
    category: 'Unknown',
    title: '❌ Something went wrong.',
    explanation: 'If the problem continues, restart ARPCODE or contact support.',
    formatted: '❌ Something went wrong.\nIf the problem continues, restart ARPCODE or contact support.',
  };
}

export function printUserFriendlyError(err: unknown): void {
  const parsed = parseError(err);
  console.log(chalk.red('\n' + parsed.formatted));
  if (parsed.suggestion) {
    console.log(chalk.gray(`\n💡 ${parsed.suggestion}\n`));
  }
}
