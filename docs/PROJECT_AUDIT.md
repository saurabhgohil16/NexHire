# NexHire — Project Audit Report (Phase 01)

> **Date:** 2026-12-25  
> **Product:** NexHire — *Prepare Smarter. Interview Better. Get Hired.*  
> **Scope:** Complete repository audit of backend, frontend, database models, AI services, security posture, and build/lint health. No Phase 2 features implemented.

---

## 1. Executive Summary

The repository is a working, compact full-stack AI mock interview platform originally built as **PrepAI** and recently rebranded to **NexHire** across the UI, HTML title, API root message, and docs. The core interview loop (auth → onboarding → topic selection → adaptive multi-turn AI interview → JSON evaluation → feedback → dashboard/progress) is functional and backed by a persistent local MongoDB fallback (`mongodb-memory-server` with WiredTiger in `backend/.db`).

While the MVP works, several concrete bugs, API contract mismatches, security gaps, and documentation drifts were discovered and must be addressed before scaling into the full NexHire platform.

---

## 2. Actual Repository Structure

```text
PrepAi_master-main/
├── PROJECT_CONTEXT.md          # Existing overview (contains outdated details & exposed key)
├── backend/
│   ├── server.js               # Express entry point (port 5000)
│   ├── package.json            # CommonJS Node/Express 5 + Mongoose 9
│   ├── .env                    # Local secrets (gitignored; do not commit)
│   ├── .env.example            # Template env vars
│   ├── .db/                    # Persistent local MongoDB data dir
│   └── src/
│       ├── config/db.js        # Atlas -> local Mongo -> persistent memory-server fallback
│       ├── middleware/
│       │   └── authMiddleware.js
│       ├── models/
│       │   ├── User.js
│       │   ├── Session.js
│       │   ├── QuestionsLog.js
│       │   └── TopicsProgress.js
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── userController.js
│       │   ├── sessionController.js
│       │   └── progressController.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── userRoutes.js
│       │   ├── sessionRoutes.js
│       │   └── progressRoutes.js
│       └── services/
│           ├── AIService.js
│           └── EncryptionService.js
└── frontend/
    ├── index.html              # Title: NexHire
    ├── vite.config.js          # Vite 6 + React plugin + @ -> ./src alias
    ├── tailwind.config.js      # Tailwind CSS v3.4.17
    ├── eslint.config.js        # ESLint 9 flat config (currently broken)
    ├── package.json            # React 19.2.4, Router 7, Chart.js, motion
    └── src/
        ├── App.jsx             # Route declarations
        ├── main.jsx            # StrictMode + BrowserRouter + AuthProvider
        ├── api/axiosInstance.js
        ├── context/AuthContext.jsx
        ├── hooks/
        │   ├── useInterview.js # Interview finite state machine
        │   └── useSpeech.js    # Web Speech API (STT + TTS)
        ├── lib/utils.js        # cn() helper (clsx + tailwind-merge)
        ├── utils/TopicsData.js # Static topic lists (DSA, OS, DBMS, CN)
        └── components/
            ├── common/ProtectedRoute.jsx
            ├── layout/Navbar.jsx
            ├── layout/PageWrapper.jsx
            └── ui/
                ├── slit-rise-text.jsx
                └── slit-rise-card.jsx
        └── pages/
            ├── LoginPage.jsx
            ├── RegisterPage.jsx
            ├── OnboardingPage.jsx
            ├── DashboardPage.jsx
            ├── TopicSelectPage.jsx
            ├── InterviewPage.jsx
            ├── FeedbackPage.jsx
            ├── ProgressPage.jsx
            └── SettingsPage.jsx
```

---

## 3. Existing Technology Stack (Verified from `package.json`)

| Layer | Actual Version / Package | Notes vs `PROJECT_CONTEXT.md` |
| :--- | :--- | :--- |
| Backend Runtime | Node.js (CommonJS) | Matches |
| Web Framework | `express` `^5.2.1` | Express 5 (async errors auto-handled differently than v4) |
| Database / ORM | `mongodb` via `mongoose` `^9.4.1` | Plus `mongodb-memory-server` `^11.2.0` as devDependency |
| Auth / Crypto | `jsonwebtoken` `^9.0.3`, `bcryptjs` `^3.0.3`, Node `crypto` (`aes-256-gcm`) | `PROJECT_CONTEXT.md` wrongly states `AES-256-CBC` |
| AI SDKs | `@google/generative-ai` `^0.24.1`, `openai` `^7.8.0` | Matches |
| Validation | `express-validator` `^7.3.2` | **Installed but unused anywhere** |
| Frontend Core | `react` `^19.2.4`, `react-dom` `^19.2.4`, `vite` `^6.0.7` | `PROJECT_CONTEXT.md` says React 18 |
| Routing | `react-router-dom` `^7.14.1` | `PROJECT_CONTEXT.md` says v6 |
| Styling / Motion | `tailwindcss` `^3.4.17`, `motion`, `lucide-react` `^1.8.0`, `chart.js` `^4.5.1` | `PROJECT_CONTEXT.md` says Framer Motion |
| HTTP Client | `axios` `^1.15.0` | Request interceptor attaches JWT; no 401 response interceptor |

---

## 4. Functional Bugs & Contract Mismatches Discovered

| Severity | Location | Finding |
| :--- | :--- | :--- |
| **High** | `backend/src/controllers/sessionController.js` | **IDOR:** `answerSession` and `endSession` call `Session.findById(sessionId)` without verifying `session.userId.equals(req.user._id)`. |
| **High** | `backend/src/controllers/progressController.js` vs `frontend/src/pages/ProgressPage.jsx` | **API Contract Mismatch:** `GET /api/progress/weakareas` returns a bare JSON array `[...]`, while `ProgressPage.jsx` reads `weakRes.data.weakTopics \|\| []`. Weak areas never render on the Progress page. |
| **Medium** | `backend/src/controllers/progressController.js` vs `DashboardPage.jsx` / `ProgressPage.jsx` | `GET /api/progress/dashboard` returns `{ topicsProgress, totalSessions }`, omitting `streak` and `weakTopics` that the UI reads (both silently default to `0` / `[]`). |
| **Medium** | `backend/src/controllers/sessionController.js` | `averageScore` is overwritten with `evaluation.overall` on each completed session instead of computing a true running average across `totalSessionsCompleted`. |
| **Medium** | `backend/src/services/AIService.js` | Imports `decrypt` from `EncryptionService.js` and computes `preferred`, but **never uses user BYOK encrypted keys** and always attempts Gemini before OpenAI. |
| **Medium** | `backend/src/controllers/authController.js` & `userController.js` | `getMe` returns `geminiApiKeyEncrypted` and `openaiApiKeyEncrypted`. `completeOnboarding` excludes `geminiApiKeyEncrypted` but forgets `openaiApiKeyEncrypted`. |
| **Low** | `frontend/src/utils/TopicsData.js` | Only lists `DSA`, `OS`, `DBMS`, `CN`. Missing `OOP` and `HR`, even though `Session.js`, `DashboardPage.jsx`, and `ProgressPage.jsx` expect them. |
| **Low** | `frontend/src/pages/InterviewPage.jsx` | Mount `useEffect` cleanup captures initial `interview.status === 'idle'`, so navigating away mid-interview does not trigger `abandonSession()`. |
| **Low** | `frontend/src/hooks/useInterview.js` | `submitAnswer` fires a redundant `POST /session/end` after `POST /session/answer` already saved `status: 'completed'` and updated `TopicsProgress`. |
| **Low** | `frontend/eslint.config.js` | `npm run lint` crashes with `TypeError: Cannot read properties of undefined (reading 'recommended')` on `reactHooks.configs.flat.recommended`. |
| **Low** | `frontend/src/App.jsx` | No React Error Boundary; unhandled render errors show a blank screen. |
| **Low** | `frontend/src/api/axiosInstance.js` | No response interceptor to handle `401` token expiration globally. |
| **Low** | `PROJECT_CONTEXT.md` | Documents non-existent `PUT /api/auth/settings` endpoint (actual: `POST /api/user/apikey` and `POST /api/user/onboarding`), wrong React/Router versions, and wrong encryption cipher name. |
| **Info** | `backend/src/config/db.js` | Local MongoDB fallback URI still uses `/prepai` database name (intentionally preserved to avoid disconnecting existing data). |

---

## 5. Build, Lint & Smoke Test Results

| Check | Command / Target | Result |
| :--- | :--- | :--- |
| Frontend Production Build | `npm run build` (`frontend/`) | **PASS** — 2,279 modules transformed, built in 53.70s (`dist/assets/index-*.js` > 500 kB chunk warning) |
| Frontend ESLint | `npm run lint` (`frontend/`) | **FAIL** — `eslint.config.js:13` references undefined `reactHooks.configs.flat.recommended` |
| Backend Startup | `npm start` (`backend/`) | **PASS** — Running on port 5000, persistent local MongoDB connected (`127.0.0.1`) |
| Frontend Dev Server | `npm run dev` (`frontend/`) | **PASS** — HTTP 200 on `http://localhost:5173/` |
| API Root Check | `GET /` | **PASS** — Returns `NexHire API is running...` |
| Auth Guard Check | `GET /api/auth/me` (no token) | **PASS** — Returns `401 Unauthorized` |
| Protected Route Check | `GET /api/progress/dashboard` (no token) | **PASS** — Returns `401 Unauthorized` |
| Invalid Login Check | `POST /api/auth/login` (bad creds) | **PASS** — Returns `401 Unauthorized` |
| Live AI Interview Turn | `POST /api/session/start` (auth) | **Not run** — Skipped to avoid writing test users into persistent `backend/.db` and consuming external AI quota |

---

## 6. Readiness for Phase 2

The existing MVP is stable, running, and builds cleanly. The codebase is well-structured for incremental expansion once the Phase 01 findings (especially the exposed key in `PROJECT_CONTEXT.md`, IDOR checks, `EncryptionService` IV migration, `progressController` response contract, and `eslint.config.js`) are resolved early in Phase 2.
