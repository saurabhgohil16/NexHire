# NexHire — AI Provider Architecture

## Integrated Providers & Models
All AI calls route through [`backend/src/services/AIService.js`](../backend/src/services/AIService.js).

| Provider | SDK Package | Model(s) | Notes |
| --- | --- | --- | --- |
| Google Gemini | `@google/generative-ai` | `gemini-3.6-flash` (primary), `gemini-1.5-flash` (auto-fallback on `404`) | Used for chat (`startChat`) and system-prompt tasks |
| OpenAI | `openai` | `gpt-4o-mini` | Chat Completions API (`max_tokens: 2048`) |

## Platform Environment Variables (`backend/.env`)
Actual values are never logged or committed.

| Variable | Fallback | Purpose | Status at Audit |
| --- | --- | --- | --- |
| `SYSTEM_GEMINI_KEY` | `GEMINI_API_KEY` | Platform Gemini credential | SET (`len=53`) |
| `SYSTEM_OPENAI_KEY` | `OPENAI_API_KEY` | Platform OpenAI credential | SET (`len=164`) |
| `ENCRYPTION_KEY` | — | AES-256-GCM key derivation (SHA-256) | SET (`len=39`) |
| `ENCRYPTION_IV` | — | Legacy v1 ciphertext decryption only | SET (`len=31`) |

## Credential Selection & Fallback Policy
Implemented in `resolveProviders(user, requestedProvider)`:
1. Preferred provider's personal BYOK key (`source: 'byok'`).
2. Preferred provider's platform key (`source: 'system'`), **unless `user.usePersonalKeyOnly === true`**.
3. Alternate provider's personal BYOK key (`source: 'byok'`).
4. Alternate provider's platform key (`source: 'system'`), **unless `user.usePersonalKeyOnly === true`**.

When `usePersonalKeyOnly` is `true`, platform keys are strictly excluded so personal-key-only users never silently consume platform credits.

## Error Classification
`classifyProviderError(err)` maps raw SDK errors to safe, secret-free HTTP status codes and messages:
- `401` (`invalid_key`) — invalid or revoked API key
- `403` (`forbidden`) — permission/access blocked
- `429` (`quota_exceeded`) — quota or billing credits exhausted
- `503` (`unavailable`) — transient outage or unreachable upstream

## AI Callers Across NexHire
| Feature | Entry Point | Loads Full User (BYOK)? |
| --- | --- | --- |
| Interview Studio (start/answer) | `sessionController.js` → `AIService.generateAIResponseWithMeta` | Yes (`User.findById`) |
| Resume Analyzer | `resumeController.js` → `ResumeAnalysisService.js` → `AIService.generateWithSystemPrompt` | Yes (`User.findById`) |
| Analytics Recommendations | `analyticsController.js` → `AnalyticsService.generateRecommendations` | **Fixed** (now loads `User.findById`) |
| Weekly Prep Plan | `analyticsController.js` → `AnalyticsService.generateAndSaveWeeklyPlan` | **Fixed** (now loads `User.findById`) |
| Admin Monitoring Status | `adminController.js` (`getProviderStatuses`) | N/A (returns booleans only) |
| Company Prep Hub | `companyController.js` | Does not call AI |
