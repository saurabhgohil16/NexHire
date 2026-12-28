/**
 * Shared motion tokens and accessibility helpers for NexHire's animation engines
 * (Motion, GSAP, Anime.js, Theatre.js).
 */
export const MOTION_DURATION = {
  micro: 0.14,
  fast: 0.24,
  base: 0.42,
  slow: 0.72,
  cinematic: 1.05,
};

export const MOTION_EASE = {
  standard: 'power3.out',
  soft: 'power2.out',
  exit: 'power2.in',
  animeOut: 'outCubic',
  animeInOut: 'inOutCubic',
  bezier: [0.22, 1, 0.36, 1],
  snappy: [0.16, 1, 0.3, 1],
};

export const MOTION_SPRING = {
  snappy: { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 },
  settle: { type: 'spring', stiffness: 320, damping: 28, mass: 0.9 },
  gentle: { type: 'spring', stiffness: 220, damping: 26, mass: 1 },
};

export const MOTION_STAGGER = {
  tight: 0.035,
  base: 0.06,
  relaxed: 0.09,
};

/** Subtle squash-and-stretch press feedback (transform-only, GPU-friendly). */
export const TAP_FEEDBACK = {
  scaleX: 1.015,
  scaleY: 0.965,
  transition: { duration: 0.08, ease: 'easeOut' },
};

/** Reusable pose-to-pose Motion variants shared across NexHire UI. */
export const MOTION_VARIANTS = {
  backdrop: {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: MOTION_DURATION.micro } },
    exit: { opacity: 0, transition: { duration: MOTION_DURATION.micro } },
  },
  modal: {
    initial: { opacity: 0, scale: 0.96, y: 8 },
    animate: { opacity: 1, scale: 1, y: 0, transition: MOTION_SPRING.snappy },
    exit: { opacity: 0, scale: 0.97, y: 6, transition: { duration: MOTION_DURATION.micro } },
  },
  toast: {
    initial: { opacity: 0, y: 18, scale: 0.96 },
    animate: { opacity: 1, y: 0, scale: 1, transition: MOTION_SPRING.settle },
    exit: { opacity: 0, x: 24, scale: 0.96, transition: { duration: 0.16, ease: 'easeIn' } },
  },
  panel: {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0, transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.snappy } },
    exit: { opacity: 0, y: -4, transition: { duration: MOTION_DURATION.micro } },
  },
};

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
