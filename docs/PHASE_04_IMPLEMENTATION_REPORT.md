# Phase 04 — Implementation Report: AI Interview Studio Upgrade

> **Date:** 2026-12-25  
> **Status:** Complete (No Phase 5 features started)

---

## 1. Existing Functionality Reused
- Multi-provider Gemini (`gemini-3.6-flash` → `gemini-1.5-flash` fallback) and OpenAI (`gpt-4o-mini`) architecture in `AIService.js`.
- Phase 02 security layer: JWT auth, IDOR protection (`loadAuthorizedSession`), `express-validator`, rate limiting, `EncryptionService` (`v2:` random-IV GCM + legacy decryption), safe error responses.
- `QuestionsLog` anti-repeat memory and `TopicsProgress` running-average score updates.
- `useSpeech` browser STT/TTS hook, `SlitRiseText`, `SlitRiseCard`, `ConfirmDialog`, and Phase 03 design tokens.

---

## 2. Backend Modifications
- **`backend/src/models/Session.js`**: Added backward-compatible optional fields (`role`, `interviewType`, `difficulty`, `questionCountTarget`, `topics`, `jobDescription`, `customInstructions`, `providerUsed`, `evaluation`, `durationSeconds`, `completedAt`, plus per-question `strengths`, `missingPoints`, `improvement`, `modelAnswer`) and `{ userId: 1, createdAt: -1 }` index.
- **`backend/src/services/AIService.js`**:
  - Upgraded `buildSystemPrompt` with role, interview type (`technical`, `hr`, `behavioral`, `mixed`), difficulty, target question count, optional job description/custom instructions, and XML-like prompt-injection delimiters (`<candidate_*>`) with tag stripping.
  - Wired `safeDecrypt()` for BYOK keys (`geminiApiKeyEncrypted` / `openaiApiKeyEncrypted`) with graceful fallback to system keys and respect for `preferredAIProvider` / `requestedProvider`.
  - Added `generateAIResponseWithMeta()` (keeping `generateAIResponse()` string wrapper for backward compatibility).
  - Expanded final evaluation JSON rubric to score `overall`, `technicalScore`, `communicationScore`, `relevanceScore`, `strengths`, `weakAreas`, `improve`, `recommendedTopics`, `nextSteps`, and per-question `strengths`, `missingPoints`, `improvement`, and `modelAnswer`.
- **`backend/src/controllers/sessionController.js` & `sessionRoutes.js`**:
  - `POST /api/session/start` accepts and validates full configuration (`questionCount` ∈ `{5, 10, 15}`).
  - `POST /api/session/answer` honors `session.questionCountTarget`, blocks back-to-back duplicate submissions (`409`), normalizes/clamps evaluation scores, stores structured evaluation and duration, and returns `{ type, sessionId, data }` / `{ type, content, questionNumber, targetQuestions }`.
  - Added `GET /api/session/history` and `GET /api/session/:id` (strictly owner-scoped with `403`/`404`/`400`, plus backward-compatible fallback evaluation object for legacy sessions).

---

## 3. Frontend Modifications
- **`frontend/src/hooks/useInterview.js`**: Accepts full configuration options, tracks `targetQuestions` & `sessionMeta`, adds synchronous `submittingRef` duplicate-submission guard.
- **`frontend/src/pages/TopicSelectPage.jsx`**: Upgraded into a 4-step **AI Interview Studio Configuration** page (9 roles incl. Custom Role, 4 formats, 3 difficulties, 5/10/15 question counts, subject/topic filter, optional JD/instructions, sticky Interview Summary, and History link).
- **`frontend/src/pages/InterviewPage.jsx`**: Added role/format header, live `ProgressBar` against target count, `Q x/N` pill, voice/text status indicator, inline error banner, and **Exit Interview** `ConfirmDialog`.
- **`frontend/src/pages/FeedbackPage.jsx`**: Loads from either `location.state` or `GET /api/session/:sessionId` (`/feedback/:sessionId`), renders criteria score bars, Strengths/Weak Areas, expandable per-question cards (`Answered well`, `Missing points`, `How to improve`, `Example strong answer`), Recommended Topics, and Next Steps. Safe with legacy sessions.
- **`frontend/src/pages/HistoryPage.jsx`**: New `/history` page displaying real MongoDB session history with status, role, format, difficulty, date, duration, score badge, and link to detailed feedback.
- **`App.jsx` & `AppShell.jsx`**: Added `/history` and `/feedback/:sessionId` routes and sidebar link.

---

## 4. Security Improvements
- Prompt-injection fencing around candidate resume, job description, custom instructions, and submitted answers.
- Full user doc (with encrypted BYOK keys) is loaded strictly inside `sessionController` for server-side decryption and never returned to clients.
- Owner-only checks on `GET /api/session/:id`, `POST /api/session/answer`, and `POST /api/session/end`.
- Duplicate back-to-back answer submission blocked (`409` on backend + `submittingRef` on frontend).

---

## 5. Verification & Tests
- **Isolated Backend Suite (`scratch/phase04_tests.js`):** **ALL PASSED** (zero writes to `backend/.db`, zero external AI calls):
  - `PASS` AIService prompt builder & delimiter sanitization
  - `PASS` AIService BYOK resolution & fallback ordering
  - `PASS` `normalizeEvaluation` clamping & structure
  - `PASS` `GET /api/session/history`, ownership (`403`/`400`), & legacy backward compatibility
  - `PASS` Interview config validation (`400` on invalid `interviewType` / `questionCount`)
- **Frontend ESLint (`npm run lint`):** **PASS** (0 errors, 0 warnings)
- **Frontend Production Build (`npm run build`):** Verified cleanly (results below in final reply).

---

## 6. Known Limitations
- Live end-to-end AI turns against external Gemini/OpenAI APIs were not executed in automated tests to avoid consuming external API quota or polluting `backend/.db`.
- Voice input (STT) relies on browser Web Speech API (Chrome/Edge recommended); non-supporting browsers fall back gracefully to text input.

---

## 7. Manual Testing Instructions
1. Open http://localhost:5173/ → sign in → open **AI Interview Studio** (`/topics`).
2. Choose a Role, Format (`Technical` / `HR` / `Behavioral` / `Mixed`), Difficulty, Length (`5` / `10` / `15`), Topic, and optional JD.
3. Click **Start Interview** → test text/voice input, verify progress bar and exit confirmation dialog.
4. Complete the session → review **Session Feedback** (`/feedback/:sessionId`) and expand question details.
5. Open **Interview History** (`/history`) and reopen any completed session's feedback.
