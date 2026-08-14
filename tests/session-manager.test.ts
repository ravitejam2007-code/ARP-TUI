import { describe, it, expect, beforeEach } from 'vitest';
import { SessionManager } from '../src/core/session-manager.js';

describe('SessionManager Unit Tests', () => {
  it('should create a new session with unique ID', async () => {
    const session = await SessionManager.createNewSession('Test Session');
    expect(session).toBeDefined();
    expect(session.id).toContain('ses_');
    expect(session.title).toBe('Test Session');
  });

  it('should list and search created sessions', async () => {
    const s1 = await SessionManager.createNewSession('Alpha Session');
    const all = await SessionManager.listAllSessions();
    expect(all.length).toBeGreaterThan(0);
    const search = await SessionManager.searchSessions('Alpha');
    expect(search.some(s => s.id === s1.id)).toBe(true);
  });

  it('should save and retrieve messages from session', async () => {
    const session = await SessionManager.createNewSession('Msg Session');
    const msg = {
      id: 'm1',
      role: 'user' as const,
      content: 'Hello SessionManager',
      timestamp: new Date(),
    };
    await SessionManager.saveMessage(session.id, msg);
    const loaded = await SessionManager.loadMessages(session.id);
    expect(loaded.length).toBeGreaterThan(0);
    expect(loaded.some(m => m.content === 'Hello SessionManager')).toBe(true);
  });
});
