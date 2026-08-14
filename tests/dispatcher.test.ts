import { describe, it, expect, vi } from 'vitest';
import { CommandDispatcher } from '../src/core/dispatcher.js';

describe('Command Dispatcher Module', () => {
  const dummyContext = {
    activeSessionId: null,
    messages: [],
    resetRuntimeState: vi.fn(),
    openModelPicker: vi.fn(),
    openAgentPalette: vi.fn(),
    setMode: vi.fn(),
  };

  it('handles /help command', async () => {
    const res = await CommandDispatcher.dispatch('/help', dummyContext);
    expect(res.handled).toBe(true);
    expect(res.message).toContain('ARPCODE Development Assistant Commands');
  });

  it('handles /clear command', async () => {
    const res = await CommandDispatcher.dispatch('/clear', dummyContext);
    expect(res.handled).toBe(true);
    expect(dummyContext.resetRuntimeState).toHaveBeenCalled();
  });

  it('handles /mcps command', async () => {
    const res = await CommandDispatcher.dispatch('/mcps', dummyContext);
    expect(res.handled).toBe(true);
    expect(res.message).toContain('MCP');
  });

  it('handles mode switching commands', async () => {
    await CommandDispatcher.dispatch('/plan', dummyContext);
    expect(dummyContext.setMode).toHaveBeenCalledWith('PLAN');
  });
});
