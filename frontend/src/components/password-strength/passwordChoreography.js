import gsap from 'gsap';

export const GREEN = '#22C55E';

const STOPS = [
  [0, '#FF3B30'],
  [0.28, '#FF6A1F'],
  [0.5, '#FFAE0F'],
  [0.72, '#A6D334'],
  [0.92, '#34C759'],
  [1, '#22C55E'],
];

function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

export const lighten = (hex, t) => mix(hex, '#ffffff', t);
export const darken = (hex, t) => mix(hex, '#000000', t);

export function alpha(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function meterColor(s) {
  const v = Math.max(0, Math.min(1, s));
  for (let i = 1; i < STOPS.length; i += 1) {
    const [p1, c1] = STOPS[i];
    const [p0, c0] = STOPS[i - 1];
    if (v <= p1) return mix(c0, c1, (v - p0) / (p1 - p0));
  }
  return STOPS[STOPS.length - 1][1];
}

const toHex = (rgb) => {
  const m = rgb.match(/\d+/g);
  if (!m) return rgb;
  return '#' + m.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('');
};

function createRandom(seed = 4) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    range: (min, max) => min + next() * (max - min),
    pick: (list) => list[Math.floor(next() * list.length)],
  };
}

export const PARTICLE_COUNT = 14;

export function makeParticles(seed = 4) {
  const rnd = createRandom(seed);
  const palette = ['#22C55E', '#4ADE80', '#86EFAC', '#16A34A', '#BBF7D0', '#A6D334'];
  return Array.from({ length: PARTICLE_COUNT }, (_, i) => {
    const kind = i % 4 === 0 ? 'spark' : 'dot';
    return {
      angle: (i / PARTICLE_COUNT) * Math.PI * 2 + rnd.range(-0.2, 0.2),
      distance: rnd.range(58, 96),
      size: kind === 'spark' ? rnd.range(11, 15) : rnd.range(4.5, 8.5),
      delay: rnd.range(0, 0.1),
      duration: rnd.range(0.7, 0.95),
      spin: rnd.range(-160, 160),
      kind,
      color: rnd.pick(palette),
    };
  });
}

/**
 * GSAP-driven fluid liquid tube meter. Updates SVG paths and root CSS color
 * variables every animation frame with zero React re-renders.
 */
export function createMeter({ root, width, height, reduce, accent, dark }) {
  const q = (s) => Array.from(root.querySelectorAll(s));
  const st = { s: 0, k: 0, amp: 0, phase: 0 };
  let sTw = null;
  let kTw = null;
  let aTw = null;
  const spin = reduce
    ? null
    : gsap.to(st, { phase: Math.PI * 2, duration: 1.7, ease: 'none', repeat: -1 });
  let last = '';
  let lastD = '';
  const N = 22;

  const wave = (xe, amp, phase, lead) => {
    if (xe <= 0.3) return 'M0 0Z';
    const a = Math.min(amp, xe * 0.45);
    let d = 'M-8 0';
    for (let i = 0; i <= N; i += 1) {
      const y = (i / N) * height;
      const t = i / N;
      const x =
        xe +
        lead +
        a * Math.sin(t * Math.PI * 1.8 + phase) +
        (a * 0.55 + 1.6) * Math.sin(t * Math.PI);
      d += ` L${x.toFixed(2)} ${y.toFixed(2)}`;
    }
    return `${d} L-8 ${height} Z`;
  };

  const paint = (force = false) => {
    const c = toHex(mix(accent(), toHex(meterColor(st.s)), Math.max(0, Math.min(1, st.k))));
    if (force || c !== last) {
      last = c;
      const isDark = dark();
      root.style.setProperty('--mc', c);
      root.style.setProperty('--mc-hi', lighten(c, 0.42));
      root.style.setProperty('--mc-lo', darken(c, 0.26));
      root.style.setProperty('--mc-ink', isDark ? lighten(c, 0.14) : darken(c, 0.28));
    }
  };

  const render = () => {
    const xe = Math.max(0, Math.min(1.08, st.s)) * width;
    const front = wave(xe, st.amp, st.phase, 0);
    if (front !== lastD) {
      lastD = front;
      const back = wave(xe, st.amp * 0.85, -st.phase * 1.35 + 2.1, xe > 1 ? 3.5 : 0);
      q('[data-part="liquid-front"]').forEach((p) => p.setAttribute('d', front));
      q('[data-part="liquid-back"]').forEach((p) => p.setAttribute('d', back));
    }
    paint();
  };

  gsap.ticker.add(render);
  render();

  const kick = (strength = 1) => {
    if (reduce) return;
    aTw?.kill();
    st.amp = Math.max(st.amp, 0.8 + 2.6 * strength);
    aTw = gsap.to(st, { amp: 0, duration: 0.6, ease: 'power2.out' });
  };

  return {
    set(fill, active) {
      const delta = Math.abs(fill - st.s);
      sTw?.kill();
      sTw = gsap.to(st, {
        s: fill,
        duration: reduce ? 0.2 : fill >= 0.999 ? 0.55 : fill < st.s ? 0.4 : 0.36,
        ease: reduce
          ? 'power2.out'
          : fill >= 0.999
            ? 'back.out(1.6)'
            : fill < st.s
              ? 'power2.inOut'
              : 'power3.out',
      });
      kTw?.kill();
      kTw = gsap.to(st, { k: active ? 1 : 0, duration: 0.22, ease: 'power2.out' });
      if (delta > 0.001) kick(Math.min(1, delta * 3));
    },
    kick,
    sweep(delay = 0) {
      if (reduce) return null;
      const els = q('[data-part="tube-sweep"]');
      if (!els.length) return null;
      return gsap.fromTo(
        els,
        { x: -140, opacity: 1 },
        {
          x: width + 40,
          duration: 0.75,
          delay,
          ease: 'power2.inOut',
          immediateRender: false,
          onComplete: () => void gsap.set(els, { opacity: 0 }),
        }
      );
    },
    refresh() {
      paint(true);
    },
    kill() {
      gsap.ticker.remove(render);
      spin?.kill();
      sTw?.kill();
      kTw?.kill();
      aTw?.kill();
    },
  };
}

const lockParts = (root) => {
  const one = (s) => root.querySelector(`[data-part="${s}"]`);
  const all = (s) => Array.from(root.querySelectorAll(`[data-part="${s}"]`));
  return {
    pop: one('lock-pop'),
    shackle: one('shackle'),
    keyhole: one('keyhole'),
    check: one('lock-check'),
    rings: all('lock-ring'),
    particles: all('particle'),
  };
};

const OPEN = { y: -11, rotation: -16, svgOrigin: '33 50' };

function burst(tl, root, at, { particles, reduce, specs }) {
  const p = lockParts(root);
  if (reduce) return;
  if (p.rings[0]) {
    tl.fromTo(
      p.rings[0],
      { scale: 0.8, opacity: 0.8 },
      { scale: 2.1, opacity: 0, duration: 0.8, ease: 'power2.out', immediateRender: false },
      at + 0.04
    );
  }
  if (!particles) return;
  p.particles.forEach((el, i) => {
    const s = specs[i];
    if (!s) return;
    const o = { t: 0 };
    const dx = Math.cos(s.angle) * s.distance;
    const dy = Math.sin(s.angle) * s.distance * 0.9;
    tl.to(
      o,
      {
        t: 1,
        duration: s.duration,
        ease: 'none',
        onUpdate: () => {
          const t = o.t;
          const e = 1 - Math.pow(1 - t, 3);
          gsap.set(el, {
            x: dx * e,
            y: dy * e + 22 * t * t,
            scale: t < 0.12 ? t / 0.12 : 1 - Math.max(0, t - 0.55) * 1.6,
            opacity: t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4,
            rotation: s.spin * t,
          });
        },
      },
      at + 0.06 + s.delay
    );
  });
}

export function lockCloseTimeline(root, hooks) {
  const p = lockParts(root);
  const tl = gsap.timeline();
  if (p.shackle) {
    tl.to(
      p.shackle,
      { y: 0, rotation: 0, svgOrigin: OPEN.svgOrigin, duration: hooks.reduce ? 0.15 : 0.24, ease: 'power3.in' },
      0
    );
  }
  const hit = hooks.reduce ? 0.15 : 0.22;
  if (p.pop && !hooks.reduce) {
    tl.to(
      p.pop,
      {
        keyframes: {
          scaleY: [1, 0.86, 1.07, 0.98, 1],
          scaleX: [1, 1.09, 0.96, 1.01, 1],
          easeEach: 'sine.inOut',
        },
        duration: 0.55,
        transformOrigin: '50% 100%',
      },
      hit
    );
  }
  if (p.keyhole) {
    tl.to(p.keyhole, { scale: 0, opacity: 0, duration: 0.14, ease: 'power2.in', transformOrigin: '50% 50%' }, hit - 0.02);
  }
  if (p.check) {
    tl.fromTo(p.check, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.42, ease: 'power2.inOut', immediateRender: false }, hit + 0.07);
  }
  burst(tl, root, hit + 0.02, hooks);
  return tl;
}

export function lockOpenTimeline(root, reduce) {
  const p = lockParts(root);
  const tl = gsap.timeline();
  if (p.check) tl.to(p.check, { strokeDashoffset: 1, duration: 0.16, ease: 'power2.in' }, 0);
  if (p.keyhole) {
    tl.to(p.keyhole, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2.4)', transformOrigin: '50% 50%' }, 0.1);
  }
  if (p.shackle) {
    tl.to(p.shackle, { ...OPEN, duration: reduce ? 0.15 : 0.5, ease: 'back.out(2.6)' }, 0.04);
  }
  return tl;
}

export function nudgeLock(root, up, reduce) {
  const pop = root.querySelector('[data-part="lock-pop"]');
  if (!pop || reduce) return null;
  gsap.killTweensOf(pop, 'scale,y');
  return gsap.to(pop, {
    keyframes: up ? { scale: [1, 1.07, 1], y: [0, -3, 0] } : { scale: [1, 0.95, 1], y: [0, 2, 0] },
    duration: 0.34,
    ease: 'sine.inOut',
    transformOrigin: '50% 100%',
  });
}

export function commonTimeline(root, reduce) {
  const tl = gsap.timeline();
  if (reduce) return tl;
  const tube = root.querySelector('[data-part="tube"]');
  const pop = root.querySelector('[data-part="lock-pop"]');
  if (tube) tl.to(tube, { keyframes: { x: [0, -5, 4, -2, 0], easeEach: 'sine.inOut' }, duration: 0.36 }, 0);
  if (pop) tl.to(pop, { keyframes: { rotation: [0, -7, 5, -2, 0], easeEach: 'sine.inOut' }, duration: 0.42, transformOrigin: '50% 60%' }, 0.02);
  return tl;
}

export function resetLock(root) {
  const p = lockParts(root);
  gsap.killTweensOf([root, p.pop, p.shackle, p.keyhole, p.check, ...p.rings, ...p.particles].filter(Boolean));
  if (p.pop) gsap.set(p.pop, { scale: 1, scaleX: 1, scaleY: 1, rotation: 0 });
  if (p.shackle) gsap.set(p.shackle, OPEN);
  if (p.keyhole) gsap.set(p.keyhole, { scale: 1, opacity: 1, transformOrigin: '50% 50%' });
  if (p.check) gsap.set(p.check, { strokeDashoffset: 1 });
  gsap.set([...p.rings, ...p.particles].filter(Boolean), { opacity: 0 });
}
