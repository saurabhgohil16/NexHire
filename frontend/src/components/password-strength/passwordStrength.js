/**
 * Password strength estimator adapted from Starloom PasswordStrengthWeb.
 */
export const MIN_LENGTH = 12;

export const RULES = [
  { id: 'length', label: `${MIN_LENGTH}+ chars` },
  { id: 'case', label: 'Upper & lower' },
  { id: 'number', label: 'A number' },
  { id: 'symbol', label: 'A symbol' },
];

export const LEVELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];

export const CRACK_TIME = [
  'instantly',
  'about 2 minutes',
  'about 5 hours',
  'about 9 months',
  'centuries',
];

const COMMON = new Set([
  'password', 'passw0rd', 'qwerty', 'qwertyuiop', 'letmein', 'iloveyou', 'welcome',
  'admin', 'monkey', 'dragon', 'football', 'baseball', 'sunshine', 'princess',
  'abc', 'abcdef', 'login', 'master', 'hello', 'freedom', 'whatever', 'trustno1',
  'superman', 'starwars', 'secret',
]);

export function estimatePasswordStrength(pw = '') {
  const rules = {
    length: pw.length >= MIN_LENGTH,
    case: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
    number: /\d/.test(pw),
    symbol: /[^A-Za-z0-9]/.test(pw),
  };

  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  const base = pw.toLowerCase().replace(/[^a-z]+$/g, '').replace(/^[^a-z]+/g, '');
  const common =
    pw.length > 0 &&
    (COMMON.has(base) ||
      /^(\d)\1+$/.test(pw) ||
      /^(0?123456789?0?|987654321)$/.test(pw));
  const allMet = Object.values(rules).every(Boolean);

  let fill = 0;
  if (pw.length) {
    fill =
      (Math.min(pw.length, 14) / 14) * 0.55 +
      Math.max(0, classes - 1) * 0.12 +
      (rules.length ? 0.09 : 0);
    if (allMet) fill = 1;
    fill = Math.max(0.07, Math.min(1, fill));
    if (common) fill = Math.min(fill, 0.1);
  }

  const level = !pw.length
    ? 0
    : common
      ? 0
      : allMet
        ? 4
        : fill < 0.25
          ? 0
          : fill < 0.45
            ? 1
            : fill < 0.68
              ? 2
              : 3;

  return {
    fill,
    level,
    label: LEVELS[level],
    crack: CRACK_TIME[level],
    rules,
    common,
    allMet,
    missing: RULES.filter((r) => !rules[r.id]).map((r) => r.id),
  };
}

const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGIT = '23456789';

function secureRandom() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 2 ** 32;
}

/**
 * Generates a strong, readable password in "xxxxx-xxxxx-xxxxx" format using CSPRNG.
 */
export function suggestStrongPassword(rand = secureRandom) {
  const pick = (s) => s[Math.floor(rand() * s.length)];
  const groups = Array.from({ length: 3 }, () =>
    Array.from({ length: 5 }, () => pick(LOWER))
  );
  const flat = (g, i) => g * 5 + i;
  const slots = Array.from({ length: 15 }, (_, i) => i);
  const take = () => slots.splice(Math.floor(rand() * slots.length), 1)[0];
  const up = take();
  const dg = take();

  groups.forEach((g, gi) =>
    g.forEach((_, i) => {
      if (flat(gi, i) === up) g[i] = pick(UPPER);
      if (flat(gi, i) === dg) g[i] = pick(DIGIT);
    })
  );

  return groups.map((g) => g.join('')).join('-');
}
