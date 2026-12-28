import { createElement } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

const TAGS = {
  p: motion.p,
  h1: motion.h1,
  h2: motion.h2,
  h3: motion.h3,
  span: motion.span,
  div: motion.div,
};

const PRESETS = {
  fade: { hidden: { opacity: 0 }, show: { opacity: 1 } },
  blur: {
    hidden: { opacity: 0, filter: 'blur(10px)' },
    show: { opacity: 1, filter: 'blur(0px)' },
  },
  slide: { hidden: { opacity: 0, y: '0.6em' }, show: { opacity: 1, y: 0 } },
  scale: { hidden: { opacity: 0, scale: 0.6 }, show: { opacity: 1, scale: 1 } },
  rise: {
    hidden: { opacity: 0, y: '110%', rotate: 4 },
    show: { opacity: 1, y: 0, rotate: 0 },
  },
};

function splitText(text, per) {
  if (per === 'line') return text.split('\n');
  if (per === 'word') return text.split(/(\s+)/);
  return Array.from(text);
}

/**
 * Animates any text piece by piece (word, character, or line) with five presets.
 * Adapted from MC2 UI Text Effect for NexHire's React JSX / Tailwind v3 stack.
 */
export default function TextEffect({
  children,
  preset = 'blur',
  per = 'word',
  as = 'p',
  stagger,
  delay = 0,
  inView = false,
  trigger,
  className,
}) {
  const reduce = useReducedMotion();
  const safeText = typeof children === 'string' || typeof children === 'number' ? String(children) : '';

  if (!safeText) {
    return createElement(as, { className }, children);
  }

  const pieces = splitText(safeText, per);
  const gap = stagger ?? (per === 'char' ? 0.025 : per === 'word' ? 0.045 : 0.1);
  const variants = PRESETS[preset] || PRESETS.blur;
  const play = inView
    ? { initial: 'hidden', whileInView: 'show', viewport: { once: true, amount: 0.25 } }
    : { initial: 'hidden', animate: 'show' };

  const MotionTag = TAGS[as] || motion.p;

  if (reduce) {
    return createElement(as, { className }, safeText);
  }

  return (
    <MotionTag
      key={trigger}
      aria-label={safeText}
      className={cn(per === 'line' && 'flex flex-col', className)}
      {...play}
      variants={{ show: { transition: { staggerChildren: gap, delayChildren: delay } } }}
    >
      {pieces.map((piece, i) =>
        /^\s+$/.test(piece) ? (
          <span key={i} aria-hidden="true">
            {piece}
          </span>
        ) : (
          <span
            key={i}
            aria-hidden="true"
            className={cn('inline-block', preset === 'rise' && 'overflow-hidden align-bottom')}
          >
            <motion.span
              className="inline-block whitespace-pre will-change-transform"
              variants={variants}
              transition={{ duration: preset === 'rise' ? 0.55 : 0.42, ease: [0.22, 1, 0.36, 1] }}
            >
              {piece}
            </motion.span>
          </span>
        )
      )}
    </MotionTag>
  );
}
