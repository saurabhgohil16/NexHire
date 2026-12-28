# NexHire — API Reference (Current & Planned)

> **Base URL (local):** `http://localhost:5000`  
> **Auth Header:** `Authorization: Bearer <jwt_token>`  
> **Note:** This document reflects the **actual** routes implemented in `backend/src/routes/`.

---

## 1. Existing Endpoints (Verified)

### Health Check
| Method | Endpoint | Auth | Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | `200` plain text: `NexHire API is running...` |

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Request Body | Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | `{ name, email, password }` | `201 { token, user: { id, name, email } }` |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | `200 { token, user: { id, name, email } }` |
| `GET` | `/api/auth/me` | Bearer | — | `200` User document (**Issue:** currently includes `geminiApiKeyEncrypted` & `openaiApiKeyEncrypted`) |

> **Doc Drift Note:** `PROJECT_CONTEXT.md` previously referenced `PUT /api/auth/settings`. That route does **not** exist in the backend.

### User Profile & Settings (`/api/user`)
| Method | Endpoint | Auth | Request Body | Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/user/apikey` | Bearer | `{ geminiApiKey }` | `200 { success: true, message: "API Key saved securely" }` |
| `POST` | `/api/user/onboarding` | Bearer | `{ targetCompanies, preparationLevel, currentSemester, resumeText }` | `200` Updated User document (**Issue:** excludes `geminiApiKeyEncrypted` but forgets `openaiApiKeyEncrypted`) |

### Interview Sessions (`/api/session`)
| Method | Endpoint | Auth | Request Body | Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/session/start` | Bearer | `{ topic, subject, provider? }` | `201 { sessionId, question }` |
| `POST` | `/api/session/answer` | Bearer | `{ sessionId, questionText, userAnswer }` | `200 { type: "question", content }` **or** `{ type: "evaluation", data }` |
| `POST` | `/api/session/end` | Bearer | `{ sessionId, abandoned?, evaluation? }` | `200 { success: true, message }` |

> **Phase 02 Resolved:**
> - `answer` and `end` now enforce session ownership (`403` for cross-user, `404` for missing, `400` for invalid ObjectId).
> - `answer` and `end` now compute a genuine running average in `TopicsProgress` and are idempotent on duplicate completion calls.
> - `error.stack` is no longer returned in API responses.

### Progress & Analytics (`/api/progress`)
| Method | Endpoint | Auth | Request Body | Actual Response | Frontend Expectation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/progress/dashboard` | Bearer | — | `200 { topicsProgress, totalSessions, completedInterviews, averageScore, streak, weakTopics, recentActivities }` | Matches `DashboardPage` & `ProgressPage` (100% DB-derived) |
| `GET` | `/api/progress/weakareas` | Bearer | — | `200 { weakTopics: [...] }` | Matches `ProgressPage` |

---

## 2. Planned Endpoints (Future Phases — Not Yet Implemented)

| Module | Prefix | Planned Core Routes |
| :--- | :--- | :--- |
| User Settings | `/api/user` | `PUT /settings` (provider preference, OpenAI/Gemini key status without exposing keys) |
| Interview History | `/api/session` | `GET /history`, `GET /:id` (owner-scoped session review) |
| Coding Arena | `/api/coding` | `GET /problems`, `GET /problems/:id`, `POST /submit`, `GET /submissions` |
| Aptitude Prep | `/api/aptitude` | `GET /assessments`, `GET /assessments/:id`, `POST /submit`, `GET /results` |
| Knowledge Hub | `/api/learn` | `GET /topics`, `GET /articles/:slug`, `POST /progress` |
| AI Resume Analyzer | `/api/resume` | `POST /analyze`, `GET /`, `GET /:id`, `DELETE /:id` |
| Company Hub | `/api/companies` | `GET /`, `GET /:slug`, `GET /:slug/questions` |
| Placement Tracker | `/api/applications` | `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id` |
| Unified Analytics | `/api/progress` | `GET /overview`, `GET /activity` (real streak & heatmap) |
| Admin Dashboard | `/api/admin` | `GET /stats`, `GET /users`, CRUD for `/questions`, `/assessments`, `/companies` (protected by `requireRole('admin')`) |
