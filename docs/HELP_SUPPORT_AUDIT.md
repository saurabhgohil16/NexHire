# Help & Support Center — Architecture Audit

## Findings Before Implementation
- **`/support` route:** Previously rendered `ComingSoonPage` placeholder with `soon: true` in `AppShell.jsx`.
- **Auth & RBAC:** `backend/src/middleware/authMiddleware.js` provides `protect` (JWT + active user check) and `requireAdmin` (`req.user.role === 'admin'`).
- **Admin Dashboard:** `AdminDashboardPage.jsx` uses tab-based panels (`overview`, `users`, `content`, `monitoring`, `audit`, `settings`), ideal for adding an isolated `support` tab.
- **File Uploads:** `multer@^2.5.0` already installed in `backend/package.json`.
- **Payments & Subscriptions:** Searched all backend source files — **0** matches. Excluded from Help Categories so only real NexHire features are documented.
- **Email Provider:** No SMTP/email provider configured. Notifications are implemented strictly **in-app** via `SupportNotification`.
