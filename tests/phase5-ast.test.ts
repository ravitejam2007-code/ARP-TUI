import { describe, it, expect } from 'vitest';
import { ASTEngine } from '../src/core/ast-engine.js';
import { DependencyGraph } from '../src/core/dependency-graph.js';

describe('Phase 5 — AST Intelligence & Dependency Graph', () => {
  it('should extract exported functions, classes, interfaces, and imports', () => {
    const code = `
      import path from 'path';
      import { Message } from './llm.js';

      export interface Config {
        id: string;
      }

      export class Service {
        run() {}
      }

      export function calculate(a: number): number {
        return a * 2;
      }
    `;

    const analysis = ASTEngine.parseContent('src/service.ts', code);

    expect(analysis.imports).toContain('path');
    expect(analysis.imports).toContain('./llm.js');
    expect(analysis.exports).toContain('Config');
    expect(analysis.exports).toContain('Service');
    expect(analysis.exports).toContain('calculate');

    const fnSymbol = analysis.symbols.find(s => s.name === 'calculate');
    expect(fnSymbol?.kind).toBe('function');
    expect(fnSymbol?.exports).toBe(true);
  });

  it('should track dependency graph links and compute impacted files', () => {
    const graph = new DependencyGraph();

    graph.addFileDependencies('src/core/service.ts', ['./utils.js']);
    graph.addFileDependencies('src/cli.ts', ['./core/service.js']);

    const deps = graph.getDependencies('src/core/service.ts');
    expect(deps.some(d => d.includes('utils'))).toBe(true);

    const impacted = graph.getImpactedFiles('src/core/service.ts');
    expect(impacted.some(i => i.includes('cli'))).toBe(true);
  });
});
