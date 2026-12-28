# NexHire — Database Design & Evolution Plan

> **Database:** MongoDB via Mongoose `^9.4.1`  
> **Note:** Preserve all existing collections and documents. All new fields on existing models must be optional or have safe defaults.

---

## 1. Existing Models (Verified in `backend/src/models/`)

| Model | Collection | Key Fields | Indexes | Status |
| :--- | :--- | :--- | :--- | :--- |
| `User` | `users` | `name`, `email` (unique, lowercase), `passwordHash`, `geminiApiKeyEncrypted`, `openaiApiKeyEncrypted`, `preferredAIProvider` (`gemini` \| `openai`), `onboardingComplete`, `targetCompanies[]`, `preparationLevel`, `currentSemester`, `resumeText`, `createdAt` | `email` (unique) | Preserve; add optional `role` (`'student'` \| `'admin'`, default `'student'`) & `isActive` |
| `Session` | `sessions` | `userId` (ref `User`), `topic`, `subject` (`DSA`/`OS`/`DBMS`/`CN`/`OOP`/`HR`), `questionsAsked[]` (`questionText`, `userAnswer`, `score`, `aiFeedback`, `timestamp`), `overallScore`, `improvementAreas[]`, `status` (`in-progress`/`completed`/`abandoned`), `createdAt` | `userId` | Preserve; consider `completedAt`, `durationSeconds`, `sessionType`, `providerUsed` |
| `QuestionsLog` | `questionslogs` | `userId` (ref `User`), `topic`, `questionText`, `askedAt` | `{ userId: 1, topic: 1 }` | Preserve (prevents repeated interview questions) |
| `TopicsProgress` | `topicsprogresses` | `userId` (ref `User`), `subject`, `topic`, `totalSessionsCompleted`, `averageScore`, `lastPracticed`, `confidenceLevel` (`not-started`/`beginner`/`intermediate`/`strong`), `scoreHistory[]` (`date`, `score`) | `{ userId: 1, topic: 1 }` (unique) | Preserve; fix running `averageScore` calculation |

> **Compatibility Warning:** Local fallback URI in `backend/src/config/db.js` connects to `/prepai`, while persistent `mongodb-memory-server` stores WiredTiger files directly inside `backend/.db`. Do not change db paths without a backup/migration script.

---

## 2. Planned Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Session : "completes"
    User ||--o{ QuestionsLog : "tracks asked"
    User ||--o{ TopicsProgress : "aggregates"
    User ||--o{ Submission : "submits"
    User ||--o{ Resume : "uploads"
    User ||--o{ Application : "manages"
    User ||--o{ LearningProgress : "studies"
    User ||--o{ UserActivity : "logs"

    Company ||--o{ Question : "tags"
    Company ||--o{ Application : "target of"
    Question ||--o{ Submission : "evaluated by"
    Assessment ||--o{ Submission : "contains"
    Assessment }o--o{ Question : "includes"
```

---

## 3. Planned Future Models (Do Not Create Until Needed)

### 3.1 `Question`
- **Purpose:** Unified bank for Coding Arena, Aptitude, and Technical Knowledge practice.
- **Fields:** `type` (`'coding' | 'aptitude' | 'mcq' | 'technical'`), `title`, `prompt`, `subject`, `topic`, `difficulty` (`'easy' | 'medium' | 'hard'`), `companyTags[]` (ref `Company` or slug), `options[]` (for MCQ/aptitude), `correctAnswer` (excluded from student responses), `testCases[]` (hidden/public split for coding), `starterCode` (map by language), `explanation`, `isPublished`, `createdBy` (ref `User`).
- **Indexes:** `{ type: 1, subject: 1, difficulty: 1 }`, `{ companyTags: 1 }`.

### 3.2 `Assessment`
- **Purpose:** Timed or untimed aptitude/technical quiz sets and company mock tests.
- **Fields:** `title`, `category` (`'aptitude' | 'technical' | 'company-mock'`), `companyId` (optional ref `Company`), `questionIds[]` (ref `Question`), `durationMinutes`, `passingScore`, `isPublished`, `createdAt`.
- **Indexes:** `{ category: 1, isPublished: 1 }`.

### 3.3 `Submission`
- **Purpose:** User attempts for coding problems and aptitude assessments.
- **Fields:** `userId` (ref `User`), `kind` (`'coding' | 'assessment'`), `questionId` (optional ref `Question`), `assessmentId` (optional ref `Assessment`), `code`, `language`, `answers[]`, `status` (`'pending' | 'accepted' | 'wrong-answer' | 'error' | 'completed'`), `score`, `maxScore`, `runtimeMs`, `submittedAt`.
- **Indexes:** `{ userId: 1, submittedAt: -1 }`, `{ userId: 1, questionId: 1 }`.

### 3.4 `Resume`
- **Purpose:** Versioned resume uploads and AI analysis reports (replaces reliance on single `User.resumeText` field while keeping `User.resumeText` synced for existing interview prompts).
- **Fields:** `userId` (ref `User`), `fileName`, `extractedText`, `targetRole`, `atsScore`, `strengths[]`, `gaps[]`, `keywordMatches[]`, `suggestions[]`, `isPrimary`, `analyzedAt`, `createdAt`.
- **Indexes:** `{ userId: 1, isPrimary: 1 }`.

### 3.5 `Company`
- **Purpose:** Company Preparation Hub profiles (TCS, Infosys, Wipro, Cognizant, Capgemini, HCL, product firms).
- **Fields:** `slug` (unique), `name`, `tier`, `overview`, `hiringProcess[]`, `syllabusTopics[]`, `eligibilityNotes`, `logoUrl`, `isActive`.
- **Indexes:** `{ slug: 1 }` (unique).

### 3.6 `Application`
- **Purpose:** Placement Tracker kanban/table records per student.
- **Fields:** `userId` (ref `User`), `companyId` (optional ref `Company`), `companyName`, `roleTitle`, `status` (`'saved' | 'applied' | 'assessment' | 'interview' | 'offer' | 'rejected'`), `appliedDate`, `nextStepDate`, `jobUrl`, `notes`, `salaryRange`, `updatedAt`.
- **Indexes:** `{ userId: 1, status: 1 }`, `{ userId: 1, nextStepDate: 1 }`.

### 3.7 `LearningProgress`
- **Purpose:** Tracks reading/completion state in Technical Knowledge Hub.
- **Fields:** `userId` (ref `User`), `subject`, `topic`, `articleSlug`, `status` (`'not-started' | 'in-progress' | 'completed'`), `bookmarked`, `lastViewedAt`, `completedAt`.
- **Indexes:** `{ userId: 1, articleSlug: 1 }` (unique).

### 3.8 `UserActivity`
- **Purpose:** Append-only daily activity log powering real streaks, heatmaps, and unified analytics across modules.
- **Fields:** `userId` (ref `User`), `activityDate` (`YYYY-MM-DD`), `module` (`'interview' | 'coding' | 'aptitude' | 'learn' | 'resume' | 'tracker'`), `action`, `refId`, `metadata`, `createdAt`.
- **Indexes:** `{ userId: 1, activityDate: -1 }`, `{ userId: 1, module: 1 }`.
