import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

const EASE = [0.16, 1, 0.3, 1];

function HeroLinkItem({ link, className, children }) {
  if (link.href && link.href.startsWith('/')) {
    return (
      <Link to={link.href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={link.href} className={className}>
      {children}
    </a>
  );
}

/**
 * Reusable Midnight Grid Hero adapted from MC2 UI to NexHire's React + Tailwind v3.4 + JS setup.
 * Supports both light and dark themes cleanly using NexHire CSS variables.
 */
export default function MidnightGridHero({
  badge,
  title,
  highlight,
  description,
  primary,
  secondary,
  image,
  footnote,
  className,
}) {
  const reduce = useReducedMotion();
  const rise = (i) => ({
    initial: reduce ? false : { opacity: 0, y: 18, filter: 'blur(6px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: { duration: 0.7, ease: EASE, delay: 0.08 + i * 0.08 },
  });

  return (
    <section
      className={cn(
        'relative isolate overflow-hidden bg-background px-6 pb-16 pt-20 text-foreground sm:pt-24',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-70"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgb(var(--nh-border-strong) / 0.35) 1px, transparent 1px), linear-gradient(to bottom, rgb(var(--nh-border-strong) / 0.35) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 72% 60% at 50% 0%, black 28%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse 72% 60% at 50% 0%, black 28%, transparent 78%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-12rem] -z-10 h-[28rem] w-[56rem] -translate-x-1/2 rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(closest-side, rgb(var(--nh-primary) / 0.22), rgb(var(--nh-info) / 0.08), transparent)',
        }}
      />

      <div className="mx-auto max-w-3xl text-center">
        {badge && (
          <motion.p
            {...rise(0)}
            className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3.5 py-1 text-xs font-medium text-muted backdrop-blur"
          >
            <span className="size-1.5 rounded-full bg-primary" />
            {badge}
          </motion.p>
        )}
        <motion.h1
          {...rise(1)}
          className="mt-6 font-display text-4xl font-bold leading-[1.06] tracking-tight sm:text-6xl"
          style={{ textWrap: 'balance' }}
        >
          {title}{' '}
          {highlight && <span className="text-primary">{highlight}</span>}
        </motion.h1>
        <motion.p
          {...rise(2)}
          className="mx-auto mt-5 max-w-xl text-base text-muted sm:text-lg"
          style={{ textWrap: 'pretty' }}
        >
          {description}
        </motion.p>
        <motion.div {...rise(3)} className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <HeroLinkItem
            link={primary}
            className="group inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {primary.label}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </HeroLinkItem>
          {secondary && (
            <HeroLinkItem
              link={secondary}
              className="inline-flex h-11 items-center rounded-full border border-border-strong bg-surface px-6 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {secondary.label}
            </HeroLinkItem>
          )}
        </motion.div>
        {footnote && <motion.div {...rise(4)} className="mt-5 text-xs text-subtle">{footnote}</motion.div>}
      </div>

      {image && (
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 36, rotateX: 16 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.45 }}
          style={{ transformPerspective: 1200 }}
          className="relative mx-auto mt-14 max-w-5xl rounded-2xl border border-border bg-surface/60 p-2"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-10 -top-px h-px"
            style={{
              background:
                'linear-gradient(to right, transparent, rgb(var(--nh-primary) / 0.7), transparent)',
            }}
          />
          <img src={image.src} alt={image.alt} className="aspect-[16/9] w-full rounded-xl object-cover" />
        </motion.div>
      )}
    </section>
  );
}
