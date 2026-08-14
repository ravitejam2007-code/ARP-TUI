export interface DetailedModelInfo {
  id: string;
  name: string;
  provider: string;
  contextWindow: number;
  reasoningSupport: boolean;
  vision: boolean;
  toolSupport: boolean;
  streaming: boolean;
  pricing?: {
    prompt: number; // cost per 1M tokens
    completion: number;
  };
  latencyMs?: number;
  availability: 'active' | 'deprecated' | 'offline';
  recommendedTasks: string[];
}

export class ModelRegistry {
  private static models: Map<string, DetailedModelInfo> = new Map();
  private static favorites: Set<string> = new Set();
  private static defaultModelId = 'google/gemini-2.5-flash';

  public static registerModel(model: DetailedModelInfo): void {
    this.models.set(model.id, model);
  }

  public static getModel(id: string): DetailedModelInfo | undefined {
    return this.models.get(id);
  }

  public static getAllModels(): DetailedModelInfo[] {
    if (this.models.size === 0) {
      this.populateDefaultModels();
    }
    return Array.from(this.models.values());
  }

  public static getModelsByProvider(provider: string): DetailedModelInfo[] {
    return this.getAllModels().filter(
      m => m.provider.toLowerCase() === provider.toLowerCase()
    );
  }

  public static searchModels(query: string): DetailedModelInfo[] {
    const q = query.toLowerCase().trim();
    if (!q) return this.getAllModels();

    return this.getAllModels().filter(m => {
      const matchId = m.id.toLowerCase().includes(q);
      const matchName = m.name.toLowerCase().includes(q);
      const matchProvider = m.provider.toLowerCase().includes(q);
      const matchTask = m.recommendedTasks.some(t => t.toLowerCase().includes(q));
      return matchId || matchName || matchProvider || matchTask;
    });
  }

  public static toggleFavorite(id: string): boolean {
    if (this.favorites.has(id)) {
      this.favorites.delete(id);
      return false;
    }
    this.favorites.add(id);
    return true;
  }

  public static isFavorite(id: string): boolean {
    return this.favorites.has(id);
  }

  public static getDefaultModelId(): string {
    return this.defaultModelId;
  }

  public static setDefaultModelId(id: string): void {
    this.defaultModelId = id;
  }

  public static resolve(inputModelOrAgentId?: string): { providerModelId: string; displayName: string } {
    const raw = (inputModelOrAgentId || '').trim();
    const knownAgentIds = ['planner', 'coder', 'reviewer', 'debugger', 'default', 'architect'];
    
    const isAgentId = !raw || knownAgentIds.includes(raw.toLowerCase());
    
    if (!isAgentId) {
      const match = this.getModel(raw);
      if (match) {
        return { providerModelId: match.id, displayName: match.name };
      }
      if (raw.includes('/') || raw.includes('-') || raw.includes(':')) {
        return { providerModelId: raw, displayName: raw.split('/').pop() || raw };
      }
    }

    const fallbackModelId = this.defaultModelId;
    const fallbackMatch = this.getModel(fallbackModelId);
    return {
      providerModelId: fallbackModelId,
      displayName: fallbackMatch?.name || fallbackModelId,
    };
  }

  private static populateDefaultModels(): void {
    const defaults: DetailedModelInfo[] = [
      {
        id: 'google/gemini-2.5-flash',
        name: 'Google Gemini 2.5 Flash',
        provider: 'openrouter',
        contextWindow: 1048576,
        reasoningSupport: true,
        vision: true,
        toolSupport: true,
        streaming: true,
        pricing: { prompt: 0.0, completion: 0.0 },
        latencyMs: 320,
        availability: 'active',
        recommendedTasks: ['Fast coding', 'General chat', 'Code edit'],
      },
      {
        id: 'anthropic/claude-3.5-sonnet',
        name: 'Claude 3.5 Sonnet',
        provider: 'openrouter',
        contextWindow: 200000,
        reasoningSupport: true,
        vision: true,
        toolSupport: true,
        streaming: true,
        pricing: { prompt: 3.0, completion: 15.0 },
        latencyMs: 450,
        availability: 'active',
        recommendedTasks: ['Complex architecture', 'Refactoring', 'Deep analysis'],
      },
      {
        id: 'openai/gpt-4o',
        name: 'GPT-4o',
        provider: 'openrouter',
        contextWindow: 128000,
        reasoningSupport: true,
        vision: true,
        toolSupport: true,
        streaming: true,
        pricing: { prompt: 2.5, completion: 10.0 },
        latencyMs: 380,
        availability: 'active',
        recommendedTasks: ['Code generation', 'Tool execution', 'Structured JSON'],
      },
      {
        id: 'meta-llama/llama-3.3-70b-instruct',
        name: 'Llama 3.3 70B Instruct',
        provider: 'groq',
        contextWindow: 128000,
        reasoningSupport: false,
        vision: false,
        toolSupport: true,
        streaming: true,
        pricing: { prompt: 0.5, completion: 0.8 },
        latencyMs: 180,
        availability: 'active',
        recommendedTasks: ['Ultra-fast completion', 'Local scripting'],
      },
      {
        id: 'ollama/codellama',
        name: 'CodeLlama 34B (Local)',
        provider: 'ollama',
        contextWindow: 16384,
        reasoningSupport: false,
        vision: false,
        toolSupport: true,
        streaming: true,
        pricing: { prompt: 0.0, completion: 0.0 },
        latencyMs: 120,
        availability: 'active',
        recommendedTasks: ['Offline coding', 'Privacy sensitive'],
      },
    ];

    for (const m of defaults) {
      this.registerModel(m);
    }
  }
}
