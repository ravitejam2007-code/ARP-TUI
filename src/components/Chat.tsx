import React from 'react';
import { Box, Text } from 'ink';
import { Message } from '../core/llm.js';

interface ChatProps {
  messages: Message[];
  streamingText?: string;
  isGenerating?: boolean;
  thoughtMs?: number | null;
  responseFooter?: string;
}

function renderContent(content: string) {
  if (!content) return null;

  const parts = content.split('```');
  return parts.map((part, index) => {
    const isCode = index % 2 === 1;
    if (!isCode) {
      return (
        <Text key={index} color="white" wrap="wrap">
          {part}
        </Text>
      );
    }

    const lines = part.split('\n');
    const firstLine = lines[0]?.trim() || '';
    const hasLang = firstLine.length > 0 && !firstLine.includes(' ');
    const lang = hasLang ? firstLine : '';
    const code = hasLang ? lines.slice(1).join('\n').trim() : part.trim();

    return (
      <Box key={index} flexDirection="column" marginY={1} paddingLeft={1}>
        {lang && <Text bold color="#8B7CF7">{lang}</Text>}<Text color="#9ca3af" wrap="wrap">{code}</Text>
      </Box>
    );
  });
}

export const Chat: React.FC<ChatProps> = ({
  messages,
  streamingText,
  isGenerating,
  thoughtMs,
  responseFooter,
}) => {
  if (messages.length === 0 && !streamingText && !thoughtMs && !responseFooter) {
    return <Box flexGrow={1} />;
  }

  return (
    <Box flexDirection="column" flexGrow={1} paddingX={1} paddingY={1}>
      {messages.map((msg) => {
        if (msg.role === 'system') return null;

        const accent = msg.role === 'user' ? '#8B7CF7' : '#4A9EFF';
        const label = msg.role === 'user' ? 'You' : msg.role === 'assistant' ? 'AI' : 'Tool';

        return (
          <Box key={msg.id} flexDirection="column" marginBottom={1}>
            <Box marginBottom={0}>
              <Text bold color={accent}>{label}</Text>{msg.metadata?.latency && (<Text color="#777"> · {msg.metadata.latency}ms</Text>)}
            </Box>

            <Box paddingLeft={2} flexDirection="column">
              {msg.role === 'user' && <Text color="white" wrap="wrap">{msg.content}</Text>}
              {msg.role === 'assistant' && renderContent(msg.content)}
              {msg.role === 'tool' && <Text color="#d6b45f" wrap="wrap">{msg.content}</Text>}
            </Box>
          </Box>
        );
      })}

      {thoughtMs !== null && !responseFooter && (
        <Box marginTop={1}>
          <Text color="#777">Thought: {thoughtMs}ms</Text>
        </Box>
      )}

      {isGenerating && streamingText && (
        <Box flexDirection="column" marginBottom={1}>
          {renderContent(streamingText)}
        </Box>
      )}

      {isGenerating && !streamingText && (
        <Text color="#555">thinking...</Text>
      )}

      {responseFooter && (
        <Box marginTop={1}>
          <Text color="#555">{responseFooter}</Text>
        </Box>
      )}
    </Box>
  );
};
