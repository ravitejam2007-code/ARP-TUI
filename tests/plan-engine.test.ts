import { describe, it, expect } from 'vitest';
import { generatePlan } from '../src/core/plan-engine.js';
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

describe('PlanEngine Unit Tests', () => {
  it('parses valid JSON plan response', async () => {
    const jsonOutput = JSON.stringify({
      summary: 'Build login feature',
      steps: [
        { id: 1, desc: 'Scaffold Login component' },
        { id: 2, desc: 'Add auth handler' },
      ],
    });

    const provider = new MockLLMProvider(jsonOutput);
    const result = await generatePlan(provider, 'Plan auth feature', []);

    expect(result.summary).toBe('Build login feature');
    expect(result.steps).toHaveLength(2);
    expect(result.steps[0].desc).toBe('Scaffold Login component');
  });

  it('parses markdown step list fallback when JSON is missing', async () => {
    const listOutput = '1. Set up routing\n2. Add state store\n3. Write unit tests';
    const provider = new MockLLMProvider(listOutput);
    const result = await generatePlan(provider, 'Plan router', []);

    expect(result.steps).toHaveLength(3);
    expect(result.steps[1].desc).toBe('Add state store');
  });

  it('throws error on garbage non-plan output (No Fake Success)', async () => {
    const provider = new MockLLMProvider('Hello I am an AI assistant how can I help you today');
    await expect(generatePlan(provider, 'Invalid plan request', [])).rejects.toThrow(
      'Unable to parse structured plan steps'
    );
  });
});
