import { logger, sanitizeLogText } from './logger.js';
import { normalizeError } from '../core/errors/error-handler.js';

export interface CrashDiagnosticReport {
  type: 'UNCAUGHT_EXCEPTION' | 'UNHANDLED_REJECTION' | 'APPLICATION_ERROR';
  timestamp: string;
  errorName: string;
  code: string;
  userMessage: string;
  stack?: string;
  debugMode: boolean;
}

export class CrashDiagnostics {
  private static isDebugMode(): boolean {
    return process.argv.includes('--debug') || process.env.DEBUG === 'true';
  }

  public static createReport(
    err: unknown,
    type: 'UNCAUGHT_EXCEPTION' | 'UNHANDLED_REJECTION' | 'APPLICATION_ERROR' = 'APPLICATION_ERROR'
  ): CrashDiagnosticReport {
    const norm = normalizeError(err);
    const debug = this.isDebugMode();

    const report: CrashDiagnosticReport = {
      type,
      timestamp: new Date().toISOString(),
      errorName: norm.name,
      code: norm.code,
      userMessage: norm.userMessage,
      stack: debug && norm.stack ? sanitizeLogText(norm.stack) : undefined,
      debugMode: debug,
    };

    logger.error(`[CrashDiagnostics] ${type}: ${norm.message}`, {
      code: norm.code,
      retryable: norm.retryable,
    });

    return report;
  }

  public static handleUncaughtException(err: unknown): void {
    const report = this.createReport(err, 'UNCAUGHT_EXCEPTION');
    console.error(`\n❌ Fatal Error: ${report.userMessage}`);
    if (report.stack) {
      console.error(`\nStack Trace:\n${report.stack}`);
    }
    process.exit(1);
  }

  public static handleUnhandledRejection(reason: unknown): void {
    const report = this.createReport(reason, 'UNHANDLED_REJECTION');
    console.error(`\n⚠️ Unhandled Rejection: ${report.userMessage}`);
    if (report.stack) {
      console.error(`\nStack Trace:\n${report.stack}`);
    }
  }

  public static registerGlobalHandlers(): void {
    process.on('uncaughtException', err => {
      this.handleUncaughtException(err);
    });

    process.on('unhandledRejection', reason => {
      this.handleUnhandledRejection(reason);
    });
  }
}
