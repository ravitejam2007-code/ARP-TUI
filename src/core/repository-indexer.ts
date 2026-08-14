import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { globby } from 'globby';
import { VectorIndex } from './vector-index.js';
import { ASTEngine } from './ast-engine.js';
import { DependencyGraph } from './dependency-graph.js';
import { getProjectRoot } from './project-root.js';

export interface IndexerOptions {
  maxFileSize?: number;
  maxFiles?: number;
}

export class RepositoryIndexer {
  private vectorIndex: VectorIndex;
  private dependencyGraph: DependencyGraph;
  private static DEFAULT_MAX_FILE_SIZE = 500000; // 500 KB limit
  private static DEFAULT_MAX_FILES = 500;

  constructor(vectorIndex?: VectorIndex, dependencyGraph?: DependencyGraph) {
    this.vectorIndex = vectorIndex || new VectorIndex();
    this.dependencyGraph = dependencyGraph || new DependencyGraph();
  }

  public getVectorIndex(): VectorIndex {
    return this.vectorIndex;
  }

  public getDependencyGraph(): DependencyGraph {
    return this.dependencyGraph;
  }

  public static isSecretFile(filename: string): boolean {
    const lower = filename.toLowerCase();
    return (
      lower.startsWith('.env') ||
      lower.includes('secret') ||
      lower.includes('id_rsa') ||
      lower.endsWith('.pem') ||
      lower.endsWith('.key') ||
      lower.endsWith('.pfx')
    );
  }

  public async indexRepository(
    rootPath?: string,
    options?: IndexerOptions
  ): Promise<{ indexedFiles: number; totalChunks: number }> {
    const root = rootPath || getProjectRoot();
    const maxFileSize = options?.maxFileSize ?? RepositoryIndexer.DEFAULT_MAX_FILE_SIZE;
    const maxFiles = options?.maxFiles ?? RepositoryIndexer.DEFAULT_MAX_FILES;

    const files = await globby(['**/*.ts', '**/*.js', '**/*.jsx', '**/*.tsx', '**/*.json', '**/*.md', '**/*.py'], {
      cwd: root,
      absolute: true,
      gitignore: true,
      ignore: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**', '**/.env*'],
    });

    let indexedCount = 0;
    let chunkCount = 0;

    for (const filePath of files.slice(0, maxFiles)) {
      if (RepositoryIndexer.isSecretFile(path.basename(filePath))) {
        continue;
      }

      try {
        const stats = fs.statSync(filePath);
        if (stats.size > maxFileSize) continue;

        const content = fs.readFileSync(filePath, 'utf-8');
        const hash = crypto.createHash('sha256').update(content).digest('hex');

        const relPath = path.relative(root, filePath);
        if (this.vectorIndex.getRecordByHash(relPath, hash)) {
          indexedCount++;
          continue; // Up to date
        }

        // Parse AST & dependencies
        const astAnalysis = ASTEngine.parseContent(relPath, content);
        this.dependencyGraph.addFileDependencies(relPath, astAnalysis.imports);

        // Chunking
        this.vectorIndex.removeFileRecords(relPath);
        const lines = content.split('\n');
        const chunkSize = 25;

        for (let i = 0; i < lines.length; i += chunkSize) {
          const chunkLines = lines.slice(i, i + chunkSize);
          const chunkText = chunkLines.join('\n');
          if (!chunkText.trim()) continue;

          const lineStart = i + 1;
          const lineEnd = i + chunkLines.length;

          const symbolsInChunk = astAnalysis.symbols
            .filter(s => s.lineStart >= lineStart && s.lineStart <= lineEnd)
            .map(s => s.name);

          const vec = VectorIndex.generateEmbedding(`${relPath} ${symbolsInChunk.join(' ')} ${chunkText}`);
          const chunkId = `chunk_${crypto.createHash('md5').update(`${relPath}_${lineStart}`).digest('hex')}`;

          this.vectorIndex.upsert({
            id: chunkId,
            file: relPath,
            lineStart,
            lineEnd,
            content: chunkText,
            symbols: symbolsInChunk,
            hash,
            vector: vec,
          });

          chunkCount++;
        }

        indexedCount++;
      } catch {
        // Skip unreadable files
      }
    }

    this.vectorIndex.saveIndex();
    return { indexedFiles: indexedCount, totalChunks: chunkCount };
  }
}
