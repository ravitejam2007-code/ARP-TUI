import { describe, it, expect } from 'vitest';
import { SessionManager } from '../src/core/session-manager.js';

describe('SessionManager Summarization Unit Tests', () => {
  it('auto-summarizes session title from initial user message', async () => {
    const session = await SessionManager.createNewSession();
    expect(session.id).toBeDefined();

    const title = await SessionManager.autoSummarizeSessionTitle(
      session.id,
      'Fix authentication bug in login page handler',
    );

    expect(title).toBe('Fix authentication bug in login');
    const updatedList = await SessionManager.listAllSessions();
    const match = updatedList.find(s => s.id === session.id);
    expect(match?.title).toBe('Fix authentication bug in login');
  });
});
