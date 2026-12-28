import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Sparkles } from 'lucide-react';

const PHASE_MESSAGES = {
  question: [
    'Preparing your next interview question…',
    'Selecting a relevant topic…',
    'Building a question based on your interview level…',
    'Preparing a realistic interview scenario…',
  ],
  followup: [
    'Reviewing your previous answer…',
    'Identifying an interesting follow-up…',
    'Preparing your next challenge…',
  ],
  evaluation: [
    'Analyzing your response…',
    'Checking technical accuracy…',
    'Evaluating your explanation…',
    'Preparing your feedback…',
  ],
};

/**
 * Contextual animated status indicator shown while waiting on real AI requests.
 * Displays rotating progress labels only — never fake percentages or hidden reasoning.
 */
export default function AIThinkingStatus({ phase = 'question' }) {
  const messages = PHASE_MESSAGES[phase] || PHASE_MESSAGES.question;
  const reduceMotion = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    setIdx(0);
    setIsSlow(false);

    const rotTimer = setInterval(() => {
      setIdx((prev) => (prev + 1) % messages.length);
    }, 2800);

    const slowTimer = setTimeout(() => {
      setIsSlow(true);
    }, 8000);

    return () => {
      clearInterval(rotTimer);
      clearTimeout(slowTimer);
    };
  }, [phase, messages.length]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-start gap-3 mb-4"
    >
      <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 mt-0.5">
        <Sparkles size={14} className={reduceMotion ? undefined : 'animate-pulse'} />
      </div>
      <div className="neu-raised rounded-2xl rounded-tl-sm px-4 py-3 max-w-[85%]">
        <div className="flex items-center gap-3">
          <div className="flex gap-1 items-center shrink-0" aria-hidden="true">
            <span
              className={`w-1.5 h-1.5 bg-primary rounded-full ${
                reduceMotion ? 'opacity-80' : 'animate-bounce [animation-delay:0ms]'
              }`}
            />
            <span
              className={`w-1.5 h-1.5 bg-primary rounded-full ${
                reduceMotion ? 'opacity-60' : 'animate-bounce [animation-delay:150ms]'
              }`}
            />
            <span
              className={`w-1.5 h-1.5 bg-primary rounded-full ${
                reduceMotion ? 'opacity-40' : 'animate-bounce [animation-delay:300ms]'
              }`}
            />
          </div>

          <div className="min-h-[1.25rem] overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={`${phase}-${idx}`}
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: 0.22 }}
                className="block text-sm text-muted font-medium"
              >
                {messages[idx]}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>

        {isSlow && (
          <p className="text-[11px] text-subtle mt-1.5">
            This is taking a little longer than usual — still waiting for the AI provider…
          </p>
        )}
      </div>
    </div>
  );
}
