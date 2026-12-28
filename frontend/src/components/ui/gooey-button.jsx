import { useId } from 'react';
import { cn } from '@/lib/utils';

const DROPS = [0, 90, 30, 120, 60];

/**
 * Drops rise from below on hover or focus and melt together until the button fills.
 * Adapted from Gooey Spread Button (MC2 UI) for NexHire's Tailwind v3.4 + JS/JSX setup.
 * Uses `transition-transform` because Tailwind v3.4 transforms compile to `transform`.
 */
export default function GooeyButton({
  children = 'Explore',
  className,
  type = 'button',
  ...props
}) {
  const goo = `goo-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <button
      type={type}
      className={cn(
        'group relative isolate inline-flex h-11 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full border border-border-strong bg-surface px-6 text-sm font-medium text-foreground outline-none whitespace-nowrap',
        'transition-colors delay-75 duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'disabled:pointer-events-none disabled:opacity-50',
        className
      )}
      {...props}
    >
      <svg aria-hidden="true" className="pointer-events-none absolute h-0 w-0">
        <defs>
          <filter id={goo}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feColorMatrix in="blur" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
          </filter>
        </defs>
      </svg>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 -z-10"
        style={{ filter: `url(#${goo})` }}
      >
        {DROPS.map((delay, i) => (
          <span
            key={i}
            className="absolute top-1/2 aspect-square w-[24%] -translate-x-1/2 translate-y-[140%] rounded-full bg-foreground transition-transform duration-500 ease-out group-hover:-translate-y-1/2 group-hover:scale-[2.2] group-focus-visible:-translate-y-1/2 group-focus-visible:scale-[2.2] motion-reduce:transition-none"
            style={{ left: `${i * 20 + 10}%`, transitionDelay: `${delay}ms` }}
          />
        ))}
      </span>
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
