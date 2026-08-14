import React from 'react';
import { Box, Text, useInput } from 'ink';

interface ConfirmationModalProps {
  toolName: string;
  target: string;
  onApprove: () => void;
  onReject: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  toolName,
  target,
  onApprove,
  onReject,
}) => {
  useInput((input, key) => {
    if (input.toLowerCase() === 'y' || key.return) {
      onApprove();
    } else if (input.toLowerCase() === 'n' || key.escape) {
      onReject();
    }
  });

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor="#eab308"
      paddingX={2}
      paddingY={1}
      marginY={1}
    >
      <Box flexDirection="row" marginBottom={1}>
        <Text bold color="#eab308">
          ⚠️ Action Confirmation Required
        </Text>
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Text color="#d9d9d9">
          Tool <Text bold color="#38bdf8">{toolName}</Text> requests to execute:
        </Text>
        <Box marginTop={1} paddingX={1}>
          <Text color="#facc15">{target}</Text>
        </Box>
      </Box>

      <Box flexDirection="row" gap={2} marginTop={1}>
        <Text color="#22c55e" bold>
          [Y] Allow Execution
        </Text>
        <Text color="#ef4444" bold>
          [N] Deny / Cancel
        </Text>
      </Box>
    </Box>
  );
};
