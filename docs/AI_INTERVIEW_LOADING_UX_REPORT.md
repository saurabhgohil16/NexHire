# NexHire — AI Interview Loading UX Report

## Component Created
- [`frontend/src/components/interview/AIThinkingStatus.jsx`](../frontend/src/components/interview/AIThinkingStatus.jsx)

## Behavior & Accuracy Guarantees
- Maps **actual request phase** (never fake percentages or hidden reasoning):
  - `question` (initial session start): rotates question-preparation labels.
  - `followup` (answering mid-interview): rotates follow-up review labels.
  - `evaluation` (final answer evaluation / completing state): rotates response evaluation labels.
- Smooth `AnimatePresence` fade/slide transitions every `2.8s` with subtle animated dots.
- Displays a calm waiting message after `8s` if an AI provider is slow.
- Respects `prefers-reduced-motion` (`useReducedMotion()`).
- Uses `role="status"` and `aria-live="polite"` for accessibility.
- Matches NexHire light and dark neumorphic themes (`neu-raised`, `text-primary`, `text-muted`).

## Error & Retry Handling
- Added `lastFailedAnswer` tracking in [`useInterview.js`](../frontend/src/hooks/useInterview.js).
- [`InterviewPage.jsx`](../frontend/src/pages/InterviewPage.jsx) now renders safe **Retry** buttons for both initial session start failures and mid-interview answer failures while guarding against duplicate submissions (`submittingRef` + `disabled={isAnswerLoading}`).
