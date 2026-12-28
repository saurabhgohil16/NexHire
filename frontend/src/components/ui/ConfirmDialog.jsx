import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, X } from 'lucide-react';
import { MOTION_VARIANTS } from '@/lib/animations/tokens';

const ConfirmDialog = ({
  open,
  title = 'Are you sure?',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  const titleId = useId();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCancel?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onCancel]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="confirm-backdrop"
          initial={reduceMotion ? false : MOTION_VARIANTS.backdrop.initial}
          animate={MOTION_VARIANTS.backdrop.animate}
          exit={MOTION_VARIANTS.backdrop.exit}
          onClick={onCancel}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4"
        >
          <motion.div
            key="confirm-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={reduceMotion ? false : MOTION_VARIANTS.modal.initial}
            animate={MOTION_VARIANTS.modal.animate}
            exit={reduceMotion ? { opacity: 0 } : MOTION_VARIANTS.modal.exit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm neu-raised rounded-2xl p-6 shadow-elevated"
          >
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {destructive && (
                  <div className="p-2 rounded-xl bg-destructive-soft text-destructive shrink-0">
                    <AlertTriangle size={16} />
                  </div>
                )}
                <h2 id={titleId} className="font-display text-base font-semibold text-foreground">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onCancel}
                className="h-9 w-9 -mr-2 -mt-2 rounded-xl inline-flex items-center justify-center text-subtle hover:text-foreground hover:bg-surface-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>

            {description && (
              <p className="text-sm text-muted leading-relaxed mb-6">{description}</p>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[38px] px-4 py-2 rounded-xl neu-btn-secondary text-foreground text-sm font-medium transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`min-h-[38px] px-4 py-2 rounded-xl text-white text-sm font-medium transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                  destructive
                    ? 'bg-destructive hover:opacity-90 focus-visible:ring-destructive'
                    : 'bg-primary hover:bg-primary-hover focus-visible:ring-primary'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default ConfirmDialog;
