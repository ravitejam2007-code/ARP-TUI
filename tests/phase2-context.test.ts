import { describe, it, expect } from 'vitest';
import { ContextManager } from '../src/core/context-manager.ts';
import { Message } from '../src/core/llm.ts';

describe('Phase 2 — Automatic Context Management', () => {
  it('should calculate thresholds correctly', () => {
    expect(ContextManager.checkThreshold(4000, 10000)).toBe('normal');
    expect(ContextManager.checkThreshold(7200, 10000)).toBe('warning');
    expect(ContextManager.checkThreshold(8200, 10000)).toBe('compact');
    expect(ContextManager.checkThreshold(9200, 10000)).toBe('aggressive');
  });

  it('should preserve system messages and recent conversation during compaction', () => {
    const now = new Date();
    const messages: Message[] = [
      { id: 'msg-1', role: 'system', content: 'You are ARPCODE system prompt', timestamp: now },
      { id: 'msg-2', role: 'user', content: 'Turn 1 user request', timestamp: now },
      { id: 'msg-3', role: 'assistant', content: 'Turn 1 assistant response with Tool Call: [write_file]', timestamp: now },
      { id: 'msg-4', role: 'user', content: 'Turn 2 user request', timestamp: now },
      { id: 'msg-5', role: 'assistant', content: 'Turn 2 assistant response', timestamp: now },
      { id: 'msg-6', role: 'user', content: 'Turn 3 user request', timestamp: now },
      { id: 'msg-7', role: 'assistant', content: 'Turn 3 assistant response', timestamp: now },
      { id: 'msg-8', role: 'user', content: 'Turn 4 user request', timestamp: now },
      { id: 'msg-9', role: 'assistant', content: 'Turn 4 assistant response', timestamp: now },
    ];

    // Force compaction with tight maxTokens
    const { window, compacted } = ContextManager.compactContext(messages, 50);

    expect(compacted).toBe(true);
    expect(window.messages.length).toBeLessThan(messages.length);

    // System prompt must be preserved
    expect(window.messages[0].role).toBe('system');
    expect(window.messages[0].content).toContain('You are ARPCODE');

    // Summary message must be inserted
    const hasSummary = window.messages.some(m => m.content.includes('[Context Summary:'));
    expect(hasSummary).toBe(true);

    // Recent user message must be preserved
    const lastMsg = window.messages[window.messages.length - 1];
    expect(lastMsg.content).toBe('Turn 4 assistant response');
  });
});
