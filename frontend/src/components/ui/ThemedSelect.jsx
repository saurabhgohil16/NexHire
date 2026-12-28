import {
  Children,
  Fragment,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/animations/tokens';
import { cn } from '@/lib/utils';

function extractText(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (isValidElement(node)) return extractText(node.props?.children);
  return '';
}

function collectOptions(children, acc = []) {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (
      child.type === Fragment ||
      (Array.isArray(child.props?.children) && child.type !== 'option')
    ) {
      collectOptions(child.props?.children, acc);
      return;
    }
    if (child.type === 'option') {
      const label = extractText(child.props?.children).trim();
      const rawVal = child.props?.value;
      const value = rawVal !== undefined ? String(rawVal) : label;
      acc.push({
        value,
        label: label || value,
        disabled: Boolean(child.props?.disabled),
      });
    }
  });
  return acc;
}

const triggerBase =
  'neu-inset w-full text-foreground rounded-xl text-sm transition-[box-shadow,border-color,transform] duration-150 focus:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25 aria-[expanded=true]:border-primary aria-[expanded=true]:ring-2 aria-[expanded=true]:ring-primary/20 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/20 disabled:opacity-50 disabled:cursor-not-allowed';

const ThemedSelect = forwardRef(
  (
    {
      className,
      children,
      value,
      defaultValue,
      onChange,
      disabled = false,
      name,
      id,
      placeholder = 'Select an option',
      'aria-label': ariaLabel,
      'aria-invalid': ariaInvalid,
      ...rest
    },
    ref
  ) => {
    const generatedId = useId();
    const listboxId = `listbox-${generatedId.replace(/:/g, '')}`;
    const reduceMotion = useReducedMotion();

    const containerRef = useRef(null);
    const buttonRef = useRef(null);
    const menuRef = useRef(null);

    const options = useMemo(() => collectOptions(children), [children]);
    const isControlled = value !== undefined;
    const [internalValue, setInternalValue] = useState(
      defaultValue !== undefined ? String(defaultValue) : options[0]?.value ?? ''
    );
    const selectedValue = isControlled ? String(value ?? '') : internalValue;

    const [open, setOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 0, openUp: false });

    const selectedOption = options.find((o) => o.value === selectedValue) || options[0];

    // Sync forwarded ref to trigger button
    useEffect(() => {
      if (!ref) return;
      if (typeof ref === 'function') ref(buttonRef.current);
      else ref.current = buttonRef.current;
    }, [ref]);

    const updatePosition = useCallback(() => {
      const el = buttonRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < 256 && rect.top > 256;
      setMenuPos({
        top: openUp ? rect.top - 6 : rect.bottom + 6,
        left: rect.left,
        width: rect.width,
        openUp,
      });
    }, []);

    // Reposition portal on scroll/resize while open
    useEffect(() => {
      if (!open) return undefined;
      updatePosition();
      const onScrollOrResize = () => updatePosition();
      window.addEventListener('resize', onScrollOrResize);
      window.addEventListener('scroll', onScrollOrResize, true);
      return () => {
        window.removeEventListener('resize', onScrollOrResize);
        window.removeEventListener('scroll', onScrollOrResize, true);
      };
    }, [open, updatePosition]);

    // Close on outside click (checking both trigger and portal menu)
    useEffect(() => {
      if (!open) return undefined;
      const handleOutside = (e) => {
        if (
          containerRef.current?.contains(e.target) ||
          menuRef.current?.contains(e.target)
        ) {
          return;
        }
        setOpen(false);
      };
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      return () => {
        document.removeEventListener('mousedown', handleOutside);
        document.removeEventListener('touchstart', handleOutside);
      };
    }, [open]);

    const openMenu = () => {
      if (disabled) return;
      updatePosition();
      const currentIdx = options.findIndex((o) => o.value === selectedValue);
      setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);
      setOpen(true);
    };

    const commitSelect = (opt) => {
      if (!opt || opt.disabled) return;
      if (!isControlled) setInternalValue(opt.value);
      onChange?.({
        target: { value: opt.value, name },
        currentTarget: { value: opt.value, name },
      });
      setOpen(false);
      buttonRef.current?.focus();
    };

    const handleKeyDown = (e) => {
      if (disabled) return;
      if (!open) {
        if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
          e.preventDefault();
          openMenu();
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          let next = prev + 1;
          while (next < options.length && options[next]?.disabled) next += 1;
          return next < options.length ? next : prev;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          let next = prev - 1;
          while (next >= 0 && options[next]?.disabled) next -= 1;
          return next >= 0 ? next : prev;
        });
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (highlightedIndex >= 0 && options[highlightedIndex]) {
          commitSelect(options[highlightedIndex]);
        }
      } else if (e.key === 'Tab') {
        setOpen(false);
      }
    };

    const portalMenu =
      typeof document !== 'undefined'
        ? createPortal(
            <AnimatePresence>
              {open && options.length > 0 && (
                <motion.ul
                  ref={menuRef}
                  id={listboxId}
                  role="listbox"
                  aria-label={ariaLabel}
                  style={{
                    position: 'fixed',
                    left: menuPos.left,
                    width: menuPos.width,
                    ...(menuPos.openUp
                      ? { bottom: window.innerHeight - menuPos.top }
                      : { top: menuPos.top }),
                  }}
                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, y: menuPos.openUp ? 6 : -6, scaleY: 0.92, scaleX: 1.02 }
                  }
                  animate={{ opacity: 1, y: 0, scaleY: 1, scaleX: 1 }}
                  exit={
                    reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: menuPos.openUp ? 4 : -4, scaleY: 0.95, scaleX: 1.01 }
                  }
                  transition={{ duration: MOTION_DURATION.micro, ease: MOTION_EASE.snappy }}
                  className={cn(
                    'z-[220] max-h-64 overflow-y-auto rounded-xl border border-border bg-surface/95 backdrop-blur-md p-1.5 shadow-elevated',
                    'ring-1 ring-black/5 dark:ring-white/5',
                    menuPos.openUp ? 'origin-bottom' : 'origin-top'
                  )}
                >
                  {options.map((opt, idx) => {
                    const isSelected = opt.value === selectedValue;
                    const isHighlighted = idx === highlightedIndex;
                    return (
                      <li
                        key={`${opt.value}-${idx}`}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={opt.disabled || undefined}
                        onMouseEnter={() => !opt.disabled && setHighlightedIndex(idx)}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => commitSelect(opt)}
                        className={cn(
                          'flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors duration-100 select-none',
                          opt.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer',
                          isSelected
                            ? 'bg-primary-soft text-primary font-medium'
                            : isHighlighted
                            ? 'bg-surface-muted text-foreground'
                            : 'text-foreground/90 hover:bg-surface-muted'
                        )}
                      >
                        <span className="truncate">{opt.label}</span>
                        {isSelected && <Check size={14} className="shrink-0 text-primary" />}
                      </li>
                    );
                  })}
                </motion.ul>
              )}
            </AnimatePresence>,
            document.body
          )
        : null;

    return (
      <div
        ref={containerRef}
        className={cn('relative w-full shrink-0', className)}
      >
        <button
          ref={buttonRef}
          id={id}
          name={name}
          type="button"
          role="combobox"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-invalid={ariaInvalid}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          onClick={() => (open ? setOpen(false) : openMenu())}
          onKeyDown={handleKeyDown}
          className={cn(
            triggerBase,
            'h-10 px-3.5 flex items-center justify-between gap-2 text-left cursor-pointer select-none active:scale-x-[1.02] active:scale-y-[0.95]'
          )}
          {...rest}
        >
          <span className={cn('truncate', !selectedOption && 'text-subtle')}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronDown
            size={15}
            aria-hidden="true"
            className={cn(
              'shrink-0 text-subtle transition-transform duration-200',
              open && 'rotate-180 text-primary'
            )}
          />
        </button>
        {portalMenu}
      </div>
    );
  }
);

ThemedSelect.displayName = 'Select';

export default ThemedSelect;
