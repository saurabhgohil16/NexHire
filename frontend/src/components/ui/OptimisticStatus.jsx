import { Loader2, Check, AlertCircle, RotateCcw } from 'lucide-react';
import { MUTATION_STATUS } from '@/lib/optimistic';
import { cn } from '@/lib/utils';

/**
 * Subtle, accessible status indicator for optimistic saves and background sync.
 * Shows nothing when idle so the interface stays uncluttered.
 */
export function OptimisticStatus({
  status = MUTATION_STATUS.IDLE,
  pendingLabel = 'Saving…',
  confirmedLabel = 'Saved',
  failedLabel = 'Reverted',
  onRetry,
  className,
}) {
  if (status === MUTATION_STATUS.IDLE) return null;

  const isBusy =
    status === MUTATION_STATUS.PENDING || status === MUTATION_STATUS.RETRYING;
  const isConfirmed = status === MUTATION_STATUS.CONFIRMED;
  const isError =
    status === MUTATION_STATUS.FAILED || status === MUTATION_STATUS.REVERTED;

  return (
    <span
      role="status"
      aria-live="polite"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-opacity duration-200',
        isBusy && 'border-primary/25 bg-primary-soft/60 text-primary',
        isConfirmed && 'border-success/30 bg-success-soft/60 text-success',
        isError && 'border-destructive/30 bg-destructive-soft/70 text-destructive',
        className
      )}
    >
      {isBusy && (
        <>
          <Loader2 size={11} className="animate-spin shrink-0" aria-hidden="true" />
          <span>{status === MUTATION_STATUS.RETRYING ? 'Retrying…' : pendingLabel}</span>
        </>
      )}
      {isConfirmed && (
        <>
          <Check size={11} className="shrink-0" aria-hidden="true" />
          <span>{confirmedLabel}</span>
        </>
      )}
      {isError && (
        <>
          <AlertCircle size={11} className="shrink-0" aria-hidden="true" />
          <span>{failedLabel}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="ml-1 inline-flex items-center gap-0.5 underline underline-offset-2 hover:opacity-80 focus-visible:outline-none"
            >
              <RotateCcw size={10} aria-hidden="true" />
              Retry
            </button>
          )}
        </>
      )}
    </span>
  );
}

export default OptimisticStatus;
