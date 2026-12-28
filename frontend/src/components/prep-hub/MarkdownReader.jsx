import { Fragment } from 'react';

function renderInline(text) {
  const parts = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(<Fragment key={key++}>{text.slice(lastIndex, match.index)}</Fragment>);
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key++} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key++}
          className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[12px] font-mono text-primary"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(<Fragment key={key++}>{text.slice(lastIndex)}</Fragment>);
  }
  return parts;
}

/**
 * Lightweight, XSS-safe Markdown renderer (zero HTML injection / zero new deps).
 */
const MarkdownReader = ({ content }) => {
  if (!content) return null;
  const lines = String(content).split(/\r?\n/);
  const blocks = [];
  let listItems = [];

  const flushList = (idx) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${idx}`} className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground leading-relaxed">
          {listItems.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (line === '---' || line === '***') {
      flushList(idx);
      blocks.push(<hr key={`hr-${idx}`} className="border-border/60 my-4" />);
      return;
    }
    if (line.startsWith('#### ')) {
      flushList(idx);
      blocks.push(
        <h4 key={`h4-${idx}`} className="text-sm font-semibold text-foreground pt-2">
          {renderInline(line.slice(5))}
        </h4>
      );
      return;
    }
    if (line.startsWith('### ')) {
      flushList(idx);
      blocks.push(
        <h3 key={`h3-${idx}`} className="text-base font-semibold text-foreground pt-3">
          {renderInline(line.slice(4))}
        </h3>
      );
      return;
    }
    if (line.startsWith('## ')) {
      flushList(idx);
      blocks.push(
        <h2 key={`h2-${idx}`} className="text-lg font-bold text-foreground pt-3">
          {renderInline(line.slice(3))}
        </h2>
      );
      return;
    }
    if (line.startsWith('> ')) {
      flushList(idx);
      blocks.push(
        <blockquote
          key={`bq-${idx}`}
          className="border-l-2 border-primary bg-primary-soft/40 rounded-r-xl px-4 py-2.5 text-sm text-foreground"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
      return;
    }
    if (/^[-*]\s+/.test(line)) {
      listItems.push(line.replace(/^[-*]\s+/, ''));
      return;
    }
    flushList(idx);
    blocks.push(
      <p key={`p-${idx}`} className="text-sm text-muted-foreground leading-relaxed">
        {renderInline(line)}
      </p>
    );
  });

  flushList(lines.length);
  return <div className="space-y-3">{blocks}</div>;
};

export default MarkdownReader;
