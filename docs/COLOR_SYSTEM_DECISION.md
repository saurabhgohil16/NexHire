# NexHire — Intelligent Color Palette Selection & Design System

**Date:** 2026-12-25  
**Research Sources Inspected:**
- **UI UX Pro Max** (`C:\Users\SAURABH\.agents\skills\ui-ux-pro-max\scripts\search.py`) — queried `"saas career education analytics"` & `"developer platform dashboard"`.
- **Impeccable** (`C:\Users\SAURABH\.gemini\config\skills\impeccable\SKILL.md`) — brief-wins hierarchy, mode discipline, surface contrast.
- **Hallmark** (`C:\Users\SAURABH\.gemini\config\skills\hallmark\SKILL.md`) — single token source (`:root` / `.dark`), zero literal colors past token block, no purple-blue slop gradients.

## 1. Existing Project Audit Findings

12 files still held stray hardcoded colors (`#4F46E5`, `rgba(79, 70, 229, ...)`, `indigo-*`, `emerald-*`, `red-*`) from the earlier indigo theme:
- `DashboardPage.jsx`, `ProgressPage.jsx`, `AdminPanels.jsx`, `PlacementTrackerPage.jsx`, `AptitudePage.jsx` (Chart.js series)
- `ToastProvider.jsx` (hardcoded dark toast backgrounds & indigo border)
- `CompanyHubPage.jsx`, `CompanyDetailPage.jsx` (fallback `#4F46E5`)

## 2. Three Candidate Palettes & Calculated WCAG 2.1 Contrast Ratios

| Candidate | Core Identity | Light Text / Bg | Light White / Primary | Dark Text / Bg | Dark Text / Primary |
| --- | --- | --- | --- | --- | --- |
| **A. Slate Cobalt** | `#1E40AF` + `#B45309` on `#F8FAFC`/`#0B1120` | 17.06:1 (AAA) | 8.72:1 (AAA) | 17.19:1 (AAA) | 7.41:1 (AAA) |
| **B. Editorial Teal** | `#0F766E` + `#B45309` on `#F6F9F9`/`#0A1212` | 16.06:1 (AAA) | 5.47:1 (AA) | 17.09:1 (AAA) | 10.18:1 (AAA) |
| **C. Mono Luxe (Winner)** | `#0E0E0E` + `#2A2826` + `#8C857B` + `#C9B79C` + `#F3EEE6` | **16.72:1 (AAA)** | **12.72:1 (AAA)** | **16.72:1 (AAA)** | **9.87:1 (AAA)** |

## 3. Winning Palette: Mono Luxe + Refined Functional Semantics

**Why it wins:** Highest primary button contrast (12.72:1 light, 9.87:1 dark), completely free of generic blue/purple SaaS templates, directly matches the user's stated luxury aesthetic brief (*Impeccable: "The brief wins"*), and pairs seamlessly with desaturated functional status hues for analytics, grading, and monitoring.

| Token | Light Mode | Dark Mode | Role |
| --- | --- | --- | --- |
| `--nh-background` | `#F3EEE6` | `#0E0E0E` | Page base |
| `--nh-surface` | `#FAF7F2` | `#1C1B19` | Cards, panels, modals |
| `--nh-surface-muted` | `#E8E1D6` | `#2A2826` | Secondary surfaces, hover |
| `--nh-foreground` | `#0E0E0E` | `#F3EEE6` | Primary text |
| `--nh-muted` | `#48443E` | `#C9B79C` | Secondary text |
| `--nh-subtle` | `#8C857B` | `#8C857B` | Captions, metadata |
| `--nh-border` | `#C9B79C` | `#383531` | Default hairline borders |
| `--nh-primary` | `#2A2826` | `#C9B79C` | Primary actions & selection |
| `--nh-primary-hover` | `#0E0E0E` | `#F3EEE6` | Hover state |
| `--nh-primary-foreground` | `#F3EEE6` | `#0E0E0E` | Text on primary |
| `--nh-accent` | `#C9B79C` | `#8C857B` | Subtle highlights |
| `--nh-success` / soft | `#2F6347` / `#E3ECE6` | `#7FB396` / `#1E2E26` | Positive / passed / healthy |
| `--nh-warning` / soft | `#9A6318` / `#F3E8D4` | `#DFB164` / `#332919` | Caution / medium / pending |
| `--nh-destructive` / soft | `#9E342D` / `#F5E1DF` | `#E28981` / `#38201E` | Error / failed / deactivated |
| `--nh-info` / soft | `#4F5A65` / `#E6EAEE` | `#A7B4C2` / `#22282F` | Informational |

## 4. Cleanup Completed
- Updated `:root` and `.dark` tokens in `frontend/src/index.css`.
- Removed hardcoded `#4F46E5` / `rgba(79, 70, 229, ...)` / `indigo-*` from `DashboardPage.jsx`, `ProgressPage.jsx`, `AdminPanels.jsx`, `ToastProvider.jsx`, `PlacementTrackerPage.jsx`, `AptitudePage.jsx`, `CompanyHubPage.jsx`, and `CompanyDetailPage.jsx`.
- Re-verified with `npm run lint` and `npm run build`.
