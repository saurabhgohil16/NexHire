import { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Check,
  Wand2,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from 'lucide-react';
import { Badge, Button, Card, SectionHeader } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';
import { buildResumeImprovementPrompt } from '@/utils/resumePromptGenerator';
import { cn } from '@/lib/utils';

const COPY_SUCCESS_MSG = 'Prompt copied successfully!';

function fallbackCopyWithTextarea(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return ok;
}

const ResumeImprovementPromptCard = ({ analysis, loading = false }) => {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [copyError, setCopyError] = useState('');
  const [showFallbackBox, setShowFallbackBox] = useState(false);
  const fallbackRef = useRef(null);

  const { prompt, wordCount, charCount, hasExtractedText } = useMemo(
    () => buildResumeImprovementPrompt(analysis),
    [analysis]
  );

  const isDisabled = loading || !prompt;

  const handleCopyPrompt = async () => {
    if (isDisabled) return;
    setCopyError('');

    let succeeded = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(prompt);
        succeeded = true;
      } catch {
        succeeded = false;
      }
    }

    if (!succeeded) {
      succeeded = fallbackCopyWithTextarea(prompt);
    }

    if (succeeded) {
      setCopied(true);
      setShowFallbackBox(false);
      showToast(COPY_SUCCESS_MSG, 'success');
      window.setTimeout(() => setCopied(false), 2600);
      return;
    }

    setCopyError(
      'Automatic clipboard access was blocked by your browser. The complete prompt is selected below — press Ctrl+C (or Cmd+C) to copy it.'
    );
    setShowFallbackBox(true);
    setExpanded(true);
    showToast('Press Ctrl+C / Cmd+C to copy the selected prompt.', 'warning');
    window.setTimeout(() => {
      if (fallbackRef.current) {
        fallbackRef.current.focus();
        fallbackRef.current.select();
        fallbackRef.current.setSelectionRange(0, prompt.length);
      }
    }, 30);
  };

  return (
    <Card className="p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="mt-0.5 p-2 rounded-xl bg-primary-soft border border-primary/20 text-primary shrink-0">
            <Wand2 size={16} />
          </div>
          <SectionHeader
            title="Your Resume Improvement Prompt"
            description="Your personalized AI prompt is ready. Copy it and use it with your preferred AI assistant to improve your resume."
          />
        </div>

        <Button
          type="button"
          variant={copied ? 'secondary' : 'primary'}
          size="md"
          disabled={isDisabled}
          onClick={handleCopyPrompt}
          className="w-full sm:w-auto shrink-0"
          data-testid="copy-complete-prompt-btn"
        >
          {copied ? (
            <>
              <Check size={15} className="text-success" />
              {COPY_SUCCESS_MSG}
            </>
          ) : (
            <>
              <Copy size={15} />
              {loading ? 'Generating Prompt…' : 'Copy Complete Prompt'}
            </>
          )}
        </Button>
      </div>

      {/* Metadata strip */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge variant="neutral">{wordCount.toLocaleString()} words</Badge>
        <Badge variant="neutral">{charCount.toLocaleString()} characters</Badge>
        {analysis?.targetRole && (
          <Badge variant="primary">Target: {analysis.targetRole}</Badge>
        )}
        {!hasExtractedText && prompt && (
          <Badge variant="warning">
            <AlertTriangle size={12} className="mr-1 inline" />
            Original resume text unavailable
          </Badge>
        )}
      </div>

      {copyError && (
        <div
          role="alert"
          className="rounded-xl border border-warning/30 bg-warning-soft/50 px-4 py-3 text-xs text-foreground leading-relaxed"
        >
          {copyError}
        </div>
      )}

      {/* Prompt Preview / Selectable Fallback */}
      {!prompt ? (
        <div className="rounded-xl border border-border bg-surface-muted/40 px-4 py-6 text-center text-sm text-muted">
          {loading
            ? 'Preparing your personalized prompt from your resume analysis…'
            : 'Complete a resume analysis to generate your personalized improvement prompt.'}
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-subtle uppercase tracking-wider">
              Prompt Preview
            </span>
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline cursor-pointer"
            >
              {expanded ? (
                <>
                  <ChevronUp size={14} />
                  Compact Preview
                </>
              ) : (
                <>
                  <ChevronDown size={14} />
                  Show Full Preview
                </>
              )}
            </button>
          </div>

          {showFallbackBox ? (
            <textarea
              ref={fallbackRef}
              readOnly
              value={prompt}
              rows={14}
              aria-label="Complete resume improvement prompt"
              className="w-full rounded-xl border border-border bg-surface-muted/60 p-4 font-mono text-xs leading-relaxed text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y"
              onFocus={(e) => e.currentTarget.select()}
            />
          ) : (
            <div
              className={cn(
                'relative rounded-xl border border-border bg-surface-muted/50 overflow-hidden',
                expanded ? '' : 'max-h-72 overflow-y-auto'
              )}
            >
              <pre
                data-testid="resume-prompt-preview"
                className="p-4 font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap break-words select-text"
              >
                {prompt}
              </pre>
            </div>
          )}

          <p className="text-[11px] text-subtle">
            Includes your extracted resume text, target role, actual scores, identified gaps, actionable improvements, and strict anti-hallucination instructions.
          </p>
        </div>
      )}
    </Card>
  );
};

export default ResumeImprovementPromptCard;
