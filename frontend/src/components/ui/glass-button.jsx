import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

const SIZE_CLASSES = {
  sm: { button: 'text-sm font-medium', text: 'px-4 py-2 gap-1.5' },
  default: { button: 'text-sm font-medium', text: 'px-6 py-3 gap-2' },
  lg: { button: 'text-base font-medium', text: 'px-7 py-3.5 gap-2' },
  icon: { button: 'h-10 w-10', text: 'flex h-10 w-10 items-center justify-center' },
};

/**
 * Reusable Liquid Glass button adapted from MC2 UI to NexHire RGB design tokens.
 * Supports light and dark themes cleanly with zero extra dependencies.
 */
export const GlassButton = forwardRef(
  ({ className, contentClassName, children, size = 'default', type = 'button', ...props }, ref) => {
    const sz = SIZE_CLASSES[size] || SIZE_CLASSES.default;
    return (
      <span className={cn('glass-button-wrap rounded-full', className)}>
        <button
          ref={ref}
          type={type}
          className={cn(
            'glass-button relative isolate inline-flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:pointer-events-none',
            sz.button
          )}
          {...props}
        >
          <span className={cn('glass-button-text', sz.text, contentClassName)}>{children}</span>
        </button>
      </span>
    );
  }
);

GlassButton.displayName = 'GlassButton';

export default GlassButton;
