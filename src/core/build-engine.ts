import { LLMProvider, Message } from './llm.js';
import { parseToolCalls, executeToolCalls } from './tool-parser.js';
import { ToolExecutionResult } from './tools.js';
import { PlanStepItem } from '../store/useAppStore.js';
import { getConfig } from '../utils/config.js';
import { ProviderResilienceService } from './resilience.js';

export interface BuildStepResult {
  stepId: number;
  status: 'success' | 'error';
  toolResults: ToolExecutionResult[];
  responseContent: string;
  error?: string;
  correctionsAttempted?: number;
}

export class BuildEngine {
  private provider: LLMProvider;
  private rootDir: string;

  constructor(provider: LLMProvider, rootDir: string = process.cwd()) {
    this.provider = provider;
    this.rootDir = rootDir;
  }

  public async executeStep(
    step: PlanStepItem,
    history: Message[],
    model?: string,
    maxRetries = 2,
  ): Promise<BuildStepResult> {
    const config = getConfig();
    const stepPrompt = `Executing Plan Step ${step.id}: ${step.desc}\nUse relevant available tools (read_file, write_file, edit_file, list_dir, search_files, run_command) as needed.`;

    const stepMessages: Message[] = [
      ...history,
      {
        id: `build-step-input-${Date.now()}`,
        role: 'user',
        content: stepPrompt,
        timestamp: new Date(),
      },
    ];

    let allToolResults: ToolExecutionResult[] = [];
    let fullText = '';
    let correctionsAttempted = 0;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const stream = ProviderResilienceService.executeResilientStream(this.provider, stepMessages, {
          model,
          temperature: config.temperature,
        });

        fullText = '';
        for await (const chunk of stream) {
          fullText += chunk.content;
        }

        const parsedCalls = parseToolCalls(fullText);
        if (parsedCalls.length === 0) {
          return {
            stepId: step.id,
            status: 'success',
            toolResults: allToolResults,
            responseContent: fullText,
            correctionsAttempted,
          };
        }

        const results = await executeToolCalls(
          parsedCalls,
          this.rootDir,
          config.confirmDestructive,
        );

        allToolResults = [...allToolResults, ...results];
        const failedResults = results.filter(r => !r.success);

        if (failedResults.length === 0) {
          return {
            stepId: step.id,
            status: 'success',
            toolResults: allToolResults,
            responseContent: fullText,
            correctionsAttempted,
          };
        }

        // If there are failures and we have retries left, trigger self-correction prompt
        if (attempt < maxRetries) {
          correctionsAttempted++;
          stepMessages.push({
            id: `build-step-res-${Date.now()}`,
            role: 'assistant',
            content: fullText,
            timestamp: new Date(),
          });

          const errorFeedback = failedResults
            .map(r => `- Tool '${r.tool}' failed: ${r.error || 'Unknown error'}`)
            .join('\n');

          stepMessages.push({
            id: `build-step-err-${Date.now()}`,
            role: 'user',
            content: `Tool execution failed during step ${step.id}:\n${errorFeedback}\n\nPlease analyze the failure and provide corrected tool calls to complete the step.`,
            timestamp: new Date(),
          });
        }
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        return {
          stepId: step.id,
          status: 'error',
          toolResults: allToolResults,
          responseContent: fullText,
          error: errorMsg,
          correctionsAttempted,
        };
      }
    }

    return {
      stepId: step.id,
      status: 'error',
      toolResults: allToolResults,
      responseContent: fullText,
      error: 'Step failed after self-corrective retry limit was reached.',
      correctionsAttempted,
    };
  }
}
