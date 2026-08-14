import { describe, it, expect } from 'vitest';
import { ProviderFactory } from '../src/providers/factory.js';
import { ModelRegistry } from '../src/core/model-registry.js';
import { ProviderError } from '../src/core/errors/ProviderError.js';
import { parseError } from '../src/utils/error-handler.js';

describe('Provider Architecture & Model Resolution', () => {
  it('instantiates OpenRouter provider by default', () => {
    const provider = ProviderFactory.getProvider('openrouter');
    expect(provider.id).toBe('openrouter');
    expect(provider.name).toBe('OpenRouter');
  });

  it('instantiates Ollama provider', () => {
    const provider = ProviderFactory.getProvider('ollama');
    expect(provider.id).toBe('ollama');
    expect(provider.capabilities.streaming).toBe(true);
  });

  it('instantiates Gemini provider', () => {
    const provider = ProviderFactory.getProvider('gemini');
    expect(provider.id).toBe('gemini');
  });

  it('instantiates Groq provider', () => {
    const provider = ProviderFactory.getProvider('groq');
    expect(provider.id).toBe('groq');
  });

  it('resolves model ID vs agent ID correctly using ModelRegistry', () => {
    expect(ModelRegistry.resolve('planner').providerModelId).toBe('google/gemini-2.5-flash');
    expect(ModelRegistry.resolve('coder').providerModelId).toBe('google/gemini-2.5-flash');
    expect(ModelRegistry.resolve('google/gemini-2.5-flash').providerModelId).toBe('google/gemini-2.5-flash');
    expect(ModelRegistry.resolve('anthropic/claude-3.5-sonnet').providerModelId).toBe('anthropic/claude-3.5-sonnet');
  });

  it('creates ProviderError with fallbackEligible control', () => {
    const authErr = new ProviderError({
      code: 'AUTH_FAILED',
      status: 401,
      message: 'Invalid API key',
      userMessage: 'OpenRouter Authentication Failed (401)',
      fallbackEligible: false,
    });

    expect(authErr.fallbackEligible).toBe(false);
    expect(authErr.retryable).toBe(false);

    const parsed = parseError(authErr);
    expect(parsed.category).toBe('Authentication');
    expect(parsed.title).toBe('OpenRouter Authentication Failed (401)');
  });
});
