# NexHire — AI Credential Management

## Storage & Encryption
- All user-supplied provider API keys are encrypted with **AES-256-GCM** using a unique random 12-byte IV (`v2:<ivHex>:<ciphertextHex>:<authTagHex>`) via [`EncryptionService.js`](../backend/src/services/EncryptionService.js).
- Keys are stored per provider in `User.aiProviderConfigs` (Map of `{ apiKeyEncrypted, updatedAt }`).
- Legacy `geminiApiKeyEncrypted` and `openaiApiKeyEncrypted` fields remain synced for backward compatibility.
- `SAFE_USER_PROJECTION` in [`authMiddleware.js`](../backend/src/middleware/authMiddleware.js) excludes `-passwordHash -geminiApiKeyEncrypted -openaiApiKeyEncrypted -aiProviderConfigs`.

## Environment Variables (Platform Defaults)
Configure optional platform fallback keys in `backend/.env` (never commit actual keys):
- `SYSTEM_GEMINI_KEY` / `GEMINI_API_KEY`
- `SYSTEM_OPENAI_KEY` / `OPENAI_API_KEY`
- `SYSTEM_ANTHROPIC_KEY` / `ANTHROPIC_API_KEY`
- `SYSTEM_GROQ_KEY` / `GROQ_API_KEY`
- `SYSTEM_MISTRAL_KEY` / `MISTRAL_API_KEY`
- `SYSTEM_DEEPSEEK_KEY` / `DEEPSEEK_API_KEY`
- `SYSTEM_OPENROUTER_KEY` / `OPENROUTER_API_KEY`
- `SYSTEM_TOGETHER_KEY` / `TOGETHER_API_KEY`

## API Endpoints (JWT-protected, owner-scoped)
| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/user/ai/providers` | Returns catalog, model capabilities, safe boolean connection status, active provider/model/policy |
| `POST` | `/api/user/ai/providers/:provider/key` | Encrypts and saves/replaces a personal API key |
| `DELETE` | `/api/user/ai/providers/:provider/key` | Deletes a personal API key |
| `POST` | `/api/user/ai/providers/:provider/validate` | Performs a lightweight live validation ping without returning or logging secrets |
| `PUT` | `/api/user/ai/preferences` | Updates `preferredAIProvider`, `preferredAIModel`, and `aiCredentialPolicy` |
| `GET` | `/api/user/ai/usage` | Returns authenticated user's recent token usage & provider summary |
| `GET/POST/DELETE` | `/api/user/apikey*` | Legacy Gemini/OpenAI endpoints preserved identically |

## Security Guarantees
- Keys are never returned in API responses, stored in browser storage, or logged in error messages (`redactSecrets()` strips common key prefixes).
- Every endpoint scopes strictly to `req.user._id` from the verified JWT.
- All provider requests run server-side with `AbortController` / race timeouts.
