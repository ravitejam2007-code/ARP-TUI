import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { Message } from './llm.js';
import { SessionError } from './errors/SessionError.js';

export interface Session {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
  model: string;
  provider: string;
  tokenCount: number;
}

export interface SessionDB {
  sessions: Record<string, Session>;
  activeSessionId: string | null;
}

const DB_DIR = path.join(os.homedir(), '.arp-code');
const DEFAULT_DB_PATH = path.join(DB_DIR, 'sessions.json');

let db: Low<SessionDB> | null = null;

export function validateSessionDb(data: unknown): data is SessionDB {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.sessions !== 'object' || obj.sessions === null) return false;
  return true;
}

export class AtomicJSONFileAdapter extends JSONFile<SessionDB> {
  private readonly filepath: string;

  constructor(filepath: string) {
    super(filepath);
    this.filepath = filepath;
  }

  override async write(dbData: SessionDB): Promise<void> {
    const dbPath = this.filepath;
    if (!dbPath) return;
    const tmpPath = `${dbPath}.tmp`;
    const bakPath = `${dbPath}.bak`;

    const serialized = JSON.stringify(dbData, null, 2);

    // Write to temporary file first
    await fs.promises.writeFile(tmpPath, serialized, 'utf-8');

    // Backup existing DB if present
    if (fs.existsSync(dbPath)) {
      try {
        await fs.promises.copyFile(dbPath, bakPath);
      } catch {
        // Non-fatal backup copy warning
      }
    }

    // Atomic rename
    await fs.promises.rename(tmpPath, dbPath);
  }

  override async read(): Promise<SessionDB | null> {
    const dbPath = this.filepath;
    if (!dbPath) return null;
    const bakPath = `${dbPath}.bak`;

    if (!fs.existsSync(dbPath)) {
      if (fs.existsSync(bakPath)) {
        try {
          const bakRaw = await fs.promises.readFile(bakPath, 'utf-8');
          const bakParsed = JSON.parse(bakRaw);
          if (validateSessionDb(bakParsed)) {
            await fs.promises.copyFile(bakPath, dbPath);
            return bakParsed;
          }
        } catch {
          // Fallthrough
        }
      }
      return null;
    }

    try {
      const raw = await fs.promises.readFile(dbPath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (!validateSessionDb(parsed)) {
        throw new SessionError({
          code: 'INVALID_SCHEMA',
          message: 'Session database file failed schema validation.',
        });
      }
      return parsed;
    } catch (err: unknown) {
      // Attempt backup recovery
      if (fs.existsSync(bakPath)) {
        try {
          const bakRaw = await fs.promises.readFile(bakPath, 'utf-8');
          const bakParsed = JSON.parse(bakRaw);
          if (validateSessionDb(bakParsed)) {
            await fs.promises.copyFile(bakPath, dbPath);
            return bakParsed;
          }
        } catch {
          // Fallthrough to SessionError
        }
      }

      throw new SessionError({
        code: 'CORRUPTED',
        message: 'Session file is corrupted and backup recovery failed.',
        cause: err,
      });
    }
  }
}

async function getDb(): Promise<Low<SessionDB>> {
  if (db) return db;
  fs.mkdirSync(DB_DIR, { recursive: true });
  const adapter = new AtomicJSONFileAdapter(DEFAULT_DB_PATH);
  db = new Low<SessionDB>(adapter, { sessions: {}, activeSessionId: null });
  await db.read();
  if (!db.data) {
    db.data = { sessions: {}, activeSessionId: null };
  }
  return db;
}

function generateId(): string {
  return `ses_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export async function createSession(model: string, provider: string): Promise<Session> {
  const d = await getDb();
  const session: Session = {
    id: generateId(),
    name: `Session ${Object.keys(d.data.sessions).length + 1}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    messages: [],
    model,
    provider,
    tokenCount: 0,
  };
  d.data.sessions[session.id] = session;
  d.data.activeSessionId = session.id;
  await d.write();
  return session;
}

export async function getActiveSession(): Promise<Session | null> {
  const d = await getDb();
  if (!d.data.activeSessionId) return null;
  return d.data.sessions[d.data.activeSessionId] || null;
}

export async function listSessions(): Promise<Session[]> {
  const d = await getDb();
  return Object.values(d.data.sessions).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export async function switchSession(sessionId: string): Promise<Session | null> {
  const d = await getDb();
  if (!d.data.sessions[sessionId]) return null;
  d.data.activeSessionId = sessionId;
  await d.write();
  return d.data.sessions[sessionId];
}

export async function addMessageToSession(sessionId: string, message: Message): Promise<void> {
  const d = await getDb();
  const ses = d.data.sessions[sessionId];
  if (!ses) return;
  ses.messages.push(message);
  ses.updatedAt = new Date().toISOString();
  ses.tokenCount += message.content.length / 4;
  await d.write();
}

export async function updateSessionMessages(sessionId: string, messages: Message[]): Promise<void> {
  const d = await getDb();
  const ses = d.data.sessions[sessionId];
  if (!ses) return;
  ses.messages = [...messages];
  ses.updatedAt = new Date().toISOString();
  ses.tokenCount = messages.reduce((sum, m) => sum + (m.content ? m.content.length / 4 : 0), 0);
  await d.write();
}

export async function clearSessionMessages(sessionId: string): Promise<void> {
  const d = await getDb();
  const ses = d.data.sessions[sessionId];
  if (!ses) return;
  ses.messages = [];
  ses.tokenCount = 0;
  ses.updatedAt = new Date().toISOString();
  await d.write();
}

export async function renameSession(sessionId: string, name: string): Promise<void> {
  const d = await getDb();
  const ses = d.data.sessions[sessionId];
  if (!ses) return;
  ses.name = name;
  ses.updatedAt = new Date().toISOString();
  await d.write();
}

export async function deleteSession(sessionId: string): Promise<void> {
  const d = await getDb();
  delete d.data.sessions[sessionId];
  if (d.data.activeSessionId === sessionId) {
    const remaining = Object.keys(d.data.sessions);
    d.data.activeSessionId = remaining.length > 0 ? remaining[0] : null;
  }
  await d.write();
}

export async function exportSessionToMarkdown(sessionId: string): Promise<string> {
  const d = await getDb();
  const ses = d.data.sessions[sessionId];
  if (!ses) return '# Session not found';
  const lines = [`# ${ses.name}`, `> ${ses.createdAt} · ${ses.provider} · ${ses.model}`, ''];
  for (const msg of ses.messages) {
    const role = msg.role === 'user' ? '**You**' : '**ARP CODE**';
    lines.push(`---`, `${role}:`, '', msg.content, '');
  }
  return lines.join('\n');
}
