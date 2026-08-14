import { describe, it, expect } from 'vitest';
import { BuildEngine } from '../src/core/build-engine.js';
import { LLMProvider, StreamChunk } from '../src/core/llm.js';

class MockLLMProvider implements LLMProvider {
  name = 'mock';
  constructor(private mockOutput: string) {}

  async *chat(): AsyncGenerator<StreamChunk> {
    yield { content: this.mockOutput };
  }

  async listModels() {
    return [];
  }

  async validateConfig() {
    return { success: true };
  }
}

describe('BuildEngine Unit Tests', () => {
  it('executes build step with valid tool calls', async () => {
    const responseWithTool = 'Executing step: [list_dir] {"path": "."}';
    const provider = new MockLLMProvider(responseWithTool);
    const engine = new BuildEngine(provider, process.cwd());

    const result = await engine.executeStep(
      { id: 1, desc: 'List files in project', checked: true },
      []
    );

    expect(result.stepId).toBe(1);
    expect(result.status).toBe('success');
    expect(result.toolResults).toHaveLength(1);
    expect(result.toolResults[0].tool).toBe('list_dir');
  });

  it('handles step execution without tool calls gracefully', async () => {
    const provider = new MockLLMProvider('I analyzed the code and no changes are required.');
    const engine = new BuildEngine(provider, process.cwd());

    const result = await engine.executeStep(
      { id: 2, desc: 'Analyze existing tests', checked: true },
      []
    );

    expect(result.stepId).toBe(2);
    expect(result.status).toBe('success');
    expect(result.toolResults).toHaveLength(0);
    expect(result.responseContent).toContain('no changes are required');
  });
});
