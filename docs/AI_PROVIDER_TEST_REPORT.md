# NexHire — AI Provider Test Report

All tests executed on `2026-12-26` against real code in `d:\Coding\PrepAi_master-main\PrepAi_master-main\backend`. No secrets were printed or logged.

## Test Matrix

| Test Case | Result | Observed Evidence |
| --- | --- | --- |
| Backend `/api/health` | **PASS** | `{"status":"ok","service":"NexHire API","database":"connected"}` |
| AES-256-GCM round-trip & tamper rejection | **PASS** | `formatV2: true`, `roundTripOk: true`, `tamperRejected: true` |
| Provider ordering (`preferredAIProvider: 'openai'`) | **PASS** | `["openai:byok","openai:system","gemini:byok","gemini:system"]` |
| Personal Key Only ordering (`usePersonalKeyOnly: true`) | **PASS** | `["openai:byok","gemini:byok"]`; empty user returns `0` candidates |
| Invalid BYOK Gemini key (`usePersonalKeyOnly: true`) | **PASS** | Rejected with `401` (`gemini (byok): invalid or revoked API key`), no silent system fallback |
| Unauthenticated `GET /api/user/apikey/status` | **PASS** | HTTP `401` |
| Unauthenticated `POST /api/user/apikey` | **PASS** | HTTP `401` |
| Unauthenticated `DELETE /api/user/apikey/gemini` | **PASS** | HTTP `401` |
| Platform Gemini key (`SYSTEM_GEMINI_KEY`, `gemini-3.6-flash`) | **BLOCKED (FAIL)** | `503 unavailable` (`fetch failed` — upstream unreachable during test) |
| Platform OpenAI key (`SYSTEM_OPENAI_KEY`, `gpt-4o-mini`) | **BLOCKED (FAIL)** | `429 quota_exceeded` (`You have no credits remaining`) |
| Valid student BYOK Gemini key | **BLOCKED** | No valid student Gemini key supplied in this environment |
| Valid student BYOK OpenAI key | **BLOCKED** | No valid student OpenAI key supplied in this environment |

## Cross-User Isolation
- All `/api/user/apikey*` endpoints read/write strictly using `req.user._id` derived from verified JWT in `authMiddleware.protect`.
- No endpoint accepts a target `userId` parameter for credential operations.
- No API key or encrypted blob is ever returned to the client (`GET /api/user/apikey/status` returns booleans only).
