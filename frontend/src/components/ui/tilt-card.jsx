import { useRef } from 'react';
import { cn } from '@/lib/utils';

/**
 * 3D pointer-tracking tilt card with moving radial glare (adapted from MC2 UI Tilt Card).
 * Honors touch devices and prefers-reduced-motion. Wrap any card or PointerGlowBorder.
 */
export function TiltCard({
  children,
  maxTilt = 10,
  glare = true,
  glareColor = 'rgb(var(--nh-primary) / 0.16)',
  className,
  wrapperClassName,
  glareClassName,
}) {
  const ref = useRef(null);

  function onMove(e) {
    const el = ref.current;
    if (
      !el ||
      e.pointerType === 'touch' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${(0.5 - y) * maxTilt * 2}deg`);
    el.style.setProperty('--ry', `${(x - 0.5) * maxTilt * 2}deg`);
    el.style.setProperty('--gx', `${x * 100}%`);
    el.style.setProperty('--gy', `${y * 100}%`);
    el.style.setProperty('--go', '1');
  }

  function reset() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--go', '0');
  }

  return (
    <div className={cn('h-full [perspective:900px]', wrapperClassName)}>
      <div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={reset}
        className={cn(
          'relative h-full overflow-hidden rounded-2xl border border-border bg-surface text-foreground shadow-elevated transition-transform duration-200 ease-out will-change-transform [transform-style:preserve-3d]',
          className,
        )}
        style={{ transform: 'rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))' }}
      >
        {children}
        {glare && (
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300',
              glareClassName,
            )}
            style={{
              opacity: 'var(--go, 0)',
              background: `radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), ${glareColor}, transparent 55%)`,
            }}
          />
        )}
      </div>
    </div>
  );
}

export default TiltCard;
