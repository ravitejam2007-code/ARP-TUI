import { create } from 'zustand';
import { Message, ModelInfo } from '../core/llm.js';
import { ToolExecutionResult } from '../core/tools.js';

export type AppMode = 'CHAT' | 'PLAN' | 'BUILD';

export interface PlanStepItem {
  id: number;
  desc: string;
  checked: boolean;
}

export interface BuildStepItem {
  id: number;
  desc: string;
  status: 'pending' | 'running' | 'success' | 'error';
  error?: string;
}

export interface AgentProfile {
  id: string;
  name: string;
  provider: string;
  description?: string;
  systemPrompt?: string;
  allowedTools?: string[];
  preferredModel?: string;
}

export interface AppStoreState {
  // Mode & UI
  mode: AppMode;
  sidebarVisible: boolean;
  commandPaletteOpen: boolean;
  modelPickerOpen: boolean;
  agentPaletteOpen: boolean;

  // Session & Provider
  activeSessionId: string | null;
  providerType: string;
  model: string;
  agentProfile: AgentProfile;
  availableModels: ModelInfo[];

  // Conversation & Generation
  messages: Message[];
  inputValue: string;
  streamingText: string;
  isGenerating: boolean;
  thoughtMs: number | null;
  lastLatencyMs: number | null;
  elapsedSeconds: string;

  // Plan & Build
  planSteps: PlanStepItem[];
  buildSteps: BuildStepItem[];
  isBuilding: boolean;
  buildStepIndex: number;
  toolResults: ToolExecutionResult[];

  // Onboarding
  isOnboarded: boolean;
  onboardStep: 'enterKey' | 'validating' | 'selectModel' | 'success';

  // Extended Assistant Capabilities
  contextFiles: string[];
  thinkingVisible: boolean;
  toolDetailsVisible: boolean;

  // Actions
  setMode: (mode: AppMode) => void;
  setSidebarVisible: (visible: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setModelPickerOpen: (open: boolean) => void;
  setAgentPaletteOpen: (open: boolean) => void;
  setActiveSessionId: (id: string | null) => void;
  setProviderType: (provider: string) => void;
  setModel: (model: string) => void;
  setAgentProfile: (profile: AgentProfile) => void;
  setAvailableModels: (models: ModelInfo[]) => void;
  setMessages: (messages: Message[] | ((prev: Message[]) => Message[])) => void;
  addMessage: (msg: Message) => void;
  setInputValue: (value: string) => void;
  setStreamingText: (text: string) => void;
  setIsGenerating: (generating: boolean) => void;
  setThoughtMs: (ms: number | null) => void;
  setLastLatencyMs: (ms: number | null) => void;
  setElapsedSeconds: (elapsed: string) => void;
  setPlanSteps: (steps: PlanStepItem[]) => void;
  setBuildSteps: (steps: BuildStepItem[] | ((prev: BuildStepItem[]) => BuildStepItem[])) => void;
  setIsBuilding: (building: boolean) => void;
  setBuildStepIndex: (index: number) => void;
  setToolResults: (results: ToolExecutionResult[]) => void;
  setIsOnboarded: (onboarded: boolean) => void;
  setOnboardStep: (step: 'enterKey' | 'validating' | 'selectModel' | 'success') => void;
  setContextFiles: (files: string[] | ((prev: string[]) => string[])) => void;
  addContextFile: (file: string) => void;
  removeContextFile: (file: string) => void;
  setThinkingVisible: (visible: boolean) => void;
  setToolDetailsVisible: (visible: boolean) => void;
  resetRuntime: () => void;
}

export const useAppStore = create<AppStoreState>((set) => ({
  mode: 'BUILD',
  sidebarVisible: true,
  commandPaletteOpen: false,
  modelPickerOpen: false,
  agentPaletteOpen: false,

  activeSessionId: null,
  providerType: 'openrouter',
  model: '',
  agentProfile: { id: 'default', name: 'ARPCODE Model', provider: 'OpenRouter' },
  availableModels: [],

  messages: [],
  inputValue: '',
  streamingText: '',
  isGenerating: false,
  thoughtMs: null,
  lastLatencyMs: null,
  elapsedSeconds: '0.0s',

  planSteps: [],
  buildSteps: [],
  isBuilding: false,
  buildStepIndex: 0,
  toolResults: [],

  isOnboarded: false,
  onboardStep: 'enterKey',

  contextFiles: [],
  thinkingVisible: true,
  toolDetailsVisible: true,

  setMode: (mode) => set({ mode }),
  setSidebarVisible: (sidebarVisible) => set({ sidebarVisible }),
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  setModelPickerOpen: (modelPickerOpen) => set({ modelPickerOpen }),
  setAgentPaletteOpen: (agentPaletteOpen) => set({ agentPaletteOpen }),
  setActiveSessionId: (activeSessionId) => set({ activeSessionId }),
  setProviderType: (providerType) => set({ providerType }),
  setModel: (model) => set({ model }),
  setAgentProfile: (agentProfile) => set({ agentProfile }),
  setAvailableModels: (availableModels) => set({ availableModels }),
  setMessages: (updater) =>
    set((state) => ({
      messages: typeof updater === 'function' ? updater(state.messages) : updater,
    })),
  addMessage: (msg) => set((state) => ({ messages: [...state.messages, msg] })),
  setInputValue: (inputValue) => set({ inputValue }),
  setStreamingText: (streamingText) => set({ streamingText }),
  setIsGenerating: (isGenerating) => set({ isGenerating }),
  setThoughtMs: (thoughtMs) => set({ thoughtMs }),
  setLastLatencyMs: (lastLatencyMs) => set({ lastLatencyMs }),
  setElapsedSeconds: (elapsedSeconds) => set({ elapsedSeconds }),
  setPlanSteps: (planSteps) => set({ planSteps }),
  setBuildSteps: (updater) =>
    set((state) => ({
      buildSteps: typeof updater === 'function' ? updater(state.buildSteps) : updater,
    })),
  setIsBuilding: (isBuilding) => set({ isBuilding }),
  setBuildStepIndex: (buildStepIndex) => set({ buildStepIndex }),
  setToolResults: (toolResults) => set({ toolResults }),
  setIsOnboarded: (isOnboarded) => set({ isOnboarded }),
  setOnboardStep: (onboardStep) => set({ onboardStep }),
  setContextFiles: (updater) =>
    set((state) => ({
      contextFiles: typeof updater === 'function' ? updater(state.contextFiles) : updater,
    })),
  addContextFile: (file) =>
    set((state) => ({
      contextFiles: state.contextFiles.includes(file) ? state.contextFiles : [...state.contextFiles, file],
    })),
  removeContextFile: (file) =>
    set((state) => ({
      contextFiles: state.contextFiles.filter(f => f !== file),
    })),
  setThinkingVisible: (thinkingVisible) => set({ thinkingVisible }),
  setToolDetailsVisible: (toolDetailsVisible) => set({ toolDetailsVisible }),
  resetRuntime: () =>
    set({
      streamingText: '',
      isGenerating: false,
      isBuilding: false,
      buildStepIndex: 0,
      thoughtMs: null,
      lastLatencyMs: null,
      elapsedSeconds: '0.0s',
    }),
}));
