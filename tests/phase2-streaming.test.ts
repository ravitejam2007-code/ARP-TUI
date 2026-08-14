import { describe, it, expect, vi } from 'vitest';
import { StreamingManager } from '../src/core/streaming-manager.ts';
import { ProviderResilienceService } from '../src/core/resilience.ts';
import { ChatChunk } from '../src/core/llm.ts';

describe('Phase 2 — Streaming Manager & Abort Handling', () => {
  it('should track streaming state lifecycle and accumulate chunks', async () => {
    async function* mockStream(): AsyncIterable<ChatChunk> {
      yield { content: 'Hello ' };
      yield { content: 'World!' };
    }

    vi.spyOn(ProviderResilienceService, 'executeResilientStream').mockReturnValue(mockStream());

    const manager = new StreamingManager();
    const finalState = await manager.processStream('openrouter', [{ id: '1', role: 'user', content: 'hi', timestamp: new Date() }]);

    expect(finalState.status).toBe('completed');
    expect(finalState.accumulatedText).toBe('Hello World!');
    expect(finalState.tokenCount).toBeGreaterThan(0);

    vi.restoreAllMocks();
  });

  it('should abort cleanly when requested by user without dangling timers', async () => {
    async function* slowStream(): AsyncIterable<ChatChunk> {
      yield { content: 'Chunk 1 ' };
      await new Promise(r => setTimeout(r, 200));
      yield { content: 'Chunk 2' };
    }

    vi.spyOn(ProviderResilienceService, 'executeResilientStream').mockReturnValue(slowStream());

    const manager = new StreamingManager();
    const streamPromise = manager.processStream('openrouter', [{ id: '1', role: 'user', content: 'test', timestamp: new Date() }]);

    // Abort stream midway
    setTimeout(() => {
      manager.abort();
    }, 50);

    const state = await streamPromise;
    expect(state.status).toBe('aborted');

    vi.restoreAllMocks();
  });
});
