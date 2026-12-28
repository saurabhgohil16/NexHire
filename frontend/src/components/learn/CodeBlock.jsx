import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';

const KEYWORDS =
  /\b(import|from|export|default|const|let|var|function|return|if|else|for|while|def|class|public|private|static|void|int|long|double|float|char|new|try|catch|async|await|yield|include|using|namespace|SELECT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|CREATE|INDEX|ON|AVG|DESC|AS|AND|OR|NOT|true|false|null|None)\b/g;

/**
 * Lightweight, zero-dependency code block with basic keyword/comment highlighting and copy button.
 */
const highlightLine = (line) => {
  const parts = [];
  // Detect single-line comments
  const commentIdx = Math.min(
    line.indexOf('//') === -1 ? Infinity : line.indexOf('//'),
    line.trimStart().startsWith('#') ? line.indexOf('#') : Infinity
  );
  const codePart = commentIdx !== Infinity ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx !== Infinity ? line.slice(commentIdx) : '';

  let last = 0;
  KEYWORDS.lastIndex = 0;
  let match;
  while ((match = KEYWORDS.exec(codePart)) !== null) {
    if (match.index > last) {
      parts.push(codePart.slice(last, match.index));
    }
    parts.push(
      <span key={`${match.index}-${match[0]}`} className="text-indigo-500 dark:text-indigo-400 font-medium">
        {match[0]}
      </span>
    );
    last = match.index + match[0].length;
  }
  if (last < codePart.length) parts.push(codePart.slice(last));
  if (commentPart) {
    parts.push(
      <span key="comment" className="text-subtle italic">
        {commentPart}
      </span>
    );
  }
  return parts.length > 0 ? parts : ' ';
};

const CodeBlock = ({ code, language = 'text', className }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const lines = String(code || '').split('\n');

  return (
    <div className={cn('rounded-xl border border-border overflow-hidden bg-surface-muted/70', className)}>
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-surface-muted">
        <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-subtle">
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted hover:text-foreground transition-colors"
        >
          {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-[13px] leading-6 font-mono text-foreground">
        <code>
          {lines.map((line, i) => (
            <div key={i}>{highlightLine(line)}</div>
          ))}
        </code>
      </pre>
    </div>
  );
};

export default CodeBlock;
