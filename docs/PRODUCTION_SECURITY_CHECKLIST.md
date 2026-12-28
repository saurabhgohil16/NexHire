# NexHire Production Security Checklist

## Authentication & Authorization
- [x] Passwords hashed with `bcryptjs` (`genSalt(10)`).
- [x] JWT verified via `JWT_SECRET` with 7-day expiration.
- [x] `role: 'student' | 'admin'` enforced server-side via `requireAdmin` on every `/api/admin/*` and company-admin route.
- [x] Frontend `AdminRoute` guards `/admin` and `/companies/admin` (defense-in-depth only; backend remains authoritative).
- [x] Deactivated accounts (`isActive === false`) blocked at both login and every authenticated request (`403`).
- [x] Public registration cannot assign `role: 'admin'` and respects `PlatformSettings.registrationEnabled`.
- [x] Self-deactivation and self-demotion prevented in `adminController.js`.

## Secrets & Encryption
- [x] BYOK AI keys encrypted at rest using AES-256-GCM random-IV (`v2:`) format with auth tags.
- [x] Legacy `v1` decryption preserved for safe migration; no automatic key rotation.
- [x] `SAFE_USER_PROJECTION` strips `passwordHash`, `geminiApiKeyEncrypted`, and `openaiApiKeyEncrypted` from all responses.
- [x] Admin monitoring and `GET /api/health` expose boolean configuration flags only — never env values or API keys.
- [x] `.env.example` files contain placeholders only.

## API & Input Hardening
- [x] `helmet()` security headers enabled globally.
- [x] Strict CORS origin allowlist from `FRONTEND_URL`.
- [x] Rate limiting via `express-rate-limit` on `/api` and auth endpoints.
- [x] `express-validator` validation on auth, analytics, and admin mutation endpoints.
- [x] JSON request body capped at `1mb`.
- [x] Resume uploads kept in-memory via `multer` (PDF/DOCX only, 5MB limit) with no public URL exposure.
- [x] Prompt-injection delimiters (`<candidate_*>`, `<student_analytics>`) applied before AI calls.
- [x] Centralized error handler suppresses stack traces in production.

## Audit & Data Protection
- [x] `AuditLog` records `ADMIN_LOGIN`, `USER_ACTIVATED`, `USER_DEACTIVATED`, `USER_ROLE_CHANGED`, `CONTENT_PUBLISHED`, `CONTENT_UNPUBLISHED`, and `SETTINGS_UPDATED`.
- [x] Audit log reads restricted to authenticated admins.
- [x] Admin user-detail view exposes aggregate activity counts only (no private resume text or API keys).
- [x] Content unpublish/archive preserves existing database records instead of hard-deleting.
- [ ] Pre-launch: run `npm audit` on both `backend/` and `frontend/` and review any upstream advisories.
- [ ] Pre-launch: confirm TLS/HTTPS termination, secure MongoDB Atlas IP rules, and automated backups.
