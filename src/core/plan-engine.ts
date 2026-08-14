import { z } from 'zod';
import { LLMProvider, Message } from './llm.js';
import { PlanStepItem } from '../store/useAppStore.js';
import { ProviderResilienceService } from './resilience.js';

export const PlanStepSchema = z.object({
  id: z.number(),
  desc: z.string(),
});

export const PlanResponseSchema = z.object({
  summary: z.string().optional(),
  steps: z.array(PlanStepSchema),
});

export type PlanResponse = z.infer<typeof PlanResponseSchema>;

const PLAN_SYSTEM_PROMPT = `You are a software architect assistant.
When the user asks to plan a task, you MUST reply ONLY with valid JSON matching this structure:
{
  "summary": "Short overview of the execution plan",
  "steps": [
    { "id": 1, "desc": "Detailed action step description" }
  ]
}
Do not include any markdown formatting, triple backticks, or extra commentary outside the JSON.`;

export async function generatePlan(
  provider: LLMProvider,
  promptText: string,
  history: Message[],
  model?: string,
): Promise<{ summary?: string; steps: PlanStepItem[]; rawText: string }> {
  let rawText = '';
  
  try {
    const stream = ProviderResilienceService.executeResilientStream(provider, history, {
      systemPrompt: PLAN_SYSTEM_PROMPT,
      model,
      temperature: 0.2,
    });

    for await (const chunk of stream) {
      rawText += chunk.content;
    }

    const cleanedJsonStr = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/, '')
      .replace(/```$/, '')
      .trim();

    const parsed = JSON.parse(cleanedJsonStr);
    const validated = PlanResponseSchema.parse(parsed);

    const steps: PlanStepItem[] = validated.steps.map((s, idx) => ({
      id: s.id || idx + 1,
      desc: s.desc,
      checked: true,
    }));

    return { summary: validated.summary, steps, rawText };
  } catch {
    // Graceful fallback to heuristic step parsing if model returned non-JSON text
    const fallbackSteps = rawText
      .split('\n')
      .filter(l => /^\d+\.|\*|-/.test(l.trim()))
      .map((l, idx) => ({
        id: idx + 1,
        desc: l.replace(/^\d+\.|\*|-/, '').trim(),
        checked: true,
      }));

    if (fallbackSteps.length > 0) {
      return { steps: fallbackSteps, rawText };
    }

    throw new Error('Unable to parse structured plan steps from model output. Please refine your request.');
  }
}
