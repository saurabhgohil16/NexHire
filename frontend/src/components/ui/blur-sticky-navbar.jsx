import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDown, Menu, X, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { smoothScrollToHash } from '@/lib/scroll';

function NavLinkItem({ href, className, children, onClick, ...props }) {
  if (href && href.startsWith('/')) {
    return (
      <Link to={href} className={className} onClick={onClick} {...props}>
        {children}
      </Link>
    );
  }
  const isHash = href && href.startsWith('#') && href.length > 1;
  return (
    <a
      href={href || '#'}
      onClick={(e) => {
        if (onClick) onClick(e);
        if (isHash && smoothScrollToHash(href)) e.preventDefault();
      }}
      className={className}
      {...props}
    >
      {children}
    </a>
  );
}

/**
 * Sticky frosted navbar with animated hover pill, accessible dropdown panel,
 * and mobile drawer with focus trap.
 * Adapted from Blur Sticky Navbar (MC2 UI) for NexHire's React + Tailwind v3.4 + JS setup.
 */
export default function BlurStickyNavbar({
  logo,
  logoHref = '/',
  links = [],
  activeLabel,
  ctaLabel = 'Get started',
  ctaHref = '/register',
  secondaryLabel = 'Sign in',
  secondaryHref = '/login',
  rightSlot,
  blurAfter = 8,
  className,
}) {
  const uid = useId();
  const reduce = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdown, setDropdown] = useState(null);
  const [hovered, setHovered] = useState(null);

  const panelRef = useRef(null);
  const toggleRef = useRef(null);
  const navRef = useRef(null);
  const closeTimer = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > blurAfter);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [blurAfter]);

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
    toggleRef.current?.focus();
  }, []);

  // Focus trap + Escape for the mobile drawer
  useEffect(() => {
    if (!mobileOpen) return;
    const panel = panelRef.current;
    const first = panel?.querySelector('a, button');
    first?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMobile();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const nodes = [
        toggleRef.current,
        ...panel.querySelectorAll('a[href], button:not([disabled])'),
      ].filter(Boolean);
      const firstEl = nodes[0];
      const lastEl = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };

    const mq = window.matchMedia('(min-width: 768px)');
    const onMq = () => {
      if (mq.matches) setMobileOpen(false);
    };
    document.addEventListener('keydown', onKey);
    mq.addEventListener('change', onMq);
    return () => {
      document.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onMq);
    };
  }, [mobileOpen, closeMobile]);

  // Close desktop dropdown on outside click / Escape
  useEffect(() => {
    if (!dropdown) return;
    const onDown = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setDropdown(null);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setDropdown(null);
        document.getElementById(`${uid}-trigger-${dropdown}`)?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [dropdown, uid]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    []
  );

  const openSoon = (label) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setDropdown(label);
  };

  const closeSoon = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setDropdown(null), 140);
  };

  const keyName = (s) => s.replace(/\W+/g, '-');
  void scrolled;

  return (
    <header
      className={cn(
        'relative z-40 w-full border-b transition-colors duration-300',
        mobileOpen
          ? 'border-border/60 bg-background/80 backdrop-blur-xl'
          : 'border-border/20 bg-transparent backdrop-blur-[2px]',
        className
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr]">
        <NavLinkItem
          href={logoHref}
          aria-label="NexHire Home"
          className="shrink-0 justify-self-start rounded-lg text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {logo}
        </NavLinkItem>

        <nav
          ref={navRef}
          aria-label="Main"
          className="relative hidden justify-self-center md:block"
          onMouseLeave={() => setHovered(null)}
        >
          <ul className="flex items-center gap-1">
            {links.map((item) => {
              const active = item.label === activeLabel;
              const isOpen = dropdown === item.label;
              const pill = hovered === item.label && (
                <motion.span
                  layoutId={`${uid}-hover`}
                  className="neu-raised-sm absolute inset-0 -z-10 rounded-full"
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 34 }
                  }
                />
              );
              const base =
                'relative isolate inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

              if (item.items) {
                const panelId = `${uid}-panel-${keyName(item.label)}`;
                return (
                  <li
                    key={item.label}
                    className="relative"
                    onMouseEnter={() => openSoon(item.label)}
                    onMouseLeave={closeSoon}
                  >
                    <button
                      id={`${uid}-trigger-${item.label}`}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onMouseEnter={() => setHovered(item.label)}
                      onClick={() => setDropdown(isOpen ? null : item.label)}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowDown') {
                          e.preventDefault();
                          setDropdown(item.label);
                          requestAnimationFrame(() =>
                            document
                              .querySelector(`#${CSS.escape(panelId)} a`)
                              ?.focus()
                          );
                        }
                      }}
                      className={cn(
                        base,
                        isOpen || active
                          ? 'text-foreground'
                          : 'text-muted hover:text-foreground'
                      )}
                    >
                      {pill}
                      {item.label}
                      <ChevronDown
                        className={cn(
                          'size-3.5 transition-transform',
                          isOpen && 'rotate-180'
                        )}
                        aria-hidden="true"
                      />
                    </button>

                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          initial={
                            reduce
                              ? { opacity: 0 }
                              : { opacity: 0, y: -6, scale: 0.9, x: '-50%', filter: 'blur(4px)' }
                          }
                          animate={{ opacity: 1, y: 0, scale: 1, x: '-50%', filter: 'blur(0px)' }}
                          exit={
                            reduce
                              ? { opacity: 0 }
                              : { opacity: 0, y: -4, scale: 0.94, x: '-50%', filter: 'blur(2px)' }
                          }
                          transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                          className="absolute left-1/2 top-full origin-top pt-2.5"
                        >
                          <ul className="neu-raised grid w-[31rem] grid-cols-2 gap-1 rounded-2xl p-2 text-foreground backdrop-blur-2xl">
                            {item.items.map((sub, subIdx) => {
                              const Icon = sub.icon || Zap;
                              return (
                                <motion.li
                                  key={sub.label}
                                  initial={reduce ? false : { opacity: 0, y: 8 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{
                                    duration: 0.22,
                                    delay: reduce ? 0 : subIdx * 0.035,
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                >
                                  <NavLinkItem
                                    href={sub.href}
                                    onClick={() => setDropdown(null)}
                                    className="group flex gap-3 rounded-xl p-3 transition-colors hover:bg-surface-muted/80 focus-visible:bg-surface-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                  >
                                    <span className="neu-raised-sm grid size-9 shrink-0 place-items-center rounded-lg text-primary transition-colors group-hover:text-primary-hover">
                                      <Icon className="size-4" aria-hidden="true" />
                                    </span>
                                    <span className="min-w-0">
                                      <span className="block text-sm font-medium text-foreground">
                                        {sub.label}
                                      </span>
                                      {sub.description && (
                                        <span className="mt-0.5 block text-xs text-muted leading-snug">
                                          {sub.description}
                                        </span>
                                      )}
                                    </span>
                                  </NavLinkItem>
                                </motion.li>
                              );
                            })}
                          </ul>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              }

              return (
                <li key={item.label}>
                  <NavLinkItem
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onMouseEnter={() => setHovered(item.label)}
                    className={cn(
                      base,
                      active ? 'text-foreground' : 'text-muted hover:text-foreground'
                    )}
                  >
                    {pill}
                    {item.label}
                    {active && (
                      <span
                        className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                    )}
                  </NavLinkItem>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2 shrink-0 justify-self-end">
          {rightSlot}

          {secondaryLabel && (
            <NavLinkItem
              href={secondaryHref}
              className="neu-btn-secondary hidden h-9 items-center rounded-full px-4 text-sm font-medium transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:inline-flex"
            >
              {secondaryLabel}
            </NavLinkItem>
          )}

          {/* Orbit Shimmer primary CTA with neumorphic depth */}
          <NavLinkItem
            href={ctaHref}
            className="group relative isolate hidden h-9 items-center overflow-hidden rounded-full px-4 text-sm font-medium text-primary-foreground shadow-[inset_0_1.5px_0_rgba(255,255,255,0.35),0_8px_18px_-6px_rgb(var(--nh-primary)/0.55)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:inline-flex"
          >
            <span aria-hidden="true" className="absolute inset-0 -z-20 rounded-[inherit] bg-primary opacity-80" />
            <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -z-10 aspect-square w-[260%] -translate-x-1/2 -translate-y-1/2">
              <span
                className="orbit-shimmer-spinner block h-full w-full"
                style={{
                  background:
                    'conic-gradient(from 0deg, transparent 0 285deg, rgba(220,252,231,0.95) 340deg, transparent 360deg)',
                }}
              />
            </span>
            <span aria-hidden="true" className="pointer-events-none absolute -z-10 rounded-[inherit] bg-primary transition-colors duration-200 group-hover:bg-primary-hover" style={{ inset: '1.5px' }} />
            <span className="relative inline-flex items-center gap-1.5">{ctaLabel}</span>
          </NavLinkItem>

          <button
            ref={toggleRef}
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls={`${uid}-mobile`}
            onClick={() => setMobileOpen((o) => !o)}
            className="grid size-9 place-items-center rounded-full text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden"
          >
            {mobileOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            ref={panelRef}
            id={`${uid}-mobile`}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden border-t border-border bg-background/95 backdrop-blur-xl md:hidden"
          >
            <nav
              aria-label="Mobile"
              className="mx-auto max-h-[calc(100dvh-4rem)] max-w-6xl overflow-y-auto px-4 py-4 sm:px-6"
            >
              <ul className="space-y-1">
                {links.map((item) =>
                  item.items ? (
                    <li key={item.label}>
                      <p className="px-3 pt-2 pb-1 text-xs font-semibold uppercase tracking-wider text-subtle">
                        {item.label}
                      </p>
                      <ul className="grid gap-1 sm:grid-cols-2">
                        {item.items.map((sub) => {
                          const Icon = sub.icon || Zap;
                          return (
                            <li key={sub.label}>
                              <NavLinkItem
                                href={sub.href}
                                onClick={() => setMobileOpen(false)}
                                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                              >
                                <Icon className="size-4 text-primary" aria-hidden="true" />
                                {sub.label}
                              </NavLinkItem>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  ) : (
                    <li key={item.label}>
                      <NavLinkItem
                        href={item.href}
                        aria-current={item.label === activeLabel ? 'page' : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          'block rounded-xl px-3 py-2.5 text-base font-medium hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                          item.label === activeLabel
                            ? 'bg-surface-muted text-foreground'
                            : 'text-foreground/85'
                        )}
                      >
                        {item.label}
                      </NavLinkItem>
                    </li>
                  )
                )}
              </ul>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4">
                {secondaryLabel && (
                  <NavLinkItem
                    href={secondaryHref}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong text-sm font-medium text-foreground hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {secondaryLabel}
                  </NavLinkItem>
                )}
                <NavLinkItem
                  href={ctaHref}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'inline-flex h-11 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    !secondaryLabel && 'col-span-2'
                  )}
                >
                  {ctaLabel}
                </NavLinkItem>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
