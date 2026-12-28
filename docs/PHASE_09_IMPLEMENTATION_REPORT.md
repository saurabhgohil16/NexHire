# Phase 09 — Implementation Report: Company Preparation Hub

> **Date:** 2026-12-25  
> **Status:** Complete (Zero rebuilds of Interview Studio, Coding Arena, Aptitude, Knowledge Hub, or Resume Analyzer; no Phase 10 started)

---

## 1. RBAC, Models & Seeded Dataset
- Added optional `role` (`'student'` | `'admin'`, default `'student'`) to `User.js` and `requireAdmin` middleware in `authMiddleware.js`.
- **`backend/src/models/Company.js`** — Profile, category, difficulty, roles, skills, general interview rounds, prep tracks, roadmap steps, FAQs, `dataNotice`, and `isPublished`.
- **`backend/src/models/CompanyQuestion.js`** — Company-oriented practice questions with `category`, `difficulty`, `prompt`, `explanation`, and `sourceLabel` (`General Guidance` / `Community Pattern`).
- **`backend/src/models/CompanyUserProgress.js`** — User-scoped saved companies, practiced/bookmarked questions, and completed roadmap steps.
- **`backend/src/data/seedCompanies.js`** — **15 companies** (`TCS`, `Infosys`, `Wipro`, `Accenture`, `Capgemini`, `Cognizant`, `IBM`, `Deloitte`, `Amazon`, `Microsoft`, `Google`, `Oracle`, `Zoho`, `Tech Mahindra`, `LTIMindtree`) and **45 original practice questions**, seeded idempotently with clear **General Guidance** notices (no fabricated official criteria).

---

## 2. Backend Endpoints (`/api/companies`)
- **Student:** `GET /dashboard`, `GET /` (search/category/difficulty/saved/pagination), `GET /:slug`, `PATCH /:slug/save`, `PATCH /:slug/roadmap/:step`, `PATCH /:slug/questions/:questionId/:action` (`practice` | `bookmark`).
- **Admin (`requireAdmin`):** `GET /admin/all`, `POST /`, `PUT /:id` (edit & publish/unpublish), `POST /:slug/questions`, `DELETE /:slug/questions/:questionId`.

---

## 3. Frontend Pages Added
- **`frontend/src/pages/CompanyHubPage.jsx`** (`/companies`) — KPI cards, searchable directory, category/difficulty/Saved filters, company monogram cards with roadmap progress bars, bookmark toggles, and Admin button (admin-only).
- **`frontend/src/pages/CompanyDetailPage.jsx`** (`/companies/:slug`) — Explicit **General Guidance** banner, Save Company toggle, and 4 tabs: Overview & Process, Question Bank (filterable, expandable explanations, Bookmark & Mark Done), interactive Preparation Roadmap, and Mock Preparation (reuses existing AI Interview Studio, Aptitude, and Coding Arena directly).
- **`frontend/src/pages/AdminCompaniesPage.jsx`** (`/companies/admin`) — Admin-only CRUD for creating companies, publishing/unpublishing, and adding questions.
- Activated `/companies`, `/companies/:slug`, and `/companies/admin` in `App.jsx` and removed the `Soon` badge in `AppShell.jsx`.

---

## 4. Verification Status
- **Isolated Backend Suite (`scratch/phase09_tests.js`):** **ALL PASSED** (zero writes to `backend/.db`)
  - Idempotent seeding of 15 companies & 45 original questions
  - Directory search & category filtering
  - Save company, roadmap progress, question flags, & user isolation
  - Admin RBAC enforcement (`403` student block, create/unpublish, unpublished hidden from students)
- **ESLint (`npm run lint`):** **PASS** (0 errors, 0 warnings)
- **Production Build (`npm run build`):** Verified cleanly (results in final reply).
