import React from 'react';
import { Box, Text } from 'ink';
import TextInput from 'ink-text-input';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TextInputComp: any = (TextInput as any).default || TextInput;

interface SlashSuggestion {
  command: string;
  description: string;
}

interface InputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  placeholder?: string;
  statusLine?: string;
  shortcutLine?: string;
  slashSuggestions?: SlashSuggestion[];
}

export const Input: React.FC<InputProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder = 'Ask anything... "Fix broken tests"',
  statusLine = 'Build · ARPCODE · high',
  shortcutLine = 'tab agents ctrl+p commands',
  slashSuggestions = [],
}) => {
  const shouldShowSlashSuggestions = value.startsWith('/') && slashSuggestions.length > 0;

  return (
    <Box flexDirection="column" marginTop={1}>
      <Box
        flexDirection="row"
        borderStyle="round"
        borderColor="#4A9EFF"
        paddingX={1}
        paddingY={0}
      >
        <Text color="#4A9EFF">❯ </Text>
        <TextInputComp
          value={value}
          onChange={onChange}
          onSubmit={onSubmit}
          placeholder={placeholder}
        />
      </Box>

      {shouldShowSlashSuggestions && (
        <Box flexDirection="column" marginTop={1} paddingX={1}>
          {slashSuggestions.slice(0, 6).map(suggestion => (
            <Box key={suggestion.command} flexDirection="row">
              <Text color="#4A9EFF">{suggestion.command}</Text>
              <Text color="#555">  {suggestion.description}</Text>
            </Box>
          ))}
        </Box>
      )}

      <Box flexDirection="row" marginTop={1} justifyContent="space-between">
        <Text color="#555">{statusLine}</Text>
        <Text color="#555">{shortcutLine}</Text>
      </Box>
    </Box>
  );
};
