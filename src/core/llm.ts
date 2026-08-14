export interface Message {
  id: string;
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  timestamp: Date;
  metadata?: {
    model?: string;
    tokens?: number;
    latency?: number;
    toolCalls?: ToolCall[];
  };
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  result?: string;
  status: 'pending' | 'running' | 'success' | 'error';
}

export interface ModelInfo {
  id: string;
  name?: string;
  contextWindow?: number;
  pricing?: {
    prompt: number;
    completion: number;
  };
}

export interface ChatChunk {
  content: string;
  done?: boolean;
  toolCalls?: ToolCall[];
}

export interface ChatOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
  systemPrompt?: string;
}

export interface ValidationResult {
  success: boolean;
  error?: string;
}

export interface ProviderCapabilities {
  streaming: boolean;
  functionCalling: boolean;
  vision: boolean;
  maxContextWindow: number;
  supportsSystemMessages: boolean;
}

export interface LLMProvider {
  readonly name: string;
  readonly id: string;
  readonly capabilities: ProviderCapabilities;

  chat(messages: Message[], options: ChatOptions): AsyncIterable<ChatChunk>;
  listModels(): Promise<ModelInfo[]>;
  validateConfig(): Promise<ValidationResult>;
}