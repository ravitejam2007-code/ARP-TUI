import { describe, it, expect } from 'vitest';
import { ProviderFactory } from '../src/providers/factory.js';

describe('Provider Factory', () => {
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
});
