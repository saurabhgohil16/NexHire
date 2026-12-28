# Phase 04 — Existing AI Interview Engine Audit

> **Date:** 2026-12-25  
> **Scope:** Pre-upgrade audit of NexHire's existing AI technical mock interview engine.

---

## 1. Current Architecture Reviewed

| Layer | File | Current Responsibility |
| :--- | :--- | :--- |
| Model | `backend/src/models/Session.js` | Stores `userId`, `topic`, `subject`, `questionsAsked[]`, `overallScore`, `improvementAreas[]`, `status`, `createdAt`. |
| Model | `backend/src/models/QuestionsLog.js` | Tracks previously asked questions per `{ userId, topic }` to avoid repeats. |
| Model | `backend/src/models/TopicsProgress.js` | Running average score, `totalSessionsCompleted`, `confidenceLevel`, `scoreHistory[]`. |
| Service | `backend/src/services/AIService.js` | Dual-provider router (`gemini-3.6-flash` → `gemini-1.5-flash` 404 fallback → OpenAI `gpt-4o-mini`). |
| Controller | `backend/src/controllers/sessionController.js` | `startSession`, `answerSession`, `endSession` with Phase 02 IDOR protection, running average, and idempotency. |
| Routes | `backend/src/routes/sessionRoutes.js` | `POST /start`, `POST /answer`, `POST /end` with `protect`, `aiSessionLimiter`, `express-validator`. |
| Frontend Hook | `frontend/src/hooks/useInterview.js` | Finite state machine (`idle` → `starting` → `in_progress` → `evaluating` → `completed` / `error`). |
| Frontend Hook | `frontend/src/hooks/useSpeech.js` | Web Speech API STT + TTS lifecycle. |
| Frontend Pages | `TopicSelectPage.jsx`, `InterviewPage.jsx`, `FeedbackPage.jsx` | Topic selection, live chat/voice room, and post-session evaluation view. |

---

## 2. Reusable Strengths (Preserved)

- Multi-provider Gemini + OpenAI failover architecture.
- Phase 02 security layer: JWT auth, IDOR ownership verification (`loadAuthorizedSession`), input validation, rate limiting, safe error responses, and `EncryptionService` `v2:` random-IV decryption.
- `useInterview` finite state machine and `useSpeech` browser voice integration.
- `QuestionsLog` anti-repeat memory and `TopicsProgress` running-average tracking.
- Phase 03 NexHire design system (`AppShell`, `primitives.jsx`, `SlitRiseText`, `SlitRiseCard`, `ConfirmDialog`, `ToastProvider`).

---

## 3. Limitations Identified (To Upgrade in Phase 04)

1. **Minimal Configuration:** Only `topic` and `subject` can be selected; no `role`, `interviewType` (Technical/HR/Behavioral/Mixed), `difficulty`, `questionCount` (`5`/`10`/`15`), or optional job description / custom instructions.
2. **Hardcoded Question Limit:** `sessionController.js` hardcodes `questionCount >= 8` instead of honoring the session's target question count.
3. **BYOK & Provider Priority Ignored:** `AIService.js` imports `decrypt` and computes `preferred`, but only reads `SYSTEM_GEMINI_KEY` / `SYSTEM_OPENAI_KEY` and always attempts Gemini first.
4. **Shallow Evaluation Rubric:** Current evaluation JSON only asks for `{ scores, overall, improve }` without structured criteria (`technicalScore`, `communicationScore`, `relevanceScore`), per-question `strengths`, `missingPoints`, `improvement`, `modelAnswer`, or overall `recommendedTopics` / `nextSteps`.
5. **No History / Session Detail API:** No `GET /api/session/history` or `GET /api/session/:id` endpoints to revisit past interviews and feedback.
6. **Prompt Injection Surface:** Resume text and candidate answers are interpolated directly without clear delimiter fencing.
7. **Interview Room UX Gaps:** No exit confirmation dialog, no duplicate-answer submission guard inside `answerSession`, no progress bar against target count, and FeedbackPage cannot load a session from the database by ID.

---

## 4. Planned Phase 04 Upgrades (Backward-Compatible)

- Extend `Session.js` with optional config, structured `evaluation`, `providerUsed`, `durationSeconds`, and `completedAt` fields while keeping all legacy session docs readable.
- Upgrade `AIService.js` in-place to honor decrypted BYOK keys + system fallback, `preferredAIProvider`, role/type/difficulty/JD-aware prompts, delimited untrusted input, and structured multi-criteria evaluation JSON.
- Add `GET /api/session/history` and `GET /api/session/:id` (strictly owner-scoped).
- Upgrade `TopicSelectPage.jsx` (full configuration + live summary), `InterviewPage.jsx` (progress bar, exit confirmation, status indicators, speech/text), `FeedbackPage.jsx` (detailed criteria + model answers + `/feedback/:sessionId` loading), and add `HistoryPage.jsx` (`/history`).
