import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { MOTION_DURATION, MOTION_EASE, MOTION_STAGGER, prefersReducedMotion } from './tokens';

let registered = false;

export function ensureGsapPlugins() {
  if (registered) return;
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  registered = true;
}

/**
 * Reusable GSAP ScrollTrigger reveal hook with automatic context cleanup,
 * responsive matchMedia support, and prefers-reduced-motion guarding.
 */
export function useGsapScrollReveal(
  scopeRef,
  selector = '[data-gsap-reveal]',
  {
    y = 24,
    duration = MOTION_DURATION.base,
    stagger = MOTION_STAGGER.base,
    start = 'top 86%',
    ease = MOTION_EASE.standard,
    once = true,
  } = {}
) {
  useEffect(() => {
    ensureGsapPlugins();
    const scope = scopeRef?.current;
    if (!scope || prefersReducedMotion()) return undefined;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      const targets = scope.querySelectorAll(selector);
      if (!targets.length) return;

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(targets, {
          opacity: 0,
          y,
          duration,
          stagger,
          ease,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: scope,
            start,
            once,
          },
        });
      });
    }, scope);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, [scopeRef, selector, y, duration, stagger, start, ease, once]);
}

export { gsap, ScrollTrigger, useGSAP };
