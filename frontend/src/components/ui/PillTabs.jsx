import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { MOTION_SPRING } from '@/lib/animations/tokens';
import { cn } from '@/lib/utils';

/**
 * Reusable pill selector with a smooth Motion layoutId gliding active pill.
 * Matches NexHire's `.neu-pill` / `.neu-pill-active` design tokens.
 */
const PillTabs = ({ items = [], value, onChange, className }) => {
  const groupId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      {items.map((item) => {
        const active = value === item.value;
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'relative isolate px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-[color,transform] duration-150 active:scale-x-[1.04] active:scale-y-[0.93] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              active
                ? 'text-primary-foreground font-semibold'
                : 'neu-pill text-muted-foreground hover:text-foreground'
            )}
          >
            {active && (
              <motion.span
                layoutId={reduceMotion ? undefined : `pill-glide-${groupId}`}
                transition={MOTION_SPRING.snappy}
                aria-hidden="true"
                className="neu-pill-active absolute inset-0 -z-10 rounded-full"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1">
              {item.label}
              {item.count !== undefined && (
                <span className={cn('tabular-nums', active ? 'opacity-80' : 'opacity-65')}>
                  ({item.count})
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default PillTabs;
