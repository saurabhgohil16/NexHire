import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { FileText, X } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

const CLOUD_W = 170;
const CLOUD_H = 122;
const CLOUD_PATH =
  'M46 106h82c21 0 36-15 36-33 0-17-12-30-29-32-5-18-21-31-41-31-20 0-37 13-41 31-17 2-30 15-30 32 0 18 14 33 23 33z';
const CLOUD_RIM =
  'M54 40c5-16 20-28 40-28 19 0 35 12 40 28';
const ARROW_SHAFT = 'M85 82 V49';
const ARROW_HEAD = 'M69 63 L85 47 L101 63';
const CHECK_PATH = 'M66 67 L79 80 L106 51';

/**
 * Animated glossy cloud dropzone adapted from Starloom's file-upload-web
 * for NexHire's light/dark green neumorphic design system.
 */
const ResumeUploadCloud = ({
  file,
  onSelectFile,
  onClearFile,
  analyzing = false,
  maxMb = 5,
  className,
}) => {
  const uid = `nh-cloud-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const inputRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const { isDark } = useTheme();
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!analyzing) {
      setProgress(0);
      return;
    }
    setProgress(4);
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) return 95;
        const step = prev < 40 ? 6 : prev < 70 ? 3 : prev < 85 ? 1.5 : 0.6;
        return Math.min(95, Math.round((prev + step) * 10) / 10);
      });
    }, 180);
    return () => window.clearInterval(interval);
  }, [analyzing]);

  // Liquid fills cleanly from 0 to progress while analyzing
  const fillFraction = analyzing ? Math.max(0.08, progress / 100) : file ? 0.62 : dragging ? 0.3 : 0;
  const liquidTopY = CLOUD_H - fillFraction * (CLOUD_H - 12);
  const showCheck = Boolean(file) && !analyzing;
  const displayPct = Math.round(progress);

  const palette = isDark
    ? {
        cloudTop: '#242b27',
        cloudMid: '#181e1b',
        cloudBottom: '#101412',
        shade: '#000000',
        shadeOpacity: 0.42,
        liqTop: '#4ade80',
        liqMid: '#22c55e',
        liqBottom: '#15803d',
        rimOpacity: 0.28,
        accent: '#4ade80',
      }
    : {
        cloudTop: '#ffffff',
        cloudMid: '#f2f7f4',
        cloudBottom: '#dfe9e3',
        shade: '#0a1f12',
        shadeOpacity: 0.16,
        liqTop: '#4ade80',
        liqMid: '#16a34a',
        liqBottom: '#15803d',
        rimOpacity: 0.9,
        accent: '#16a34a',
      };

  const id = (s) => `${uid}-${s}`;
  const url = (s) => `url(#${id(s)})`;

  const renderGlyph = (stroke) => {
    if (analyzing) return null;

    return (
      <g fill="none" stroke={stroke} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round">
        <motion.path
          d={ARROW_SHAFT}
          initial={false}
          animate={{ pathLength: showCheck ? 0 : 1, opacity: showCheck ? 0 : 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.24 }}
        />
        <motion.path
          d={ARROW_HEAD}
          initial={false}
          animate={{ pathLength: showCheck ? 0 : 1, opacity: showCheck ? 0 : 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.24 }}
        />
        <motion.path
          d={CHECK_PATH}
          initial={false}
          animate={{ pathLength: showCheck ? 1 : 0, opacity: showCheck ? 1 : 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.34, delay: showCheck ? 0.08 : 0 }}
        />
      </g>
    );
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) onSelectFile?.(dropped);
  };

  return (
    <div
      role="button"
      tabIndex={analyzing ? -1 : 0}
      aria-label="Upload PDF or DOCX resume"
      onClick={() => !analyzing && inputRef.current?.click()}
      onKeyDown={(e) => {
        if (!analyzing && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!analyzing && !dragging) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'group relative overflow-hidden rounded-[26px] neu-inset px-6 py-9 sm:py-11 flex flex-col items-center justify-center text-center select-none outline-none transition-all duration-200',
        !analyzing && 'cursor-pointer focus-visible:ring-2 focus-visible:ring-primary/60',
        dragging && 'ring-2 ring-primary bg-primary-soft/20',
        className
      )}
    >
      {/* Animated dashed perimeter ring */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)]"
      >
        <rect
          x="1"
          y="1"
          width="calc(100% - 2px)"
          height="calc(100% - 2px)"
          rx="20"
          fill="none"
          stroke={dragging || file || analyzing ? palette.accent : 'currentColor'}
          strokeOpacity={dragging || file || analyzing ? 0.65 : 0.16}
          strokeWidth="1.5"
          strokeDasharray="7 7"
          strokeLinecap="round"
          className="transition-all duration-300"
        />
      </svg>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx"
        disabled={analyzing}
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) onSelectFile?.(picked);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Ambient radial glow behind cloud */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute h-32 w-48 rounded-full blur-2xl transition-opacity duration-500',
          dragging || file || analyzing ? 'opacity-30' : 'opacity-10 group-hover:opacity-20'
        )}
        style={{ background: palette.accent, top: '18%' }}
      />

      {/* Glossy Cloud Stage */}
      <motion.div
        animate={
          reduceMotion
            ? undefined
            : analyzing
              ? { y: [0, -7, 0], scaleX: [1, 1.02, 1], scaleY: [1, 0.985, 1] }
              : dragging
                ? { y: -8, scaleX: 1.04, scaleY: 0.95 }
                : { y: 0, scaleX: 1, scaleY: 1 }
        }
        transition={
          analyzing
            ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
            : { type: 'spring', stiffness: 320, damping: 24 }
        }
        whileHover={reduceMotion || analyzing ? undefined : { y: -4, scale: 1.02 }}
        className="relative z-10 mb-3"
      >
        <svg
          width={CLOUD_W}
          height={CLOUD_H}
          viewBox={`0 0 ${CLOUD_W} ${CLOUD_H}`}
          overflow="visible"
          aria-hidden="true"
          className="block drop-shadow-[0_14px_24px_rgba(0,0,0,0.2)]"
        >
          <defs>
            <clipPath id={id('clip')}>
              <path d={CLOUD_PATH} />
            </clipPath>
            <clipPath id={id('above')}>
              <motion.rect
                x={-10}
                y={-10}
                width={CLOUD_W + 20}
                initial={false}
                animate={{ height: Math.max(0, liquidTopY + 10) }}
                transition={{ duration: reduceMotion ? 0 : 0.65, ease: [0.16, 1, 0.3, 1] }}
              />
            </clipPath>
            <clipPath id={id('below')}>
              <motion.rect
                x={-10}
                width={CLOUD_W + 20}
                height={140}
                initial={false}
                animate={{ y: liquidTopY }}
                transition={{ duration: reduceMotion ? 0 : 0.65, ease: [0.16, 1, 0.3, 1] }}
              />
            </clipPath>
            <linearGradient id={id('body')} x1="0" y1="0" x2="0.25" y2="1">
              <stop offset="0" stopColor={palette.cloudTop} />
              <stop offset="0.55" stopColor={palette.cloudMid} />
              <stop offset="1" stopColor={palette.cloudBottom} />
            </linearGradient>
            <linearGradient id={id('liquid')} x1="0" y1="8" x2="0" y2={CLOUD_H} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor={palette.liqTop} />
              <stop offset="0.5" stopColor={palette.liqMid} />
              <stop offset="1" stopColor={palette.liqBottom} />
            </linearGradient>
            <radialGradient id={id('shade')} cx="0.36" cy="0.18" r="1.02">
              <stop offset="0.42" stopColor={palette.shade} stopOpacity="0" />
              <stop offset="1" stopColor={palette.shade} stopOpacity={palette.shadeOpacity} />
            </radialGradient>
            <linearGradient id={id('sheen')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity={isDark ? 0.2 : 0.78} />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={id('rim')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity={palette.rimOpacity} />
              <stop offset="0.75" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <filter id={id('soft')} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.2" />
            </filter>
          </defs>

          <g clipPath={url('clip')}>
            <rect x={-6} y={-6} width={CLOUD_W + 12} height={CLOUD_H + 12} fill={url('body')} />
            {/* Animated rising green liquid */}
            <motion.rect
              x={-8}
              width={CLOUD_W + 16}
              height={CLOUD_H + 24}
              fill={url('liquid')}
              initial={false}
              animate={{ y: liquidTopY }}
              transition={{ duration: reduceMotion ? 0 : 0.4, ease: [0.16, 1, 0.3, 1] }}
            />
            {/* Glass meniscus line */}
            <motion.line
              x1={-6}
              x2={CLOUD_W + 6}
              stroke="#ffffff"
              strokeOpacity={0.55}
              strokeWidth={1.6}
              initial={false}
              animate={{ y1: liquidTopY, y2: liquidTopY }}
              transition={{ duration: reduceMotion ? 0 : 0.65, ease: [0.16, 1, 0.3, 1] }}
            />
            {/* Volume shadow & specular catch-lights */}
            <rect x={-6} y={-6} width={CLOUD_W + 12} height={CLOUD_H + 12} fill={url('shade')} />
            <ellipse cx={82} cy={26} rx={58} ry={22} fill={url('sheen')} opacity={0.8} />
            <ellipse cx={54} cy={32} rx={11} ry={4.6} fill="#ffffff" opacity={isDark ? 0.32 : 0.9} transform="rotate(-24 54 32)" />
            <ellipse cx={126} cy={56} rx={8} ry={3.4} fill="#ffffff" opacity={isDark ? 0.16 : 0.55} transform="rotate(28 126 56)" />
          </g>

          <path d={CLOUD_PATH} fill="none" stroke={isDark ? '#ffffff' : '#0a1f12'} strokeOpacity={isDark ? 0.12 : 0.08} strokeWidth={1} />
          <path d={CLOUD_RIM} fill="none" stroke={url('rim')} strokeWidth={2} strokeLinecap="round" transform="translate(0 1)" />

          {/* Dual-clipped glyph: green above liquid, crisp white inside liquid */}
          <g clipPath={url('above')}>{renderGlyph(palette.accent)}</g>
          <g clipPath={url('below')}>{renderGlyph('#ffffff')}</g>
        </svg>

        {/* Floor ripple ring when dragging or analyzing */}
        {(dragging || analyzing) && !reduceMotion && (
          <motion.div
            aria-hidden="true"
            className="mx-auto mt-1 h-4 w-28 rounded-[50%] border border-primary/50"
            initial={{ scale: 0.7, opacity: 0.8 }}
            animate={{ scale: 1.25, opacity: 0 }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
          />
        )}
      </motion.div>

      {/* Dynamic Status Copy */}
      <div className="relative z-10 space-y-1.5 max-w-sm">
        <AnimatePresence mode="wait">
          {analyzing ? (
            <motion.div
              key="analyzing"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="space-y-1"
            >
              <p className="text-sm sm:text-base font-bold text-primary">
                Analyzing your resume…
              </p>
              <p className="text-xs text-muted">
                Extracting text in memory, checking ATS score, and matching target skills.
              </p>
              <div className="mx-auto mt-3 w-64 max-w-full space-y-1.5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted border border-border">
                  <motion.div
                    className="h-full rounded-full bg-primary"
                    initial={{ width: '0%' }}
                    animate={{ width: `${displayPct}%` }}
                    transition={{ duration: reduceMotion ? 0 : 0.25, ease: 'easeOut' }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-subtle tabular-nums">
                  <span>0%</span>
                  <span className="font-semibold text-primary">{displayPct}%</span>
                  <span>100%</span>
                </div>
              </div>
            </motion.div>
          ) : file ? (
            <motion.div
              key="file-ready"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="space-y-2"
            >
              <div className="inline-flex items-center gap-2.5 rounded-2xl neu-raised-sm px-3.5 py-2 max-w-full">
                <FileText size={16} className="text-primary shrink-0" />
                <span className="text-xs sm:text-sm font-semibold text-foreground truncate max-w-[200px]">
                  {file.name}
                </span>
                <span className="text-[11px] text-muted shrink-0">
                  {(file.size / 1024).toFixed(1)} KB
                </span>
                <button
                  type="button"
                  aria-label="Remove file"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClearFile?.();
                  }}
                  className="h-6 w-6 rounded-lg inline-flex items-center justify-center text-subtle hover:text-destructive hover:bg-destructive-soft transition-colors"
                >
                  <X size={13} />
                </button>
              </div>
              <p className="text-xs text-primary font-medium">
                Ready to analyze — click to replace file
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="space-y-1"
            >
              <p className={cn('text-sm sm:text-base font-semibold transition-colors', dragging ? 'text-primary' : 'text-foreground')}>
                {dragging ? 'Release to upload your resume' : 'Drag & drop your resume here'}
              </p>
              <p className="text-xs text-muted">
                or <span className="text-primary font-semibold underline underline-offset-2">browse</span> · PDF (.pdf) or Word (.docx) · max {maxMb} MB
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ResumeUploadCloud;
