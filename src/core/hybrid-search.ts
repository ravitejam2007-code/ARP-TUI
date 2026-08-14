import { VectorIndex } from './vector-index.js';
import { DependencyGraph } from './dependency-graph.js';

export interface RankedContextSnippet {
  file: string;
  lineStart: number;
  lineEnd: number;
  content: string;
  score: number;
  reasons: string[];
}

export class HybridSearchEngine {
  private vectorIndex: VectorIndex;
  private dependencyGraph: DependencyGraph;

  constructor(vectorIndex?: VectorIndex, dependencyGraph?: DependencyGraph) {
    this.vectorIndex = vectorIndex || new VectorIndex();
    this.dependencyGraph = dependencyGraph || new DependencyGraph();
  }

  public search(query: string, activeFile?: string, limit = 5): RankedContextSnippet[] {
    const vectorResults = this.vectorIndex.search(query, 10);
    const snippets: RankedContextSnippet[] = [];

    const queryTokens = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
    const activeDependents = activeFile ? new Set(this.dependencyGraph.getDependents(activeFile)) : new Set();
    const activeDependencies = activeFile ? new Set(this.dependencyGraph.getDependencies(activeFile)) : new Set();

    for (const vRes of vectorResults) {
      const rec = vRes.record;
      let score = vRes.score * 0.5;
      const reasons: string[] = [`Semantic similarity (${vRes.score.toFixed(2)})`];

      // Keyword match bonus
      const lowerContent = rec.content.toLowerCase();
      let keywordHits = 0;
      for (const token of queryTokens) {
        if (lowerContent.includes(token)) {
          keywordHits++;
        }
      }

      if (keywordHits > 0) {
        score += Math.min(0.3, keywordHits * 0.1);
        reasons.push(`Keyword matches (${keywordHits})`);
      }

      // Active file / dependency graph bonus
      const isSameFile = activeFile && rec.file.toLowerCase() === activeFile.toLowerCase();
      if (isSameFile) {
        score += 0.2;
        reasons.push('Active file context');
      } else if (activeFile && (activeDependents.has(rec.file.toLowerCase()) || activeDependencies.has(rec.file.toLowerCase()))) {
        score += 0.15;
        reasons.push('Dependency relationship to active file');
      }

      // Symbol match bonus
      if (rec.symbols && rec.symbols.length > 0) {
        const symbolMatch = rec.symbols.some(s => query.toLowerCase().includes(s.toLowerCase()));
        if (symbolMatch) {
          score += 0.15;
          reasons.push('Symbol match');
        }
      }

      snippets.push({
        file: rec.file,
        lineStart: rec.lineStart,
        lineEnd: rec.lineEnd,
        content: rec.content,
        score: Number(score.toFixed(3)),
        reasons,
      });
    }

    snippets.sort((a, b) => b.score - a.score);
    return snippets.slice(0, limit);
  }
}
