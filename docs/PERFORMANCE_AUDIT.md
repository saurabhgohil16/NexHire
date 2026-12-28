# NexHire — Performance Audit

## 1. Scope & Baseline Build (Before Changes)
Measured from the latest Vite production build (`frontend/`, React 19 + Vite 6.4.6 + Tailwind CSS v3.4.17):

- **Modules transformed:** 2,335
- **Build duration:** 34.81s
- **Entry HTML (`index.html`):** 1.47 kB (gzip: 0.68 kB)
- **CSS (`index-*.css`):** 56.35 kB (gzip: 10.03 kB)
- **Entry JS (`index-*.js`):** 346.10 kB (gzip: 112.41 kB)
- **`LandingPage-*.js`:** **172.25 kB** (gzip: **65.81 kB**)
- **`charts-*.js`:** 168.91 kB (gzip: 59.18 kB)
- **`motion-*.js`:** 159.69 kB (gzip: 56.20 kB)
- **`react-*.js`:** 49.05 kB (gzip: 17.16 kB)

## 2. Actual Bottlenecks Identified
1. **GSAP Bundled Directly Into `LandingPage`:** `gsap`, `ScrollTrigger`, `SplitText`, and `@gsap/react` were not split into a vendor chunk, inflating `LandingPage-*.js` to 172.25 kB and invalidating GSAP caching whenever landing copy or layout changes.
2. **Render-Blocking Google Fonts CSS:** `frontend/index.html` loaded `Bricolage Grotesque`, `JetBrains Mono`, and `Onest` synchronously as a blocking `<link rel="stylesheet">`.
3. **Un-Debounced Search API Storms:**
   - `CompanyHubPage.jsx` fired **2 parallel GETs** (`/companies/dashboard` + `/companies?search=...`) on every keystroke.
   - `PlacementTrackerPage.jsx` fired **4 parallel GETs** (`/applications/dashboard`, `/applications`, `/reminders/all`, `/calendar/events`) on every keystroke.
   - `AdminDashboardPage.jsx` fired content search queries on every keystroke.
4. **Heavy Post-Mutation Refetches:** Already addressed during the Optimistic UI phase — deletes/toggles now patch local state optimistically instead of running full multi-GET reloads.
5. **Express Response Compression (Recommendation):** `compression` is not currently listed in `backend/package.json`. Per the zero-unnecessary-dependency rule, it was not installed silently; enable gzip/brotli at the reverse proxy (Nginx/Cloudflare/Vercel) or add `compression` in production deployment.

## 3. Existing Strengths Already Present
- Full route-level `React.lazy()` + `<Suspense>` code splitting across all 26+ routes in `frontend/src/App.jsx`.
- Manual Vite chunks already isolating `react`, `motion`, and `charts`.
- `prefers-reduced-motion` honored across `OrbitLaunchHero`, `PointerGlowBorder`, `TiltCard`, `BlurFade`, `SplitText`, `NeedleFieldBackground`, and `scroll.js`.
- Independent API calls already executed in parallel via `Promise.all`.
- No oversized raster images on the landing page (vector Lucide icons + canvas needle field).
