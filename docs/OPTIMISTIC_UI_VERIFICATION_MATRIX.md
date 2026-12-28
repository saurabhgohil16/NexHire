# NexHire — Optimistic UI Verification Matrix

| Scenario | Mechanism / Guard | Automated Verification | Status |
|---|---|---|---|
| 1. Successful API request | `execute()` sets `pending` → confirms with server payload → `confirmed` → auto-resets to `idle` | Covered by unit contract & component integration | Verified (code + build) |
| 2. Failed 500 server request | `classifyMutationError` marks `retryable: true`; `onRollback(snapshot)` reverts state; toast shows **Retry** | `optimistic_ui_tests.mjs` PASS | Verified (unit) |
| 3. Network disconnect | Detected via `!err.response && (err.request \|\| Network Error)`; reverts state + offers **Retry** | `optimistic_ui_tests.mjs` PASS | Verified (unit) |
| 4. Request timeout (`ECONNABORTED`) | Classified as `timeout`, `retryable: true`; reverts state + offers **Retry** | `optimistic_ui_tests.mjs` PASS | Verified (unit) |
| 5. Unauthorized (`401`) | `axiosInstance` triggers global logout; classifier marks `retryable: false` | `optimistic_ui_tests.mjs` PASS | Verified (unit) |
| 6. Forbidden (`403`) / Conflict (`409`) | Reverts state, displays server error message, `retryable: false` | `optimistic_ui_tests.mjs` PASS | Verified (unit) |
| 7. Rapid repeated interactions | `createVersionTracker()` increments version per key; older responses are ignored (`{ stale: true }`) | `optimistic_ui_tests.mjs` PASS | Verified (unit) |
| 8. Concurrent updates across entities | Version keys are scoped per entity (e.g. `app-status:${id}`, `company-q:${slug}:${qId}:${action}`) | `optimistic_ui_tests.mjs` PASS | Verified (unit) |
| 9. Duplicate destructive writes | `dedupe: true` blocks overlapping deletes and admin status/role/publish requests | Code-verified in `useOptimisticMutation.js` | Verified (code) |
| 10. Navigation during pending request | `mountedRef` guards all post-await `setState` calls while allowing server persistence to finish | Code-verified in `useOptimisticMutation.js` | Verified (code) |
| 11. Refresh & DB persistence | Every mutation hits its real backend endpoint and reconciles confirmed response payload | Existing backend E2E suites unchanged | Requires live browser pass for end-to-end UI check |

## Known Limitations
- **Full Browser Interactive Verification:** Automated checks here verified the unit test suite, ESLint, and Vite production build; live multi-tab network throttling and drag-and-drop visual checks should be performed manually in Chrome DevTools.
- **No Offline Queue:** Offline edits are intentionally rolled back immediately instead of queued locally, preserving strict backend source-of-truth guarantees.
- **Dashboard & Coding Arena Bookmarks:** Current backend routes (`progressRoutes.js`, `codingRoutes.js`) do not expose task-completion, preference, or coding-bookmark mutation endpoints, so no fake client-only toggles were added.
