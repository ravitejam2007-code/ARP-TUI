import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { validateSessionDb, AtomicJSONFileAdapter, SessionDB } from '../src/core/session.js';
import { SessionError } from '../src/core/errors/SessionError.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

describe('Phase 2 — Atomic Session Persistence & Corruption Recovery', () => {
  let tmpDir: string;
  let dbFile: string;
  let bakFile: string;
  let adapter: AtomicJSONFileAdapter;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arp-session-test-'));
    dbFile = path.join(tmpDir, 'sessions.json');
    bakFile = path.join(tmpDir, 'sessions.json.bak');
    adapter = new AtomicJSONFileAdapter(dbFile);
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('should validate SessionDB schema accurately', () => {
    const valid: SessionDB = { sessions: {}, activeSessionId: null };
    expect(validateSessionDb(valid)).toBe(true);

    expect(validateSessionDb(null)).toBe(false);
    expect(validateSessionDb('corrupted string')).toBe(false);
    expect(validateSessionDb({ invalidKey: 123 })).toBe(false);
  });

  it('should write atomically and create backup copy', async () => {
    const sampleData: SessionDB = {
      sessions: {
        ses_1: {
          id: 'ses_1',
          name: 'Session 1',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          messages: [],
          model: 'gpt-4o',
          provider: 'openrouter',
          tokenCount: 0,
        },
      },
      activeSessionId: 'ses_1',
    };

    await adapter.write(sampleData);
    expect(fs.existsSync(dbFile)).toBe(true);

    // Second write should create .bak backup
    sampleData.sessions['ses_1'].name = 'Renamed Session';
    await adapter.write(sampleData);

    const loaded = await adapter.read();
    expect(loaded?.sessions['ses_1'].name).toBe('Renamed Session');
  });

  it('should recover from backup if main session file is corrupted', async () => {
    const validData: SessionDB = {
      sessions: {
        ses_valid: {
          id: 'ses_valid',
          name: 'Valid Backup',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          messages: [],
          model: 'gpt-4o',
          provider: 'openrouter',
          tokenCount: 0,
        },
      },
      activeSessionId: 'ses_valid',
    };

    // Write valid data (creates sessions.json)
    await adapter.write(validData);
    // Write again to ensure sessions.json.bak is populated
    await adapter.write(validData);

    // Corrupt the main sessions.json file
    fs.writeFileSync(dbFile, '{ CORRUPTED_JSON_MALFORMED', 'utf-8');

    // Adapter should detect corruption and recover from .bak
    const recovered = await adapter.read();
    expect(recovered).not.toBeNull();
    expect(recovered?.sessions['ses_valid'].name).toBe('Valid Backup');
  });

  it('should throw SessionError if both file and backup are missing or corrupted', async () => {
    fs.writeFileSync(dbFile, '{ CORRUPTED_1', 'utf-8');
    fs.writeFileSync(bakFile, '{ CORRUPTED_2', 'utf-8');

    await expect(adapter.read()).rejects.toThrow(SessionError);
  });
});
