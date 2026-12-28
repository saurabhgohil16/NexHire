import { AlertTriangle, RefreshCw, Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Orb } from '@/components/ui/thinking-orbs';

export const LoadingState = ({ message = 'Loading...', state = 'reasoning', variant = 'twins', size = 44, className }) => (
  <div className={cn('flex flex-col items-center justify-center py-20 gap-3 text-muted', className)}>
    <Orb state={state} variant={variant} size={size} className="text-primary" label={message} />
    <p className="text-sm">{message}</p>
  </div>
);

export const ErrorState = ({ message = 'Something went wrong.', onRetry, className }) => (
  <div className={cn('flex flex-col items-center justify-center py-20 gap-4 text-center px-4', className)}>
    <div className="w-11 h-11 rounded-2xl bg-destructive-soft border border-destructive/20 flex items-center justify-center">
      <AlertTriangle size={20} className="text-destructive" />
    </div>
    <p className="text-sm text-foreground max-w-md">{message}</p>
    {typeof onRetry === 'function' && (
      <button
        type="button"
        onClick={onRetry}
        className="neu-btn-secondary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-foreground transition hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <RefreshCw size={14} />
        Try again
      </button>
    )}
  </div>
);

export const EmptyState = ({ icon: Icon = Inbox, title, description, action, className }) => (
  <div className={cn('flex flex-col items-center justify-center py-12 text-center px-4', className)}>
    <div className="neu-inset w-11 h-11 rounded-2xl flex items-center justify-center mb-3">
      <Icon size={20} className="text-subtle" />
    </div>
    {title && <p className="text-sm font-semibold text-foreground">{title}</p>}
    {description && <p className="text-xs text-muted mt-1 max-w-sm leading-relaxed">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
