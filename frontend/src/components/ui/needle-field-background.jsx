import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

const parseHex = (hex) => {
  const clean = String(hex || '#6366f1').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) || 0);
};

/**
 * Interactive canvas field of compass needles behind content.
 * Adapted from Needle Field Background (MC2 UI) for NexHire's React + Tailwind v3.4 + JS setup.
 * Draws only while visible on screen and pauses completely for prefers-reduced-motion.
 */
export default function NeedleFieldBackground({
  gap = 28,
  length = 12,
  accent = '#6366f1',
  reach = 190,
  children,
  className,
}) {
  const canvas = useRef(null);
  const root = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const cv = canvas.current;
    const box = root.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !box || !ctx) return;

    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let frame = 0;
    let seen = true;
    let turn = new Float32Array(0);
    const at = { x: -9999, y: -9999, on: 0, want: 0 };
    let rings = [];
    const [r, g, b] = parseHex(accent);

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = box.clientWidth;
      h = box.clientHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / gap) + 1;
      rows = Math.ceil(h / gap) + 1;
      turn = new Float32Array(cols * rows);
    };

    const draw = (now) => {
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      const ink = getComputedStyle(cv).color;
      ctx.lineCap = 'round';
      at.on += (at.want - at.on) * 0.08;
      rings = rings.filter((q) => t - q.t < 1.8);
      const ox = (w - (cols - 1) * gap) / 2;
      const oy = (h - (rows - 1) * gap) / 2;

      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          const x = ox + i * gap;
          const y = oy + j * gap;
          let goal =
            Math.sin(x * 0.0052 + t * 0.32) * 1.5 +
            Math.cos(y * 0.0071 - t * 0.24 + x * 0.002) * 1.3;
          const dx = at.x - x;
          const dy = at.y - y;
          const near = Math.max(0, 1 - Math.hypot(dx, dy) / reach) * at.on;
          if (near > 0) {
            const to = Math.atan2(dy, dx);
            goal += Math.atan2(Math.sin(to - goal), Math.cos(to - goal)) * Math.min(1, near * 2.4);
          }
          let lift = near;
          for (const q of rings) {
            const off = Math.abs(Math.hypot(x - q.x, y - q.y) - (t - q.t) * 520);
            if (off < 60) {
              const p = (1 - off / 60) * (1 - (t - q.t) / 1.8);
              goal += p * 1.6;
              lift = Math.max(lift, p);
            }
          }
          const gapTo = Math.atan2(Math.sin(goal - turn[k]), Math.cos(goal - turn[k]));
          turn[k] += reduce ? gapTo : gapTo * 0.14;
          const len = length * (0.8 + lift * 0.55);
          const cx = (Math.cos(turn[k]) * len) / 2;
          const cy = (Math.sin(turn[k]) * len) / 2;

          ctx.globalAlpha = 0.16 + lift * 0.12;
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(x - cx, y - cy);
          ctx.lineTo(x + cx, y + cy);
          ctx.stroke();

          if (lift > 0.02) {
            ctx.globalAlpha = Math.min(1, lift * 1.8);
            ctx.strokeStyle = `rgb(${r} ${g} ${b})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + cx, y + cy);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now) => {
      draw(now);
      frame = requestAnimationFrame(loop);
    };

    const start = () => {
      cancelAnimationFrame(frame);
      if (reduce) draw(0);
      else if (seen && !document.hidden) frame = requestAnimationFrame(loop);
    };

    const move = (e) => {
      const q = box.getBoundingClientRect();
      at.x = e.clientX - q.left;
      at.y = e.clientY - q.top;
      at.want = 1;
    };
    const leave = () => {
      at.want = 0;
    };
    const down = (e) => {
      move(e);
      rings.push({ x: at.x, y: at.y, t: performance.now() / 1000 });
    };

    size();
    start();

    const resize = new ResizeObserver(() => {
      size();
      if (reduce) draw(0);
    });
    resize.observe(box);

    const view = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      start();
    });
    view.observe(box);

    document.addEventListener('visibilitychange', start);
    if (!reduce) {
      box.addEventListener('pointermove', move);
      box.addEventListener('pointerdown', down);
      box.addEventListener('pointerleave', leave);
    }

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      view.disconnect();
      document.removeEventListener('visibilitychange', start);
      box.removeEventListener('pointermove', move);
      box.removeEventListener('pointerdown', down);
      box.removeEventListener('pointerleave', leave);
    };
  }, [gap, length, accent, reach, reduce]);

  return (
    <div ref={root} className={cn('relative isolate overflow-hidden bg-background', className)}>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full text-foreground"
      />
      {children}
    </div>
  );
}
