# NexHire — 20 UI/UX & Motion Principles Audit

Audit of the active NexHire React 19 + Tailwind CSS + Motion + GSAP frontend across all modules.

| # | Principle | Applicable? | Key Findings in Codebase |
| --- | --- | --- | --- |
| 1 | Postel's Law | Yes | Fixed `SearchBar` callback mismatch on 4 pages (`AIEngineeringHubPage`, `PrepHubPage`, `SupportCenterPage`, `AdminSupportPanel`) where `e.target.value` was read instead of string value. Added `aria-invalid` error ring styling to `fieldBase`. |
| 2 | Bigger Hit Areas | Yes | `Button` `sm` (32px), `IconButton` `sm` (32px), `ToastProvider` dismiss `X` (14px), `ConfirmDialog` close `X` (16px), and `SearchBar` clear button lacked comfortable touch targets. |
| 3 | Doherty Threshold | Yes | Debounced searches (`250ms`), optimistic bookmarks/status toggles, and route-level lazy loading + skeletons already present across major modules. |
| 4 | Fitts's Law | Yes | Upgraded primary/small controls to `36px–44px` heights and spaced Cancel vs Destructive buttons cleanly in `ConfirmDialog`. |
| 5 | Frequency of Use | Yes | Sidebar groups (`Overview`, `Preparation`, `Career Tools`, `Insights`, `Account`) prioritize daily modules. |
| 6 | Hick's Law | Yes | Clear section tabs in `AdminDashboardPage`, `PrepHubPage`, and `SupportCenterPage` reduce cognitive clutter. |
| 7 | Jakob's Law | Yes | Added `Escape` key dismissal, backdrop click dismissal, and `role="dialog"` / `aria-modal` / `aria-labelledby` to `ConfirmDialog`. |
| 8 | Miller's Law | Yes | Grouped dashboards, interview question callouts (`splitAiMessage`), and hub stats into compact 3–4 card rows. |
| 9 | Solid Drawing in 3D | Selective | Global neumorphic elevation tokens (`.neu-raised`, `.neu-inset`) provide consistent light/dark depth; hero uses subtle `TiltCard` glare. |
| 10 | Overall Appeal | Yes | Unified `ConfirmDialog` and `ToastProvider` to match global neumorphic surfaces instead of flat unstyled borders. |
| 11 | Squash & Stretch | Selective | Subtle press scale (`active:scale-[0.97]`) and shared `TAP_FEEDBACK` (`scaleX: 1.015, scaleY: 0.965`). |
| 12 | Anticipation | Selective | Smooth `MOTION_SPRING.snappy` modal/panel entry and focus ring anticipation before submission. |
| 13 | Staging the Focus | Yes | Backdrop blur + dim behind `ConfirmDialog`, highlighted AI question callout in `InterviewPage`, `role="alert"` on error toasts. |
| 14 | Pose to Pose | Yes | Centralized `MOTION_VARIANTS` (`backdrop`, `modal`, `toast`, `panel`) in `tokens.js`. |
| 15 | Follow Through | Yes | `MOTION_SPRING.settle` gives toasts and dialogs a natural spring settle via `AnimatePresence`. |
| 16 | Slow In, Slow Out | Yes | Standardized `MOTION_EASE.snappy` (`[0.16, 1, 0.3, 1]`) and `MOTION_EASE.bezier` (`[0.22, 1, 0.36, 1]`). |
| 17 | Moving in Arcs | Selective | Reserved strictly for hero `OrbitLaunchHero` orbital icons; avoided in utility dashboards. |
| 18 | Secondary Action | Selective | Supporting icon transitions (`ChevronDown` rotate, `motion.div` height expand in hub accordions). |
| 19 | Snappy Timing | Yes | Tightened `MOTION_DURATION.micro` (`0.14s`), `fast` (`0.24s`), `base` (`0.42s`). |
| 20 | Exaggerated Feedback | Selective | Clear color-coded `success` / `error` / `info` toasts with `aria-live="polite"`, `role="alert"`/`"status"`, and inline retry actions. |
