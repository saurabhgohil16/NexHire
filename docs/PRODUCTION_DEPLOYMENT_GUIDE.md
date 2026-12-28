# NexHire Production Deployment Guide

> **Note:** This guide prepares NexHire for production deployment. Do not treat NexHire as live until deployed, configured with production secrets, and verified against your target environment.

## 1. Architecture Overview

- **Frontend:** React 19 + Vite SPA (`frontend/`) — outputs static files to `frontend/dist/`.
- **Backend:** Node.js + Express 5 API (`backend/server.js`) — stateless REST API backed by MongoDB.
- **Database:** MongoDB Atlas (or self-hosted MongoDB replica set). Do **not** use the local `mongodb-memory-server` fallback in production.

## 2. Environment Configuration

Copy the placeholder templates and populate real secrets only inside your host's secret manager (never commit `.env` files):

- Backend template: `backend/.env.example`
  - `NODE_ENV=production`
  - `PORT=5000` (or platform-assigned port)
  - `MONGO_URI` — TLS-enabled MongoDB connection string
  - `FRONTEND_URL` — exact comma-separated allowlist of deployed frontend origins
  - `JWT_SECRET` — minimum 48 random bytes (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
  - `ENCRYPTION_KEY` — 32-byte (64-char) hex key for AES-256-GCM BYOK encryption
  - Optional: `SYSTEM_GEMINI_KEY`, `SYSTEM_OPENAI_KEY`, `JUDGE0_API_URL`, `JUDGE0_RAPIDAPI_KEY`
- Frontend template: `frontend/.env.example`
  - `VITE_API_URL=https://<api-domain>/api`

## 3. Build & Run Commands

### Backend
```bash
cd backend
npm ci --omit=dev
NODE_ENV=production node server.js
```

### Frontend
```bash
cd frontend
npm ci
npm run lint
npm run build
# Deploy frontend/dist/ to Vercel, Netlify, Cloudflare Pages, or Nginx
```

## 4. SPA Routing & Reverse Proxy

Configure your static host/Nginx so unknown paths fall back to `index.html` (required for React Router deep links like `/admin`, `/progress`, `/coding/:slug`).

## 5. Health Check Verification

Point your uptime monitor or platform readiness probe at:
- `GET https://<api-domain>/api/health`
  - Returns `200 OK` with `{ status: "ok", database: "connected", ... }` when healthy.
  - Returns `503 Service Unavailable` with `{ status: "degraded", database: "disconnected", ... }` if MongoDB is unreachable.
  - Never returns secrets, credentials, env values, or stack traces.

## 6. Database Indexes, Seed & Backup Strategy

- Mongoose schemas define indexes for `User`, `Session`, `TopicsProgress`, `Submission`, `UserProblemProgress`, `AptitudeAttempt`, `LearningProgress`, `ResumeAnalysis`, `CompanyUserProgress`, `PlacementApplication`, `InterviewRound`, `Reminder`, `WeeklyPlan`, `AuditLog`, and `PlatformSettings`.
- All seed scripts (`backend/src/seeds/` or auto-seeders) are idempotent and preserve existing user records.
- Enable automated daily MongoDB snapshots (Atlas Cloud Backup or scheduled `mongodump` to encrypted object storage) and test restore quarterly.

## 7. Promoting the First Administrator

By design, public registration always assigns `role: "student"`. To bootstrap the initial administrator, run a controlled one-time update directly in MongoDB (never via a public endpoint):

```javascript
db.users.updateOne(
  { email: "admin@yourdomain.com" },
  { $set: { role: "admin", isActive: true } }
);
```

Subsequent role changes can be managed securely from `/admin` → **Users**, with every change recorded in `AuditLog`.

## 8. Logging & Monitoring

- Route stdout/stderr from Node.js to your platform log aggregator (Render, Railway, Cloud Run, Datadog, etc.).
- Monitor `GET /api/health` uptime, HTTP `4xx`/`5xx` spikes, and MongoDB connection alerts.
- Review `/admin` → **Audit Logs** regularly for `ADMIN_LOGIN`, `USER_ROLE_CHANGED`, `USER_DEACTIVATED`, `CONTENT_UNPUBLISHED`, and `SETTINGS_UPDATED`.
