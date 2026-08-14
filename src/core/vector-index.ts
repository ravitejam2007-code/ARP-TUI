import fs from 'fs';
import path from 'path';
import os from 'os';

export interface VectorRecord {
  id: string;
  file: string;
  lineStart: number;
  lineEnd: number;
  content: string;
  symbols: string[];
  hash: string;
  vector: number[];
}

export interface VectorSearchResult {
  record: VectorRecord;
  score: number;
}

export class VectorIndex {
  private records: Map<string, VectorRecord> = new Map();
  private indexPath: string;

  constructor(customPath?: string) {
    const dir = path.join(os.homedir(), '.arp-code');
    this.indexPath = customPath || path.join(dir, 'vector-index.json');
    this.loadIndex();
  }

  public static generateEmbedding(text: string): number[] {
    // 64-dimensional feature vector representation
    const vector = new Array(64).fill(0);
    const normalized = text.toLowerCase().replace(/[^a-z0-9_\s]/g, ' ');
    const tokens = normalized.split(/\s+/).filter(Boolean);

    for (const token of tokens) {
      let hash = 0;
      for (let i = 0; i < token.length; i++) {
        hash = (hash << 5) - hash + token.charCodeAt(i);
        hash |= 0;
      }
      const index = Math.abs(hash) % 64;
      vector[index] += 1;
    }

    // L2 Normalize
    const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
    if (magnitude > 0) {
      for (let i = 0; i < vector.length; i++) {
        vector[i] /= magnitude;
      }
    }
    return vector;
  }

  public static cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) return 0;
    let dot = 0;
    for (let i = 0; i < vecA.length; i++) {
      dot += vecA[i] * vecB[i];
    }
    return Math.max(0, Math.min(1, dot));
  }

  public upsert(record: VectorRecord): void {
    this.records.set(record.id, record);
  }

  public removeFileRecords(file: string): void {
    const norm = file.toLowerCase();
    for (const [id, rec] of this.records.entries()) {
      if (rec.file.toLowerCase() === norm) {
        this.records.delete(id);
      }
    }
  }

  public getRecordByHash(file: string, hash: string): boolean {
    const norm = file.toLowerCase();
    for (const rec of this.records.values()) {
      if (rec.file.toLowerCase() === norm && rec.hash === hash) {
        return true;
      }
    }
    return false;
  }

  public search(query: string, topK = 5): VectorSearchResult[] {
    const queryVec = VectorIndex.generateEmbedding(query);
    const results: VectorSearchResult[] = [];

    for (const record of this.records.values()) {
      const score = VectorIndex.cosineSimilarity(queryVec, record.vector);
      if (score > 0.05) {
        results.push({ record, score });
      }
    }

    results.sort((a, b) => b.score - a.score);
    return results.slice(0, topK);
  }

  public saveIndex(): void {
    try {
      const dir = path.dirname(this.indexPath);
      fs.mkdirSync(dir, { recursive: true });
      const data = JSON.stringify(Array.from(this.records.values()), null, 2);
      fs.writeFileSync(this.indexPath, data, 'utf-8');
    } catch {
      // Non-fatal persistence error
    }
  }

  public loadIndex(): void {
    if (!fs.existsSync(this.indexPath)) return;
    try {
      const raw = fs.readFileSync(this.indexPath, 'utf-8');
      const list: VectorRecord[] = JSON.parse(raw);
      this.records.clear();
      for (const item of list) {
        this.records.set(item.id, item);
      }
    } catch {
      // Reset on corruption
      this.records.clear();
    }
  }

  public clear(): void {
    this.records.clear();
  }
}
