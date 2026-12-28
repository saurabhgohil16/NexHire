import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

const subscribe = (cb) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => mo.disconnect();
};

const pageTheme = () =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light';

/**
 * A theme switch that reveals the new theme with a circle growing out of the button.
 * Uses the View Transitions API and falls back to an instant switch where unsupported
 * or when the visitor prefers reduced motion.
 */
export function ThemeRevealToggle({
  theme,
  onThemeChange,
  duration = 650,
  className,
  iconClassName = 'size-4',
}) {
  const page = useSyncExternalStore(subscribe, pageTheme, () => 'light');
  const current = theme ?? page;

  const apply = (next) => {
    const root = document.documentElement;
    root.classList.toggle('dark', next === 'dark');
    root.classList.toggle('light', next === 'light');
    root.style.colorScheme = next;
    onThemeChange?.(next);
  };

  const toggle = (btn) => {
    const next = current === 'dark' ? 'light' : 'dark';
    const doc = document;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!doc.startViewTransition || prefersReduced) {
      apply(next);
      return;
    }

    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const end = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    doc
      .startViewTransition(() => flushSync(() => apply(next)))
      .ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${end}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration,
            easing: 'cubic-bezier(.65,0,.35,1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        /* circular reveal is progressive enhancement */
      });
  };

  const dark = current === 'dark';

  return (
    <>
      {/* Replace the browser's default view-transition cross-fade with the circular reveal */}
      <style>{`::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}`}</style>
      <motion.button
        type="button"
        onClick={(e) => toggle(e.currentTarget)}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.92 }}
        aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
        title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        className={cn(
          'neu-raised-sm relative grid size-9 place-items-center overflow-hidden rounded-full text-foreground outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary transition-colors',
          className
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={dark ? 'sun' : 'moon'}
            initial={{ y: 18, rotate: -90, opacity: 0 }}
            animate={{ y: 0, rotate: 0, opacity: 1 }}
            exit={{ y: -18, rotate: 90, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            className="grid place-items-center"
          >
            {dark ? <Sun className={iconClassName} /> : <Moon className={iconClassName} />}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </>
  );
}

export default ThemeRevealToggle;
