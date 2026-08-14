import React from 'react';
import { Box, Text } from 'ink';
import { AgentProfile } from '../store/useAppStore.js';

interface AgentPaletteModalProps {
  agents: AgentProfile[];
  agentIndex: number;
}

export const AgentPaletteModal: React.FC<AgentPaletteModalProps> = ({ agents, agentIndex }) => {
  return (
    <Box flexDirection="column" flexGrow={1} justifyContent="center" alignItems="center" paddingX={2}>
      <Box flexDirection="column" width={56} paddingX={2} paddingY={1}>
        <Box justifyContent="space-between" marginBottom={1}>
          <Text bold color="white">Select agent</Text>
          <Text color="#666666">esc</Text>
        </Box>
        {agents.map((agent, index) => {
          const selected = index === agentIndex;
          return (
            <Box key={agent.id} flexDirection="row" paddingLeft={1} marginBottom={index === agents.length - 1 ? 0 : 1}>
              <Box flexGrow={1}>
                <Text
                  bold={selected}
                  backgroundColor={selected ? '#c9855a' : undefined}
                  color={selected ? 'black' : 'white'}
                >
                  {selected ? '❯ ' : '  '}{agent.name.padEnd(30)}
                </Text>
              </Box>
              <Text
                backgroundColor={selected ? '#c9855a' : undefined}
                color={selected ? 'black' : '#777777'}
              >
                {agent.provider}
              </Text>
            </Box>
          );
        })}
        <Box marginTop={1}>
          <Text color="#555">↑↓ navigate  Enter select  Esc cancel</Text>
        </Box>
      </Box>
    </Box>
  );
};
