# NexHire — Security Audit & Remediation Status (Updated Phase 02)

> **Policy:** No secret values, API keys, JWT secrets, or encryption keys are printed in this report.

## Status of Phase 01 Findings

| ID | Severity | Area | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| SEC-01 | **Critical** | Exposed key in `PROJECT_CONTEXT.md` | **Redacted (Action Required by Owner)** | Replaced with `<your_gemini_api_key>` placeholder. **Owner must still revoke/rotate the old key in Google AI Studio** and check git history if pushed publicly. |
| SEC-02 | **High** | Session IDOR | **Fixed & Verified** | `loadAuthorizedSession()` in `sessionController.js` validates ObjectId (`400`), existence (`404`), and ownership (`403`) on both `answerSession` and `endSession`. Verified with two-user test. |
| SEC-03 | **High** | Static GCM IV | **Fixed (v2) + Legacy Safe** | `EncryptionService.js` now encrypts all new values using `v2:<12-byte-random-iv>:<ciphertext>:<tag>`. Legacy `ciphertext:tag` records remain decryptable during transition. |
| SEC-04 | **High** | Hardcoded Crypto Fallbacks | **Fixed** | Removed insecure fallback strings; missing `ENCRYPTION_KEY` throws strictly. |
| SEC-05 | **Medium** | Sensitive Field Leakage | **Fixed & Verified** | `SAFE_USER_PROJECTION` excludes `passwordHash`, `geminiApiKeyEncrypted`, and `openaiApiKeyEncrypted` in `authMiddleware`, `getMe`, and `completeOnboarding`. |
| SEC-06 | **Medium** | Rate Limiting | **Fixed** | `express-rate-limit` added: baseline `/api` limiter, stricter `authLimiter` (25/15m), and `aiSessionLimiter` (60/15m). |
| SEC-07 | **Medium** | Input Validation | **Fixed** | `express-validator` chains wired on `/api/auth/*`, `/api/user/*`, and `/api/session/*` via `handleValidationErrors`. |
| SEC-08 | **Medium** | CORS & Security Headers | **Fixed** | Added `helmet()`, origin-allowlist CORS via `FRONTEND_URL`, and `express.json({ limit: '1mb' })`. |
| SEC-09 | **Medium** | Error Disclosure | **Fixed** | Removed `error.stack` from responses and added centralized `errorHandler.js`. |
| SEC-10 | **Low** | Token Storage (`localStorage`) | **Open (Phase 3+)** | Standard for SPA MVP; protected by React escaping and centralized 401 logout. |
| SEC-11 | **Low** | Hardcoded DNS Override | **Fixed** | Now opt-in via `FORCE_PUBLIC_DNS=true`. |
| SEC-12 | **Low** | Prompt Injection Hardening | **Open (Phase 3)** | Queued with `AIService.js` BYOK & prompt-delimiter upgrade. |

## Manual Key Rotation & v2 Migration Procedure

1. Keep existing `ENCRYPTION_KEY` and `ENCRYPTION_IV` set in `.env` during transition so legacy records remain readable.
2. Run a backed-up, non-destructive migration script using `EncryptionService.reencryptToV2(oldValue)` which decrypts legacy values, re-encrypts with a random 12-byte IV, and verifies round-trip integrity before returning the new value.
3. Only after verifying all database records carry the `v2:` prefix, remove `ENCRYPTION_IV`.
4. To rotate `ENCRYPTION_KEY` itself, write a separate one-time script decrypting with `OLD_ENCRYPTION_KEY` and re-encrypting with `NEW_ENCRYPTION_KEY`, verifying every row before swapping env vars.
