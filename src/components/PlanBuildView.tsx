import React from 'react';
import { Box, Text } from 'ink';
import Spinner from 'ink-spinner';
import { ToolExecutionResult } from '../core/tools.js';

interface PlanBuildViewProps {
  mode: 'Build' | 'Plan' | 'Chat';
  isGenerating: boolean;
  toolResults: ToolExecutionResult[];
  streamingText: string;
  thinkMs: number | null;
}

export const PlanBuildView: React.FC<PlanBuildViewProps> = ({
  mode,
  isGenerating,
  toolResults,
  streamingText,
  thinkMs,
}) => {
  if (mode !== 'Plan' && mode !== 'Build') return null;
  if (!isGenerating && toolResults.length === 0 && !streamingText) return null;

  return (
    <Box flexDirection="column" marginY={1} paddingX={1}>
      <Box flexDirection="row" marginBottom={1}>
        <Text bold color={mode === 'Build' ? '#4A9EFF' : '#8B7CF7'}>
          {mode === 'Build' ? '□' : '△'}
        </Text>
        <Text bold color="white"> {mode} Mode</Text>
        {isGenerating && <Text color="yellow"><Spinner type="dots" /></Text>}
      </Box>
      {streamingText && (
        <Box flexDirection="column" marginBottom={1}>
          <Text color="#888">Rationale:</Text>
          <Text color="#ddd">{streamingText}</Text>
        </Box>
      )}
      {toolResults.length > 0 && (
        <Box flexDirection="column">
          <Text bold color="#888">Tool Results:</Text>
          {toolResults.map((r, i) => (
            <Box key={i} flexDirection="column" marginTop={1} paddingLeft={1}>
              <Box flexDirection="row">
                <Text color={r.success ? '#50fa7b' : '#ff5555'}>
                  [{r.tool}] {r.success ? '✓' : '✗'}
                </Text>
                {r.error && <Text color="#ff5555"> {r.error}</Text>}
                {r.data && <Text color="#888"> — {r.data.length > 80 ? r.data.slice(0, 80) + '…' : r.data}</Text>}
              </Box>
            </Box>
          ))}
        </Box>
      )}
      {thinkMs !== null && (
        <Box marginTop={1}>
          <Text color="#FF8C00">+ Thought: {thinkMs}ms</Text>
        </Box>
      )}
    </Box>
  );
};
