import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/animations/tokens';

/**
 * Smooth cross-fade + subtle lift handoff from loading skeleton to real content.
 * Respects prefers-reduced-motion and prevents abrupt pop-in flashes.
 */
const SkeletonHandoff = ({ loading, skeleton, children, className }) => {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      {loading ? (
        <motion.div
          key="skeleton"
          className={className}
          initial={reduceMotion ? false : { opacity: 0.7 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transition: { duration: 0.14 } }}
        >
          {skeleton}
        </motion.div>
      ) : (
        <motion.div
          key="content"
          className={className}
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.snappy }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SkeletonHandoff;
