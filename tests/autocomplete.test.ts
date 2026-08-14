import { describe, it, expect, beforeEach } from 'vitest';
import { AutocompleteEngine } from '../src/core/autocomplete.js';
import { CommandRegistry } from '../src/core/command-registry.js';
import { initCommandRegistry } from '../src/core/commands-init.js';

describe('AutocompleteEngine', () => {
  beforeEach(() => {
    CommandRegistry.clear();
    initCommandRegistry(true);
  });

  it('should return slash command suggestions when input starts with /', async () => {
    const suggestions = await AutocompleteEngine.getSuggestions('/hel');
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions[0]?.text).toBe('/help');
  });

  it('should return file suggestions when input contains @', async () => {
    const suggestions = await AutocompleteEngine.getSuggestions('@package');
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.some(s => s.text.includes('package.json'))).toBe(true);
  });

  it('should return shell suggestions when input starts with !', async () => {
    const suggestions = await AutocompleteEngine.getSuggestions('!npm');
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.some(s => s.text === '!npm test')).toBe(true);
  });

  it('should return theme suggestions when typing /themes', async () => {
    const suggestions = await AutocompleteEngine.getSuggestions('/themes drac');
    expect(suggestions.length).toBe(1);
    expect(suggestions[0]?.text).toBe('/themes dracula');
  });
});
