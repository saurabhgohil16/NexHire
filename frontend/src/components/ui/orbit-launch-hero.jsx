import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  Code2,
  FileSearch,
  Mic,
  PlayCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { smoothScrollToHash } from '@/lib/scroll';
import RotatingText from '@/components/ui/RotatingText';
import SplitText from '@/components/ui/SplitText';

const EASE = [0.16, 1, 0.3, 1];

const DEFAULT_ORBIT_ITEMS = [
  { icon: Mic, label: 'AI Interview Studio', href: '/topics' },
  { icon: Code2, label: 'Coding Arena', href: '/coding' },
  { icon: Brain, label: 'Aptitude Practice', href: '/aptitude' },
  { icon: BookOpen, label: 'Knowledge Hub', href: '/learn' },
  { icon: FileSearch, label: 'Resume Analyzer', href: '/resume' },
  { icon: Building2, label: 'Company Prep', href: '/companies' },
  { icon: Briefcase, label: 'Placement Tracker', href: '/tracker' },
];

/**
 * Concentric orbiting ring visual representing NexHire's connected preparation modules.
 * Honors prefers-reduced-motion by rendering a static balanced layout.
 */
function OrbitVisual({ items = DEFAULT_ORBIT_ITEMS, centerValue = '7', centerLabel = 'prep modules' }) {
  const reduce = useReducedMotion();
  const [hoveredLabel, setHoveredLabel] = useState(null);
  const rings = [
    { scale: 1, duration: 48, dir: 1, members: items.slice(0, 4) },
    { scale: 0.72, duration: 60, dir: -1, members: items.slice(4, 6) },
    { scale: 0.46, duration: 72, dir: 1, members: items.slice(6, 7) },
  ];

  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[430px] select-none"
      aria-label="NexHire connected preparation modules"
    >
      {rings.map((ring, rIdx) => {
        const ringHasHover = ring.members.some((m) => m.label === hoveredLabel);
        return (
          <motion.div
            key={rIdx}
            className={cn(
              'pointer-events-none absolute inset-0 m-auto rounded-full border border-border-strong/60',
              ringHasHover ? 'z-30' : 'z-10',
            )}
            style={{ width: `${ring.scale * 100}%`, height: `${ring.scale * 100}%` }}
            animate={reduce ? undefined : { rotate: ring.dir * 360 }}
            transition={{ duration: ring.duration, repeat: Infinity, ease: 'linear' }}
          >
            {ring.members.map((item, i) => {
              const Icon = item.icon;
              const isHovered = hoveredLabel === item.label;
              const angle = (i / Math.max(1, ring.members.length)) * Math.PI * 2 + rIdx * 0.9;
              return (
                <motion.div
                  key={item.label}
                  className={cn(
                    'pointer-events-auto absolute',
                    isHovered ? 'z-30' : 'z-10',
                  )}
                  style={{
                    left: `${50 + Math.cos(angle) * 50}%`,
                    top: `${50 + Math.sin(angle) * 50}%`,
                    x: '-50%',
                    y: '-50%',
                  }}
                  animate={reduce ? undefined : { rotate: -ring.dir * 360 }}
                  transition={{ duration: ring.duration, repeat: Infinity, ease: 'linear' }}
                  onMouseEnter={() => setHoveredLabel(item.label)}
                  onMouseLeave={() => setHoveredLabel(null)}
                  onFocus={() => setHoveredLabel(item.label)}
                  onBlur={() => setHoveredLabel(null)}
                >
                  <Link
                    to={item.href || '/dashboard'}
                    aria-label={item.label}
                    className={cn(
                      'neu-raised-sm group relative flex size-10 sm:size-11 items-center justify-center rounded-xl text-primary backdrop-blur-sm transition-[border-color,transform,box-shadow] duration-200 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                      isHovered && 'scale-110 border-primary/60 shadow-[0_0_20px_rgb(var(--nh-primary)/0.25)]',
                    )}
                  >
                    <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />

                    {/* Upright themed tooltip pill */}
                    <span
                      role="tooltip"
                      className={cn(
                        'pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-primary/40 bg-surface-elevated/95 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-elevated backdrop-blur-md transition-all duration-150 ease-out',
                        isHovered
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-0 translate-y-1',
                      )}
                    >
                      <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                      {item.label}
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        );
      })}

      {/* Subtle focal glow tinted to NexHire primary */}
      <div
        className="pointer-events-none absolute inset-0 z-0 m-auto h-[34%] w-[34%] rounded-full blur-2xl"
        style={{ background: 'rgb(var(--nh-primary) / 0.2)' }}
      />

      {/* Center anchor tile */}
      <div className="neu-raised absolute inset-0 z-20 m-auto flex h-[24%] w-[24%] flex-col items-center justify-center rounded-2xl px-2 text-center backdrop-blur-sm transition-transform duration-300 ease-out hover:scale-110">
        <span className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums leading-none">
          {centerValue}
        </span>
        <span className="mt-1 text-[10px] sm:text-xs font-medium text-muted leading-tight">
          {centerLabel}
        </span>
      </div>
    </div>
  );
}

function ActionLink({ cta, className, children }) {
  const isInternal = cta.href && cta.href.startsWith('/');
  if (isInternal) {
    return (
      <Link to={cta.href} className={className}>
        {children}
      </Link>
    );
  }
  const isHash = cta.href && cta.href.startsWith('#');
  return (
    <a
      href={cta.href}
      onClick={
        isHash
          ? (e) => {
              if (smoothScrollToHash(cta.href)) e.preventDefault();
            }
          : undefined
      }
      className={className}
    >
      {children}
    </a>
  );
}

/**
 * Merged Hero blending:
 * - Midnight Grid Hero: fading 56px line grid, soft overhead primary glow, live badge dot, blur-rise motion, framed preview window
 * - Orbit Launch Hero: two-column layout, clamp display type, Orbit Shimmer primary CTA, Gooey Spread secondary CTA, orbiting module rings
 */
const DEFAULT_ROTATING_TEXTS = [
  'one workspace',
  'AI interviews',
  'DSA mastery',
  'aptitude drills',
  'resume insights',
];

export default function OrbitLaunchHero({
  title = 'Prepare for placements in',
  highlight = 'one focused workspace',
  rotatingTexts = DEFAULT_ROTATING_TEXTS,
  description = 'Practice adaptive mock interviews, solve DSA problems, take timed aptitude tests, analyze your resume, and track every application with real progress data.',
  primaryCta = { label: 'Create free account', href: '/register' },
  secondaryCta = { label: 'Explore modules', href: '#modules' },
  centerValue = '7',
  centerLabel = 'prep modules',
  orbitItems = DEFAULT_ORBIT_ITEMS,
  visual,
  className,
}) {
  const reduce = useReducedMotion();
  const gooId = `hero-goo-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const idx = highlight ? title.indexOf(highlight) : -1;

  const rise = (step) => ({
    initial: reduce ? false : { opacity: 0, y: 16, filter: 'blur(5px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: { duration: 0.65, ease: EASE, delay: 0.06 + step * 0.08 },
  });

  return (
    <section className={cn('relative w-full text-foreground', className)}>
      {/* Overhead soft primary bloom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-12rem] -z-10 h-[30rem] w-[62rem] -translate-x-1/2 rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(closest-side, rgb(var(--nh-primary) / 0.2), rgb(var(--nh-info) / 0.06), transparent)',
        }}
      />

      <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-[92rem] items-center gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:px-10 lg:py-20">
          <div className="glass-panel relative flex flex-col items-start p-7 text-left sm:p-9 lg:max-w-[33rem]">

            <h1
              className="font-display font-bold tracking-tight text-foreground"
              style={{
                fontSize: 'clamp(2rem, 1.35rem + 2.8vw, 3.25rem)',
                lineHeight: 1.12,
                textWrap: 'balance',
              }}
            >
              {rotatingTexts && rotatingTexts.length > 0 ? (
                <span className="flex flex-col items-start gap-1">
                  <SplitText
                    tag="span"
                    text={title.replace(highlight, '').trim()}
                    effect="rise"
                    splitType="chars"
                    trigger="load"
                    hoverEffect="lift"
                    delay={28}
                    duration={0.85}
                    staggerFrom="start"
                    textAlign="left"
                    className="block"
                  />
                  <RotatingText
                    texts={rotatingTexts}
                    effect="blur"
                    direction="up"
                    highlight={false}
                    staggerFrom="first"
                    staggerDuration={0.018}
                    splitLevelClassName="overflow-hidden pb-0.5 sm:pb-1"
                    mainClassName="inline-flex text-primary"
                    rotationInterval={2600}
                    pauseOnHover={true}
                  />
                </span>
              ) : idx >= 0 ? (
                <>
                  <SplitText
                    tag="span"
                    text={title.slice(0, idx)}
                    effect="rise"
                    splitType="chars"
                    trigger="load"
                    hoverEffect="lift"
                    delay={28}
                    duration={0.85}
                    textAlign="left"
                  />
                  <span className="text-primary">{highlight}</span>
                  {title.slice(idx + highlight.length)}
                </>
              ) : (
                <SplitText
                  tag="span"
                  text={title}
                  effect="rise"
                  splitType="chars"
                  trigger="load"
                  hoverEffect="lift"
                  delay={28}
                  duration={0.85}
                  textAlign="left"
                />
              )}
            </h1>

            <motion.p
              {...rise(2)}
              className="mt-5 max-w-xl text-muted leading-relaxed"
              style={{
                fontSize: 'clamp(0.975rem, 0.92rem + 0.32vw, 1.125rem)',
                textWrap: 'pretty',
              }}
            >
              {description}
            </motion.p>

            <motion.div
              {...rise(3)}
              className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row"
            >
              {/* Orbit Shimmer primary CTA with tactile neumorphic depth */}
              <ActionLink
                cta={primaryCta}
                className="group relative isolate inline-flex h-11 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full px-6 text-sm font-medium text-primary-foreground shadow-[inset_0_1.5px_0_rgba(255,255,255,0.35),0_10px_22px_-6px_rgb(var(--nh-primary)/0.55)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <span aria-hidden="true" className="absolute inset-0 -z-20 rounded-[inherit] bg-primary opacity-80" />
                <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -z-10 aspect-square w-[260%] -translate-x-1/2 -translate-y-1/2">
                  <span
                    className="orbit-shimmer-spinner block h-full w-full"
                    style={{
                      background:
                        'conic-gradient(from 0deg, transparent 0 285deg, rgba(220,252,231,0.95) 340deg, transparent 360deg)',
                    }}
                  />
                </span>
                <span aria-hidden="true" className="pointer-events-none absolute -z-10 rounded-[inherit] bg-primary transition-colors duration-200 group-hover:bg-primary-hover" style={{ inset: '1.5px' }} />
                <span aria-hidden="true" className="pointer-events-none absolute -z-10 rounded-[inherit] shadow-[inset_0_-8px_14px_rgba(255,255,255,0.08)] transition-shadow duration-300 group-hover:shadow-[inset_0_-8px_18px_rgba(255,255,255,0.2)]" style={{ inset: '1.5px' }} />
                <span className="relative inline-flex items-center gap-2">
                  {primaryCta.label}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </span>
              </ActionLink>

              {/* Gooey Spread secondary CTA with tactile neumorphic depth */}
              <ActionLink
                cta={secondaryCta}
                className="neu-btn-secondary group relative isolate inline-flex h-11 items-center justify-center gap-2 overflow-hidden rounded-full px-6 text-sm font-medium transition-all delay-75 duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <svg aria-hidden="true" className="pointer-events-none absolute h-0 w-0">
                  <defs>
                    <filter id={gooId}>
                      <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
                      <feColorMatrix in="blur" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
                    </filter>
                  </defs>
                </svg>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-3 -z-10"
                  style={{ filter: `url(#${gooId})` }}
                >
                  {[0, 90, 30, 120, 60].map((delay, i) => (
                    <span
                      key={i}
                      className="absolute top-1/2 aspect-square w-[24%] -translate-x-1/2 translate-y-[140%] rounded-full bg-foreground transition-transform duration-500 ease-out group-hover:-translate-y-1/2 group-hover:scale-[2.2] group-focus-visible:-translate-y-1/2 group-focus-visible:scale-[2.2] motion-reduce:transition-none"
                      style={{ left: `${i * 20 + 10}%`, transitionDelay: `${delay}ms` }}
                    />
                  ))}
                </span>
                <span className="relative inline-flex items-center gap-2">
                  <PlayCircle className="size-4 transition-colors" aria-hidden="true" />
                  {secondaryCta.label}
                </span>
              </ActionLink>
            </motion.div>
          </div>

          <div className="w-full px-4 sm:px-0">
            {visual ?? (
              <OrbitVisual
                items={orbitItems}
                centerValue={centerValue}
                centerLabel={centerLabel}
              />
            )}
          </div>
      </div>
    </section>
  );
}
