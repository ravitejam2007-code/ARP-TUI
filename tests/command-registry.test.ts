import { describe, it, expect, beforeEach } from 'vitest';
import { CommandRegistry } from '../src/core/command-registry.js';
import { initCommandRegistry } from '../src/core/commands-init.js';

describe('CommandRegistry & Dispatcher System', () => {
  beforeEach(() => {
    CommandRegistry.clear();
    initCommandRegistry(true);
  });

  it('should register standard slash commands', () => {
    const commands = CommandRegistry.getAllCommands();
    expect(commands.length).toBeGreaterThanOrEqual(25);
  });

  it('should find command by canonical name or alias', () => {
    const helpCmd = CommandRegistry.findCommand('/help');
    expect(helpCmd).toBeDefined();
    expect(helpCmd?.name).toBe('/help');

    const aliasCmd = CommandRegistry.findCommand('/h');
    expect(aliasCmd).toBeDefined();
    expect(aliasCmd?.name).toBe('/help');
  });

  it('should search commands by keyword query', () => {
    const searchRes = CommandRegistry.searchCommands('session');
    expect(searchRes.length).toBeGreaterThan(0);
    expect(searchRes.some(c => c.name === '/sessions')).toBe(true);
  });

  it('should register custom commands dynamically', () => {
    CommandRegistry.register({
      name: '/customtest',
      aliases: ['/ctest'],
      description: 'Custom test command',
      category: 'developer',
      handler: () => ({ handled: true, message: 'Custom executed' }),
    });

    const found = CommandRegistry.findCommand('/ctest');
    expect(found).toBeDefined();
    expect(found?.name).toBe('/customtest');
  });
});
