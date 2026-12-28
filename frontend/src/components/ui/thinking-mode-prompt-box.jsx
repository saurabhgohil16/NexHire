import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUp, BrainCog, Mic, MicOff, Sparkles, Square, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

const MODES = [
  {
    id: 'think',
    label: 'Think',
    icon: BrainCog,
    placeholder: 'Walk through your reasoning step by step…',
    tone: 'text-primary bg-primary-soft border-primary/40',
  },
  {
    id: 'concise',
    label: 'Concise',
    icon: Zap,
    placeholder: 'Give a crisp, high-impact answer…',
    tone: 'text-info bg-info-soft border-info/40',
  },
  {
    id: 'deep',
    label: 'Deep Dive',
    icon: Sparkles,
    placeholder: 'Include architecture, edge cases & trade-offs…',
    tone: 'text-warning bg-warning-soft border-warning/40',
  },
];

/**
 * Auto-growing prompt box with animated Think / Concise / Deep Dive mode pills,
 * integrated voice mic button, and crisp ArrowUp send control.
 * Adapted from MC2 UI Thinking Mode Prompt Box for NexHire's AI Interview Studio.
 */
export default function ThinkingModePromptBox({
  value = '',
  onChange,
  onSubmit,
  disabled = false,
  loading = false,
  isListening = false,
  isSTTSupported = false,
  onMicToggle,
  statusLabel = 'Text & voice ready',
  maxLength = 4000,
  className,
  textareaRef: externalRef,
}) {
  const [mode, setMode] = useState(null);
  const internalRef = useRef(null);
  const textRef = externalRef || internalRef;
  const reduce = useReducedMotion();
  const inputId = useId();

  const activeMode = MODES.find((m) => m.id === mode);
  const canSend = !disabled && !loading && value.trim().length > 0;

  // Auto-grow textarea up to 180px
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value, textRef]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (canSend) onSubmit?.();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) onSubmit?.();
      }}
      className={cn(
        'neu-raised rounded-3xl p-2 transition-colors focus-within:ring-2 focus-within:ring-primary/25',
        className
      )}
    >
      <label htmlFor={inputId} className="sr-only">
        Interview answer
      </label>
      <textarea
        id={inputId}
        ref={textRef}
        rows={1}
        value={value}
        disabled={disabled}
        maxLength={maxLength}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        placeholder={activeMode?.placeholder || 'Type your answer, or use voice mode…'}
        className="block max-h-[180px] min-h-[48px] w-full resize-none bg-transparent px-3 pt-2.5 pb-1 text-[14.5px] leading-relaxed text-foreground outline-none placeholder:text-subtle disabled:opacity-50"
      />

      <div className="flex items-center gap-1.5 px-1 pt-1">
        {isSTTSupported && (
          <>
            <motion.button
              type="button"
              onClick={onMicToggle}
              disabled={disabled}
              whileTap={reduce ? undefined : { scale: 0.92 }}
              title={isListening ? 'Stop recording' : 'Start voice answer'}
              aria-label={isListening ? 'Stop recording' : 'Start voice answer'}
              className={cn(
                'grid size-8 shrink-0 place-items-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary',
                isListening
                  ? 'bg-destructive text-white animate-pulse'
                  : 'text-muted hover:bg-surface-muted hover:text-foreground'
              )}
            >
              {isListening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
            </motion.button>
            <div className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden="true" />
          </>
        )}

        <div role="group" aria-label="Answer style mode" className="flex min-w-0 items-center gap-1">
          {MODES.map((m) => {
            const on = mode === m.id;
            const Icon = m.icon;
            return (
              <motion.button
                key={m.id}
                type="button"
                layout={!reduce}
                aria-pressed={on}
                aria-label={m.label}
                onClick={() => {
                  setMode(on ? null : m.id);
                  textRef.current?.focus();
                }}
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                className={cn(
                  'inline-flex h-8 shrink-0 items-center gap-1.5 overflow-hidden rounded-full border px-2 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  on
                    ? m.tone
                    : 'border-transparent text-muted hover:bg-surface-muted hover:text-foreground'
                )}
              >
                <motion.span
                  animate={on && !reduce ? { rotate: [0, -14, 10, 0] } : { rotate: 0 }}
                  transition={{ duration: 0.42 }}
                  className="grid place-items-center"
                >
                  <Icon className="size-4" aria-hidden="true" />
                </motion.span>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.span
                      initial={reduce ? { opacity: 0 } : { opacity: 0, width: 0 }}
                      animate={reduce ? { opacity: 1 } : { opacity: 1, width: 'auto' }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, width: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden whitespace-nowrap"
                    >
                      {m.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          {loading ? (
            <span
              aria-label="Evaluating response"
              className="grid size-9 place-items-center rounded-full bg-surface-muted text-primary"
            >
              <Square className="size-3.5 fill-current animate-pulse" aria-hidden="true" />
            </span>
          ) : (
            <motion.button
              type="submit"
              aria-label="Send answer"
              disabled={!canSend}
              whileTap={reduce ? undefined : { scaleX: 1.06, scaleY: 0.9 }}
              className={cn(
                'grid size-9 place-items-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                canSend
                  ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover'
                  : 'bg-surface-muted text-subtle cursor-not-allowed'
              )}
            >
              <ArrowUp className="size-4" aria-hidden="true" />
            </motion.button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 px-2.5 pt-1.5 pb-0.5 text-[11px] text-subtle">
        <span className="truncate">{statusLabel}</span>
        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:inline">
            <kbd className="font-sans font-medium text-foreground/75">Enter</kbd> send ·{' '}
            <kbd className="font-sans font-medium text-foreground/75">Shift+Enter</kbd> newline
          </span>
          <span className="tabular-nums">
            {value.length} / {maxLength}
          </span>
        </div>
      </div>
    </form>
  );
}
