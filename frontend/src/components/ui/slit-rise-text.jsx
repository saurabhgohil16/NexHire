import TextEffect from '@/components/ui/text-effect';

const SUPPORTED_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'span', 'div']);

/**
 * Unified drop-in wrapper replacing the legacy SlitRiseText animation with
 * MC2 UI's TextEffect (blur reveal, word/char/line stagger) across all pages.
 */
export default function SlitRiseText({
  text = '',
  as = 'p',
  splitBy = 'words',
  staggerDuration,
  delay = 0,
  trigger = 'view',
  preset = 'rise',
  className,
  children,
}) {
  const safeTag = SUPPORTED_TAGS.has(as) ? as : 'p';
  const per = splitBy === 'lines' ? 'line' : splitBy === 'characters' ? 'char' : 'word';
  const content = typeof text === 'string' && text.length > 0 ? text : String(children ?? '');

  return (
    <TextEffect
      as={safeTag}
      preset={preset}
      per={per}
      stagger={staggerDuration}
      delay={delay}
      inView={trigger === 'view'}
      className={className}
    >
      {content}
    </TextEffect>
  );
}
