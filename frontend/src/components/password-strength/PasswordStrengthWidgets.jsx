import { useEffect, useId, useMemo, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Sparkles, TriangleAlert } from 'lucide-react';
import {
  GREEN,
  alpha,
  commonTimeline,
  createMeter,
  lockCloseTimeline,
  lockOpenTimeline,
  makeParticles,
  nudgeLock,
  resetLock,
} from './passwordChoreography';
import { RULES, estimatePasswordStrength } from './passwordStrength';
import './password-strength.css';

const TUBE_W = 360;
const TUBE_H = 12;

const springBouncy = { type: 'spring', stiffness: 360, damping: 20 };
const rollTransition = { duration: 0.2, ease: [0.22, 1, 0.36, 1] };

/**
 * Coordinates the shared GSAP fluid tube meter and padlock choreography across
 * both columns of RegisterPage without causing per-frame React re-renders.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function usePasswordChoreography(rootRef, password, { theme = 'light', accent = '#15803D' } = {}) {
  const reduce = Boolean(useReducedMotion());
  const specs = useMemo(() => makeParticles(4), []);
  const strength = useMemo(() => estimatePasswordStrength(password), [password]);

  const meterRef = useRef(null);
  const prevRef = useRef({ level: 0, common: false, allMet: false, length: 0 });
  const accentRef = useRef(accent);
  const themeRef = useRef(theme);
  accentRef.current = accent;
  themeRef.current = theme;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    resetLock(root);
    const meter = createMeter({
      root,
      width: TUBE_W,
      height: TUBE_H,
      reduce,
      accent: () => accentRef.current,
      dark: () => themeRef.current === 'dark',
    });
    meterRef.current = meter;

    return () => {
      meter.kill();
      meterRef.current = null;
    };
  }, [rootRef, reduce]);

  useEffect(() => {
    meterRef.current?.refresh();
  }, [theme, accent]);

  useEffect(() => {
    const root = rootRef.current;
    const meter = meterRef.current;
    if (!root || !meter) return;

    const prev = prevRef.current;
    const active = password.length > 0;
    meter.set(strength.fill, active);

    if (strength.common && !prev.common) {
      commonTimeline(root, reduce);
    }

    if (strength.allMet && !prev.allMet) {
      lockCloseTimeline(root, { particles: true, reduce, specs });
      meter.sweep(0.08);
    } else if (!strength.allMet && prev.allMet) {
      lockOpenTimeline(root, reduce);
    } else if (active && strength.level !== prev.level && !strength.common) {
      nudgeLock(root, strength.level > prev.level, reduce);
    }

    prevRef.current = {
      level: strength.level,
      common: strength.common,
      allMet: strength.allMet,
      length: password.length,
    };
  }, [password, strength, rootRef, reduce, specs]);

  return { strength, specs };
}

function Particle({ spec, scale }) {
  const s = spec.size * scale;
  return (
    <div
      data-part="particle"
      className="absolute"
      style={{
        left: -s / 2,
        top: -s / 2,
        width: s,
        height: s,
        opacity: 0,
      }}
    >
      {spec.kind === 'spark' ? (
        <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
          <path
            d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
            fill={spec.color}
          />
        </svg>
      ) : (
        <div
          className="h-full w-full rounded-full"
          style={{ background: spec.color }}
        />
      )}
    </div>
  );
}

/**
 * Glossy moulded padlock SVG whose colors follow the live meter variables (--mc*).
 */
export function VaultPadlock({
  size = 128,
  specs,
  password = '',
  strength,
  customLabel,
  customSub,
}) {
  const uid = useId().replace(/[:«»]/g, '');
  const k = size / 100;
  const label =
    customLabel ??
    (!password.length ? 'Waiting for a password' : strength.label);
  const sub =
    customSub ??
    (!password.length
      ? 'Strength reacts live as you type'
      : strength.common
        ? 'Found in common password lists'
        : `Would take ${strength.crack === 'instantly' ? 'no time' : strength.crack} to crack`);

  return (
    <div className="relative flex flex-col items-center py-6">
      {/* Live infinite ripple waves */}
      <div className="pointer-events-none relative flex items-center justify-center" style={{ width: size * 2.1, height: size * 1.65 }}>
        {[0, 1, 2].map((i) => (
          <div
            key={`pulse-${i}`}
            aria-hidden="true"
            className="nh-ripple-ring"
            style={{
              width: size * 1.25,
              height: size * 1.25,
              animationDelay: `${i * 1.2}s`,
            }}
          />
        ))}

        <div className="relative" style={{ width: size, height: size * 1.16 }}>
          {/* Floor glow shadow */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 rounded-[50%]"
            style={{
              bottom: -4 * k,
              width: 70 * k,
              height: 13 * k,
              marginLeft: -35 * k,
              filter: `blur(${8 * k}px)`,
              background: 'color-mix(in srgb, var(--mc) 55%, transparent)',
            }}
          />

          {/* Burst origin */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute"
            style={{ left: 50 * k, top: 76 * k, width: 0, height: 0 }}
          >
            <div
              data-part="lock-ring"
              className="absolute rounded-full"
              style={{
                left: -44 * k,
                top: -44 * k,
                width: 88 * k,
                height: 88 * k,
                opacity: 0,
                border: `2.4px solid ${GREEN}`,
                boxShadow: `0 0 16px ${alpha(GREEN, 0.35)}, inset 0 0 10px ${alpha(GREEN, 0.22)}`,
              }}
            />
            {specs.map((s, i) => (
              <Particle key={i} spec={s} scale={k} />
            ))}
          </div>

          <div data-part="lock-pop" className="relative" style={{ transformOrigin: '50% 100%' }}>
            <svg width={size} height={size * 1.16} viewBox="0 0 100 116" style={{ overflow: 'visible', display: 'block' }} aria-hidden="true">
              <defs>
                <linearGradient id={`${uid}-shackle`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" style={{ stopColor: 'var(--mc-hi)' }} />
                  <stop offset="0.45" style={{ stopColor: '#ffffff', stopOpacity: 0.95 }} />
                  <stop offset="1" style={{ stopColor: 'var(--mc-lo)' }} />
                </linearGradient>
                <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" style={{ stopColor: 'var(--mc-hi)' }} />
                  <stop offset="0.55" style={{ stopColor: 'var(--mc)' }} />
                  <stop offset="1" style={{ stopColor: 'var(--mc-lo)' }} />
                </linearGradient>
                <linearGradient id={`${uid}-gloss`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity="0.82" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
                <clipPath id={`${uid}-clip`}>
                  <rect x="12" y="50" width="76" height="60" rx="19" />
                </clipPath>
              </defs>

              <g data-part="shackle">
                <path
                  d="M33 60V35.5a17 17 0 0 1 34 0V60"
                  fill="none"
                  stroke={`url(#${uid}-shackle)`}
                  strokeWidth="10.5"
                  strokeLinecap="round"
                />
                <path
                  d="M30.6 56V35.5a19.4 19.4 0 0 1 9-16.4"
                  fill="none"
                  stroke="#fff"
                  strokeOpacity="0.65"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </g>

              <rect x="12" y="50" width="76" height="60" rx="19" fill={`url(#${uid}-body)`} />
              <g clipPath={`url(#${uid}-clip)`}>
                <ellipse cx="44" cy="55" rx="40" ry="17" fill={`url(#${uid}-gloss)`} opacity="0.55" />
              </g>
              <rect
                x="12.8"
                y="50.8"
                width="74.4"
                height="58.4"
                rx="18.2"
                fill="none"
                stroke="#fff"
                strokeOpacity="0.45"
                strokeWidth="1.4"
              />

              <g data-part="keyhole">
                <path
                  d="M50 69.5a6.6 6.6 0 0 1 3.6 12.1l1.3 7.6a2.4 2.4 0 0 1-2.4 2.8h-5a2.4 2.4 0 0 1-2.4-2.8l1.3-7.6A6.6 6.6 0 0 1 50 69.5Z"
                  style={{ fill: 'var(--mc-lo)' }}
                  opacity="0.92"
                />
              </g>

              <path
                data-part="lock-check"
                d="M36.5 80.5L46 89.5L64.5 70.5"
                pathLength={1}
                fill="none"
                stroke="#ffffff"
                strokeWidth="7.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Live readout */}
      <div className="mt-4 text-center">
        <div className="relative h-8 overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={label}
              className="font-display text-2xl font-bold tracking-tight"
              style={{ color: password.length ? 'var(--mc-ink)' : 'var(--nh-muted)' }}
              initial={{ opacity: 0, y: 10, scale: strength.allMet ? 0.9 : 1 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.14 } }}
              transition={strength.allMet ? springBouncy : rollTransition}
            >
              {label}
            </motion.p>
          </AnimatePresence>
        </div>
        <p className="mt-1 text-xs text-muted">{sub}</p>
      </div>
    </div>
  );
}

/**
 * Compact inline fluid meter + strength readout + animated 4-rule checklist
 * placed directly beneath the Password field in RegisterPage.
 */
export function PasswordStrengthMeter({ password = '', strength, onSuggest }) {
  const uid = useId().replace(/[:«»]/g, '');
  const hasValue = password.length > 0;

  return (
    <div className="mt-2.5 space-y-2.5">
      {/* Header row: strength label + suggest action */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-muted">Strength:</span>
          <span
            className="font-display font-semibold transition-colors duration-200"
            style={{ color: hasValue ? 'var(--mc-ink)' : 'rgb(var(--nh-subtle))' }}
          >
            {hasValue ? strength.label : 'Enter password'}
          </span>
          {hasValue && strength.common && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-destructive">
              <TriangleAlert size={11} aria-hidden="true" />
              Common
            </span>
          )}
        </div>

        {onSuggest && (
          <button
            type="button"
            onClick={onSuggest}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline focus-visible:outline-none"
          >
            <Sparkles size={11} aria-hidden="true" />
            Suggest strong
          </button>
        )}
      </div>

      {/* GSAP fluid liquid tube */}
      <div
        data-part="tube"
        className="nh-psw__tube h-3 w-full overflow-hidden rounded-full"
      >
        <svg
          className="block h-full w-full"
          viewBox={`0 0 ${TUBE_W} ${TUBE_H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-liq`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: 'var(--mc-hi)' }} />
              <stop offset="0.55" style={{ stopColor: 'var(--mc)' }} />
              <stop offset="1" style={{ stopColor: 'var(--mc-lo)' }} />
            </linearGradient>
            <linearGradient id={`${uid}-sweep`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <clipPath id={`${uid}-clip`}>
              <rect x="0" y="0" width={TUBE_W} height={TUBE_H} rx={TUBE_H / 2} />
            </clipPath>
          </defs>

          <g clipPath={`url(#${uid}-clip)`}>
            <path data-part="liquid-back" d="M0 0Z" style={{ fill: 'var(--mc-lo)' }} opacity="0.45" />
            <path data-part="liquid-front" d="M0 0Z" fill={`url(#${uid}-liq)`} />
            <rect
              data-part="tube-sweep"
              x="0"
              y="0"
              width="120"
              height={TUBE_H}
              fill={`url(#${uid}-sweep)`}
              opacity="0"
            />
          </g>

          {/* Subtle segment notches */}
          {[0.25, 0.5, 0.75].map((n) => (
            <rect
              key={n}
              x={TUBE_W * n - 0.75}
              y="0"
              width="1.5"
              height={TUBE_H}
              className="nh-psw__notch"
            />
          ))}
        </svg>
      </div>

      {/* Animated 4-rule checklist */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-0.5">
        {RULES.map((rule) => {
          const met = Boolean(strength.rules[rule.id]);
          return (
            <div key={rule.id} className="flex items-center gap-1.5 text-[11px]">
              <motion.span
                initial={false}
                animate={{
                  backgroundColor: met ? GREEN : 'rgba(0,0,0,0)',
                  scale: met ? [0.85, 1.12, 1] : 1,
                }}
                transition={{ duration: 0.24 }}
                className="nh-psw__tick grid size-4 shrink-0 place-items-center rounded-full text-white"
              >
                {met && <Check size={10} strokeWidth={3.2} aria-hidden="true" />}
              </motion.span>
              <span className={met ? 'font-medium text-foreground' : 'text-subtle'}>
                {rule.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
