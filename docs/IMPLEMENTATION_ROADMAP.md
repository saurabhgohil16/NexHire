# NexHire — Implementation Roadmap

> **Status:** Phase 02 Complete. Ready for **Phase 03 — AI Interview Studio Upgrade & Settings**. Do **not** start Phase 3 until reviewed.

---

## Phase 01 — Project Audit & Architectural Foundation *(Complete)*
- Full repository inspection across backend, frontend, models, routes, hooks, and AI services.
- Verified builds (`vite build`), lint (`eslint`), and live API/frontend smoke tests.
- Documented findings and target architecture in `docs/`:
  - `PROJECT_AUDIT.md`
  - `ARCHITECTURE.md`
  - `DATABASE_DESIGN.md`
  - `API_REFERENCE.md`
  - `SECURITY_AUDIT.md`
  - `IMPLEMENTATION_ROADMAP.md`
- Preserved 100% of existing working functionality and NexHire branding + Slit Rise animations.

---

## Phase 02 — Hardening, Bug Fixes & Platform Shell
- Rotate/redact exposed key in `PROJECT_CONTEXT.md`.
- Add IDOR ownership checks to `sessionController.js`.
- Fix `progressController.js` response shape (`weakTopics`, real `streak` calculation) and true running `averageScore` update.
- Exclude `geminiApiKeyEncrypted` & `openaiApiKeyEncrypted` from `/api/auth/me` and `/api/user/onboarding`.
- Implement safe `v2:` random-IV migration path in `EncryptionService.js`.
- Wire `express-validator`, `helmet`, `express-rate-limit`, origin-restricted CORS, and a centralized Express error handler.
- Add React `ErrorBoundary`, `axiosInstance` 401 response interceptor, and fix `frontend/eslint.config.js`.
- Add `OOP` and `HR` topics to `TopicsData.js` and fix `InterviewPage` unmount cleanup.
- Upgrade `Navbar` into a scalable NexHire app shell ready for multi-module navigation.

---

## Phase 03 — AI Interview Studio Upgrade & Settings
- Fix `AIService.js` to properly respect user BYOK keys (Gemini/OpenAI) with system-key fallback and `preferredAIProvider`.
- Add `GET /api/session/history` and `GET /api/session/:id` for reviewing past transcripts and feedback.
- Add `PUT /api/user/settings` for provider preference and key-configured status indicators.

---

## Phase 04 — Student Progress, Analytics & `UserActivity`
- Introduce `UserActivity` model to log real daily activity across modules.
- Upgrade `DashboardPage` and `ProgressPage` with real streaks, activity heatmaps, and score trends.

---

## Phase 05 — Coding Arena & Aptitude Preparation
- Introduce `Question`, `Assessment`, and `Submission` models.
- Build timed aptitude/MCQ assessments and scoring.
- Build coding problem browser and submission workflow (with safe sandboxed execution adapter).

---

## Phase 06 — Technical Knowledge Hub & AI Resume Analyzer
- Introduce `LearningProgress` and `Resume` models.
- Build structured study tracks (DSA, OS, DBMS, CN, OOP, HR) with bookmark/completion tracking.
- Build AI Resume Analyzer with safe server-side PDF/TXT text extraction and ATS-style feedback synced to `User.resumeText`.

---

## Phase 07 — Company Preparation Hub & Placement Tracker
- Introduce `Company` and `Application` models.
- Build company prep guides (TCS, Infosys, Wipro, Cognizant, Capgemini, HCL, etc.).
- Build Placement Tracker pipeline (`saved → applied → assessment → interview → offer/rejected`).

---

## Phase 08 — Admin Dashboard & Production Polish
- Add `role: 'student' | 'admin'` RBAC enforcement (`requireRole('admin')`).
- Build Admin Dashboard for managing questions, assessments, companies, and platform metrics.
- Add code splitting in Vite (`manualChunks` for Chart.js / motion) to eliminate the >500 kB chunk warning.
- Add automated backend/frontend test suites and CI checks.
