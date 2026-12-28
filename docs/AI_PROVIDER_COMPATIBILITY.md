# NexHire — AI Provider Compatibility Matrix

| Provider | ID | Auth Method | Endpoint / SDK | Default Model | JSON Mode | Tools | Streaming | Vision | Audio |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Google Gemini | `gemini` | API key | `@google/generative-ai` | `gemini-3.6-flash` | Yes | Yes | Yes | Yes | Yes |
| OpenAI | `openai` | Bearer token | `openai` SDK | `gpt-4o-mini` | Yes | Yes | Yes | Yes | No |
| Anthropic Claude | `anthropic` | `x-api-key` + `anthropic-version` | `https://api.anthropic.com/v1/messages` | `claude-3-5-haiku-latest` | Prompt-only | Yes | Yes | Yes | No |
| Groq | `groq` | Bearer token | `https://api.groq.com/openai/v1/chat/completions` | `llama-3.3-70b-versatile` | Yes | Yes | Yes | No | No |
| Mistral AI | `mistral` | Bearer token | `https://api.mistral.ai/v1/chat/completions` | `mistral-small-latest` | Yes | Yes | Yes | No | No |
| DeepSeek | `deepseek` | Bearer token | `https://api.deepseek.com/chat/completions` | `deepseek-chat` | V3 Yes / R1 No | V3 Yes / R1 No | Yes | No | No |
| OpenRouter | `openrouter` | Bearer token + `HTTP-Referer`/`X-Title` | `https://openrouter.ai/api/v1/chat/completions` | `meta-llama/llama-3.3-70b-instruct` | Yes | Yes | Yes | Model-dependent | No |
| Together AI | `together` | Bearer token | `https://api.together.xyz/v1/chat/completions` | `meta-llama/Llama-3.3-70B-Instruct-Turbo` | Yes | Yes | Yes | No | No |

## Capability Enforcement
When a caller passes `requiredCapability` (e.g. `'json'`, `'vision'`, `'audio'`), `gateway.generate()` checks `registry.getModelMetadata(provider, model)` before calling the provider. Incompatible models are skipped with a descriptive error suggesting an eligible alternative (for example, `gemini:gemini-3.6-flash` for audio).
