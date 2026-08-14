import React from 'react';
import { Box, Text } from 'ink';

interface SidebarProps {
  visible: boolean;
  messages: number;
  tokenUsage: number;
  mode: string;
  isGenerating: boolean;
  onToggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  visible,
  messages,
  tokenUsage,
  mode,
  isGenerating,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onToggle,
}) => {
  if (!visible) return null;

  const modeColor = mode === 'BUILD' ? '#4A9EFF' : mode === 'PLAN' ? '#8B7CF7' : '#4A9EFF';

  return (
    <Box
      flexDirection="column"
      width={20}
      paddingX={1}
      paddingY={0}
      marginLeft={1}
    >
      <Text bold color="#8B7CF7">Status</Text>
      <Box flexDirection="column" marginTop={1}>
        <Text color="#555">Mode</Text>
        <Text bold color={modeColor}>{mode}</Text>
      </Box>
      <Box flexDirection="column" marginTop={1}>
        <Text color="#555">Messages</Text>
        <Text color="white">{messages}</Text>
      </Box>
      <Box flexDirection="column" marginTop={1}>
        <Text color="#555">Tokens</Text>
        <Text color="white">{tokenUsage.toFixed(0)}</Text>
      </Box>
      <Box flexDirection="column" marginTop={1}>
        <Text color="#555">Status</Text>
        <Text color={isGenerating ? '#50fa7b' : '#555'}>
          {isGenerating ? '● Generating' : '○ Idle'}
        </Text>
      </Box>
      <Box marginTop={1}>
        <Text color="#333" dimColor>ctrl+b toggle</Text>
      </Box>
    </Box>
  );
};
