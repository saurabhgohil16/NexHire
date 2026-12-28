# NexHire — Optimistic UI Architecture Audit

## 1. Existing Frontend Stack & Data Layer
- **Framework:** React 19 + Vite 6 + Tailwind CSS v3.4 (`frontend/`).
- **State Management:** React Context API (`AuthContext`, `ThemeContext`, `ToastProvider`) + component-level `useState` / `useCallback`. No external query library (React Query/SWR) is installed.
- **HTTP Client:** `frontend/src/api/axiosInstance.js` with JWT request interceptor and centralized `401` logout handler for non-auth routes.
- **Decision:** Keep the existing zero-dependency architecture and introduce a lightweight, reusable optimistic mutation layer (`lib/optimistic.js` + `hooks/useOptimisticMutation.js` + `components/ui/OptimisticStatus.jsx`) rather than adding React Query or rewriting pages.

## 2. Backend Routes Audited
- `authRoutes.js`, `userRoutes.js`, `sessionRoutes.js`, `progressRoutes.js`
- `codingRoutes.js` (server-side code execution only)
- `aptitudeRoutes.js` (`PATCH /aptitude/attempts/:attemptId/save`, server-side `/submit`)
- `learnRoutes.js` (`PATCH /learn/topics/:slug/bookmark`, `PATCH /learn/topics/:slug/complete`, server-side `/quiz`)
- `resumeRoutes.js` (server-side upload/extraction/AI analysis)
- `companyRoutes.js` (`PATCH /companies/:slug/save`, `PATCH /companies/:slug/roadmap/:step`, `PATCH /companies/:slug/questions/:questionId/:action`)
- `applicationRoutes.js` (`PUT /applications/:id`, `DELETE /applications/:id`, `PATCH /applications/reminders/:id/toggle`, `DELETE /applications/reminders/:id`, `PUT/DELETE /applications/:id/rounds/:roundId`)
- `analyticsRoutes.js` (`PATCH /analytics/weekly-plan/tasks/:taskIndex`)
- `adminRoutes.js` (`PATCH /admin/users/:id/status`, `PATCH /admin/users/:id/role`, `PATCH /admin/content/:type/:id/publish`)

## 3. Gaps Found Before Implementation
1. **Blocking Mutations:** Bookmark, completion, saved company, roadmap step, Kanban status, reminder toggle, weekly task completion, and admin publish/status/role updates waited for server round trips before updating UI.
2. **Silent Error Swallowing:** `CompanyHubPage.toggleSave` and `AptitudeTestPage.persistProgress` swallowed failed requests without surfacing feedback or retry options.
3. **No Stale-Response Guarding:** Rapid consecutive toggles on the same entity could resolve out of order and overwrite newer state.
4. **Heavy Refetches:** `PlacementTrackerPage` called `fetchAll()` (4 parallel GET requests) after deleting applications or toggling/deleting reminders; `AdminDashboardPage` refetched the entire user list or content table after every toggle.
5. **No Standardized Mutation Lifecycle:** No shared `idle | pending | confirmed | failed | reverted | retrying` status model or inline retry toast support.

## 4. Operations Intentionally Kept Server-Authoritative
Per strict data-integrity requirements, the following actions MUST NOT fake success optimistically:
- **AI Interview Studio:** Session completion & evaluation scores.
- **Coding Arena:** Code execution (`POST /coding/run`) and problem submission/verdict (`POST /coding/submit`).
- **Aptitude:** Final test grading & score computation (`POST /aptitude/attempts/:id/submit`).
- **Resume Analyzer:** File parsing, ATS scoring, and analysis history persistence.
- **Knowledge Hub:** Topic quiz grading (`POST /learn/topics/:slug/quiz`).
