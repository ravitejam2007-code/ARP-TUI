import { describe, it, expect } from 'vitest';
import { BuildEngine } from '../src/core/build-engine.js';
import { LLMProvider, Message, ChatChunk } from '../src/core/llm.js';
import { PlanStepItem } from '../src/store/useAppStore.js';

describe('BuildEngine Self-Correction Unit Tests', () => {
  it('attempts self-correction when initial tool call fails', async () => {
    let callCount = 0;

    const mockProvider: LLMProvider = {
      id: 'mock-corrective-provider',
      name: 'Mock Corrective Provider',
      capabilities: {
        streaming: true,
        functionCalling: true,
        vision: false,
        maxContextWindow: 32000,
        supportsSystemMessages: true,
      },
      async *chat() {
        callCount++;
        if (callCount === 1) {
          // Initial response with failing tool call
          yield { content: '[read_file] {"path": "non-existent-file.txt"}' };
        } else {
          // Self-corrected response with valid tool call
          yield { content: '[list_dir] {"path": "."}' };
        }
      },
      async listModels() {
        return [];
      },
      async validateConfig() {
        return { success: true };
      },
    };

    const engine = new BuildEngine(mockProvider, process.cwd());
    const step: PlanStepItem = { id: 1, desc: 'Read config file', checked: true };

    const result = await engine.executeStep(step, [], 'default-model', 1);

    expect(callCount).toBe(2);
    expect(result.correctionsAttempted).toBe(1);
    expect(result.status).toBe('success');
    expect(result.toolResults.length).toBeGreaterThanOrEqual(2);
  });
});
