import fs from 'fs';
import path from 'path';
import { getProjectRoot } from './project-root.js';
import { ToolManager } from './tool-manager.js';
import { DependencyGraph } from './dependency-graph.js';
import { AgentRoles, DebugDiagnosis } from './agent-roles.js';

export interface TestAwareResult {
  verified: boolean;
  testsRun: string[];
  passed: boolean;
  output: string;
  durationMs: number;
  debuggerDiagnosis?: DebugDiagnosis;
}

export class TestAwareCoding {
  private dependencyGraph: DependencyGraph;

  constructor(dependencyGraph?: DependencyGraph) {
    this.dependencyGraph = dependencyGraph || new DependencyGraph();
  }

  public detectAffectedTests(modifiedFiles: string[], rootPath?: string): string[] {
    const root = rootPath || getProjectRoot();
    const affectedTests = new Set<string>();

    for (const file of modifiedFiles) {
      const baseName = path.basename(file, path.extname(file));
      const testCandidates = [
        path.join(root, 'tests', `${baseName}.test.ts`),
        path.join(root, 'tests', `${baseName}.test.js`),
        path.join(root, 'tests', `${baseName}.spec.ts`),
        path.join(root, 'src', path.dirname(file), `${baseName}.test.ts`),
      ];

      for (const cand of testCandidates) {
        if (fs.existsSync(cand)) {
          affectedTests.add(path.relative(root, cand));
        }
      }

      // Check dependents in graph
      const dependents = this.dependencyGraph.getDependents(file);
      for (const dep of dependents) {
        if (dep.includes('test') || dep.includes('spec')) {
          affectedTests.add(dep);
        }
      }
    }

    return Array.from(affectedTests);
  }

  public async verifyChanges(modifiedFiles: string[]): Promise<TestAwareResult> {
    const startTime = Date.now();
    const affected = this.detectAffectedTests(modifiedFiles);

    if (affected.length === 0) {
      return {
        verified: true,
        testsRun: [],
        passed: true,
        output: 'No direct test files affected.',
        durationMs: Date.now() - startTime,
      };
    }

    const testCmd = `npx vitest run ${affected.join(' ')}`;
    const execResult = await ToolManager.executeShellCommand(testCmd);

    let diagnosis: DebugDiagnosis | undefined = undefined;
    if (execResult.exitCode !== 0) {
      diagnosis = await AgentRoles.runDebugger(
        execResult.stderr || execResult.stdout || 'Test failure detected',
        execResult.stderr,
        []
      );
    }

    return {
      verified: true,
      testsRun: affected,
      passed: execResult.exitCode === 0,
      output: execResult.stdout || execResult.stderr,
      durationMs: Date.now() - startTime,
      debuggerDiagnosis: diagnosis,
    };
  }
}
