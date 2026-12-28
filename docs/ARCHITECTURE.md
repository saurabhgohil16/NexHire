# NexHire — Future Platform Architecture

> **Product:** NexHire — *Prepare Smarter. Interview Better. Get Hired.*  
> **Principle:** Preserve the existing working Express + Mongoose + React + Vite + Tailwind + `motion` stack and extend it modularly around the existing AI interview engine.

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (React 19 + Vite + Tailwind + motion)"]
        Router["React Router v7"]
        AuthCtx["AuthContext (JWT)"]
        Modules["Feature Modules\n(Interview, Coding, Aptitude,\nKnowledge, Resume, Companies,\nTracker, Analytics, Admin)"]
        UI["Shared UI Layer\n(SlitRiseText, SlitRiseCard,\nLayout, Charts, ErrorBoundary)"]
        API["Axios Client\n(JWT + 401 Interceptor)"]
    end

    subgraph Server["Backend (Node.js + Express 5)"]
        MW["Middleware Layer\n(CORS, Rate Limit, Auth/RBAC,\nValidation, Error Handler)"]
        Routes["REST API Routers (/api/*)"]
        Ctrl["Controllers"]
        Svc["Domain Services\n(AIService, EncryptionService,\nAnalyticsService, ResumeParser,\nCodeRunnerAdapter)"]
        Models["Mongoose ODM Layer"]
    end

    subgraph External["External & Persistence"]
        Mongo[("MongoDB\n(Atlas / Local / Persistent Memory)")]
        Gemini["Google Gemini API"]
        OpenAI["OpenAI API"]
    end

    Router --> Modules
    Modules --> UI
    Modules --> AuthCtx
    Modules --> API
    API -->|HTTPS JSON + Bearer JWT| MW
    MW --> Routes --> Ctrl --> Svc
    Ctrl --> Models
    Svc --> Models
    Models --> Mongo
    Svc --> Gemini
    Svc --> OpenAI
```

---

## 2. Target Module Map

| # | Module | Status | Frontend Route Prefix | Backend API Prefix | Core Dependencies |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **AI Interview Studio** | **Existing (Preserve)** | `/topics`, `/interview`, `/feedback` | `/api/session/*` | `AIService`, `Session`, `QuestionsLog`, `TopicsProgress`, `useSpeech` |
| 2 | **Coding Arena** | Planned | `/coding` | `/api/coding/*` | `Question`, `Submission`, sandboxed execution adapter |
| 3 | **Aptitude Preparation** | Planned | `/aptitude` | `/api/aptitude/*` | `Question`, `Assessment`, `Submission` |
| 4 | **Technical Knowledge Hub** | Planned | `/learn` | `/api/learn/*` | `LearningProgress`, curated markdown/structured content |
| 5 | **AI Resume Analyzer** | Planned | `/resume` | `/api/resume/*` | `Resume`, `AIService`, safe PDF/DOCX text extractor |
| 6 | **Company Preparation Hub** | Planned | `/companies` | `/api/companies/*` | `Company`, `Question`, `Session` |
| 7 | **Placement Tracker** | Planned | `/tracker` | `/api/applications/*` | `Application`, `Company` |
| 8 | **Student Progress & Analytics** | **Partial (Extend)** | `/dashboard`, `/progress` | `/api/progress/*` | `TopicsProgress`, `UserActivity`, `Session`, `Submission`, `Assessment` |
| 9 | **Admin Dashboard** | Planned | `/admin` | `/api/admin/*` | RBAC (`role: 'admin'`), aggregated read/write across core entities |

---

## 3. Recommended Extensible Directory Layout (Incremental)

Do **not** move existing files in a single destructive refactor. Introduce new modules alongside the existing structure:

### Backend (`backend/src/`)
```text
src/
├── config/          # db.js, env.js (validated startup env config)
├── middleware/      # authMiddleware.js (+ requireRole), validate.js, errorHandler.js, rateLimiter.js
├── models/          # Existing: User, Session, QuestionsLog, TopicsProgress
│                    # Future: Question, Assessment, Submission, Resume, Application, Company, LearningProgress, UserActivity
├── routes/          # Existing: authRoutes, userRoutes, sessionRoutes, progressRoutes
│                    # Future: codingRoutes, aptitudeRoutes, learnRoutes, resumeRoutes, companyRoutes, applicationRoutes, adminRoutes
├── controllers/     # Thin HTTP handlers delegating logic to services
├── services/        # Existing: AIService.js, EncryptionService.js
│                    # Future: progressService.js, streakService.js, resumeService.js, evaluationParser.js
└── utils/           # apiResponse.js (consistent response envelope), constants.js
```

### Frontend (`frontend/src/`)
```text
src/
├── api/             # axiosInstance.js (+ 401 handler), feature API wrappers
├── components/
│   ├── common/      # ProtectedRoute.jsx (+ RoleRoute), ErrorBoundary.jsx
│   ├── layout/      # Navbar.jsx (extend to collapsible sidebar/topbar nav), PageWrapper.jsx
│   └── ui/          # slit-rise-text.jsx, slit-rise-card.jsx, shared primitives
├── context/         # AuthContext.jsx (+ role/onboarding helpers)
├── hooks/           # useInterview.js, useSpeech.js
├── lib/             # utils.js
├── pages/           # Existing 9 pages preserved; add future feature pages cleanly
└── utils/           # TopicsData.js (add OOP & HR or sync from backend)
```

---

## 4. Key Architectural Principles

1. **Preserve the Interview Engine:** Keep `POST /api/session/start`, `/answer`, and `/end` backwards-compatible while layering ownership checks, validation, and BYOK resolution.
2. **Centralized AI Gateway (`AIService`):** Evolve `AIService.js` into a task-aware provider router (interview turns, evaluation JSON, resume review, hints, explanations) supporting:
   - User BYOK key (when provided and decryptable) → System key fallback
   - Configurable provider priority (`preferredAIProvider`)
   - Structured JSON validation + retry on malformed output
3. **Consistent API Response Envelope:** Standardize new and updated endpoints gradually (without breaking existing clients in-place): `{ success: boolean, data?: any, message?: string, errors?: [] }`.
4. **Role-Based Access Control (RBAC):** Add `role: 'student' | 'admin'` to `User` (default `'student'`) and a `requireRole(...roles)` middleware before building the Admin Dashboard.
5. **Derived Analytics:** Compute dashboard streaks, average scores, and weak areas strictly from persisted `Session`, `TopicsProgress`, and `UserActivity` records—never hardcode stats.
6. **Accessible Motion System:** Reuse `SlitRiseText` and `SlitRiseCard` with `useReducedMotion` respect and `trigger="mount"` for dynamic content / `trigger="inView"` for scrolled sections.
