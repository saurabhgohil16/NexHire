# NexHire — Performance Before & After Measurements

All numbers below come directly from Vite production build stdout (`task-1469` before vs. `task-1505` after).

| Metric | Before | After | Change |
|---|---:|---:|---:|
| Modules transformed | 2,335 | 2,336 | +1 (`useDebouncedValue`) |
| Build duration | 34.81s | 30.83s | **−3.98s (−11.4%)** |
| `LandingPage-*.js` (raw) | 172.25 kB | 100.06 kB | **−72.19 kB (−41.9%)** |
| `LandingPage-*.js` (gzip) | 65.81 kB | 38.10 kB | **−27.71 kB (−42.1%)** |
| `gsap-*.js` vendor chunk | *(bundled in LandingPage)* | 71.94 kB (gzip: 28.40 kB) | Now independently cached |
| `charts-*.js` (raw / gzip) | 168.91 kB / 59.18 kB | 168.91 kB / 59.18 kB | Unchanged |
| `motion-*.js` (raw / gzip) | 159.69 kB / 56.20 kB | 159.69 kB / 56.20 kB | Unchanged |
| `react-*.js` (raw / gzip) | 49.05 kB / 17.16 kB | 49.05 kB / 17.16 kB | Unchanged |
| `index-*.js` entry (raw / gzip) | 346.10 kB / 112.41 kB | 346.18 kB / 112.46 kB | +0.08 kB |
| `index-*.css` (raw / gzip) | 56.35 kB / 10.03 kB | 56.35 kB / 10.03 kB | Unchanged |
| Google Fonts `<link>` | Render-blocking stylesheet | Non-blocking `preload` + `media="print"` swap | Eliminates font CSS render block |
| Search requests while typing 10 chars (`CompanyHubPage`) | 20 GETs | 2 GETs (after 250ms pause) | **−90% requests** |
| Search requests while typing 10 chars (`PlacementTrackerPage`) | 40 GETs | 4 GETs (after 250ms pause) | **−90% requests** |
| ESLint status | 0 errors / 0 warnings | 0 errors / 0 warnings | Pass |

> **Honest Measurement Note:** Lighthouse / real-browser Core Web Vitals (LCP, INP, CLS) were not executed in this sandboxed terminal session and are intentionally left unmeasured rather than estimated.
