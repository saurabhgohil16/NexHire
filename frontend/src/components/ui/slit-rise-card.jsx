import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const DEFAULT_TRANSITION = { type: "spring", stiffness: 190, damping: 24 };

/**
 * Companion container reveal matching the SlitRiseText spring physics.
 * Animates cards and newly mounted sections cleanly into view.
 */
export default function SlitRiseCard({
  children,
  className,
  delay = 0,
  y = 24,
  trigger = "inView",
  transition = DEFAULT_TRANSITION,
  ...props
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.12 });
  const reduce = useReducedMotion();
  const active = trigger === "mount" || inView;

  return (
    <motion.div
      ref={ref}
      initial={reduce ? false : { opacity: 0, y }}
      animate={reduce || active ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{ ...transition, delay }}
      className={cn("will-change-transform", className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}
