# NexHire — Universal Multi-Provider AI Architecture

## Overview
NexHire's AI layer is built as a modular multi-provider gateway under [`backend/src/services/ai/`](../backend/src/services/ai/). Existing callers continue using [`backend/src/services/AIService.js`](../backend/src/services/AIService.js), which now delegates to the central gateway without breaking any module contracts.

## Core Modules
| File | Responsibility |
| --- | --- |
| `backend/src/services/ai/registry.js` | Provider definitions, official endpoints, env keys, model catalogs, and capability metadata |
| `backend/src/services/ai/errors.js` | `AIGatewayError`, secret redaction (`redactSecrets`), standardized error classification, aggregated errors |
| `backend/src/services/ai/gateway.js` | Policy-aware candidate routing, capability validation, timeout/error handling, usage logging, live key validation |
| `backend/src/services/ai/adapters/geminiAdapter.js` | Google Gemini (`@google/generative-ai`) with `404` fallback to `gemini-1.5-flash` |
| `backend/src/services/ai/adapters/openaiAdapter.js` | OpenAI (`openai` SDK) with optional JSON mode |
| `backend/src/services/ai/adapters/anthropicAdapter.js` | Anthropic Claude Messages API (`x-api-key`, `anthropic-version: 2023-06-01`, turn coalescing) |
| `backend/src/services/ai/adapters/openAICompatibleAdapter.js` | Shared REST adapter for Groq, Mistral AI, DeepSeek, OpenRouter, and Together AI |
| `backend/src/models/AIUsageLog.js` | Per-user token usage, latency, provider, source (`byok`/`platform`), and outcome tracking |

## Explicit 4-Mode Credential Routing Policy
Configured per user via `user.aiCredentialPolicy`:
1. `personal_only` — Personal API key(s) only; never consumes platform credits.
2. `platform_only` — Platform API key(s) only; ignores personal keys.
3. `personal_preferred` *(default)* — Tries personal key first, falls back to platform key when available.
4. `platform_preferred` — Tries platform key first, falls back to personal key when available.

## Connected NexHire Modules
All AI-powered backend paths route through `AIService.js` → `ai/gateway.js`:
- **AI Interview Studio & Evaluation** (`sessionController.js`)
- **AI Resume Analyzer** (`resumeController.js` → `ResumeAnalysisService.js`)
- **Student Analytics, Recommendations & Weekly Prep Plan** (`analyticsController.js` → `AnalyticsService.js`, loading full user doc for BYOK)
- **Admin Monitoring** (`adminController.js` reports safe boolean availability flags for all 8 providers)
- **Company Prep Hub, Knowledge Hub, Aptitude, Help & Support** currently use deterministic database/content flows; they can call `gateway.generate()` directly when AI features are enabled without rewriting provider logic.
