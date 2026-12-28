# NexHire — BYOK Implementation Audit

## Workflow Trace
`Student → SettingsPage.jsx → /api/user/apikey → userController.js → EncryptionService.encrypt() → MongoDB User → Controller User.findById() → AIService.resolveProviders() → EncryptionService.decrypt() → Provider SDK`

## Audit Findings & Fixes Applied

| # | Finding | Severity | Status | Fix |
| --- | --- | --- | --- | --- |
| 1 | `POST /api/user/apikey` only accepted `geminiApiKey`; no way to save/remove `openaiApiKey`, update `preferredAIProvider`, or read safe configured status | Critical | Fixed | Extended `userController.js` & `userRoutes.js` with optional `openaiApiKey`, `preferredAIProvider`, `usePersonalKeyOnly`, plus `GET /api/user/apikey/status` and `DELETE /api/user/apikey/:provider` |
| 2 | `analyticsController.js` passed `SAFE_USER_PROJECTION` `req.user` (missing encrypted keys) to `AnalyticsService.js`, bypassing student BYOK keys completely | Critical | Fixed | Both `getRecommendations` and `generateWeeklyPlan` now load `User.findById(req.user._id)` |
| 3 | No Personal Key Only mode; failed BYOK keys silently fell back to platform keys | High | Fixed | Added `usePersonalKeyOnly` to `User.js` (default `false`) and enforced exclusion of system candidates in `AIService.resolveProviders()` |
| 4 | `safeDecrypt()` silently swallowed failures and `AIService` emitted generic errors; `sessionController.js` coerced all errors to HTTP `500` | Medium | Fixed | Added safe decryption warning log (no secrets), `classifyProviderError()` (`401`/`403`/`429`/`503`), and preserved safe status/messages in `sessionController.js` |
| 5 | `SettingsPage.jsx` only exposed Gemini key input with no status badges, OpenAI input, provider toggle, remove buttons, or BYOK-only switch | High | Fixed | Updated `SettingsPage.jsx` with full status badges, Gemini + OpenAI inputs/removal, preferred provider switcher, and Personal Key Only toggle |

## Verification
- Backend syntax checks (`node --check`) passed on all 6 modified files.
- Frontend `npm run lint` passed (`0` errors/warnings).
- Frontend `npm run build` passed (`2,363` modules built in `52.64s`).
- Backward compatibility preserved: existing `POST /api/user/apikey` with `{ geminiApiKey }` continues to work identically.
