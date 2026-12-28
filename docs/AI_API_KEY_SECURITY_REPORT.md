# NexHire — AI API Key Security Report

## Encryption at Rest
- Service: [`backend/src/services/EncryptionService.js`](../backend/src/services/EncryptionService.js)
- Algorithm: **AES-256-GCM** with SHA-256 key derivation from `ENCRYPTION_KEY`.
- Format: `v2:<ivHex>:<ciphertextHex>:<authTagHex>` using a unique random 12-byte IV per encryption call.
- Integrity: GCM authentication tag is verified on decrypt; tampered ciphertexts are rejected (confirmed in test).
- Legacy v1 records remain readable for backward compatibility.

## Data Exposure & Isolation Controls
- `SAFE_USER_PROJECTION` in [`authMiddleware.js`](../backend/src/middleware/authMiddleware.js) explicitly excludes `-passwordHash -geminiApiKeyEncrypted -openaiApiKeyEncrypted`.
- `GET /api/user/apikey/status` returns boolean flags only (`hasGeminiKey`, `hasOpenAIKey`, `platformGeminiAvailable`, `platformOpenAIAvailable`) plus `preferredAIProvider` and `usePersonalKeyOnly`.
- `adminController.getProviderStatuses()` returns boolean availability flags only.
- Frontend `SettingsPage.jsx` clears plaintext key inputs immediately after save and never stores keys in `localStorage`, `sessionStorage`, or global state.
- All user key mutations are strictly scoped to `req.user._id` from the authenticated JWT.

## Remaining Manual Configuration / Operational Actions
1. **OpenAI Billing:** Top up credits on the platform `SYSTEM_OPENAI_KEY` account (currently returning `429 You have no credits remaining`).
2. **Gemini Upstream Check:** Confirm network/model availability for `SYSTEM_GEMINI_KEY` (`gemini-3.6-flash` returned `fetch failed` in the live probe).
3. **Production Secret Hygiene:** Ensure `backend/.env` is excluded from version control and rotate `ENCRYPTION_KEY` only with a re-encryption migration (`reencryptToV2`).
