import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

function useInViewOnce() {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setSeen(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen];
}

/**
 * Animates a single numeric value (or formatted string like "85/100" / "62%")
 * using a smooth cubic ease-out count-up. Respects prefers-reduced-motion.
 */
export function CountUpNumber({ value, duration = 900, className }) {
  const [ref, seen] = useInViewOnce();
  const str = String(value ?? '');
  const match = str.match(/^([^\d-]*)(-?\d+(?:\.\d+)?)(.*)$/);
  const [display, setDisplay] = useState(match ? 0 : null);

  useEffect(() => {
    if (!match || !seen) return undefined;
    const target = parseFloat(match[2]);
    if (!Number.isFinite(target)) return undefined;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || target === 0) {
      setDisplay(target);
      return undefined;
    }

    let raf = 0;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / duration);
      setDisplay(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setDisplay(target);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, str, duration]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!match) {
    return <span className={cn('tabular-nums', className)}>{value}</span>;
  }

  const [, prefix, numStr, suffix] = match;
  const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
  const current = display === null ? 0 : display;

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {prefix}
      {current.toFixed(decimals)}
      {suffix}
    </span>
  );
}

/**
 * Count-Up Stats grid (adapted from MC2 UI to NexHire's JSX / Tailwind v3 neumorphic theme).
 */
export function CountUpStats({ stats = [], duration = 1200, className }) {
  const [ref, seen] = useInViewOnce();

  return (
    <dl
      ref={ref}
      className={cn(
        'mx-auto grid w-full max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4',
        className
      )}
    >
      {stats.map((s) => (
        <div key={s.label} className="neu-raised flex flex-col gap-1 rounded-2xl p-5">
          <dd className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            {seen ? (
              <CountUpNumber
                value={`${s.prefix ?? ''}${Number(s.value).toFixed(s.decimals ?? 0)}${s.suffix ?? ''}`}
                duration={duration}
              />
            ) : (
              <span className="tabular-nums">
                {s.prefix ?? ''}
                {(0).toFixed(s.decimals ?? 0)}
                {s.suffix ?? ''}
              </span>
            )}
          </dd>
          <dt className="text-xs text-muted">{s.label}</dt>
        </div>
      ))}
    </dl>
  );
}

export default CountUpStats;
