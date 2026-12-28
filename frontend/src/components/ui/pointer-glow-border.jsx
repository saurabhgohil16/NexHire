import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

const DEFAULT_COLORS = ['#15803d', '#22c55e', '#4ade80', '#86efac'];

function buildGradient(colors, spread) {
  const stops = colors.length > 0 ? colors : DEFAULT_COLORS;
  const half = Math.max(spread / 2, 4);
  const parts = [];

  parts.push(`transparent 0deg`);
  parts.push(`transparent calc(var(--pg-angle) - ${half}deg)`);

  stops.forEach((color, idx) => {
    const t = stops.length === 1 ? 0 : idx / (stops.length - 1);
    const offset = -half * 0.7 + t * (half * 1.4);
    parts.push(`${color} calc(var(--pg-angle) + ${offset.toFixed(1)}deg)`);
  });

  parts.push(`transparent calc(var(--pg-angle) + ${half}deg)`);
  parts.push(`transparent 360deg`);

  return `conic-gradient(from 0deg at 50% 50%, ${parts.join(', ')})`;
}

/**
 * Interactive pointer-tracking conic glow border (adapted from MC2 UI Pointer Glow Border).
 * Smoothly rotates a soft lit arc along the card perimeter toward the cursor, and fades
 * back to `restingOpacity` when the pointer moves away. Respects reduced motion and touch.
 */
export default function PointerGlowBorder({
  children,
  spread = 44,
  proximity = 72,
  inactiveZone = 0.08,
  borderWidth = 1.5,
  colors = DEFAULT_COLORS,
  easing = 0.14,
  radius = 16,
  restingOpacity = 0.22,
  initialAngle = 0,
  disabled = false,
  className,
  contentClassName,
}) {
  const rootRef = useRef(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || disabled) return undefined;

    const noHover = window.matchMedia('(hover: none)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (noHover.matches || reduced.matches) return undefined;

    let currentAngle = initialAngle;
    let targetAngle = initialAngle;
    let currentOpacity = restingOpacity;
    let targetOpacity = restingOpacity;
    let pointerX = -9999;
    let pointerY = -9999;
    let rafId = 0;

    const applyVars = () => {
      el.style.setProperty('--pg-angle', `${currentAngle.toFixed(2)}deg`);
      el.style.setProperty('--pg-opacity', currentOpacity.toFixed(3));
    };

    const tick = () => {
      // Shortest signed angular delta so the arc never spins backwards across 0/360
      let delta = ((targetAngle - currentAngle + 540) % 360) - 180;
      currentAngle += delta * easing;
      currentOpacity += (targetOpacity - currentOpacity) * easing;

      applyVars();

      const stillMoving =
        Math.abs(delta) > 0.08 || Math.abs(targetOpacity - currentOpacity) > 0.005;
      if (stillMoving) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentAngle = targetAngle;
        currentOpacity = targetOpacity;
        applyVars();
        rafId = 0;
      }
    };

    const kick = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const updateTarget = () => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = pointerX - cx;
      const dy = pointerY - cy;

      const distToCenter = Math.hypot(dx, dy);
      const innerDeadRadius = Math.min(rect.width, rect.height) * 0.5 * inactiveZone;

      const inBounds =
        pointerX >= rect.left - proximity &&
        pointerX <= rect.right + proximity &&
        pointerY >= rect.top - proximity &&
        pointerY <= rect.bottom + proximity;

      if (!inBounds || distToCenter < innerDeadRadius) {
        targetOpacity = restingOpacity;
        kick();
        return;
      }

      // Compute angle in CSS conic-gradient coordinates (0deg = top, clockwise)
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      targetAngle = angleDeg;
      targetOpacity = 1;
      kick();
    };

    const handlePointerMove = (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      updateTarget();
    };

    const handlePointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
      targetOpacity = restingOpacity;
      kick();
    };

    const handleScroll = () => {
      if (pointerX > -9000) updateTarget();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('scroll', handleScroll, { passive: true });

    applyVars();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [disabled, easing, inactiveZone, initialAngle, proximity, restingOpacity]);

  const gradient = buildGradient(colors, spread);

  return (
    <div
      ref={rootRef}
      style={{
        '--pg-angle': `${initialAngle}deg`,
        '--pg-opacity': restingOpacity,
        '--pg-radius': `${radius}px`,
        '--pg-border': `${borderWidth}px`,
      }}
      className={cn(
        'relative rounded-[var(--pg-radius)] p-[var(--pg-border)]',
        className,
      )}
    >
      {/* Resting crisp hairline border */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[var(--pg-radius)] border border-border/80"
      />

      {/* Pointer-tracking conic glow ring masked strictly to the border thickness */}
      <span
        aria-hidden="true"
        style={{
          background: gradient,
          opacity: 'var(--pg-opacity)',
          padding: 'var(--pg-border)',
          WebkitMask:
            'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          maskComposite: 'exclude',
        }}
        className="pointer-events-none absolute inset-0 rounded-[var(--pg-radius)] transition-opacity duration-300"
      />

      {/* Subtle inner surface that stays readable over the needle field */}
      <div
        className={cn(
          'relative h-full w-full rounded-[calc(var(--pg-radius)-var(--pg-border))] bg-surface/80 backdrop-blur-md text-foreground',
          contentClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function GlowFeature({ icon: Icon, title, body, className }) {
  return (
    <div className={cn('flex h-full flex-col gap-3 p-5', className)}>
      {Icon ? (
        <span className="neu-raised-sm inline-flex size-9 items-center justify-center rounded-xl text-primary">
          <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </span>
      ) : null}
      <div className="space-y-1.5">
        <h3 className="font-display text-sm font-semibold text-foreground">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-muted leading-relaxed">
          {body}
        </p>
      </div>
    </div>
  );
}
