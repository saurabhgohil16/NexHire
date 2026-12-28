import { useRef } from 'react';
import { cn } from '@/lib/utils';

/**
 * Lightweight monospace code editor with synced line numbers and Tab indentation.
 * Keeps bundle size minimal without pulling in Monaco Editor.
 */
const CodeEditor = ({ value, onChange, language = 'python', disabled = false, className }) => {
  const gutterRef = useRef(null);
  const textareaRef = useRef(null);

  const lineCount = Math.max(1, String(value || '').split('\n').length);

  const syncScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = textareaRef.current;
      if (!el) return;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const indent = language === 'python' ? '    ' : '    ';
      const next = `${value.slice(0, start)}${indent}${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        el.selectionStart = start + indent.length;
        el.selectionEnd = start + indent.length;
      });
    }
  };

  return (
    <div
      className={cn(
        'flex font-mono text-[13px] leading-6 bg-background border border-border rounded-xl overflow-hidden',
        className
      )}
    >
      {/* Line number gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="select-none overflow-hidden py-3 px-3 text-right bg-surface-muted/70 border-r border-border text-subtle min-w-[44px] shrink-0"
      >
        {Array.from({ length: lineCount }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>

      {/* Editor surface */}
      <textarea
        ref={textareaRef}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onScroll={syncScroll}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        aria-label={`${language} code editor`}
        className="flex-1 w-full h-full min-h-[320px] resize-none bg-transparent text-foreground py-3 px-4 focus:outline-none whitespace-pre overflow-auto"
      />
    </div>
  );
};

export default CodeEditor;

