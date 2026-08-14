import { describe, it, expect } from 'vitest';
import { PerformanceMonitor } from '../src/core/performance-monitor.js';

describe('PerformanceMonitor Unit Tests', () => {
  it('starts and stops timers accurately', async () => {
    PerformanceMonitor.startTimer('test-timer');
    await new Promise(res => setTimeout(res, 20));
    const duration = PerformanceMonitor.stopTimer('test-timer');
    expect(duration).toBeGreaterThanOrEqual(15);
  });

  it('calculates token generation rate (tokens/sec)', () => {
    PerformanceMonitor.resetMetrics();
    const rate = PerformanceMonitor.recordTokenRate(50, 1000); // 50 tokens in 1 sec
    expect(rate).toBe(50);
    expect(PerformanceMonitor.getMetrics().totalTokensProcessed).toBe(50);
  });

  it('records TTFT and latency metrics', () => {
    PerformanceMonitor.resetMetrics();
    PerformanceMonitor.recordTtft(120);
    PerformanceMonitor.recordLatency(850);

    const metrics = PerformanceMonitor.getMetrics();
    expect(metrics.lastTtftMs).toBe(120);
    expect(metrics.lastTotalLatencyMs).toBe(850);
  });
});
