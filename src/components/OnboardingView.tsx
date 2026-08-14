import React from 'react';
import { Box, Text } from 'ink';
import Spinner from 'ink-spinner';
import TextInput from 'ink-text-input';
import { ModelInfo } from '../core/llm.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TextInputComp: any = (TextInput as any).default || TextInput;

interface OnboardingViewProps {
  onboardStep: 'enterKey' | 'validating' | 'selectModel' | 'success';
  apiKeyInput: string;
  setApiKeyInput: (val: string) => void;
  validationError: string;
  freeTierModels: ModelInfo[];
  modelSelectIndex: number;
  logo: React.ReactNode;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  onboardStep,
  apiKeyInput,
  setApiKeyInput,
  validationError,
  freeTierModels,
  modelSelectIndex,
  logo,
}) => {
  return (
    <Box flexDirection="column" flexGrow={1} paddingX={2} paddingY={1}>
      {logo}
      <Box flexDirection="column" width={68} justifyContent="center" paddingX={2} paddingY={1}>
        {onboardStep === 'enterKey' && (
          <Box flexDirection="column">
            <Text bold color="white">Connect OpenRouter</Text>
            <Box marginTop={1}>
              <Text color="#777777">Enter your API key to enable the ARPCODE interface.</Text>
            </Box>
            <Box marginTop={1} flexDirection="row">
              <Text color="blue">│ </Text>
              <TextInputComp
                value={apiKeyInput}
                onChange={setApiKeyInput}
                placeholder="sk-or-v1-..."
                mask="*"
              />
            </Box>
            {validationError && (
              <Box marginTop={1}>
                <Text color="red">{validationError}</Text>
              </Box>
            )}
            <Box marginTop={1}>
              <Text color="#555">Enter validate  Esc quit</Text>
            </Box>
          </Box>
        )}
        {onboardStep === 'validating' && (
          <Box flexDirection="column">
            <Text bold color="white">Validating API key</Text>
            <Box marginTop={1}>
              <Text color="#777777"><Spinner type="dots" /> Connecting to OpenRouter...</Text>
            </Box>
          </Box>
        )}
        {onboardStep === 'selectModel' && (
          <Box flexDirection="column">
            <Text bold color="white">Choose a model</Text>
            <Box marginTop={1} flexDirection="column">
              {freeTierModels.map((m, index) => (
                <Box key={m.id} flexDirection="row" paddingLeft={1}>
                  <Text color={index === modelSelectIndex ? 'black' : 'white'} backgroundColor={index === modelSelectIndex ? '#c9855a' : undefined}>
                    {index === modelSelectIndex ? '❯ ' : '  '}{m.name || m.id}
                  </Text>
                  <Box flexGrow={1} />
                  <Text color={index === modelSelectIndex ? 'black' : '#777777'} backgroundColor={index === modelSelectIndex ? '#c9855a' : undefined}>Free</Text>
                </Box>
              ))}
            </Box>
            <Box marginTop={1}>
              <Text color="#555">↑↓ navigate  Enter select  Esc back</Text>
            </Box>
          </Box>
        )}
        {onboardStep === 'success' && (
          <Box flexDirection="column">
            <Text bold color="white">Setup complete</Text>
            <Box marginTop={1}>
              <Text color="#777777">Launching ARPCODE...</Text>
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
};
