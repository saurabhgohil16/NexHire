# Phase 05 — Coding Arena Audit

> **Date:** 2026-12-25  
> **Scope:** Pre-implementation audit for integrating a secure DSA Coding Arena into NexHire.

---

## 1. Existing Architecture Reused
- **Backend:** Express 5 (`server.js`), Mongoose 9 (`db.js`), `protect` JWT middleware, `handleValidationErrors` (`express-validator`), `rateLimiter.js`, `errorHandler.js`.
- **Frontend:** React 19 + Vite 6 + Tailwind v3 semantic light/dark design tokens, `AppShell` sidebar/topbar, `primitives.jsx` (`Card`, `StatCard`, `Badge`, `Button`, `SearchBar`, `Tabs`, `ProgressBar`, `PageHeader`), `StateViews.jsx`, `ConfirmDialog.jsx`, `SlitRiseText`, `SlitRiseCard`.
- **Reference Repositories (`Refers/`):**
  - `Complete-DSA-Preparation-main` (MIT): topic taxonomy (`Arrays`, `Strings`, `Hashing`, `Searching`, `Sorting`, `Two Pointers`, `Sliding Window`, `Linked Lists`, `Stacks`, `Queues`, `Recursion`, `Backtracking`, `Binary Search`, `Trees`, `BST`, `Heaps`, `Graphs`, `Greedy`, `Dynamic Programming`, `Bit Manipulation`) and difficulty/tag metadata. Incomplete/empty template rows are **not** imported.
  - `Placement-Preparation-main` (MIT): multi-subject roadmap context. No copyrighted problem statements or third-party PDFs are copied.

---

## 2. Security & Execution Evaluation
- **Constraint:** User-submitted code must **never** be executed inside the Express process or on the host OS (`eval`, `exec`, `spawn`, or shell interpolation are strictly prohibited).
- **Chosen Abstraction:** `backend/src/services/CodeExecutionService.js` implementing a replaceable sandboxed online-judge adapter targeting **Judge0** (`JUDGE0_API_URL`, optional `JUDGE0_API_KEY`, `JUDGE0_API_HOST`).
- **Supported Initial Languages:** Python 3 (Judge0 ID `71`), C++ GCC (ID `54`), Java OpenJDK (ID `62`).
- **Limits Sent to Provider:** `cpu_time_limit: 2s`, `wall_time_limit: 5s`, `memory_limit: 128000 KB` (128 MB), HTTP fetch timeout `12s`.
- **Unconfigured Provider Behavior:** Returns `configured: false` / HTTP `503` with a clear configuration-required message. **Never fabricates passed/executed results.**
- **Hidden Tests:** Stored in `Problem.hiddenTestCases` and strictly projected out (`-hiddenTestCases`) of every student-facing API response.

---

## 3. Editor Choice
- **No Monaco Editor installed:** Rather than adding a heavy ~3–5 MB dependency, Phase 05 builds a lightweight, responsive, theme-aware monospace code editor component (`CodeEditor.jsx`) with synced line numbers, Tab indentation, reset action, and per-problem/per-language `localStorage` draft persistence.

