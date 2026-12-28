# Phase 11 — Student Progress Analytics & AI Recommendations Audit

**Date:** 2026-12-25  
**Scope:** Inspection of existing NexHire backend models, APIs, AI service, and frontend analytics UI prior to implementing Phase 11.

## 1. Existing Analytics Surface

- **Route:** `/api/progress` (`backend/src/controllers/progressController.js`)
  - `GET /api/progress/dashboard` — aggregates `TopicsProgress` and completed `Session` documents (streak, average score, recent interview activities, weak topics with `averageScore < 5`).
  - `GET /api/progress/weakareas` — returns `{ weakTopics }` from `TopicsProgress`.
- **Frontend:** `frontend/src/pages/ProgressPage.jsx` mounted at `/progress` inside `AppShell.jsx` (labeled **Analytics** in sidebar). Currently displays only Interview Studio metrics (`TopicsProgress` bar chart + subject cards).
- **Compatibility Decision:** Preserve `/api/progress/dashboard` and `/api/progress/weakareas` unchanged so `DashboardPage.jsx` and any existing callers keep working. Mount new Phase 11 endpoints under `/api/analytics`.

## 2. Inspected Data Models & Exact Fields

| Module | Model | Key Fields Used for Analytics |
| --- | --- | --- |
| AI Interview Studio | `Session` | `userId`, `topic`, `subject`, `role`, `interviewType`, `difficulty`, `overallScore`, `status`, `createdAt`, `completedAt` |
| AI Interview Studio | `TopicsProgress` | `userId`, `subject`, `topic`, `totalSessionsCompleted`, `averageScore`, `lastPracticed`, `confidenceLevel`, `scoreHistory[]` |
| Coding Arena | `Problem` | `slug`, `title`, `difficulty`, `topics[]`, `isPublished` |
| Coding Arena | `Submission` | `userId`, `problemSlug`, `language`, `mode`, `status`, `passedCount`, `totalCount`, `submittedAt` |
| Coding Arena | `UserProblemProgress` | `userId`, `problemId`, `problemSlug`, `status` (`attempted`/`solved`), `attempts`, `lastSubmittedAt`, `solvedAt` |
| Aptitude Prep | `AptitudeAttempt` | `userId`, `mode`, `title`, `category`, `topic`, `status`, `score`, `totalQuestions`, `correctCount`, `accuracyPercent`, `timeTakenSeconds`, `categoryBreakdown[]`, `weakTopics[]`, `startedAt`, `submittedAt` |
| Technical Knowledge Hub | `KnowledgeTopic` | `slug`, `category`, `subject`, `title`, `level`, `isPublished` |
| Technical Knowledge Hub | `LearningProgress` | `userId`, `topicId`, `topicSlug`, `status` (`in_progress`/`completed`), `bookmarked`, `bestQuizScore`, `quizAttempts`, `lastViewedAt`, `completedAt` |
| AI Resume Analyzer | `ResumeAnalysis` | `userId`, `fileName`, `targetRole`, `scores.{overall,atsCompatibility,skillsRelevance,projectPresentation,experienceAchievements,contentClarity}`, `matchingSkills[]`, `missingSkills[]`, `checklist[]`, `createdAt` |
| Company Prep Hub | `Company` | `slug`, `name`, `category`, `isPublished`, `roadmap[]` |
| Company Prep Hub | `CompanyUserProgress` | `userId`, `companyId`, `companySlug`, `saved`, `practicedQuestionIds[]`, `bookmarkedQuestionIds[]`, `completedRoadmapSteps[]`, `updatedAt` |
| Placement Tracker | `PlacementApplication` | `userId`, `companyName`, `role`, `status` (10 statuses), `deadline`, `appliedDate`, `createdAt`, `updatedAt` |
| Placement Tracker | `InterviewRound` | `userId`, `applicationId`, `roundType`, `roundNumber`, `scheduledAt`, `outcome`, `mode` |
| Placement Tracker | `Reminder` | `userId`, `applicationId`, `title`, `type`, `dueAt`, `completed` |

## 3. Reusable AI Service

- `backend/src/services/AIService.js` exports `generateWithSystemPrompt(user, systemPrompt, userContent, requestedProvider)`.
- Already handles BYOK decryption (`EncryptionService.decrypt`), preferred provider ordering, Gemini/OpenAI fallback, and throws `statusCode: 503` when no provider key is available or all providers fail.
- Phase 11 will reuse this function with XML-like fenced context, strict JSON schema validation, and a clear deterministic fallback based strictly on real aggregated analytics when AI is unavailable.

## 4. Phase 11 Gaps & Plan

1. **Unified Aggregation:** Create `backend/src/services/AnalyticsService.js` to query all 7 modules in parallel with strict `userId` scoping, zero mock values, and honest `insufficientData` handling.
2. **Transparent Readiness Score:** Weighted 0–100 score across Interview (25%), Coding (20%), Aptitude (20%), Knowledge Hub (15%), Resume (10%), and Company Prep & Tracker (10%), normalized over active modules if only some modules have activity or displayed with explicit category contributions and disclaimer.
3. **Weekly Preparation Plan:** Add `backend/src/models/WeeklyPlan.js` storing user-scoped weekly plans and completable tasks generated from real weak topics, upcoming interview rounds, deadlines, and module gaps.
4. **Endpoints:** Mount `GET /api/analytics/overview`, `GET /api/analytics/recommendations`, `GET /api/analytics/weekly-plan`, `POST /api/analytics/weekly-plan/generate`, and `PATCH /api/analytics/weekly-plan/tasks/:taskIndex` in `backend/server.js`.
5. **Frontend Upgrade:** Upgrade `frontend/src/pages/ProgressPage.jsx` with tabs for Overview & Readiness, Module Analytics, AI Recommendations, and Weekly Planner, preserving the existing design system (`ProgressRing`, `StatCard`, `Card`, `Tabs`, `SlitRiseText`, `SlitRiseCard`, Chart.js, light/dark themes).
