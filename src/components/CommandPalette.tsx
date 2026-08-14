import React, { useEffect, useState } from 'react';
import { Box, Text, useInput } from 'ink';

interface PaletteCommand {
  command: string;
  description: string;
}

const ALL_COMMANDS: PaletteCommand[] = [
  { command: '/agents', description: 'Switch agent' },
  { command: '/connect', description: 'Connect provider' },
  { command: '/diff', description: 'Open diff viewer' },
  { command: '/editor', description: 'Open editor' },
  { command: '/exit', description: 'Exit the app' },
  { command: '/help', description: 'Help' },
  { command: '/init', description: 'guided AGENTS.md setup' },
  { command: '/mcps', description: 'Toggle MCPs' },
  { command: '/models', description: 'Switch model' },
  { command: '/move', description: 'Move to another project dir' },
  { command: '/clear', description: 'Clear chat history' },
  { command: '/plan', description: 'Switch to Plan mode' },
  { command: '/build', description: 'Switch to Build mode' },
  { command: '/chat', description: 'Switch to Chat mode' },
];

interface CommandPaletteProps {
  onSelect: (command: string) => void;
  onClose: () => void;
  customCommands?: PaletteCommand[];
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  onSelect,
  onClose,
  customCommands = [],
}) => {
  const [search, setSearch] = useState('');
  const [index, setIndex] = useState(0);

  const allCommands = [...ALL_COMMANDS, ...customCommands];
  const filtered = search
    ? allCommands.filter(c => c.command.includes(search.toLowerCase()) || c.description.toLowerCase().includes(search.toLowerCase()))
    : allCommands;

  useEffect(() => {
    setIndex(0);
  }, [search, filtered.length]);

  useInput((input, key) => {
    if (key.escape) {
      onClose();
      return;
    }

    if (key.upArrow) {
      setIndex(prev => (prev > 0 ? prev - 1 : filtered.length - 1));
      return;
    }

    if (key.downArrow) {
      setIndex(prev => (prev < filtered.length - 1 ? prev + 1 : 0));
      return;
    }

    if (key.return && filtered[index]) {
      onSelect(filtered[index].command);
      return;
    }

    if (key.backspace || key.delete) {
      setSearch(value => value.slice(0, -1));
      return;
    }

    if (!key.ctrl && !key.meta && input) {
      setSearch(value => value + input);
    }
  });

  return (
    <Box flexDirection="column" flexGrow={1} justifyContent="center" alignItems="center">
      <Box flexDirection="column" width={58} paddingX={2} paddingY={1}>
        <Box justifyContent="space-between" marginBottom={1}>
          <Text bold color="white">Commands</Text>
          <Text color="#666666">esc</Text>
        </Box>

        <Box paddingX={1} marginBottom={1} flexDirection="row">
          <Text color="#555">/</Text><Text color="white">{search}</Text><Text color="#333">█</Text>
        </Box>

        <Box flexDirection="column" minHeight={8}>
          {filtered.length === 0 && <Text color="#555">No commands match "{search}"</Text>}
          {filtered.map((cmd, i) => {
            const selected = i === index;
            return (
              <Box key={cmd.command} flexDirection="row" marginBottom={i === filtered.length - 1 ? 0 : 1}>
                <Box width={14}>
                  <Text
                    bold
                    backgroundColor={selected ? '#c9855a' : undefined}
                    color={selected ? 'black' : 'white'}
                  >
                    {cmd.command.padEnd(13)}
                  </Text>
                </Box>
                <Text
                  backgroundColor={selected ? '#c9855a' : undefined}
                  color={selected ? 'black' : '#777777'}
                >
                  {' '}{cmd.description}
                </Text>
              </Box>
            );
          })}
        </Box>

        <Box marginTop={1} flexDirection="row">
          <Text color="#555">↑↓ navigate  </Text><Text color="#555">Enter select  </Text><Text color="#555">Esc cancel</Text>
        </Box>
      </Box>
    </Box>
  );
};
