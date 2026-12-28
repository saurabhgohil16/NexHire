import { forwardRef, useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Loader2, Search, X } from 'lucide-react';
import { MOTION_SPRING } from '@/lib/animations/tokens';
import { cn } from '@/lib/utils';
import ThemedSelect from '@/components/ui/ThemedSelect';
import { CountUpNumber } from '@/components/ui/count-up-stats';
import TextEffect from '@/components/ui/text-effect';

/* ── Button ─────────────────────────────────────────────────────────────────── */
const BUTTON_VARIANTS = {
  primary:
    'bg-primary text-primary-foreground hover:bg-primary-hover shadow-[0_2px_10px_-3px_rgb(var(--nh-primary)/0.36)] disabled:opacity-50',
  secondary:
    'neu-btn-secondary hover:border-border-strong hover:text-foreground disabled:opacity-50',
  soft:
    'neu-btn-soft hover:opacity-90 disabled:opacity-50',
  ghost:
    'neu-btn-ghost bg-transparent text-muted hover:text-foreground disabled:opacity-50',
  destructive:
    'neu-btn-destructive hover:opacity-95 disabled:opacity-50',
};

const BUTTON_SIZES = {
  sm: 'h-9 px-3.5 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
};

export const Button = forwardRef(
  ({ variant = 'primary', size = 'md', loading = false, className, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.secondary,
        BUTTON_SIZES[size] || BUTTON_SIZES.md,
        className
      )}
      {...props}
    >
      {loading && <Loader2 size={15} className="animate-spin shrink-0" />}
      {children}
    </button>
  )
);
Button.displayName = 'Button';

/* ── IconButton ─────────────────────────────────────────────────────────────── */
export const IconButton = forwardRef(
  ({ className, size = 'md', variant = 'secondary', ...props }, ref) => {
    const sizes = {
      sm: 'h-9 w-9 rounded-lg',
      md: 'h-10 w-10 rounded-full',
      lg: 'h-11 w-11 rounded-full',
    };
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center transition-all duration-150 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
          variant === 'ghost'
            ? 'neu-btn-ghost text-muted hover:text-foreground'
            : variant === 'destructive'
            ? 'neu-btn-destructive'
            : 'neu-raised-sm text-foreground hover:text-primary',
          sizes[size] || sizes.md,
          className
        )}
        {...props}
      />
    );
  }
);
IconButton.displayName = 'IconButton';

/* ── Input / Textarea / Select ──────────────────────────────────────────────── */
const fieldBase =
  'neu-inset w-full text-foreground rounded-xl text-sm placeholder:text-subtle transition-[box-shadow,border-color] duration-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/20 disabled:opacity-50 disabled:cursor-not-allowed';

export const Input = forwardRef(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(fieldBase, 'h-10 px-3.5', className)} {...props} />
));
Input.displayName = 'Input';

export const Textarea = forwardRef(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(fieldBase, 'px-3.5 py-2.5 resize-none', className)} {...props} />
));
Textarea.displayName = 'Textarea';

export const Select = ThemedSelect;

/* ── SearchBar ──────────────────────────────────────────────────────────────── */
export const SearchBar = ({ value, onChange, placeholder = 'Search...', className }) => (
  <div className={cn('relative', className)}>
    <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle pointer-events-none" />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={cn(fieldBase, 'h-10 pl-9 pr-9')}
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="Clear search"
        className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg inline-flex items-center justify-center text-subtle hover:text-foreground hover:bg-surface-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <X size={14} />
      </button>
    )}
  </div>
);

/* ── Badge ──────────────────────────────────────────────────────────────────── */
const BADGE_VARIANTS = {
  neutral: 'bg-surface-muted text-muted border-border',
  primary: 'bg-primary-soft text-primary border-primary/20',
  success: 'bg-success-soft text-success border-success/20',
  warning: 'bg-warning-soft text-warning border-warning/20',
  destructive: 'bg-destructive-soft text-destructive border-destructive/20',
  info: 'bg-info-soft text-info border-info/20',
};

export const Badge = ({ variant = 'neutral', className, children }) => (
  <span
    className={cn(
      'neu-badge inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-medium whitespace-nowrap',
      BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral,
      className
    )}
  >
    {children}
  </span>
);

/* ── Avatar ─────────────────────────────────────────────────────────────────── */
export const Avatar = ({ name = 'U', size = 'md', className }) => {
  const initials = String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';
  const sizes = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-xs',
    lg: 'w-11 h-11 text-sm',
  };
  return (
    <span
      className={cn(
        'neu-raised-sm inline-flex items-center justify-center rounded-full text-primary font-semibold shrink-0 select-none',
        sizes[size] || sizes.md,
        className
      )}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
};

/* ── Card ───────────────────────────────────────────────────────────────────── */
export const Card = ({ className, children, ...props }) => (
  <div
    className={cn(
      'neu-raised rounded-2xl',
      className
    )}
    {...props}
  >
    {children}
  </div>
);

/* ── StatCard ───────────────────────────────────────────────────────────────── */
const STAT_TONES = {
  primary: 'text-primary',
  success: 'text-success',
  warning: 'text-warning',
  destructive: 'text-destructive',
  info: 'text-info',
};

export const StatCard = ({ icon: Icon, label, value, sub, tone = 'primary', className }) => (
  <Card className={cn('p-5', className)}>
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-subtle uppercase tracking-wider">{label}</p>
        <p className="mt-2 font-display text-2xl font-bold text-foreground tabular-nums leading-none">
          <CountUpNumber value={value} duration={950} />
        </p>
        {sub && <p className="mt-1.5 text-xs text-muted">{sub}</p>}
      </div>
      {Icon && (
        <div className={cn('neu-raised-sm p-2.5 rounded-xl shrink-0', STAT_TONES[tone] || STAT_TONES.primary)}>
          <Icon size={18} />
        </div>
      )}
    </div>
  </Card>
);

/* ── ProgressBar ────────────────────────────────────────────────────────────── */
export const ProgressBar = ({ value = 0, max = 100, className, barClassName }) => {
  const pct = Math.min(100, Math.max(0, max > 0 ? (value / max) * 100 : 0));
  return (
    <div className={cn('neu-inset w-full h-2.5 rounded-full overflow-hidden', className)}>
      <div
        className={cn('h-full rounded-full bg-primary transition-all duration-500', barClassName)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

/* ── ProgressRing ───────────────────────────────────────────────────────────── */
export const ProgressRing = ({ score = 0, max = 10, size = 72, strokeWidth = 5, label }) => {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(1, Math.max(0, max > 0 ? score / max : 0));
  const offset = circumference - pct * circumference;

  const strokeClass =
    pct >= 0.8
      ? 'stroke-success'
      : pct >= 0.6
      ? 'stroke-primary'
      : pct >= 0.4
      ? 'stroke-warning'
      : 'stroke-destructive';

  const textClass =
    pct >= 0.8
      ? 'text-success'
      : pct >= 0.6
      ? 'text-primary'
      : pct >= 0.4
      ? 'text-warning'
      : 'text-destructive';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-surface-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cn('transition-all duration-700', strokeClass)}
        />
      </svg>
      <span className={cn('absolute font-display font-bold tabular-nums', size >= 80 ? 'text-xl' : 'text-xs', textClass)}>
        {label ?? score}
      </span>
    </div>
  );
};

/* ── Skeleton ───────────────────────────────────────────────────────────────── */
export const Skeleton = ({ className }) => (
  <div className={cn('animate-pulse rounded-xl bg-surface-muted', className)} />
);

/* ── Tabs (with gliding pill animation) ─────────────────────────────────────── */
export const Tabs = ({ items = [], value, onChange, className }) => {
  const tabGroupId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <div
      role="tablist"
      className={cn(
        'neu-tab-track inline-flex max-w-full items-center gap-1 overflow-x-auto nh-no-scrollbar p-1 rounded-xl',
        className
      )}
    >
      {items.map((item) => {
        const active = value === item.value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'relative isolate px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-transform duration-150 active:scale-x-[1.04] active:scale-y-[0.93]',
              active ? 'text-foreground' : 'text-muted hover:text-foreground'
            )}
          >
            {active && (
              <motion.span
                layoutId={reduceMotion ? undefined : `tab-pill-${tabGroupId}`}
                transition={MOTION_SPRING.snappy}
                aria-hidden="true"
                className="neu-tab-active absolute inset-0 -z-10 rounded-lg"
              />
            )}
            <span className="relative z-10">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};

/* ── PageHeader & SectionHeader ─────────────────────────────────────────────── */
export const PageHeader = ({ title, description, action, className }) => (
  <div className={cn('flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4', className)}>
    <div className="min-w-0">
      <h1 className="font-display text-[clamp(1.375rem,2.4vw,1.75rem)] leading-tight font-bold tracking-tight text-foreground">
        {typeof title === 'string' ? (
          <TextEffect as="span" preset="rise" per="word" stagger={0.035}>
            {title}
          </TextEffect>
        ) : (
          title
        )}
      </h1>
      {description && <p className="text-sm text-muted mt-1">{description}</p>}
    </div>
    {action && <div className="w-full sm:w-auto max-w-full min-w-0 sm:shrink-0">{action}</div>}
  </div>
);

export const SectionHeader = ({ title, description, action, className }) => (
  <div className={cn('flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3', className)}>
    <div className="min-w-0">
      <h2 className="font-display text-base font-semibold text-foreground">{title}</h2>
      {description && <p className="text-xs text-subtle mt-0.5">{description}</p>}
    </div>
    {action && <div className="max-w-full shrink-0 self-start sm:self-auto">{action}</div>}
  </div>
);

/* ── Switch (with squash & stretch toggle spring) ───────────────────────────── */
export const Switch = ({ checked, onChange, label, className }) => {
  const reduceMotion = useReducedMotion();

  return (
    <motion.button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      whileTap={reduceMotion ? undefined : { scaleX: 1.06, scaleY: 0.92 }}
      transition={MOTION_SPRING.snappy}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 items-center rounded-full p-1 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        checked
          ? 'justify-end bg-primary border border-primary/80 shadow-sm'
          : 'justify-start neu-inset',
        className
      )}
    >
      <motion.span
        layout={!reduceMotion}
        whileTap={reduceMotion ? undefined : { scaleX: 1.32, scaleY: 0.84 }}
        transition={{ type: 'spring', stiffness: 520, damping: 28, mass: 0.7 }}
        className="inline-block h-4 w-4 rounded-full bg-white shadow-sm"
      />
    </motion.button>
  );
};
