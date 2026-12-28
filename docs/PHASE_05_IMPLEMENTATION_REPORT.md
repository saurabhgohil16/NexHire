# Phase 05 — Implementation Report: NexHire Coding Arena

> **Date:** 2026-12-25  
> **Status:** Complete (No Phase 6 features started)

---

## 1. Architecture & Security Decisions
- **Zero host code execution:** User-submitted code is **never** executed on the Express host or via `eval`/`exec`/`spawn`/shell commands.
- **Sandboxed Provider Abstraction (`CodeExecutionService.js`):** Targets any **Judge0-compatible** online judge API (`JUDGE0_API_URL`, optional `JUDGE0_API_KEY`, `JUDGE0_API_HOST`).
- **Limits enforced per test case:** `cpu_time_limit: 2s`, `wall_time_limit: 5s`, `memory_limit: 128 MB`, HTTP timeout `12s`.
- **Honest unconfigured state:** When `JUDGE0_API_URL` is unset, `/api/coding/run` and `/api/coding/submit` return HTTP `503` with `configured: false` and a clear setup message. Execution results are **never fabricated**.
- **Hidden test protection:** `hiddenTestCases` are strictly projected out of all student `GET` responses and omitted from `submit` test details.

---

## 2. Database Models Created
- **`backend/src/models/Problem.js`** — Original DSA problem schema with unique `slug`, `difficulty`, `topics[]`, `sampleTestCases[]`, `hiddenTestCases[]`, `starterCode`, `supportedLanguages`, `companyTags[]` (empty until verified).
- **`backend/src/models/Submission.js`** — Stores owner-scoped `submit` attempts, language, status, passed/total counts, time, memory, and error output.
- **`backend/src/models/UserProblemProgress.js`** — Tracks `{ userId, problemId }` unique progress (`attempted`/`solved`, attempts, `bestTimeMs`, `solvedAt`).
- **`backend/src/data/seedProblems.js`** — 12 original, independently written placement DSA starter problems (Python, C++, Java starter templates) with idempotent `ensureSeedProblems()`.

---

## 3. Backend Endpoints (`/api/coding`)
| Method | Endpoint | Auth | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/coding/dashboard` | Bearer | Real DB stats: totals, solved/attempted, difficulty & topic progress, recommended topics, `providerConfigured` |
| `GET` | `/api/coding/problems` | Bearer | Paginated/filterable (`topic`, `difficulty`, `status`, `company`, `search`); never exposes `hiddenTestCases` |
| `GET` | `/api/coding/problems/:slug` | Bearer | Full problem detail (no `hiddenTestCases`), user progress, recent submissions |
| `POST` | `/api/coding/run` | Bearer + Rate Limit | Runs against sample tests via Judge0 (`503` if unconfigured) |
| `POST` | `/api/coding/submit` | Bearer + Rate Limit | Runs against hidden tests, saves `Submission`, updates `UserProblemProgress` |
| `GET` | `/api/coding/submissions` | Bearer | Owner-scoped submission history with `problemSlug`/`status` filters |
| `GET` | `/api/coding/submissions/:id` | Bearer | Owner-scoped submission code review (`403`/`404`/`400`) |

---

## 4. Environment Variables Required (Optional for Live Execution)
Add to `backend/.env` to enable live sandboxed code execution:
```env
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_rapidapi_key_here
JUDGE0_API_HOST=judge0-ce.p.rapidapi.com
```
*(No keys committed or exposed to the frontend.)*

---

## 5. Frontend Pages & Components
- **`frontend/src/components/coding/CodeEditor.jsx`** — Lightweight monospace editor with synced line numbers, Tab indent, theme tokens (zero heavy deps).
- **`frontend/src/pages/CodingArenaPage.jsx`** (`/coding`) — KPI cards, Easy/Medium/Hard progress bars, recommended topics, filters, search, problem table, and honest provider status banner.
- **`frontend/src/pages/CodingWorkspacePage.jsx`** (`/coding/:slug`) — Split description/hints/submissions panel + editor with language switcher (`python`/`cpp`/`java`), `localStorage` draft persistence, reset confirmation, Run/Submit actions, and execution result panel.
- **`frontend/src/pages/CodingSubmissionsPage.jsx`** (`/coding/submissions`) — Filterable submission history with status badges and code review modal.
- Updated `App.jsx` and `AppShell.jsx` to activate `/coding` (removing the `Soon` badge).

---

## 6. Known Limitations
- Live Judge0 execution requires configuring `JUDGE0_API_URL` (and RapidAPI key if using hosted Judge0 CE) in `backend/.env`.
- Initial library includes 12 original curated problems; additional problems can be inserted cleanly via `Problem` without schema changes.
- `companyTags` are intentionally empty until backed by verified source evidence.

