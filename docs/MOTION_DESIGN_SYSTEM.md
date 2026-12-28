# NexHire Motion Design System

Source of truth: [tokens.js](file:///d:/Coding/PrepAi_master-main/PrepAi_master-main/frontend/src/lib/animations/tokens.js).

## Timing Scale (`MOTION_DURATION`)
- `micro`: `0.14s` — backdrop fades, exits, focus transitions
- `fast`: `0.24s` — inline panels, tabs, accordions
- `base`: `0.42s` — section reveals
- `slow`: `0.72s` — hero entrances
- `cinematic`: `1.05s` — landing page only

## Easing & Springs
- `MOTION_EASE.snappy`: `[0.16, 1, 0.3, 1]`
- `MOTION_EASE.bezier`: `[0.22, 1, 0.36, 1]`
- `MOTION_SPRING.snappy`: `{ stiffness: 420, damping: 32, mass: 0.8 }` (dialogs, popovers)
- `MOTION_SPRING.settle`: `{ stiffness: 320, damping: 28, mass: 0.9 }` (toasts)
- `MOTION_SPRING.gentle`: `{ stiffness: 220, damping: 26, mass: 1 }` (larger panels)

## Shared Variants (`MOTION_VARIANTS`)
- `backdrop`: opacity fade
- `modal`: opacity + scale (`0.96 → 1`) + y (`8 → 0`)
- `toast`: opacity + y (`18 → 0`) + horizontal exit (`x: 24`)
- `panel`: subtle y shift + opacity fade

## Accessibility & Performance
- Every animated component checks `useReducedMotion()` / `prefersReducedMotion()`.
- GPU-composited `transform` and `opacity` only (no layout-thrashing animations).
- Zero new animation packages added (reuses existing `motion`).
