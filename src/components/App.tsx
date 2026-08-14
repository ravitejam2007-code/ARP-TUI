import React, { useState, useEffect, useRef } from 'react';
import { Box, Text, useInput, useApp } from 'ink';
import { Header } from './Header.js';
import { Chat } from './Chat.js';
import { Input } from './Input.js';
import { Sidebar } from './Sidebar.js';
import { CommandPalette } from './CommandPalette.js';
import { ModelPicker } from './ModelPicker.js';
import { PlanBuildView } from './PlanBuildView.js';
import { AgentPaletteModal } from './AgentPaletteModal.js';
import { OnboardingView } from './OnboardingView.js';
import { Message, ModelInfo } from '../core/llm.js';
import { SessionManager } from '../core/session-manager.js';
import { loadCustomCommands, resolveCustomCommandPrompt } from '../core/custom-commands.js';
import { ToolManager } from '../core/tool-manager.js';
import { ProviderManager } from '../core/provider-manager.js';
import { getConfig, updateConfig, updateOpenRouterSettings } from '../utils/config.js';
import { getSlashCommandSuggestions } from '../utils/command-suggestions.js';
import { parseError } from '../utils/error-handler.js';
import { CommandDispatcher, CommandContext } from '../core/dispatcher.js';
import { generatePlan } from '../core/plan-engine.js';
import { BuildEngine } from '../core/build-engine.js';
import { TerminalStateManager } from '../core/terminal-state.js';
import { ProviderResilienceService } from '../core/resilience.js';
import { ModelRegistry } from '../core/model-registry.js';
import { useAppStore, AgentProfile } from '../store/useAppStore.js';

type Mode = 'CHAT' | 'PLAN' | 'BUILD';

interface AppProps {
  initialCommand?: string;
  initialPrompt?: string;
}




export const REAL_AGENTS: AgentProfile[] = [
  {
    id: 'planner',
    name: 'Architect / Planner',
    provider: 'ARPCODE System',
    description: 'Specialized in analyzing user requirements and generating structured execution plans',
    systemPrompt: 'You are an expert software architect assistant. Analyze user requests and generate step-by-step execution plans.',
    allowedTools: ['read_file', 'list_dir', 'search_files'],
  },
  {
    id: 'coder',
    name: 'Senior Coder',
    provider: 'ARPCODE System',
    description: 'Specialized in code generation, refactoring, tool execution, and bug fixes',
    systemPrompt: 'You are a senior TypeScript & full-stack software engineer assistant. Use project tools safely to modify files and run commands.',
    allowedTools: ['read_file', 'write_file', 'edit_file', 'list_dir', 'search_files', 'run_command'],
  },
];

const agents: AgentProfile[] = REAL_AGENTS;

function modeLabel(mode: Mode): string {
  return mode === 'BUILD' ? 'Build' : mode === 'PLAN' ? 'Plan' : 'Chat';
}

function statusModelName(model: string, agentName: string): string {
  const value = model || agentName;
  return value.replace(/\s+ARPCODE$/, '').replace(/^openrouter\//, '');
}

function modelMatches(id: string, needle: string): boolean {
  return id.toLowerCase().includes(needle.toLowerCase());
}

import { ContextManager } from '../core/context-manager.js';

function approxTokens(messages: Message[], streamingText: string): number {
  return ContextManager.estimateTokens(messages, streamingText);
}

function clearTimerRef(ref: React.MutableRefObject<ReturnType<typeof setTimeout> | null>): void {
  if (ref.current) {
    clearTimeout(ref.current);
    ref.current = null;
  }
}

function ARPCODELogo() {
  return (
    <Box flexDirection="column" alignItems="center" marginTop={1} marginBottom={2}>
      <Box flexDirection="row" justifyContent="center">
        <Text bold color="#737373">ARP</Text>
        <Text bold color="#d9d9d9">CODE</Text>
      </Box>
      <Box marginTop={1}>
        <Text color="#404040">terminal ai coding assistant</Text>
      </Box>
    </Box>
  );
}

export const App: React.FC<AppProps> = ({ initialCommand, initialPrompt }) => {
  const { exit } = useApp();
  const config = getConfig();
  const store = useAppStore();

  const {
    mode, setMode,
    messages, setMessages,
    activeSessionId: sessionId, setActiveSessionId: setSessionId,
    model, setModel,
    agentProfile, setAgentProfile,
    isGenerating, setIsGenerating,
    isBuilding, setIsBuilding,
    buildStepIndex, setBuildStepIndex,
    planSteps, setPlanSteps,
    buildSteps, setBuildSteps,
    toolResults, setToolResults,
    streamingText, setStreamingText,
    thoughtMs, setThoughtMs,
    lastLatencyMs, setLastLatencyMs,
    elapsedSeconds, setElapsedSeconds,
    commandPaletteOpen, setCommandPaletteOpen,
    modelPickerOpen, setModelPickerOpen,
    agentPaletteOpen, setAgentPaletteOpen,
    isOnboarded, setIsOnboarded,
    onboardStep, setOnboardStep,
  } = store;

  // Transient local UI state
  const [apiKeyInput, setApiKeyInput] = useState<string>('');
  const [validationError, setValidationError] = useState<string>('');
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [freeTierModels, setFreeTierModels] = useState<ModelInfo[]>([]);
  const [modelSelectIndex, setModelSelectIndex] = useState<number>(0);
  const [currentApiKey, setCurrentApiKey] = useState<string>(config.openrouter.apiKey);

  const [inputValue, setInputValue] = useState<string>('');
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  const [modelPickerLoading, setModelPickerLoading] = useState<boolean>(false);
  const [modelPickerList, setModelPickerList] = useState<ModelInfo[]>([]);
  const [modelPickerError, setModelPickerError] = useState<string>('');

  const [agentIndex, setAgentIndex] = useState<number>(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [customCommands, setCustomCommands] = useState<any[]>([]);
  const initialActionRunRef = useRef(false);

  const generationStartRef = useRef<number>(0);
  const planTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buildTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resolvedModel = ModelRegistry.resolve(model || config.openrouter.defaultModel);

  const makeProvider = () =>
    ProviderManager.getProvider(config.defaultProvider || 'openrouter', {
      apiKey: currentApiKey,
      defaultModel: resolvedModel.providerModelId,
      baseUrl: config.openrouter.baseUrl,
    });

  const resetRuntimeState = (notifyCancel: boolean = false) => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
      if (notifyCancel) {
        setMessages(prev => [
          ...prev,
          {
            id: `aborted-${Date.now()}`,
            role: 'assistant',
            content: '⚠️ Operation cancelled by user.',
            timestamp: new Date(),
          },
        ]);
      }
    }
    clearTimerRef(planTimerRef);
    clearTimerRef(buildTimerRef);
    setStreamingText('');
    setIsGenerating(false);
    setIsBuilding(false);
    setBuildStepIndex(0);
    setThoughtMs(null);
    setLastLatencyMs(null);
    setElapsedSeconds('0.0s');
  };

  const openModelPicker = async () => {
    setModelPickerOpen(true);
    setModelPickerLoading(true);
    setModelPickerError('');
    setModelPickerList([]);

    const provider = makeProvider();
    const models = await provider.listModels();

    setModelPickerLoading(false);
    if (models.length === 0) {
      setModelPickerError('No free-tier models found or API key invalid.');
      return;
    }

    setModelPickerList(models);
  };

  const handleValidateApiKey = async () => {
    if (!apiKeyInput.trim()) {
      setValidationError('API key cannot be empty.');
      return;
    }

    setIsValidating(true);
    setValidationError('');
    setOnboardStep('validating');

    const provider = ProviderManager.getProvider('openrouter', {
      apiKey: apiKeyInput.trim(),
      baseUrl: config.openrouter.baseUrl,
    });
    const result = await provider.validateConfig();

    if (!result.success) {
      setValidationError(result.error || 'Validation failed. Please check your key.');
      setOnboardStep('enterKey');
      setIsValidating(false);
      return;
    }

    const models = await provider.listModels();
    setFreeTierModels(models);
    setModelSelectIndex(0);
    setIsValidating(false);
    setOnboardStep('selectModel');
  };

  const handleSelectOnboardModel = (index: number) => {
    const chosen = freeTierModels[index];
    if (!chosen) return;

    updateOpenRouterSettings({
      apiKey: apiKeyInput.trim(),
      baseUrl: config.openrouter.baseUrl,
      defaultModel: chosen.id,
    });
    updateConfig({ defaultProvider: 'openrouter', onboarded: true });

    setCurrentApiKey(apiKeyInput.trim());
    setModel(chosen.id);
    const matchedAgent = agents.find(a => modelMatches(chosen.id, a.id)) || agents[0];
    setAgentProfile(matchedAgent);
    setOnboardStep('success');

    setTimeout(() => {
      setIsOnboarded(true);
    }, 900);
  };

  const handleModelPickSelect = (chosen: ModelInfo) => {
    setModel(chosen.id);
    const activeProvider = config.defaultProvider || 'openrouter';
    if (activeProvider === 'openrouter') {
      updateOpenRouterSettings({ defaultModel: chosen.id });
    } else {
      updateConfig({ defaultProvider: activeProvider });
    }
    setModelPickerOpen(false);
    setModelPickerList([]);

    const matchedAgent = agents.find(a => modelMatches(chosen.id, a.id)) || agents[0];
    setAgentProfile(matchedAgent);

    setMessages(prev => [
      ...prev,
      {
        id: `model-change-${Date.now()}`,
        role: 'assistant',
        content: `Model switched to ${chosen.name || chosen.id}.`,
        timestamp: new Date(),
      },
    ]);
  };

  const handleAgentSelect = (agent: AgentProfile) => {
    setAgentProfile(agent);
    if (agent.preferredModel) {
      const resolved = ModelRegistry.resolve(agent.preferredModel);
      setModel(resolved.providerModelId);
      updateOpenRouterSettings({ defaultModel: resolved.providerModelId });
    }
    setAgentPaletteOpen(false);

    setMessages(prev => [
      ...prev,
      {
        id: `agent-change-${Date.now()}`,
        role: 'assistant',
        content: `Agent switched to ${agent.name}.`,
        timestamp: new Date(),
      },
    ]);
  };

  const getCommandContext = (): CommandContext => ({
    activeSessionId: sessionId,
    messages,
    setActiveSessionId: setSessionId,
    setMessages,
    resetRuntimeState: () => resetRuntimeState(false),
    openModelPicker,
    openAgentPalette: () => setAgentPaletteOpen(true),
    setMode,
    exitApp: exit,
  });

  const handlePaletteSelect = async (command: string) => {
    setCommandPaletteOpen(false);

    const customCommand = customCommands.find(cmd => `/${cmd.name}` === command);
    if (customCommand) {
      const prompt = await resolveCustomCommandPrompt(customCommand, [], process.cwd());
      setMessages(prev => [
        ...prev,
        {
          id: `custom-command-${Date.now()}`,
          role: 'assistant',
          content: `Running custom command /${customCommand.name}...\n\n${prompt}`,
          timestamp: new Date(),
        },
      ]);
      await handleSendMessage(prompt);
      return;
    }

    const context = getCommandContext();
    const result = await CommandDispatcher.dispatch(command, context);
    if (result.handled) {
      if (result.exitApp) {
        exit();
      } else if (result.message) {
        setMessages(prev => [
          ...prev,
          {
            id: `cmd-res-${Date.now()}`,
            role: 'assistant',
            content: result.message || '',
            timestamp: new Date(),
          },
        ]);
      }
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    if (isGenerating || isBuilding) {
      setMessages(prev => [
        ...prev,
        {
          id: `busy-${Date.now()}`,
          role: 'assistant',
          content: '⚠️ Generation or build task is currently in progress. Press Esc to cancel before sending a new prompt.',
          timestamp: new Date(),
        },
      ]);
      return;
    }

    resetRuntimeState();
    setInputValue('');

    if (text.startsWith('/')) {
      const command = text.split(' ')[0].toLowerCase();
      const args = text.split(/\s+/).slice(1);
      const customCommand = customCommands.find(cmd => `/${cmd.name}` === command);

      if (customCommand) {
        const prompt = await resolveCustomCommandPrompt(customCommand, args, process.cwd());
        await handleSendMessage(prompt);
        return;
      }

      if (command === '/chat' || command === '/plan' || command === '/build') {
        setMode(command === '/chat' ? 'CHAT' : command === '/plan' ? 'PLAN' : 'BUILD');
        return;
      }

      await handlePaletteSelect(text);
      return;
    }

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    if (sessionId) {
      await SessionManager.saveMessage(sessionId, userMsg);
    }

    if (mode === 'PLAN') {
      setIsGenerating(true);
      setThoughtMs(null);
      generationStartRef.current = Date.now();
      setElapsedSeconds('0.0s');

      try {
        const provider = makeProvider();
        const plannerProfile = REAL_AGENTS[0]; // Planner Agent
        const planResult = await generatePlan(provider, text, messages, model || plannerProfile.preferredModel);
        
        const latency = Date.now() - generationStartRef.current;
        setThoughtMs(Math.max(80, Math.round(latency * 0.18)));
        setPlanSteps(planResult.steps);
        setLastLatencyMs(latency);
        setElapsedSeconds(`${(latency / 1000).toFixed(1)}s`);

        const planMessage: Message = {
          id: `plan-${Date.now()}`,
          role: 'assistant',
          content:
            (planResult.summary ? `**Summary**: ${planResult.summary}\n\n` : '') +
            `Proposed Action Plan:\n\n` +
            planResult.steps.map(step => `${step.id}. ${step.desc}`).join('\n') +
            `\n\nSwitch to Build mode with /build and press A to execute.`,
          timestamp: new Date(),
          metadata: { latency },
        };

        setMessages(prev => [...prev, planMessage]);
        if (sessionId) {
          await SessionManager.saveMessage(sessionId, planMessage);
        }
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        setMessages(prev => [
          ...prev,
          {
            id: `plan-err-${Date.now()}`,
            role: 'assistant',
            content: `⚠️ Failed to generate plan: ${errorMsg}`,
            timestamp: new Date(),
          },
        ]);
      } finally {
        setIsGenerating(false);
      }
      return;
    }

    setIsGenerating(true);
    setStreamingText('');
    setThoughtMs(null);
    setLastLatencyMs(null);
    generationStartRef.current = Date.now();
    setElapsedSeconds('0.0s');

    const controller = new AbortController();
    setAbortController(controller);

    try {
      const provider = makeProvider();
      const chatStream = ProviderResilienceService.executeResilientStream(
        provider,
        [...messages, userMsg],
        {
          model,
          temperature: config.temperature,
          signal: controller.signal,
        }
      );

      let accumulated = '';
      for await (const chunk of chatStream) {
        if (thoughtMs === null) {
          setThoughtMs(Math.max(80, Date.now() - generationStartRef.current));
        }
        accumulated += chunk.content;
        setStreamingText(accumulated);
        setElapsedSeconds(`${((Date.now() - generationStartRef.current) / 1000).toFixed(1)}s`);
      }

      const latency = Date.now() - generationStartRef.current;
      setLastLatencyMs(latency);
      setElapsedSeconds(`${(latency / 1000).toFixed(1)}s`);

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: accumulated,
        timestamp: new Date(),
        metadata: { latency, model },
      };

      setStreamingText('');
      setMessages(prev => [...prev, assistantMessage]);
      if (sessionId) {
        await SessionManager.saveMessage(sessionId, assistantMessage);
      }
      await runToolPipeline(accumulated);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        const userErr = parseError(err);
        setMessages(prev => [
          ...prev,
          {
            id: `assistant-err-${Date.now()}`,
            role: 'assistant',
            content: `${userErr.formatted}${userErr.suggestion ? `\n\n💡 ${userErr.suggestion}` : ''}`,
            timestamp: new Date(),
          },
        ]);
      }
    } finally {
      setIsGenerating(false);
      setStreamingText('');
      setAbortController(null);
    }
  };

  const handleApprovePlan = () => {
    if (planSteps.length === 0) return;
    clearTimerRef(buildTimerRef);
    setBuildSteps(planSteps.map((s, idx) => ({ id: s.id || idx + 1, desc: s.desc, status: 'pending' })));
    setIsBuilding(true);
    setBuildStepIndex(0);
  };

  const runToolPipeline = async (responseText: string) => {
    const parsedCalls = await ToolManager.parseToolCalls(responseText);
    if (parsedCalls.length === 0) {
      return;
    }

    const hasMutatingTool = parsedCalls.some((c: { name: string }) => ['write_file', 'edit_file', 'run_command'].includes(c.name));
    if (hasMutatingTool) {
      await TerminalStateManager.pushSnapshot(`Tool execution: ${parsedCalls.map((c: { name: string }) => c.name).join(', ')}`, {
        messages,
        activeSessionId: sessionId,
        mode,
      });
    }

    const results = await ToolManager.executeToolCalls(
      parsedCalls,
      process.cwd(),
      config.confirmDestructive,
    );

    setToolResults(results);

    const toolMessages = results.map((result, index) => ({
      id: `tool-${Date.now()}-${index}`,
      role: 'tool' as const,
      content: `${result.tool}: ${result.success ? result.data || 'ok' : result.error || 'failed'}`,
      timestamp: new Date(),
    }));

    setMessages(prev => [...prev, ...toolMessages]);
    if (sessionId) {
      for (const message of toolMessages) {
        await SessionManager.saveMessage(sessionId, message);
      }
    }
  };

  useInput((input, key) => {
    if (key.ctrl && input === 'c') {
      if (abortController) abortController.abort();
      exit();
      return;
    }

    if (commandPaletteOpen) {
      if (key.escape || (key.ctrl && input === 'p')) {
        setCommandPaletteOpen(false);
      }
      return;
    }

    if (modelPickerOpen) {
      if (key.escape || (key.ctrl && input === 'p')) {
        setModelPickerOpen(false);
      }
      return;
    }

    if (agentPaletteOpen) {
      if (key.escape) {
        setAgentPaletteOpen(false);
        return;
      }
      if (key.upArrow) {
        setAgentIndex(prev => (prev > 0 ? prev - 1 : agents.length - 1));
        return;
      }
      if (key.downArrow) {
        setAgentIndex(prev => (prev < agents.length - 1 ? prev + 1 : 0));
        return;
      }
      if (key.return) {
        handleAgentSelect(agents[agentIndex]);
        return;
      }
    }

    if (!isOnboarded) {
      if (onboardStep === 'enterKey') {
        if (key.return) {
          handleValidateApiKey();
        } else if (key.escape) {
          exit();
        }
      } else if (onboardStep === 'selectModel') {
        if (key.upArrow) {
          setModelSelectIndex(prev => (prev > 0 ? prev - 1 : freeTierModels.length - 1));
        } else if (key.downArrow) {
          setModelSelectIndex(prev => (prev < freeTierModels.length - 1 ? prev + 1 : 0));
        } else if (key.return) {
          handleSelectOnboardModel(modelSelectIndex);
        } else if (key.escape) {
          setOnboardStep('enterKey');
        }
      }
      return;
    }

    if (key.ctrl && input === 'p') {
      setCommandPaletteOpen(true);
      return;
    }

    if (key.tab) {
      if (inputValue.startsWith('/')) {
        const suggestions = getSlashCommandSuggestions(inputValue);
        if (suggestions.length > 0) {
          setInputValue(suggestions[0].command + ' ');
          return;
        }
      }
      setMode(mode === 'CHAT' ? 'BUILD' : mode === 'BUILD' ? 'PLAN' : 'CHAT');
      return;
    }

    if (key.ctrl && input === 'b') {
      setMode(mode === 'CHAT' ? 'PLAN' : mode === 'PLAN' ? 'BUILD' : 'CHAT');
      return;
    }

    if (mode === 'BUILD' && !isBuilding && input.toLowerCase() === 'a') {
      handleApprovePlan();
      return;
    }

    if (key.escape) {
      resetRuntimeState(true);
    }
  });

  useEffect(() => {
    setIsOnboarded(config.onboarded);
    if (!model) setModel(config.openrouter.defaultModel || '');
  }, []);

  useEffect(() => {
    if (!isOnboarded) return;

    const initSession = async () => {
      const activeSession = await SessionManager.ensureActiveSession(
        model || config.openrouter.defaultModel || 'openrouter',
        config.defaultProvider
      );
      setSessionId(activeSession.id);
      const activeMsgs = await SessionManager.loadMessages(activeSession.id);
      if (activeMsgs.length > 0 && messages.length === 0) {
        setMessages(activeMsgs);
      }
    };

    initSession();
  }, [isOnboarded, model, config.defaultProvider, config.openrouter.defaultModel]);

  useEffect(() => {
    const loadCommands = async () => {
      const cmds = await loadCustomCommands();
      setCustomCommands(cmds);
    };
    void loadCommands();
  }, []);

  useEffect(() => {
    if (!isOnboarded || initialActionRunRef.current) return;

    initialActionRunRef.current = true;

    const runInitialAction = async () => {
      if (initialCommand) {
        const command = initialCommand.startsWith('/') ? initialCommand : `/${initialCommand}`;
        if (command === '/chat' || command === '/plan' || command === '/build') {
          setMode(command === '/chat' ? 'CHAT' : command === '/plan' ? 'PLAN' : 'BUILD');
        } else {
          await handlePaletteSelect(command);
        }
      }

      if (initialPrompt?.trim()) {
        await handleSendMessage(initialPrompt.trim());
      }
    };

    void runInitialAction();
  }, [isOnboarded, initialCommand, initialPrompt]);

  useEffect(() => {
    return () => {
      if (abortController) {
        abortController.abort();
      }
      clearTimerRef(planTimerRef);
      clearTimerRef(buildTimerRef);
    };
  }, [abortController]);

  useEffect(() => {
    if (!isGenerating) return;
    const interval = setInterval(() => {
      setElapsedSeconds(`${((Date.now() - generationStartRef.current) / 1000).toFixed(1)}s`);
    }, 250);
    return () => clearInterval(interval);
  }, [isGenerating]);

  useEffect(() => {
    if (!isBuilding || buildStepIndex >= buildSteps.length) {
      if (isBuilding) {
        setIsBuilding(false);
        const succeeded = buildSteps.filter(s => s.status === 'success').length;
        const failed = buildSteps.filter(s => s.status === 'error').length;
        const total = buildSteps.length;
        
        setMessages(prev => [
          ...prev,
          {
            id: `build-summary-${Date.now()}`,
            role: 'assistant',
            content: `Action plan execution finished: ${succeeded}/${total} steps succeeded${failed > 0 ? `, ${failed} step(s) failed` : ''}.`,
            timestamp: new Date(),
          },
        ]);
      }
      return;
    }

    const current = buildSteps[buildStepIndex];
    if (current.status === 'pending') {
      setBuildSteps(prev => prev.map((step, index) =>
        index === buildStepIndex ? { ...step, status: 'running' } : step,
      ));

      const runStep = async () => {
        try {
          const provider = makeProvider();
          const engine = new BuildEngine(provider, process.cwd());
          const planStepItem = planSteps[buildStepIndex] || {
            id: buildStepIndex + 1,
            desc: current.desc,
            checked: true,
          };

          const stepResult = await engine.executeStep(planStepItem, messages, model);
          
          setBuildSteps(prev => prev.map((step, index) =>
            index === buildStepIndex
              ? { ...step, status: stepResult.status, error: stepResult.error }
              : step,
          ));

          if (stepResult.toolResults && stepResult.toolResults.length > 0) {
            setToolResults([...toolResults, ...stepResult.toolResults]);
          }

          if (stepResult.responseContent) {
            setMessages(prev => [
              ...prev,
              {
                id: `build-step-msg-${Date.now()}`,
                role: 'assistant',
                content: `Step ${planStepItem.id} output:\n${stepResult.responseContent}`,
                timestamp: new Date(),
              },
            ]);
          }

          setBuildStepIndex(buildStepIndex + 1);
        } catch (err: unknown) {
          const errorMsg = err instanceof Error ? err.message : String(err);
          setBuildSteps(prev => prev.map((step, index) =>
            index === buildStepIndex ? { ...step, status: 'error', error: errorMsg } : step,
          ));
          setBuildStepIndex(buildStepIndex + 1);
        }
      };

      void runStep();
    }
  }, [isBuilding, buildStepIndex, buildSteps, planSteps, messages, model]);

  const recentCandidates: ModelInfo[] = modelPickerList.length > 0
    ? [
        ...agents
          .map(agent => modelPickerList.find(m => modelMatches(m.id, agent.id)))
          .filter((m): m is ModelInfo => Boolean(m)),
      ]
    : [];

  const currentModel = modelPickerList.find(m => modelMatches(m.id, model));
  if (currentModel && !recentCandidates.some(m => m.id === currentModel.id)) {
    recentCandidates.push(currentModel);
  }

  const recentModels = recentCandidates.filter((m, index, list) => list.findIndex(existing => existing.id === m.id) === index);

  const tokenCount = approxTokens(messages, streamingText);
  const tokenPercent = Math.max(1, Math.min(100, Math.round((tokenCount / 8900) * 100)));
  const statusModel = statusModelName(model, agentProfile.name);
  const displayMode = modeLabel(mode);
  const statusLine = `${displayMode} · ${statusModel} · ${isGenerating ? elapsedSeconds : 'high'}`;
  const shortcutLine = messages.length > 0 || isGenerating
    ? `${tokenCount.toLocaleString()} (${tokenPercent}%) ctrl+p commands`
    : 'tab agents ctrl+p commands';
  const slashSuggestions = getSlashCommandSuggestions(inputValue);
  const inputPlaceholder =
    mode === 'PLAN'
      ? 'Describe the feature you want to plan...'
      : mode === 'BUILD'
      ? 'Ask anything... "Fix broken tests"'
      : 'Ask anything... "Fix broken tests"';
  const shouldShowSidebar = config.sidebarVisible && (messages.length > 0 || isGenerating || planSteps.length > 0 || buildSteps.length > 0);

  if (commandPaletteOpen) {
    return (
      <Box flexDirection="column" flexGrow={1} paddingX={2} paddingY={1}>
        <ARPCODELogo />
        <CommandPalette
          onSelect={handlePaletteSelect}
          onClose={() => setCommandPaletteOpen(false)}
          customCommands={customCommands.map(cmd => ({
            command: `/${cmd.name}`,
            description: cmd.description,
          }))}
        />
        <Box marginTop={1}>
          <Text color="#555">Tip Use {'{file:path}'} to include file contents in config values</Text>
        </Box>
      </Box>
    );
  }

  if (modelPickerOpen) {
    return (
      <Box flexDirection="column" flexGrow={1} paddingX={2} paddingY={1}>
        <ARPCODELogo />
        <ModelPicker
          currentModelId={model}
          recentModels={recentModels}
          models={modelPickerList}
          loading={modelPickerLoading}
          error={modelPickerError}
          onSelect={handleModelPickSelect}
          onClose={() => setModelPickerOpen(false)}
          onRefresh={openModelPicker}
        />
        <Box marginTop={1}>
          <Text color="#555">Tip Run docker run -it --rm ghcr.io/anomalyco/opencode for containerized use</Text>
        </Box>
      </Box>
    );
  }

  if (agentPaletteOpen) {
    return <AgentPaletteModal agents={agents} agentIndex={agentIndex} />;
  }

  if (!isOnboarded) {
    return (
      <OnboardingView
        onboardStep={onboardStep}
        apiKeyInput={apiKeyInput}
        setApiKeyInput={setApiKeyInput}
        validationError={validationError}
        freeTierModels={freeTierModels}
        modelSelectIndex={modelSelectIndex}
        logo={<ARPCODELogo />}
      />
    );
  }

  return (
    <Box flexDirection="column" flexGrow={1} paddingX={2} paddingY={1}>
      <Header
        providerName={config.defaultProvider}
        modelName={statusModel}
        mode={mode}
      />

      <Box flexDirection="row" flexGrow={1}>
        <Box flexDirection="column" flexGrow={1}>
          <PlanBuildView
            mode={displayMode as 'Build' | 'Plan' | 'Chat'}
            isGenerating={isGenerating}
            toolResults={toolResults}
            streamingText={streamingText}
            thinkMs={thoughtMs}
          />
          <Box flexDirection="column" flexGrow={1}>
            <Chat
              messages={messages}
              streamingText={streamingText}
              isGenerating={isGenerating}
              thoughtMs={thoughtMs}
              responseFooter={lastLatencyMs ? `${displayMode} · ${statusModel} · ${(lastLatencyMs / 1000).toFixed(1)}s` : undefined}
            />
          </Box>

          <Input
            value={inputValue}
            onChange={setInputValue}
            onSubmit={handleSendMessage}
            placeholder={inputPlaceholder}
            statusLine={statusLine}
            shortcutLine={shortcutLine}
            slashSuggestions={slashSuggestions}
          />
        </Box>

        {shouldShowSidebar && (
          <Sidebar
            visible={shouldShowSidebar}
            messages={messages.length}
            tokenUsage={tokenCount}
            mode={displayMode}
            isGenerating={isGenerating}
            onToggle={() => undefined}
          />
        )}
      </Box>

      <Box marginTop={1} flexDirection="row" justifyContent="space-between">
        <Text color="#555">Tip Use {'{file:path}'} to include file contents in config values</Text>
        <Text color="#555">ctrl+b mode  a approve build</Text>
      </Box>
    </Box>
  );
};
