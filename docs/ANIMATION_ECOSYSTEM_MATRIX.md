# NexHire — Motion & Animation Ecosystem Matrix

## 1. Audited Package, Version & License Inventory

| Library | Installed in `frontend/` | Version | License | Decision / Role |
|---|---|---|---|---|
| **GSAP** (`gsap` + `@gsap/react`) | Yes | `^3.15.1` / `^2.1.2` | GSAP Standard ('no charge') | **Primary Engine:** `ScrollTrigger`, `SplitText`, password strength fluid tube & padlock timelines, unified ticker driving Lenis |
| **Motion** (`motion`) | Yes | `^15.0.3` | MIT | **React UI Engine:** `BlurFade`, `SlitRiseText`, `SlitRiseCard`, `RotatingText`, dropdowns, sidebar rail, modals, theme reveal |
| **Lenis** (`lenis`) | Yes (newly added) | Latest installed | MIT | **Smooth Scrolling:** Single unified RAF loop via `gsap.ticker` synced with `ScrollTrigger.update` |
| **Anime.js** (`animejs`) | Yes | `^5.1.0` | MIT | **SVG & Micro-Staggers:** `drawSvgPaths()` and `useAnimeStagger()` utilities ready in `src/lib/animations/animeEngine.js` |
| **Theatre.js Core** (`@theatre/core`) | Yes | `^0.7.2` | Apache-2.0 | **Timeline Storytelling:** Cached project helper (`getTheatreProject()`) for deterministic JSON-driven scenes |
| **Theatre.js Studio** (`@theatre/studio`) | Yes (`devDependencies` only) | `^0.7.2` | **AGPL-3.0-only** | **Dev-Only Authoring:** Lazy-loaded strictly inside `import.meta.env.DEV`; verified **0 chunks** in production `dist/` |
| **mo.js** (`@mojs/core`) | Not installed | — | MIT | **Skipped intentionally:** Older bundler compatibility risks with Vite 6 / React 19; GSAP & Anime.js cover bursts cleanly |
| **Barba.js** (`@barba/core`) | Not installed | — | MIT | **Excluded per architecture rule:** Must NOT manipulate React Router-managed DOM |
| **Locomotive Scroll** | Not installed | — | MIT | **Excluded per architecture rule:** Must NOT run alongside Lenis |
| **Splitting.js** (`splitting`) | Not installed | — | MIT | **Deferred / redundant:** GSAP `SplitText` is already installed, licensed, and active on hero typography |
| **Lottie Web** (`lottie-web`) | Not installed | — | MIT | **Deferred until `.json` Lottie artwork exists:** Zero fake placeholder animations; current `ThinkingOrbs` canvas handles AI loading cleanly |
| **Animate.css** | Not installed | — | MIT | **Skipped intentionally:** CSS keyframes already covered cleanly by Tailwind + `.nh-ripple-ring` |
| **AnimXYZ** | Not installed | — | MIT | **Skipped intentionally:** Redundant with Motion & GSAP; avoids shipping duplicate animation CSS |
| **Flutter Tilt** | Excluded | — | — | Flutter-only; React frontend uses custom GPU-composited `TiltCard.jsx` |

## 2. Library-to-Feature Mapping (Zero Overlapping Control)

| NexHire Feature | Owner Engine | Module / File |
|---|---|---|
| Global smooth scrolling | **Lenis** + **GSAP Ticker** | `src/lib/animations/lenisEngine.js`, `src/App.jsx` |
| Hero headline char reveal & cursor lift | **GSAP** (`SplitText`) | `src/components/ui/SplitText.jsx` |
| Rotating hero tagline | **Motion** | `src/components/ui/RotatingText.jsx` |
| Scroll-to-reveal (`blur` + `fade` + `y`) | **Motion** (`whileInView`) / **GSAP** (`ScrollTrigger`) | `src/components/ui/blur-fade.jsx`, `src/lib/animations/gsapEngine.js` |
| Password strength fluid tube & padlock snap | **GSAP** | `src/components/password-strength/passwordChoreography.js` |
| Navbar dropdowns, sidebar rail, modals | **Motion** | `blur-sticky-navbar.jsx`, `rail-collapse-sidebar.jsx` |
| Module cards (glow border + 3D tilt) | **RAF CSS vars** + **TiltCard** | `pointer-glow-border.jsx`, `tilt-card.jsx` |
| Auth background ripple grid & infinite waves | **Pure CSS** | `ripple-grid-background.jsx`, `.nh-ripple-ring` |
| Loading indicator | **Canvas RAF** | `thinking-orbs.jsx` (`StateViews.jsx`) |
| SVG stroke-draw & micro-staggers | **Anime.js v5** | `src/lib/animations/animeEngine.js` |
| Timeline-authored scenes | **Theatre.js** (dev-only Studio) | `src/lib/animations/theatreEngine.js` |

## 3. Compliance & Safety Checklist
- Single animation loop for Lenis + GSAP (`autoRaf: false`, driven by `gsap.ticker`, `gsap.ticker.lagSmoothing(0)`).
- Full teardown on unmount (`lenis.destroy()`, `gsap.ticker.remove()`, `ScrollTrigger.update` listener removed).
- `prefers-reduced-motion: reduce` honored in every engine.
- `@theatre/studio` (`AGPL-3.0-only`) strictly excluded from production builds (`dist/`).
- No Barba.js, no Locomotive Scroll, no Flutter Tilt, no duplicate dependencies.
