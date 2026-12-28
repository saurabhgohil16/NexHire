import { useEffect } from 'react';
import { animate, stagger, svg } from 'animejs';
import { MOTION_EASE, prefersReducedMotion } from './tokens';

/**
 * Staggers element micro-interactions with Anime.js v5.
 * Returns the running animation handle (or null when reduced motion is active).
 */
export function animateStagger(
  targets,
  {
    translateY = [12, 0],
    opacity = [0, 1],
    duration = 480,
    delayMs = 45,
    ease = MOTION_EASE.animeOut,
  } = {}
) {
  if (!targets || prefersReducedMotion()) return null;

  return animate(targets, {
    translateY,
    opacity,
    duration,
    delay: stagger(delayMs),
    ease,
  });
}

/**
 * Draws SVG path strokes smoothly using Anime.js v5 createDrawable().
 */
export function drawSvgPaths(
  selectorOrNodes,
  { duration = 650, delayMs = 60, ease = MOTION_EASE.animeInOut } = {}
) {
  if (!selectorOrNodes || prefersReducedMotion()) return null;

  const drawables = svg.createDrawable(selectorOrNodes);
  return animate(drawables, {
    draw: ['0 0', '0 1'],
    duration,
    delay: stagger(delayMs),
    ease,
  });
}

/**
 * React hook that triggers a one-shot Anime.js stagger when the container mounts
 * and cleanly reverts on unmount.
 */
export function useAnimeStagger(containerRef, selector, options = {}) {
  const { duration, delayMs, ease } = options;

  useEffect(() => {
    const el = containerRef?.current;
    if (!el || prefersReducedMotion()) return undefined;

    const nodes = el.querySelectorAll(selector);
    if (!nodes.length) return undefined;

    const anim = animateStagger(nodes, { duration, delayMs, ease });

    return () => {
      if (anim && typeof anim.revert === 'function') {
        anim.revert();
      } else if (anim && typeof anim.pause === 'function') {
        anim.pause();
      }
    };
  }, [containerRef, selector, duration, delayMs, ease]);
}
