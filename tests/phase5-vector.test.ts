import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { VectorIndex } from '../src/core/vector-index.js';
import { RepositoryIndexer } from '../src/core/repository-indexer.js';
import { HybridSearchEngine } from '../src/core/hybrid-search.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

describe('Phase 5 — Vector Index & Hybrid Search', () => {
  let tmpDir: string;
  let indexFile: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arp-vector-test-'));
    indexFile = path.join(tmpDir, 'vector-index.json');
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('should compute vector embeddings and perform cosine similarity ranking', () => {
    const vIndex = new VectorIndex(indexFile);
    const vec1 = VectorIndex.generateEmbedding('authentication login user password');
    const vec2 = VectorIndex.generateEmbedding('authentication signin token key');
    const vec3 = VectorIndex.generateEmbedding('database query sql table select');

    const sim12 = VectorIndex.cosineSimilarity(vec1, vec2);
    const sim13 = VectorIndex.cosineSimilarity(vec1, vec3);

    expect(sim12).toBeGreaterThan(sim13);

    vIndex.upsert({
      id: 'rec_1',
      file: 'src/auth.ts',
      lineStart: 1,
      lineEnd: 20,
      content: 'export function handleUserLogin() { return true; }',
      symbols: ['handleUserLogin'],
      hash: 'h1',
      vector: vec1,
    });

    const searchRes = vIndex.search('login authentication');
    expect(searchRes.length).toBeGreaterThan(0);
    expect(searchRes[0].record.file).toBe('src/auth.ts');
  });

  it('should exclude secret files like .env from indexer', () => {
    expect(RepositoryIndexer.isSecretFile('.env')).toBe(true);
    expect(RepositoryIndexer.isSecretFile('.env.production')).toBe(true);
    expect(RepositoryIndexer.isSecretFile('id_rsa')).toBe(true);
    expect(RepositoryIndexer.isSecretFile('index.ts')).toBe(false);
  });

  it('should rank hybrid search results with keyword and symbol matches', () => {
    const vIndex = new VectorIndex(indexFile);
    const vec = VectorIndex.generateEmbedding('database connection config');

    vIndex.upsert({
      id: 'rec_db',
      file: 'src/db.ts',
      lineStart: 1,
      lineEnd: 15,
      content: 'export class DatabaseClient {}',
      symbols: ['DatabaseClient'],
      hash: 'h_db',
      vector: vec,
    });

    const engine = new HybridSearchEngine(vIndex);
    const results = engine.search('DatabaseClient connection');

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].file).toBe('src/db.ts');
    expect(results[0].reasons.length).toBeGreaterThan(0);
  });
});
