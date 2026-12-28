# Help & Support Center — Implementation Report

## Backend Modules Added
- **Models:** `HelpCategory`, `HelpArticle`, `ArticleFeedback`, `SupportTicket`, `TicketMessage`, `SupportNotification`
- **Upload Middleware:** `backend/src/middleware/supportUpload.js` (allowlisted MIME types `image/png`, `image/jpeg`, `image/webp`, `application/pdf`, `text/plain`; max 5 MB / 3 files; random filenames stored in `backend/uploads/support/` outside public web root)
- **Seeder:** `backend/src/data/seedSupport.js` (11 real NexHire categories + 14 concise, accurate articles covering guides, FAQs, and troubleshooting; Payments & Subscriptions excluded)
- **Controllers & Routes:**
  - `supportController.js` + `supportRoutes.js` mounted at `/api/support`
  - `adminSupportController.js` + `adminSupportRoutes.js` mounted at `/api/admin/support` (protected by `protect` + `requireAdmin`)

## Frontend Modules Added
- `SupportCenterPage.jsx` (`/support`): live debounced search, category browsing, popular guides, FAQs, in-app notifications banner, and ticket creation form with file attachments.
- `SupportArticlePage.jsx` (`/support/articles/:slug`): breadcrumbs, view tracking, XSS-safe Markdown reader, optimistic Helpful/Not Helpful feedback, and related articles.
- `SupportTicketsPage.jsx` (`/support/tickets`): student ticket list with status filter.
- `SupportTicketDetailPage.jsx` (`/support/tickets/:id`): full conversation thread, authenticated attachment downloads, reply composer, and close ticket action.
- `AdminSupportPanel.jsx`: integrated into `AdminDashboardPage.jsx` as the **Support** tab for ticket overview, search/filtering, status/priority updates, admin replies, and KB article management.

## Notification Honesty Note
- **In-app notifications** are created on ticket creation, admin replies, status changes, and ticket resolution.
- **External email delivery is NOT configured** in this environment; both API responses and UI explicitly disclose this.
