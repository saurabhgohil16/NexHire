import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { MOTION_SPRING } from '@/lib/animations/tokens';
import { cn } from '@/lib/utils';

const EXPANDED_W = 216;
const COLLAPSED_W = 64;
const RAIL_SPRING = { type: 'spring', stiffness: 280, damping: 32, mass: 0.9 };
// Exact horizontal offset so a 16px icon inside px-3 (12px) glides dead-center into a 64px rail (32px - 8px - 12px = 12px, accounting for p-2 = 8px → x = 4px)
const ICON_GLIDE_X = 4;

// Persists sidebar scroll position across page-level AppShell remounts
let savedSidebarScrollTop = 0;

function NavList({ groups, collapsed, onNavigate, layoutPrefix = 'desktop' }) {
  const reduce = useReducedMotion();
  const glideTransition = reduce ? { duration: 0 } : RAIL_SPRING;

  return (
    <div className="grid gap-4">
      {groups.map((g, gi) => (
        <div key={g.title || gi} className="grid gap-0.5">
          {g.title && (
            <motion.p
              initial={false}
              animate={{
                opacity: collapsed ? 0 : 1,
                height: collapsed ? 0 : 18,
                marginBottom: collapsed ? 0 : 2,
                x: collapsed ? -6 : 0,
              }}
              transition={glideTransition}
              aria-hidden={collapsed}
              className="overflow-hidden px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-subtle whitespace-nowrap select-none"
            >
              {g.title}
            </motion.p>
          )}
          <ul className="grid gap-0.5">
            {g.items.map(({ href, label, icon: Icon, active, badge, onClick }) => {
              const content = (
                <>
                  {active && (
                    <motion.span
                      layoutId={reduce ? undefined : `sidebar-pill-${layoutPrefix}`}
                      transition={MOTION_SPRING.snappy}
                      aria-hidden="true"
                      className="neu-inset absolute inset-0 -z-10 rounded-xl"
                    />
                  )}
                  {active && (
                    <motion.span
                      layoutId={reduce ? undefined : `sidebar-bar-${layoutPrefix}`}
                      transition={MOTION_SPRING.snappy}
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary"
                    />
                  )}
                  <motion.span
                    initial={false}
                    animate={{ x: collapsed ? ICON_GLIDE_X : 0 }}
                    transition={glideTransition}
                    className="relative z-10 inline-flex flex-none items-center justify-center"
                  >
                    <Icon
                      className={cn(
                        'size-4 transition-colors duration-200',
                        active ? 'text-primary' : 'text-subtle group-hover:text-foreground'
                      )}
                      aria-hidden="true"
                    />
                  </motion.span>
                  <motion.span
                    initial={false}
                    animate={{
                      opacity: collapsed ? 0 : 1,
                      x: collapsed ? -10 : 0,
                      width: collapsed ? 0 : 'auto',
                      marginLeft: collapsed ? 0 : 10,
                    }}
                    transition={glideTransition}
                    className="relative z-10 overflow-hidden whitespace-nowrap text-ellipsis"
                  >
                    {label}
                  </motion.span>
                  {badge ? (
                    <motion.span
                      initial={false}
                      animate={{
                        opacity: collapsed ? 0 : 1,
                        scale: collapsed ? 0.6 : 1,
                      }}
                      transition={glideTransition}
                      className={cn(
                        'relative z-10 ml-auto rounded-full bg-primary-soft px-1.5 text-[10px] font-semibold leading-4 text-primary tabular-nums border border-primary/20',
                        collapsed && 'pointer-events-none'
                      )}
                    >
                      {badge}
                    </motion.span>
                  ) : null}
                </>
              );

              const classes = cn(
                'group relative isolate flex h-9 items-center overflow-hidden rounded-xl px-3 text-[13px] font-medium outline-none transition-[color,background-color,transform] duration-150 active:scale-x-[1.03] active:scale-y-[0.94] focus-visible:ring-2 focus-visible:ring-primary',
                active
                  ? 'text-foreground'
                  : 'text-muted hover:bg-surface-muted/50 hover:text-foreground'
              );

              if (onClick) {
                return (
                  <li key={label}>
                    <button
                      type="button"
                      title={collapsed ? label : undefined}
                      onClick={() => {
                        onClick();
                        onNavigate?.(href);
                      }}
                      className={cn(classes, 'w-full text-left')}
                    >
                      {content}
                    </button>
                  </li>
                );
              }

              return (
                <li key={href}>
                  <Link
                    to={href}
                    aria-current={active ? 'page' : undefined}
                    title={collapsed ? label : undefined}
                    onClick={() => onNavigate?.(href)}
                    className={classes}
                  >
                    {content}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * Compact, seamless collapsible sidebar rail with unified spring-glide motion
 * for width, icons, labels, section titles, and active indicator.
 */
export default function RailCollapseSidebar({
  groups = [],
  brand,
  compactBrand,
  footer,
  compactFooter,
  defaultCollapsed = false,
  onNavigate,
  children,
  className,
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [drawer, setDrawer] = useState(false);
  const reduce = useReducedMotion();
  const drawerId = useId();
  const opener = useRef(null);
  const closeBtn = useRef(null);
  const desktopNavRef = useRef(null);
  const glideTransition = reduce ? { duration: 0 } : RAIL_SPRING;

  // Restore scroll position across route changes and keep the active item visible
  useEffect(() => {
    const nav = desktopNavRef.current;
    if (!nav) return;
    nav.scrollTop = savedSidebarScrollTop;
    const activeEl = nav.querySelector('[aria-current="page"]');
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      savedSidebarScrollTop = nav.scrollTop;
    }
  }, [groups]);

  useEffect(() => {
    if (!drawer) return undefined;
    closeBtn.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawer(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [drawer]);

  const handleMobileNav = (href) => {
    setDrawer(false);
    onNavigate?.(href);
  };

  return (
    <div className={cn('relative flex min-h-screen w-full bg-background text-foreground', className)}>
      {/* Desktop sticky collapsible rail */}
      <motion.aside
        aria-label="Sidebar"
        className="neu-rail sticky top-0 z-20 hidden h-screen flex-none flex-col md:flex"
        initial={false}
        animate={{ width: collapsed ? COLLAPSED_W : EXPANDED_W }}
        transition={glideTransition}
      >
        <div className="flex h-14 items-center gap-2 overflow-hidden px-3 shrink-0">
          <motion.div
            initial={false}
            animate={{ x: collapsed ? 0 : 0 }}
            transition={glideTransition}
            className="min-w-0 flex-1 flex items-center"
          >
            {typeof brand === 'function'
              ? brand({ collapsed, glideTransition })
              : collapsed
                ? compactBrand || brand
                : brand}
          </motion.div>
          <motion.button
            type="button"
            initial={false}
            animate={{
              opacity: collapsed ? 0 : 1,
              scale: collapsed ? 0.8 : 1,
              width: collapsed ? 0 : 32,
            }}
            transition={glideTransition}
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            aria-expanded={!collapsed}
            tabIndex={collapsed ? -1 : 0}
            className={cn(
              'grid h-8 flex-none place-items-center overflow-hidden rounded-lg border border-border/60 bg-surface-muted/50 text-subtle hover:bg-surface-muted hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              collapsed && 'pointer-events-none'
            )}
          >
            <PanelLeftClose className="size-4" aria-hidden="true" />
          </motion.button>
        </div>

        <AnimatePresence initial={false}>
          {collapsed && (
            <motion.div
              key="expand-btn"
              initial={reduce ? false : { opacity: 0, height: 0, y: -6 }}
              animate={{ opacity: 1, height: 42, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, y: -6 }}
              transition={glideTransition}
              className="flex justify-center items-center overflow-hidden shrink-0"
            >
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-label="Expand sidebar"
                aria-expanded={false}
                className="grid size-9 place-items-center rounded-lg border border-border/60 bg-surface-muted/50 text-subtle hover:bg-surface-muted hover:text-foreground transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <PanelLeftOpen className="size-4" aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <nav
          ref={desktopNavRef}
          aria-label="Main"
          data-lenis-prevent
          onScroll={(e) => {
            savedSidebarScrollTop = e.currentTarget.scrollTop;
          }}
          className="nh-no-scrollbar flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-2"
        >
          <NavList groups={groups} collapsed={collapsed} onNavigate={onNavigate} layoutPrefix="desktop" />
        </nav>

        {(footer || compactFooter) && (
          <div className="p-2 shrink-0 overflow-hidden">
            {typeof footer === 'function'
              ? footer({ collapsed, glideTransition })
              : collapsed
                ? compactFooter || footer
                : footer}
          </div>
        )}
      </motion.aside>

      {/* Mobile off-canvas drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
              aria-hidden="true"
            />
            <motion.aside
              id={drawerId}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              className="fixed inset-y-0 left-0 z-50 flex w-64 max-w-[82vw] flex-col bg-surface shadow-elevated md:hidden"
              initial={reduce ? { opacity: 0 } : { x: '-100%' }}
              animate={reduce ? { opacity: 1 } : { x: 0 }}
              exit={reduce ? { opacity: 0 } : { x: '-100%' }}
              transition={RAIL_SPRING}
              onAnimationComplete={(def) => {
                if (def && typeof def === 'object' && 'x' in def && def.x === '-100%') {
                  opener.current?.focus();
                }
              }}
            >
              <div className="flex h-14 items-center justify-between px-3 shrink-0">
                <div className="min-w-0">
                  {typeof brand === 'function'
                    ? brand({ collapsed: false, glideTransition })
                    : brand}
                </div>
                <button
                  ref={closeBtn}
                  type="button"
                  onClick={() => setDrawer(false)}
                  aria-label="Close navigation"
                  className="grid size-11 place-items-center rounded-lg text-subtle hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
              <nav
                aria-label="Main"
                className="nh-no-scrollbar flex-1 overflow-y-auto overscroll-contain p-2.5"
              >
                <NavList groups={groups} collapsed={false} onNavigate={handleMobileNav} layoutPrefix="mobile" />
              </nav>
              {footer && (
                <div className="p-2.5 shrink-0">
                  {typeof footer === 'function'
                    ? footer({ collapsed: false, glideTransition })
                    : footer}
                </div>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {typeof children === 'function'
          ? children({
              mobileMenuButton: (
                <button
                  ref={opener}
                  type="button"
                  onClick={() => setDrawer(true)}
                  aria-label="Open navigation"
                  aria-expanded={drawer}
                  aria-controls={drawerId}
                  className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </button>
              ),
              collapsed,
              setCollapsed,
            })
          : children}
      </div>
    </div>
  );
}
