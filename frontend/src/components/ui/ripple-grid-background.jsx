import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Interactive ripple tile grid background (adapted from MC2 UI Ripple Grid Background).
 * Sends a subtle emerald wave outward from clicks and every few seconds automatically.
 * Uses NexHire CSS RGB tokens and honors prefers-reduced-motion.
 */
export function RippleGridBackground({
  cell = 46,
  autoEvery = 4.5,
  children,
  className,
}) {
  const ref = useRef(null);
  const [size, setSize] = useState({ cols: 0, rows: 0 });
  const [wave, setWave] = useState({ id: 0, col: -1, row: -1 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setSize({
        cols: Math.ceil(width / cell),
        rows: Math.ceil(height / cell),
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [cell]);

  useEffect(() => {
    if (
      !autoEvery ||
      !size.cols ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }
    const t = window.setInterval(() => {
      setWave((w) => ({
        id: w.id + 1,
        col: Math.floor(Math.random() * size.cols),
        row: Math.floor(Math.random() * size.rows),
      }));
    }, autoEvery * 1000);
    return () => window.clearInterval(t);
  }, [autoEvery, size.cols, size.rows]);

  const hit = (e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setWave((w) => ({
      id: w.id + 1,
      col: Math.floor((e.clientX - r.left) / cell),
      row: Math.floor((e.clientY - r.top) / cell),
    }));
  };

  return (
    <div
      className={cn(
        'relative isolate w-full overflow-hidden bg-background text-foreground',
        className
      )}
    >
      {/* Interactive ripple tile grid */}
      <div
        ref={ref}
        onPointerDown={hit}
        className="absolute inset-0 grid"
        style={{
          gridTemplateColumns: `repeat(${size.cols}, ${cell}px)`,
          gridAutoRows: `${cell}px`,
        }}
        aria-hidden="true"
      >
        {Array.from({ length: size.cols * size.rows }, (_, i) => {
          const col = i % size.cols;
          const row = Math.floor(i / size.cols);
          const d =
            wave.col < 0 ? -1 : Math.hypot(col - wave.col, row - wave.row);
          return (
            <span
              key={`${i}-${wave.id}`}
              className="border-r border-b border-foreground/[0.06] transition-colors duration-500 hover:bg-primary/[0.08] hover:duration-0"
              style={
                d >= 0
                  ? { animation: `nh-rgb-ripple 920ms ease-out ${d * 52}ms both` }
                  : undefined
              }
            />
          );
        })}
      </div>

      {/* Soft edge vignette melting into theme background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 28%, rgb(var(--nh-background) / 0.88) 92%)',
        }}
      />

      {/* Page content */}
      <div className="relative z-10 h-full w-full pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_form]:pointer-events-auto [&_textarea]:pointer-events-auto [&_select]:pointer-events-auto">
        {children}
      </div>

      <style>{`
        @keyframes nh-rgb-ripple {
          0% { background: transparent; transform: scale(1); }
          25% { background: rgb(var(--nh-primary) / 0.18); transform: scale(0.92); }
          100% { background: transparent; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

export default RippleGridBackground;
