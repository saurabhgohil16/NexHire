# NexHire Project Context & Architecture Documentation

## 1. Project Overview
**NexHire** is an AI-powered technical mock interview platform tailored for software engineering candidates preparing for technical rounds at top tech and IT service companies. 

The system conducts adaptive multi-turn interviews, tracks performance metrics, prevents repeated questions, and generates structured JSON evaluations upon completion.

---

## 2. Tech Stack & Architecture

### Backend Stack
- **Runtime**: Node.js (Express.js)
- **Database**: MongoDB (Mongoose ORM)
  - **Database Persistence**: Automatic fallback to local persistent disk database (`backend/.db`) using `mongodb-memory-server` with `wiredTiger` storage engine when external MongoDB Atlas URI is unconfigured.
- **Authentication**: JWT (JSON Web Tokens) with password hashing via `bcryptjs`.
- **Encryption**: AES-256-GCM cipher (`EncryptionService.js`) with `v2:` random 12-byte IV per record and backward-compatible legacy decryption.
- **Security Middleware**: `helmet`, origin-allowlist CORS (`FRONTEND_URL`), `express-rate-limit`, `express-validator`, centralized `errorHandler`.
- **AI Integrations**:
  - **Google Gemini SDK**: `@google/generative-ai` with model `gemini-3.6-flash` (supports modern Google AI Studio keys starting with `AQ...` as well as legacy `AIza...` keys).
  - **OpenAI SDK**: `openai` with model `gpt-4o-mini`.

### Frontend Stack
- **Framework**: React 19 (Vite 6)
- **Styling**: Tailwind CSS v3, Lucide Icons, `motion` (SlitRiseText / SlitRiseCard)
- **State & Routing**: React Context API (`AuthContext`, `ToastProvider`), React Router DOM v7
- **HTTP Client**: Axios with JWT request interceptor & centralized 401 response handler (`axiosInstance.js`)

---

## 3. Environment Configuration

### Backend Environment Variables (`backend/.env`)

```env
# Server Port & Mode
PORT=5000
NODE_ENV=development

# Database Connection (Leave default placeholder for persistent local .db storage)
MONGO_URI=mongodb+srv://<db_username>:<db_password>@cluster0.fs46mzc.mongodb.net/?appName=Cluster0

# Authentication & Encryption Secrets (replace with strong random secrets in production)
JWT_SECRET=<your_jwt_secret>
ENCRYPTION_KEY=<your_encryption_key>
ENCRYPTION_IV=<legacy_iv_only_for_migrating_v1_records>

# System AI API Keys (Set locally in backend/.env only — never commit real keys)
SYSTEM_GEMINI_KEY=<your_gemini_api_key>
SYSTEM_OPENAI_KEY=<your_openai_api_key>

# Optional CORS allowlist (comma-separated)
FRONTEND_URL=http://localhost:5173
```

---

## 4. Key Subsystems & Features

### A. Hybrid Multi-Provider AI Architecture (`AIService.js`)
1. **Dynamic Model Routing**: Supports both `'gemini'` (`gemini-3.6-flash`) and `'openai'` (`gpt-4o-mini`).
2. **System Key Resolution**: Automatically checks `SYSTEM_GEMINI_KEY` or `SYSTEM_OPENAI_KEY` from `backend/.env`.
3. **Automatic Failover**: If Gemini returns high demand/service errors or missing models, `AIService` automatically fails over to OpenAI `gpt-4o-mini` to prevent session interruptions.
4. **Deep Diagnostics**: Detailed `console.error` logs print key lengths, stack traces, and provider error codes for easy debugging.

### B. Persistent Auth & Browser Auto-fill (`AuthContext.jsx` & Forms)
1. **Token & User Storage**: Stores JWT `token` and `user` state in `localStorage`.
2. **Session Verification**: Calls `GET /api/auth/me` on app launch to verify session validity with the backend.
3. **Browser Auto-fill**: Form inputs use `autoComplete="username"`, `autoComplete="current-password"`, and `autoComplete="new-password"` enabling native browser password saving in Chrome, Edge, Safari, and Firefox.

### C. Persistent Local Database (`db.js`)
1. **Zero-Setup Local DB**: If `MONGO_URI` contains placeholders `<db_username>`, `db.js` initializes a local MongoDB instance saving data to `backend/.db`.
2. **Data Retention**: Registered user profiles, passwords, question logs, and interview history survive server restarts permanently.

---

## 5. API Endpoints Reference

### Authentication (`/api/auth`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Create a new user account |
| `POST` | `/api/auth/login` | Authenticate user & return JWT token |
| `GET` | `/api/auth/me` | Fetch authenticated user profile |
### User Profile & Settings (`/api/user`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/user/apikey` | Save encrypted Gemini API key (`v2:` AES-256-GCM) |
| `POST` | `/api/user/onboarding` | Complete onboarding (target companies, prep level, semester, resume) |

### Interview Session (`/api/session`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/session/start` | Initialize interview & fetch 1st question |
| `POST` | `/api/session/answer` | Submit user response & receive next question or evaluation |
| `POST` | `/api/session/end` | Mark session as completed or abandoned |

---

## 6. How to Run Locally

### Start Backend Server
```bash
cd backend
npm start
```
*Backend runs on `http://localhost:5000`*

### Start Frontend Dev Server
```bash
cd frontend
npm run dev
```
*Frontend runs on `http://localhost:5173`*

---

## 7. Deployment Instructions

### Deploying Backend (e.g. Render / Railway / Heroku)
1. Set Environment Variables in deployment dashboard: `PORT`, `NODE_ENV=production`, `JWT_SECRET`, `ENCRYPTION_KEY`, `ENCRYPTION_IV`, `SYSTEM_GEMINI_KEY`, and `MONGO_URI` (MongoDB Atlas URI).
2. Build Command: `npm install`
3. Start Command: `npm start`

### Deploying Frontend (e.g. Vercel / Netlify)
1. Set `VITE_API_URL` to your production backend URL (e.g., `https://nexhire-backend.onrender.com/api`).
2. Build Command: `npm run build`
3. Output Directory: `dist`
