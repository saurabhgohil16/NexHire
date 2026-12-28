# Help & Support Center — API Documentation

All endpoints require `Authorization: Bearer <JWT>`. Admin endpoints additionally require `role === "admin"`.

## Student Endpoints (`/api/support`)
- `GET /categories` — Active help categories with published article counts.
- `GET /articles?category=&type=&popular=&q=&sort=&limit=` — Search/filter published articles.
- `GET /articles/:slug` — Article detail (increments `views`), related articles, and current user's feedback.
- `POST /articles/:id/feedback` — Body: `{ helpful: boolean }`. Upserts/toggles user feedback and updates counts.
- `GET /notifications` — Current user's in-app support notifications + `emailConfigured: false`.
- `PATCH /notifications/read` — Marks user's unread notifications as read.
- `GET /tickets?status=&page=&limit=` — Current student's tickets only.
- `POST /tickets` — `multipart/form-data` (`subject`, `description`, `categorySlug`, `priority`, optional `attachments[]` up to 3 files × 5 MB).
- `GET /tickets/:id` — Ticket detail + message thread (owner or admin only).
- `POST /tickets/:id/messages` — Reply to ticket (`multipart/form-data`, owner only, rejected if `closed`).
- `PATCH /tickets/:id/close` — Close ticket (owner only).
- `GET /tickets/:id/attachments/:storedName` — Authenticated file download (owner or admin only).

## Admin Endpoints (`/api/admin/support`)
- `GET /overview` — Real DB aggregation of ticket counts by status, unresolved count, KB stats, and feedback totals.
- `GET /tickets?status=&priority=&category=&q=&page=&limit=` — Paginated ticket search across all students.
- `PATCH /tickets/:id` — Update `status` and/or `priority`; creates in-app notification on status change.
- `POST /tickets/:id/messages` — Send admin reply; creates in-app notification.
- `GET /articles` — List all articles (including drafts).
- `POST /articles` — Create a help article.
- `PATCH /articles/:id` — Update a help article.
- `DELETE /articles/:id` — Delete a help article.
