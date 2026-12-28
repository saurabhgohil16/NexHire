import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

const DEFAULT_EASE = [0.22, 1, 0.36, 1];

/**
 * Reusable blur fade-in scroll reveal wrapper powered by motion/react.
 * Gently unblurs and lifts elements into view as they enter the viewport.
 */
export function BlurFade({
  children,
  className,
  delay = 0,
  duration = 0.6,
  yOffset = 18,
  blur = '8px',
  inView = true,
  amount = 0.15,
  once = true,
}) {
  const reduce = useReducedMotion();

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  const hidden = { opacity: 0, y: yOffset, filter: `blur(${blur})` };
  const visible = { opacity: 1, y: 0, filter: 'blur(0px)' };

  return (
    <motion.div
      initial={hidden}
      animate={inView ? undefined : visible}
      whileInView={inView ? visible : undefined}
      viewport={inView ? { once, amount } : undefined}
      transition={{ duration, delay, ease: DEFAULT_EASE }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}

export default BlurFade;
