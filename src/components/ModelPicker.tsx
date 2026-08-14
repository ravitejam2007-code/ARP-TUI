import React, { useEffect, useState } from 'react';
import { Box, Text, useInput } from 'ink';
import Spinner from 'ink-spinner';
import TextInput from 'ink-text-input';
import { ModelInfo } from '../core/llm.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TextInputComp: any = (TextInput as any).default || TextInput;

interface ModelPickerProps {
  currentModelId?: string;
  recentModels: ModelInfo[];
  models: ModelInfo[];
  loading: boolean;
  error: string;
  onSelect: (model: ModelInfo) => void;
  onClose: () => void;
  onRefresh: () => void;
}

function shortModel(id: string): string {
  const parts = id.split('/');
  const raw = parts[parts.length - 1].replace(/:free$/, '').replace(/-/g, ' ');
  return raw.replace(/\b\w/g, c => c.toUpperCase());
}

function isFree(model: ModelInfo): boolean {
  return model.id.toLowerCase().includes('free') || (model.name || '').toLowerCase().includes('free');
}

export const ModelPicker: React.FC<ModelPickerProps> = ({
  recentModels,
  models,
  loading,
  error,
  onSelect,
  onClose,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [index, setIndex] = useState(0);

  const filtered = search
    ? models.filter(m => m.id.toLowerCase().includes(search.toLowerCase()) || (m.name || '').toLowerCase().includes(search.toLowerCase()))
    : models;

  const PAGE_SIZE = 15;
  const scrollOffset = Math.max(0, Math.min(index - Math.floor(PAGE_SIZE / 2), Math.max(0, filtered.length - PAGE_SIZE)));
  const visibleModels = filtered.slice(scrollOffset, scrollOffset + PAGE_SIZE);

  useEffect(() => {
    setIndex(0);
  }, [search, filtered.length]);

  useInput((input, key) => {
    if (key.escape) {
      onClose();
      return;
    }

    if (key.upArrow) {
      setIndex(prev => (prev > 0 ? prev - 1 : Math.max(0, filtered.length - 1)));
      return;
    }

    if (key.downArrow) {
      setIndex(prev => (prev < filtered.length - 1 ? prev + 1 : 0));
      return;
    }

    if (key.return && filtered[index]) {
      onSelect(filtered[index]);
      return;
    }

    if (key.backspace || key.delete) {
      setSearch(value => value.slice(0, -1));
      return;
    }

    if (key.ctrl && input === 'r') {
      onRefresh();
      return;
    }

    if (!key.ctrl && !key.meta && input) {
      setSearch(value => value + input);
    }
  });

  return (
    <Box flexDirection="column" flexGrow={1} justifyContent="center" alignItems="center">
      <Box flexDirection="column" width={70} paddingX={2} paddingY={1}>
        <Box justifyContent="space-between" marginBottom={1}>
          <Text bold color="white">Select model</Text>
          <Text color="#666666">esc</Text>
        </Box>

        <Box paddingX={1} marginBottom={1}>
          <TextInputComp
            value={search}
            onChange={setSearch}
            placeholder="Search"
          />
        </Box>

        {loading ? (
          <Box>
            <Text color="#888"><Spinner type="dots" /> Loading models...</Text>
          </Box>
        ) : error ? (
          <Text color="red">{error}</Text>
        ) : (
          <Box flexDirection="column" minHeight={10}>
            {recentModels.length > 0 && (
              <Box flexDirection="column" marginBottom={1}>
                <Text bold color="#8B7CF7">Recent</Text>
                {recentModels.map(model => (
                  <Box key={model.id} flexDirection="row" paddingLeft={1}>
                    <Text color="#4A9EFF">● </Text>
                    <Text bold color="white">{model.name || shortModel(model.id)}</Text>
                    <Box flexGrow={1} />
                    <Text color="#50fa7b">Free</Text>
                  </Box>
                ))}
              </Box>
            )}

            <Text bold color="#8B7CF7">ARPCODE ({filtered.length} available)</Text>
            {visibleModels.map((model, i) => {
              const actualIndex = scrollOffset + i;
              const selected = actualIndex === index;
              const name = model.name || shortModel(model.id);
              return (
                <Box key={model.id} flexDirection="row" paddingLeft={1}>
                  <Box flexGrow={1} flexDirection="row">
                    <Text
                      bold={selected}
                      backgroundColor={selected ? '#c9855a' : undefined}
                      color={selected ? 'black' : 'white'}
                    >
                      {selected ? '❯ ' : '  '}{name.padEnd(42)}
                    </Text>
                  </Box>
                  <Text
                    backgroundColor={selected ? '#c9855a' : undefined}
                    color={selected ? 'black' : isFree(model) ? '#50fa7b' : '#888'}
                  >
                    {isFree(model) ? 'Free' : model.contextWindow ? `${(model.contextWindow / 1000).toFixed(0)}k` : ''}
                  </Text>
                </Box>
              );
            })}

            {filtered.length > PAGE_SIZE && (
              <Text color="#555">
                Showing {scrollOffset + 1}-{Math.min(scrollOffset + PAGE_SIZE, filtered.length)} of {filtered.length} models
              </Text>
            )}

            {filtered.length === 0 && (
              <Text color="#555">No models match "{search}"</Text>
            )}
          </Box>
        )}

        <Box marginTop={1} flexDirection="row">
          <Text bold color="white">Connect provider </Text><Text color="#888">ctrl+a  </Text><Text bold color="white">Favorite </Text><Text color="#888">ctrl+f</Text>
        </Box>
      </Box>
    </Box>
  );
};
