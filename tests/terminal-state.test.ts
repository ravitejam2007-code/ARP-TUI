import { describe, it, expect } from 'vitest';
import { TerminalStateManager } from '../src/core/terminal-state.js';
import { Message } from '../src/core/llm.js';

describe('TerminalStateManager', () => {
  it('should toggle thinking mode visibility', () => {
    TerminalStateManager.setThinkingVisible(true);
    expect(TerminalStateManager.isThinkingVisible()).toBe(true);

    TerminalStateManager.toggleThinkingVisible();
    expect(TerminalStateManager.isThinkingVisible()).toBe(false);
  });

  it('should toggle tool details visibility', () => {
    TerminalStateManager.setToolDetailsVisible(true);
    expect(TerminalStateManager.isToolDetailsVisible()).toBe(true);

    TerminalStateManager.toggleToolDetailsVisible();
    expect(TerminalStateManager.isToolDetailsVisible()).toBe(false);
  });

  it('should switch terminal color themes', () => {
    const theme = TerminalStateManager.setTheme('dracula');
    expect(theme.name).toBe('dracula');
    expect(TerminalStateManager.getCurrentTheme().name).toBe('dracula');
  });

  it('should compact long conversation histories', () => {
    const messages: Message[] = Array.from({ length: 10 }, (_, i) => ({
      id: `msg-${i}`,
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: `Test message ${i}`,
      timestamp: new Date(),
    }));

    const result = TerminalStateManager.compactMessages(messages);
    expect(result.compacted.length).toBeLessThan(messages.length);
    expect(result.removedCount).toBe(5);
    expect(result.compacted[0]?.role).toBe('system');
  });
});
