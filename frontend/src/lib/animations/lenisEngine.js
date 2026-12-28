import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { ensureGsapPlugins, gsap, ScrollTrigger } from './gsapEngine';
import { prefersReducedMotion } from './tokens';

let activeLenis = null;

/**
 * Exposes the active Lenis instance (e.g., for programmatic scrollTo calls).
 */
export function getLenis() {
  return activeLenis;
}

/**
 * Unified Lenis smooth-scroll + GSAP ScrollTrigger provider.
 * Drives both Lenis and GSAP from a SINGLE animation loop (`gsap.ticker`)
 * to prevent dual-RAF jank, and fully disables itself for prefers-reduced-motion.
 */
export function SmoothScrollProvider({ children }) {
  const { pathname, hash } = useLocation();
  const lenisRef = useRef(null);

  useEffect(() => {
    ensureGsapPlugins();
    if (prefersReducedMotion()) return undefined;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
      autoRaf: false,
    });

    lenisRef.current = lenis;
    activeLenis = lenis;

    // Sync Lenis scroll position directly with GSAP ScrollTrigger
    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      lenisRef.current = null;
      if (activeLenis === lenis) activeLenis = null;
    };
  }, []);

  // Reset scroll to top on pathname change (preserve hash anchors like #modules)
  useEffect(() => {
    if (hash) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  return children;
}

export default SmoothScrollProvider;
