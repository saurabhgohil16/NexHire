let activeScrollRaf = 0;

function cancelActiveScroll() {
  if (activeScrollRaf) {
    cancelAnimationFrame(activeScrollRaf);
    activeScrollRaf = 0;
  }
}

// Quintic ease-in-out for a calm, weighted glide that settles softly
function easeInOutQuint(t) {
  return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
}

/**
 * Smoothly scrolls to a hash target (e.g. "#modules"), centering it vertically
 * in the visible area below the sticky navbar. Respects reduced motion and yields
 * immediately if the user starts scrolling manually.
 */
export function smoothScrollToHash(href, { headerOffset = 0, duration = 900 } = {}) {
  if (!href || !href.startsWith('#') || href.length < 2) return false;

  const section = document.getElementById(href.slice(1));
  if (!section) return false;

  const target = section.querySelector('[data-scroll-center]') || section;

  cancelActiveScroll();

  const rect = target.getBoundingClientRect();
  const availableHeight = window.innerHeight - headerOffset;

  // Center vertically inside the viewport when the target fits; otherwise align to top
  const verticalMargin =
    rect.height < availableHeight ? (availableHeight - rect.height) / 2 : 0;
  const rawY = window.scrollY + rect.top - headerOffset - verticalMargin;
  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const destinationY = Math.min(Math.max(0, rawY), maxY);

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo({ top: destinationY, behavior: 'auto' });
    window.history.replaceState(null, '', href);
    return true;
  }

  const startY = window.scrollY;
  const deltaY = destinationY - startY;

  if (Math.abs(deltaY) < 2) {
    window.history.replaceState(null, '', href);
    return true;
  }

  const cleanupInterrupt = () => {
    cancelActiveScroll();
    window.removeEventListener('wheel', cleanupInterrupt);
    window.removeEventListener('touchstart', cleanupInterrupt);
    window.removeEventListener('keydown', cleanupInterrupt);
  };

  window.addEventListener('wheel', cleanupInterrupt, { passive: true, once: true });
  window.addEventListener('touchstart', cleanupInterrupt, { passive: true, once: true });
  window.addEventListener('keydown', cleanupInterrupt, { passive: true, once: true });

  const startTime = performance.now();

  const step = (now) => {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeInOutQuint(progress);

    window.scrollTo(0, startY + deltaY * eased);

    if (progress < 1) {
      activeScrollRaf = requestAnimationFrame(step);
    } else {
      cleanupInterrupt();
      window.history.replaceState(null, '', href);
    }
  };

  activeScrollRaf = requestAnimationFrame(step);
  return true;
}
