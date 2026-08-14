import React from 'react';
import { Box, Text } from 'ink';

interface HeaderProps {
  providerName: string;
  modelName: string;
  mode: 'PLAN' | 'BUILD' | 'CHAT';
}

export const Header: React.FC<HeaderProps> = ({
  providerName,
  modelName,
  mode,
}) => {
  const modeColor =
    mode === 'BUILD'
      ? '#FAB283' // Orange
      : mode === 'PLAN'
        ? '#9D7CD8' // Purple
        : '#5C9CF5'; // Blue

  const banner = `
 █████╗ ██████╗ ██████╗  ██████╗ ██████╗ ██████╗ ███████╗
██╔══██╗██╔══██╗██╔══██╗██╔════╝██╔═══██╗██╔══██╗██╔════╝
███████║██████╔╝██████╔╝██║     ██║   ██║██║  ██║█████╗
██╔══██║██╔══██╗██╔═══╝ ██║     ██║   ██║██║  ██║██╔══╝
██║  ██║██║  ██║██║     ╚██████╗╚██████╔╝██████╔╝███████╗
╚═╝  ╚═╝╚═╝  ╚═╝╚═╝      ╚═════╝ ╚═════╝ ╚═════╝ ╚══════╝
`;

  return (
    <Box flexDirection="column" marginBottom={1} paddingX={1}>
      {/* Logo */}
      <Text color="#FAB283" bold>
        {banner}
      </Text>

      {/* Main Info Panel */}
      <Box
        borderStyle="round"
        borderColor="#3D3838"
        paddingX={2}
        paddingY={0}
        justifyContent="space-between"
      >
        <Box flexShrink={1}>
          <Text color="#8A817C">Provider: </Text>
          <Text color="#5C9CF5" bold>
            {providerName}
          </Text>

          <Text color="#5A5552">  │  </Text>

          <Text color="#8A817C">Model: </Text>
          <Text color="#9D7CD8" bold wrap="truncate-end">
            {modelName}
          </Text>
        </Box>

        <Box>
          <Text color="#8A817C">Mode: </Text>
          <Text color={modeColor} bold>
            [{mode}]
          </Text>
        </Box>
      </Box>

      {/* Subtitle */}
      <Box marginTop={1} justifyContent="space-between">
        <Text color="#8A817C">
          ARPCODE • Terminal AI Coding Assistant
        </Text>

        {/* <Text color="#5A5552">
          Powered by AI
        </Text> */}
      </Box>

      {/* Divider */}
      <Text color="#3D3838">
        ──────────────────────────────────────────────────────────────────────
      </Text>
    </Box>
  );
};