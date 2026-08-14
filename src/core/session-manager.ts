import type { Message } from './llm.js';
import {
  createSession,
  listSessions as lowdbListSessions,
  deleteSession as lowdbDeleteSession,
  renameSession as lowdbRenameSession,
  addMessageToSession as lowdbAddMessage,
  updateSessionMessages as lowdbUpdateSessionMessages,
  switchSession as lowdbSwitchSession,
  getActiveSession as lowdbGetActiveSession,
  type Session,
} from './session.js';

export interface SessionInfo {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messageCount: number;
  pinned?: boolean;
  favorite?: boolean;
}

export class SessionManager {
  public static async createNewSession(initialTitle?: string, model = 'openrouter', provider = 'openrouter'): Promise<SessionInfo> {
    const session: Session = await createSession(model, provider);
    if (initialTitle) {
      await lowdbRenameSession(session.id, initialTitle);
      session.name = initialTitle;
    }
    return {
      id: session.id,
      title: session.name,
      createdAt: new Date(session.createdAt).getTime(),
      updatedAt: new Date(session.updatedAt).getTime(),
      messageCount: session.messages.length,
    };
  }

  public static async getActiveSessionId(): Promise<string | null> {
    try {
      const active = await lowdbGetActiveSession();
      return active ? active.id : null;
    } catch {
      return null;
    }
  }

  public static async ensureActiveSession(model = 'openrouter', provider = 'openrouter'): Promise<SessionInfo> {
    const active = await lowdbGetActiveSession();
    if (active) {
      return {
        id: active.id,
        title: active.name,
        createdAt: new Date(active.createdAt).getTime(),
        updatedAt: new Date(active.updatedAt).getTime(),
        messageCount: active.messages.length,
      };
    }
    return this.createNewSession(undefined, model, provider);
  }

  public static async switchSession(id: string): Promise<SessionInfo | null> {
    try {
      const session = await lowdbSwitchSession(id);
      if (!session) return null;
      return {
        id: session.id,
        title: session.name,
        createdAt: new Date(session.createdAt).getTime(),
        updatedAt: new Date(session.updatedAt).getTime(),
        messageCount: session.messages.length,
      };
    } catch {
      return null;
    }
  }

  public static async listAllSessions(): Promise<SessionInfo[]> {
    try {
      const rawSessions = await lowdbListSessions();
      return rawSessions.map(s => ({
        id: s.id,
        title: s.name || `Session ${s.id}`,
        createdAt: s.createdAt ? new Date(s.createdAt).getTime() : Date.now(),
        updatedAt: s.updatedAt ? new Date(s.updatedAt).getTime() : Date.now(),
        messageCount: s.messages ? s.messages.length : 0,
      }));
    } catch {
      return [];
    }
  }

  public static async searchSessions(query: string): Promise<SessionInfo[]> {
    const all = await this.listAllSessions();
    const q = query.toLowerCase().trim();
    if (!q) return all;

    return all.filter(s => s.id.toLowerCase().includes(q) || s.title.toLowerCase().includes(q));
  }

  public static async renameSession(id: string, newTitle: string): Promise<boolean> {
    try {
      await lowdbRenameSession(id, newTitle);
      return true;
    } catch {
      return false;
    }
  }

  public static async deleteSession(id: string): Promise<boolean> {
    try {
      await lowdbDeleteSession(id);
      return true;
    } catch {
      return false;
    }
  }

  public static async loadMessages(id: string): Promise<Message[]> {
    try {
      const sessions = await lowdbListSessions();
      const match = sessions.find(s => s.id === id);
      return match ? match.messages : [];
    } catch {
      return [];
    }
  }

  public static async saveMessage(id: string, message: Message): Promise<void> {
    try {
      await lowdbAddMessage(id, message);
    } catch {
      // Best effort
    }
  }

  public static async updateSessionMessages(id: string, messages: Message[]): Promise<void> {
    try {
      await lowdbUpdateSessionMessages(id, messages);
    } catch {
      // Best effort
    }
  }

  public static async exportSessionToMarkdown(id: string): Promise<string> {
    const { exportSessionToMarkdown } = await import('./session.js');
    return exportSessionToMarkdown(id);
  }

  public static async autoSummarizeSessionTitle(id: string, firstUserContent: string): Promise<string> {
    const words = firstUserContent.trim().split(/\s+/).slice(0, 5).join(' ');
    const title = words.length > 0 ? words : `Session ${id.slice(0, 6)}`;
    await this.renameSession(id, title);
    return title;
  }
}
