import { describe, it, expect } from 'vitest';
import { TerminalStateManager } from '../src/core/terminal-state.js';
import { Message } from '../src/core/llm.js';

describe('Undo / Redo Snapshot Unit Tests', () => {
  it('should push snapshots and restore on undo/redo', async () => {
    const initialMessages: Message[] = [
      { id: 'm1', role: 'user', content: 'Hello', timestamp: new Date() },
    ];

    await TerminalStateManager.pushSnapshot('Initial State', {
      messages: initialMessages,
      activeSessionId: 'ses_1',
      mode: 'CHAT',
    });

    const currentMessages: Message[] = [
      ...initialMessages,
      { id: 'm2', role: 'assistant', content: 'Hi there', timestamp: new Date() },
    ];

    const undoRes = await TerminalStateManager.undo({
      messages: currentMessages,
      activeSessionId: 'ses_1',
      mode: 'CHAT',
    });

    expect(undoRes.restoredState).toBeDefined();
    expect(undoRes.restoredState?.messages.length).toBe(1);

    const redoRes = await TerminalStateManager.redo();
    expect(redoRes.restoredState).toBeDefined();
    expect(redoRes.restoredState?.messages.length).toBe(2);
  });

  it('should report nothing to undo or redo when stacks are empty', async () => {
    TerminalStateManager.clearSnapshots();
    const res = await TerminalStateManager.undo({ messages: [], activeSessionId: null, mode: 'CHAT' });
    expect(res.restoredState).toBeNull();
    expect(res.message).toContain('Nothing to undo');

    const redoRes = await TerminalStateManager.redo();
    expect(redoRes.restoredState).toBeNull();
    expect(redoRes.message).toContain('Nothing to redo');
  });
});
