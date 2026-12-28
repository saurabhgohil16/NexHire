# Phase 13 — Full-Stack Integration Audit

**Date:** 2026-12-25  
**Scope:** End-to-end mapping of frontend routes, backend API mounts, Mongoose models, and external provider status.

## 1. API Mount Inventory (`backend/server.js`)

| Prefix | Route File | Primary Models | Auth |
| --- | --- | --- | --- |
| `GET /api/health` | `server.js` | MongoDB connection state | Public |
| `/api/auth` | `authRoutes.js` | `User`, `PlatformSettings`, `AuditLog` | Public login/register; JWT `/me` |
| `/api/user` | `userRoutes.js` | `User` | JWT (`protect`) |
| `/api/session` | `sessionRoutes.js` | `Session`, `QuestionsLog`, `TopicsProgress` | JWT + ownership |
| `/api/progress` | `progressRoutes.js` | `TopicsProgress`, `Session` | JWT |
| `/api/coding` | `codingRoutes.js` | `Problem`, `Submission`, `UserProblemProgress` | JWT + Judge0 adapter |
| `/api/aptitude` | `aptitudeRoutes.js` | `AptitudeQuestion`, `AptitudeAttempt` | JWT + ownership |
| `/api/learn` | `learnRoutes.js` | `KnowledgeTopic`, `LearningProgress` | JWT + ownership |
| `/api/resume` | `resumeRoutes.js` | `ResumeAnalysis` | JWT + ownership |
| `/api/companies` | `companyRoutes.js` | `Company`, `CompanyQuestion`, `CompanyUserProgress` | JWT; admin RBAC for mutations |
| `/api/applications` | `applicationRoutes.js` | `PlacementApplication`, `InterviewRound`, `Reminder` | JWT + ownership |
| `/api/analytics` | `analyticsRoutes.js` | Cross-module read + `WeeklyPlan` | JWT + ownership |
| `/api/admin` | `adminRoutes.js` | `User`, `AuditLog`, `PlatformSettings`, content models | JWT + `requireAdmin` |

## 2. Frontend-to-Backend Route Mapping (`frontend/src/App.jsx`)

- **Public:** `/login`, `/register` → `/api/auth/login`, `/api/auth/register`
- **Student Protected (`ProtectedRoute`):**
  - `/onboarding` → `/api/user/onboarding`
  - `/dashboard` → `/api/progress/dashboard` + real reminders popover in `AppShell` → `/api/applications/dashboard`
  - `/topics`, `/interview`, `/history`, `/feedback/:sessionId` → `/api/session/*`
  - `/coding`, `/coding/:slug`, `/coding/submissions` → `/api/coding/*`
  - `/aptitude`, `/aptitude/test/:attemptId`, `/aptitude/result/:attemptId`, `/aptitude/history` → `/api/aptitude/*`
  - `/learn`, `/learn/:slug` → `/api/learn/*`
  - `/resume`, `/resume/:id`, `/resume/history` → `/api/resume/*`
  - `/companies`, `/companies/:slug` → `/api/companies/*`
  - `/tracker`, `/tracker/:id` → `/api/applications/*`
  - `/progress` → `/api/analytics/*`
  - `/settings` → `/api/user/*`
- **Admin Protected (`AdminRoute`):**
  - `/admin` → `/api/admin/*`
  - `/companies/admin` → `/api/companies/*` (admin routes)
- **Placeholder Only (honestly marked):**
  - `/support` → `ComingSoonPage` (documentation/help center not yet implemented)

## 3. External Provider Configuration Status

Checked live on the local development backend (`http://localhost:5000/api/health` and env presence check — zero secrets printed):

| Dependency | Status | Behavior When Unconfigured |
| --- | --- | --- |
| MongoDB | **Connected** (`status: "ok"`) | Local persistent `mongodb-memory-server` fallback active in dev; Atlas/managed MongoDB required for production |
| Gemini / OpenAI | Environment/BYOK dependent | Graceful `503` on AI interview/resume calls; honest `analytics_fallback` in Phase 11 recommendations & weekly planner |
| Judge0 Code Execution | **Not Configured** by default | Honest `503` configuration-required notice; never fabricates execution results |
| Email / Push Notifications | **Not Implemented** | In-app reminders stored in MongoDB and surfaced in `AppShell` bell popover + `/tracker` |
