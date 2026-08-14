import { ToolExecutionResult } from './tools.js';
import { normalizeError } from './errors/error-handler.js';

export interface PlanDirective {
  task: string;
  contextFiles: string[];
  steps: Array<{ id: number; desc: string }>;
}

export interface ReviewResult {
  status: 'PASS' | 'NEEDS_CHANGES';
  criticalIssues: string[];
  warnings: string[];
  suggestions: string[];
  testsRecommended: string[];
}

export interface DebugDiagnosis {
  rootCause: string;
  suggestedFix: string;
  affectedFiles: string[];
  confidence: number;
}

export class AgentRoles {
  private static MAX_ITERATIONS = 5;

  public static async runPlanner(task: string, contextFiles: string[]): Promise<PlanDirective> {
    return {
      task,
      contextFiles,
      steps: [
        { id: 1, desc: `Analyze task requirement: ${task}` },
        { id: 2, desc: `Inspect context files: ${contextFiles.join(', ') || 'workspace root'}` },
        { id: 3, desc: 'Generate and execute code modifications via tool manager' },
        { id: 4, desc: 'Verify changes with automated test suite' },
      ],
    };
  }

  public static async runReviewer(
    modifiedFiles: string[],
    toolResults: ToolExecutionResult[]
  ): Promise<ReviewResult> {
    const criticalIssues: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];
    const testsRecommended: string[] = [];

    for (const res of toolResults) {
      if (!res.success) {
        criticalIssues.push(`Tool execution failed for ${res.tool}: ${res.error || 'Unknown error'}`);
      }
    }

    for (const file of modifiedFiles) {
      if (file.endsWith('.ts') || file.endsWith('.js')) {
        testsRecommended.push(`tests/${file.replace(/src\/|\.ts|\.js/g, '')}.test.ts`);
      }
      if (file.includes('config') || file.includes('secret')) {
        warnings.push(`File ${file} modifies configuration/security-sensitive logic.`);
      }
    }

    const status = criticalIssues.length > 0 ? 'NEEDS_CHANGES' : 'PASS';

    return {
      status,
      criticalIssues,
      warnings,
      suggestions,
      testsRecommended,
    };
  }

  public static async runDebugger(
    errorMsg: string,
    stackTrace?: string,
    recentToolResults?: ToolExecutionResult[]
  ): Promise<DebugDiagnosis> {
    const norm = normalizeError(errorMsg);
    const affectedFiles: string[] = [];

    if (stackTrace) {
      const match = stackTrace.match(/\(([^)]+\.(?:ts|js|tsx|jsx)):(\d+):(\d+)\)/);
      if (match) {
        affectedFiles.push(match[1]);
      }
    }

    if (recentToolResults) {
      for (const res of recentToolResults) {
        if (!res.success && res.tool) {
          affectedFiles.push(res.tool);
        }
      }
    }

    return {
      rootCause: norm.userMessage || errorMsg,
      suggestedFix: `Inspect error '${norm.code}' in ${affectedFiles.join(', ') || 'target module'} and resolve broken assertions.`,
      affectedFiles: Array.from(new Set(affectedFiles)),
      confidence: 0.85,
    };
  }

  public static getIterationLimit(): number {
    return this.MAX_ITERATIONS;
  }
}
