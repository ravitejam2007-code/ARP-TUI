export interface PerformanceMetrics {
  startupTimeMs: number | null;
  providerConnectMs: number | null;
  lastTtftMs: number | null;
  lastTotalLatencyMs: number | null;
  lastTokensPerSec: number | null;
  toolExecutionMs: number | null;
  contextPrepMs: number | null;
  sessionLoadMs: number | null;
  sessionSaveMs: number | null;
  totalTokensProcessed: number;
}

export class PerformanceMonitor {
  private static timers: Map<string, number> = new Map();
  private static metrics: PerformanceMetrics = {
    startupTimeMs: null,
    providerConnectMs: null,
    lastTtftMs: null,
    lastTotalLatencyMs: null,
    lastTokensPerSec: null,
    toolExecutionMs: null,
    contextPrepMs: null,
    sessionLoadMs: null,
    sessionSaveMs: null,
    totalTokensProcessed: 0,
  };

  public static startTimer(id: string): void {
    this.timers.set(id, Date.now());
  }

  public static stopTimer(id: string): number {
    const start = this.timers.get(id);
    if (!start) return 0;
    const duration = Date.now() - start;
    this.timers.delete(id);

    if (id === 'startup') this.metrics.startupTimeMs = duration;
    else if (id === 'provider-connect') this.metrics.providerConnectMs = duration;
    else if (id === 'tool-execution') this.metrics.toolExecutionMs = duration;
    else if (id === 'context-prep') this.metrics.contextPrepMs = duration;
    else if (id === 'session-load') this.metrics.sessionLoadMs = duration;
    else if (id === 'session-save') this.metrics.sessionSaveMs = duration;

    return duration;
  }

  public static recordTtft(ms: number): void {
    this.metrics.lastTtftMs = ms;
  }

  public static recordLatency(ms: number): void {
    this.metrics.lastTotalLatencyMs = ms;
  }

  public static recordTokenRate(tokens: number, durationMs: number): number {
    this.metrics.totalTokensProcessed += tokens;
    if (durationMs <= 0) return 0;
    const rate = Number(((tokens / durationMs) * 1000).toFixed(1));
    this.metrics.lastTokensPerSec = rate;
    return rate;
  }

  public static getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  public static resetMetrics(): void {
    this.metrics = {
      startupTimeMs: null,
      providerConnectMs: null,
      lastTtftMs: null,
      lastTotalLatencyMs: null,
      lastTokensPerSec: null,
      toolExecutionMs: null,
      contextPrepMs: null,
      sessionLoadMs: null,
      sessionSaveMs: null,
      totalTokensProcessed: 0,
    };
    this.timers.clear();
  }
}
