import { ChatChunk, Message, ChatOptions, ToolCall } from './llm.js';
import { ProviderResilienceService, ResilienceConfig } from './resilience.js';
import { normalizeError } from './errors/error-handler.js';
import { AppError } from './errors/AppError.js';

export type StreamingStatus =
  | 'idle'
  | 'connecting'
  | 'streaming'
  | 'tool-executing'
  | 'completed'
  | 'aborted'
  | 'failed';

export interface StreamingState {
  status: StreamingStatus;
  startedAt?: number;
  completedAt?: number;
  tokenCount?: number;
  error?: AppError;
  accumulatedText: string;
  accumulatedToolCalls: ToolCall[];
}

export interface StreamingCallbacks {
  onStatusChange?: (status: StreamingStatus) => void;
  onChunk?: (chunk: ChatChunk) => void;
  onComplete?: (state: StreamingState) => void;
  onError?: (error: AppError) => void;
  onAbort?: () => void;
}

export class StreamingManager {
  private state: StreamingState = {
    status: 'idle',
    accumulatedText: '',
    accumulatedToolCalls: [],
  };

  private abortController: AbortController | null = null;
  private streamTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private callbacks: StreamingCallbacks = {};

  constructor(callbacks?: StreamingCallbacks) {
    if (callbacks) {
      this.callbacks = callbacks;
    }
  }

  public getState(): StreamingState {
    return { ...this.state };
  }

  private setStatus(status: StreamingStatus): void {
    this.state.status = status;
    if (this.callbacks.onStatusChange) {
      this.callbacks.onStatusChange(status);
    }
  }

  public abort(): void {
    if (this.state.status === 'idle' || this.state.status === 'completed' || this.state.status === 'aborted') {
      return;
    }

    this.clearTimeoutTimer();
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }

    this.setStatus('aborted');
    if (this.callbacks.onAbort) {
      this.callbacks.onAbort();
    }
  }

  private clearTimeoutTimer(): void {
    if (this.streamTimeoutTimer) {
      clearTimeout(this.streamTimeoutTimer);
      this.streamTimeoutTimer = null;
    }
  }

  public async processStream(
    providerId: string,
    messages: Message[],
    options: ChatOptions = {},
    config?: ResilienceConfig & { timeoutMs?: number }
  ): Promise<StreamingState> {
    if (this.state.status === 'connecting' || this.state.status === 'streaming') {
      this.abort();
    }

    this.abortController = new AbortController();
    const timeoutMs = config?.timeoutMs ?? 60000;

    this.state = {
      status: 'connecting',
      startedAt: Date.now(),
      tokenCount: 0,
      accumulatedText: '',
      accumulatedToolCalls: [],
    };
    this.setStatus('connecting');

    // Setup stream inactivity timeout
    this.streamTimeoutTimer = setTimeout(() => {
      if (this.state.status === 'streaming' || this.state.status === 'connecting') {
        const timeoutErr = normalizeError(new Error('Streaming response timed out'));
        this.handleFailure(timeoutErr);
      }
    }, timeoutMs);

    try {
      const stream = ProviderResilienceService.executeResilientStream(
        providerId,
        messages,
        { ...options, signal: this.abortController.signal },
        config
      );

      this.setStatus('streaming');

      for await (const chunk of stream) {
        if (this.state.status === 'aborted' || this.abortController?.signal.aborted) {
          break;
        }

        // Reset inactivity timer on chunk receipt
        this.clearTimeoutTimer();
        this.streamTimeoutTimer = setTimeout(() => {
          if (this.state.status === 'streaming') {
            this.handleFailure(normalizeError(new Error('Streaming stalled')));
          }
        }, timeoutMs);

        const chunkText = chunk.content || (chunk as { delta?: string }).delta || '';
        if (chunkText) {
          this.state.accumulatedText += chunkText;
          this.state.tokenCount = (this.state.tokenCount || 0) + Math.ceil(chunkText.length / 4);
        }

        if (chunk.toolCalls && chunk.toolCalls.length > 0) {
          this.state.accumulatedToolCalls.push(...chunk.toolCalls);
        }

        if (this.callbacks.onChunk) {
          this.callbacks.onChunk(chunk);
        }
      }

      this.clearTimeoutTimer();

      if (this.state.status !== 'aborted' && this.state.status !== 'failed') {
        this.state.completedAt = Date.now();
        this.setStatus('completed');
        if (this.callbacks.onComplete) {
          this.callbacks.onComplete(this.state);
        }
      }
    } catch (err: unknown) {
      this.clearTimeoutTimer();
      if (this.abortController?.signal.aborted || this.state.status === 'aborted') {
        return this.state;
      }

      const normalized = normalizeError(err);
      this.handleFailure(normalized);
    } finally {
      this.clearTimeoutTimer();
      this.abortController = null;
    }

    return this.state;
  }

  private handleFailure(error: AppError): void {
    this.state.error = error;
    this.state.completedAt = Date.now();
    this.setStatus('failed');
    if (this.callbacks.onError) {
      this.callbacks.onError(error);
    }
  }
}
