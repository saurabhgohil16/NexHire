import { createContext, useContext, useState, useCallback } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { MOTION_VARIANTS } from '@/lib/animations/tokens';
import { cn } from '@/lib/utils';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    classes: 'neu-raised border-success/40 text-foreground',
    iconClass: 'text-success',
    role: 'status',
  },
  error: {
    icon: AlertCircle,
    classes: 'neu-raised border-destructive/40 text-foreground',
    iconClass: 'text-destructive',
    role: 'alert',
  },
  info: {
    icon: Info,
    classes: 'neu-raised border-primary/40 text-foreground',
    iconClass: 'text-primary',
    role: 'status',
  },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const reduceMotion = useReducedMotion();

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', durationMs = 4000, action = null) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type, action }]);

      if (durationMs > 0) {
        setTimeout(() => removeToast(id), durationMs);
      }
      return id;
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        <AnimatePresence initial={false}>
          {toasts.map(({ id, message, type, action }) => {
            const style = TOAST_STYLES[type] || TOAST_STYLES.info;
            const Icon = style.icon;
            return (
              <motion.div
                key={id}
                layout={!reduceMotion}
                role={style.role}
                initial={reduceMotion ? false : MOTION_VARIANTS.toast.initial}
                animate={MOTION_VARIANTS.toast.animate}
                exit={reduceMotion ? { opacity: 0 } : MOTION_VARIANTS.toast.exit}
                className={cn(
                  'pointer-events-auto flex items-start gap-2.5 pl-4 pr-2 py-2.5 rounded-2xl border shadow-xl text-sm backdrop-blur-sm',
                  style.classes
                )}
              >
                <Icon size={17} className={cn('shrink-0 mt-1.5', style.iconClass)} />
                <div className="flex-1 min-w-0 leading-snug py-1">
                  <span>{message}</span>
                  {action?.label && typeof action?.onClick === 'function' && (
                    <button
                      type="button"
                      onClick={() => {
                        removeToast(id);
                        action.onClick();
                      }}
                      className="ml-2 inline-flex font-semibold text-primary underline underline-offset-2 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                    >
                      {action.label}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(id)}
                  className="h-9 w-9 rounded-xl inline-flex items-center justify-center shrink-0 text-muted hover:text-foreground hover:bg-surface-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  aria-label="Dismiss notification"
                >
                  <X size={15} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { showToast: () => {}, removeToast: () => {} };
  }
  return ctx;
};
