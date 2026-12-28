import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * A pill button with a thin streak of light that keeps travelling around its border.
 * Adapted from Orbit Shimmer Button (MC2 UI) for NexHire's React + Tailwind v3.4 + JS setup.
 * Stops rotating when prefers-reduced-motion is enabled.
 */
export default function OrbitShimmerButton({
  children,
  shimmerColor = '#86efac',
  background = 'rgb(var(--nh-primary))',
  duration = 2.8,
  edge = 1.5,
  className,
  style,
  type = 'button',
  ...props
}) {
  const reduce = useReducedMotion();

  return (
    <button
      type={type}
      {...props}
      style={{ ...style, '--os-bg': background, '--os-edge': `${edge}px` }}
      className={cn(
        'group relative isolate inline-flex h-11 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full px-6 text-sm font-medium text-primary-foreground',
        'transition-transform duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        className
      )}
    >
      {/* Subtle base rim under the travelling streak */}
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-20 rounded-[inherit] opacity-35"
        style={{ background: shimmerColor }}
      />
      {/* Rotating conic light streak */}
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 -z-10 aspect-square w-[260%] -translate-x-1/2 -translate-y-1/2"
      >
        <motion.span
          className="block size-full"
          style={{
            background: `conic-gradient(from 0deg, transparent 0 285deg, ${shimmerColor} 340deg, transparent 360deg)`,
          }}
          animate={reduce ? undefined : { rotate: 360 }}
          transition={{ duration, ease: 'linear', repeat: Infinity }}
        />
      </span>
      {/* Button face inset by edge width */}
      <span
        aria-hidden="true"
        className="absolute -z-10 rounded-[inherit] transition-opacity duration-200 group-hover:opacity-95"
        style={{ inset: 'var(--os-edge)', background: 'var(--os-bg)' }}
      />
      <span
        aria-hidden="true"
        className="absolute -z-10 rounded-[inherit] shadow-[inset_0_-10px_16px_rgba(255,255,255,0.08)] transition-shadow duration-300 group-hover:shadow-[inset_0_-8px_18px_rgba(255,255,255,0.22)]"
        style={{ inset: 'var(--os-edge)' }}
      />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
