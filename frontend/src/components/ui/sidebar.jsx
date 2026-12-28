import { useState, createContext, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const SidebarContext = createContext(undefined);

// eslint-disable-next-line react-refresh/only-export-components
export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
};

export const SidebarProvider = ({
  children,
  open: openProp,
  setOpen: setOpenProp,
  animate = true,
}) => {
  const [openState, setOpenState] = useState(false);

  const open = openProp !== undefined ? openProp : openState;
  const setOpen = setOpenProp !== undefined ? setOpenProp : setOpenState;

  return (
    <SidebarContext.Provider value={{ open, setOpen, animate }}>
      {children}
    </SidebarContext.Provider>
  );
};

export const Sidebar = ({ children, open, setOpen, animate = true }) => {
  return (
    <SidebarProvider open={open} setOpen={setOpen} animate={animate}>
      {children}
    </SidebarProvider>
  );
};

export const SidebarBody = (props) => {
  return (
    <>
      <DesktopSidebar {...props} />
      <MobileSidebar {...props} />
    </>
  );
};

export const DesktopSidebar = ({ className, children, ...props }) => {
  const { open, setOpen, animate } = useSidebar();
  const reduce = useReducedMotion();

  return (
    <motion.aside
      className={cn(
        'h-screen sticky top-0 px-3 py-4 hidden md:flex md:flex-col bg-surface border-r border-border shrink-0 z-40 overflow-hidden',
        className
      )}
      initial={false}
      animate={{
        width: animate ? (open ? '268px' : '64px') : '268px',
      }}
      transition={reduce ? { duration: 0 } : { duration: 0.22, ease: 'easeInOut' }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      {...props}
    >
      {children}
    </motion.aside>
  );
};

export const MobileSidebar = ({ className, children, ...props }) => {
  const { open, setOpen } = useSidebar();
  const reduce = useReducedMotion();

  return (
    <>
      <div
        className={cn(
          'h-12 px-4 flex flex-row md:hidden items-center justify-between bg-surface border-b border-border w-full shrink-0'
        )}
        {...props}
      >
        <div className="flex items-center justify-end z-20 w-full">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-label="Open navigation menu"
            className="p-1.5 rounded-lg text-foreground hover:bg-surface-muted transition-colors"
          >
            <Menu size={20} />
          </button>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div
              initial={reduce ? { opacity: 1 } : { x: '-100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { x: '-100%', opacity: 0 }}
              transition={{
                duration: reduce ? 0 : 0.3,
                ease: 'easeInOut',
              }}
              className={cn(
                'fixed h-full w-full inset-0 bg-surface p-6 z-[100] flex flex-col justify-between overflow-y-auto',
                className
              )}
            >
              <button
                type="button"
                className="absolute right-6 top-5 z-50 p-1.5 rounded-lg text-foreground hover:bg-surface-muted transition-colors"
                onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={20} />
              </button>
              {children}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
};

export const SidebarLink = ({
  link,
  active = false,
  badge,
  onClick,
  className,
  ...props
}) => {
  const { open, setOpen, animate } = useSidebar();
  const reduce = useReducedMotion();

  const inner = (
    <>
      <span className="shrink-0 flex items-center justify-center w-6">
        {link.icon}
      </span>

      <motion.span
        initial={false}
        animate={{
          display: animate ? (open ? 'inline-flex' : 'none') : 'inline-flex',
          opacity: animate ? (open ? 1 : 0) : 1,
        }}
        transition={reduce ? { duration: 0 } : { duration: 0.16 }}
        className="items-center justify-between flex-1 min-w-0 text-[13px] font-medium group-hover/sidebar:translate-x-1 transition duration-150 whitespace-pre !p-0 !m-0"
      >
        <span className="truncate">{link.label}</span>
        {badge && (
          <span className="ml-2 text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-surface-muted text-subtle border border-border shrink-0">
            {badge}
          </span>
        )}
      </motion.span>
    </>
  );

  const sharedClass = cn(
    'flex items-center justify-start gap-2.5 group/sidebar px-2 py-2 rounded-xl transition-colors w-full text-left',
    active
      ? 'bg-primary-soft text-primary'
      : 'text-muted hover:text-foreground hover:bg-surface-muted',
    className
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={(e) => {
          onClick(e);
          if (typeof window !== 'undefined' && window.innerWidth < 768) {
            setOpen(false);
          }
        }}
        title={!open ? link.label : undefined}
        className={sharedClass}
        {...props}
      >
        {inner}
      </button>
    );
  }

  return (
    <Link
      to={link.href}
      onClick={() => {
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
          setOpen(false);
        }
      }}
      title={!open ? link.label : undefined}
      className={sharedClass}
      {...props}
    >
      {inner}
    </Link>
  );
};
