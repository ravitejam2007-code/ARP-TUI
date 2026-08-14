export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export interface LogContext {
  provider?: string;
  requestId?: string;
  sessionId?: string;
  operation?: string;
  durationMs?: number;
  errorCode?: string;
  [key: string]: unknown;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: LogContext;
}

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  DEBUG: 10,
  INFO: 20,
  WARN: 30,
  ERROR: 40,
};

const SECRET_PATTERNS = [
  /sk-[a-zA-Z0-9_-]{20,}/gi,
  /sk-or-v1-[a-zA-Z0-9_-]{20,}/gi,
  /gsk_[a-zA-Z0-9_-]{20,}/gi,
  /Bearer\s+[a-zA-Z0-9._-]{20,}/gi,
  /api[-_]?key["']?\s*[:=]\s*["']?([^"' \n]+)/gi,
  /password["']?\s*[:=]\s*["']?([^"' \n]+)/gi,
];

export function sanitizeLogText(text: string): string {
  if (!text) return text;
  let sanitized = text;
  for (const pattern of SECRET_PATTERNS) {
    sanitized = sanitized.replace(pattern, '[REDACTED_SECRET]');
  }
  return sanitized;
}

export class Logger {
  private currentLevel: LogLevel = 'INFO';

  constructor() {
    const envLevel = (process.env.LOG_LEVEL || '').toUpperCase() as LogLevel;
    if (envLevel && LOG_LEVEL_PRIORITY[envLevel]) {
      this.currentLevel = envLevel;
    } else if (process.env.NODE_ENV === 'test' || process.env.NODE_ENV === 'development') {
      this.currentLevel = 'DEBUG';
    }
  }

  public setLevel(level: LogLevel): void {
    this.currentLevel = level;
  }

  public getLevel(): LogLevel {
    return this.currentLevel;
  }

  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[this.currentLevel];
  }

  private formatEntry(level: LogLevel, message: string, context?: LogContext): LogEntry {
    const sanitizedMsg = sanitizeLogText(message);
    let sanitizedContext: LogContext | undefined = undefined;

    if (context) {
      sanitizedContext = {};
      for (const [key, val] of Object.entries(context)) {
        if (typeof val === 'string') {
          sanitizedContext[key] = sanitizeLogText(val);
        } else {
          sanitizedContext[key] = val;
        }
      }
    }

    return {
      timestamp: new Date().toISOString(),
      level,
      message: sanitizedMsg,
      context: sanitizedContext,
    };
  }

  public debug(message: string, context?: LogContext): LogEntry | null {
    if (!this.shouldLog('DEBUG')) return null;
    const entry = this.formatEntry('DEBUG', message, context);
    if (process.env.NODE_ENV !== 'test') {
      console.debug(`[DEBUG] ${entry.message}`, entry.context || '');
    }
    return entry;
  }

  public info(message: string, context?: LogContext): LogEntry | null {
    if (!this.shouldLog('INFO')) return null;
    const entry = this.formatEntry('INFO', message, context);
    if (process.env.NODE_ENV !== 'test') {
      console.info(`[INFO] ${entry.message}`, entry.context || '');
    }
    return entry;
  }

  public warn(message: string, context?: LogContext): LogEntry | null {
    if (!this.shouldLog('WARN')) return null;
    const entry = this.formatEntry('WARN', message, context);
    if (process.env.NODE_ENV !== 'test') {
      console.warn(`[WARN] ${entry.message}`, entry.context || '');
    }
    return entry;
  }

  public error(message: string, context?: LogContext): LogEntry | null {
    if (!this.shouldLog('ERROR')) return null;
    const entry = this.formatEntry('ERROR', message, context);
    if (process.env.NODE_ENV !== 'test') {
      console.error(`[ERROR] ${entry.message}`, entry.context || '');
    }
    return entry;
  }
}

export const logger = new Logger();
