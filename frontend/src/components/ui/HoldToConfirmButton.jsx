import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * Press-and-hold confirmation button with a smooth left-to-right fill bar.
 * Releasing early cancels cleanly to prevent accidental destructive actions (like sign out).
 */
const HoldToConfirmButton = ({
  onConfirm,
  durationMs = 850,
  children,
  className,
  fillClassName = 'bg-destructive/20',
  title,
  'aria-label': ariaLabel,
  disabled = false,
}) => {
  const [holding, setHolding] = useState(false);
  const timerRef = useRef(null);
  const reduceMotion = useReducedMotion();

  const cancel = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setHolding(false);
  }, []);

  const start = useCallback(
    (e) => {
      if (disabled) return;
      if (e.type === 'pointerdown' && e.button !== 0) return;
      setHolding(true);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        setHolding(false);
        onConfirm?.();
      }, reduceMotion ? 180 : durationMs);
    },
    [disabled, durationMs, onConfirm, reduceMotion]
  );

  useEffect(() => () => cancel(), [cancel]);

  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          start(e);
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') cancel();
      }}
      className={cn(
        'relative isolate overflow-hidden select-none touch-none',
        className
      )}
    >
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ scaleX: holding ? 1 : 0 }}
        transition={
          holding
            ? { duration: (reduceMotion ? 180 : durationMs) / 1000, ease: 'linear' }
            : { duration: 0.16, ease: 'easeOut' }
        }
        className={cn('pointer-events-none absolute inset-0 -z-10 origin-left', fillClassName)}
      />
      {typeof children === 'function' ? children({ holding }) : children}
    </button>
  );
};

export default HoldToConfirmButton;
