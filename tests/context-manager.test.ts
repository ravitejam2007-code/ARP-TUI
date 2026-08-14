import { describe, it, expect } from 'vitest';
import { ContextManager } from '../src/core/context-manager.js';
import { Message } from '../src/core/llm.js';

describe('ContextManager Unit Tests', () => {
  it('estimates token counts from messages and text correctly', () => {
    const messages: Message[] = [
      { id: '1', role: 'user', content: 'Hello world', timestamp: new Date() },
      { id: '2', role: 'assistant', content: 'Hi there!', timestamp: new Date() },
    ];

    const tokens = ContextManager.estimateTokens(messages, 'Extra text');
    expect(tokens).toBeGreaterThan(0);
    expect(tokens).toBe(Math.ceil(('Hello worldHi there!Extra text').length / 4));
  });

  it('returns appropriate context limits by model ID', () => {
    const gpt4Limits = ContextManager.getContextLimits('openai/gpt-4o');
    expect(gpt4Limits.maxContextTokens).toBe(128000);

    const fallbackLimits = ContextManager.getContextLimits('unknown-model');
    expect(fallbackLimits.maxContextTokens).toBe(32000);
  });

  it('truncates conversation history while preserving system messages', () => {
    const messages: Message[] = [
      { id: 'sys', role: 'system', content: 'SYSTEM PROMPT', timestamp: new Date() },
      { id: 'm1', role: 'user', content: 'A'.repeat(400), timestamp: new Date() },
      { id: 'm2', role: 'assistant', content: 'B'.repeat(400), timestamp: new Date() },
      { id: 'm3', role: 'user', content: 'C'.repeat(400), timestamp: new Date() },
      { id: 'm4', role: 'assistant', content: 'D'.repeat(400), timestamp: new Date() },
    ];

    // Truncate to a tight limit of 150 tokens
    const truncated = ContextManager.truncateHistory(messages, 150);

    // Must preserve system prompt
    expect(truncated.some(m => m.id === 'sys')).toBe(true);
    // Must preserve latest turn m4
    expect(truncated.some(m => m.id === 'm4')).toBe(true);
    // Total tokens must be within limit
    expect(ContextManager.estimateTokens(truncated)).toBeLessThanOrEqual(150);
  });
});
