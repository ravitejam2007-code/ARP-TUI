# Providers Documentation — ARPCODE

ARPCODE supports multiple cloud and local LLM providers via a unified provider registry (`src/providers/factory.ts` & `src/core/provider-manager.ts`).

---

## 🌐 Supported Providers

| Provider | Provider ID | Default Model | Free Tier Available |
|----------|-------------|---------------|---------------------|
| **OpenRouter** | `openrouter` | `openrouter/auto` | Yes |
| **Ollama (Local)** | `ollama` | `llama3.1` | Unlimited (Local) |
| **Groq** | `groq` | `llama-3.1-70b-versatile` | Yes |
| **Google Gemini** | `gemini` | `gemini-1.5-flash` | Yes (1,500 req/day) |
| **OpenAI** | `openai` | `gpt-4o` | Pay-as-you-go |
| **Anthropic** | `anthropic` | `claude-3-5-sonnet-20241022` | Pay-as-you-go |

---

## 🛡️ Health Tracking & Fallback Chain

1. **ProviderHealthManager**: Tracks health status (`healthy`, `degraded`, `unhealthy`), consecutive failure counts, and latency.
2. **Circuit Breaker**: Marks a provider `unhealthy` after 3 consecutive failures and enforces a 60-second cooldown period before re-testing.
3. **Resilient Failover**: If the primary provider fails, `ProviderResilienceService` transparently routes requests to the configured fallback chain (`openrouter` -> `groq` -> `gemini` -> `ollama`) while notifying the user via UI status banners.
