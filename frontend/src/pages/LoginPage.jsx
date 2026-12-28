import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Eye, EyeOff, ArrowRight, Mic, Code2, Brain, BarChart2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import axiosInstance from '@/api/axiosInstance';
import { BrandMark, BrandWordmark } from '@/components/ui/BrandLogo';
import ThemeRevealToggle from '@/components/ui/theme-reveal-toggle';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import RippleGridBackground from '@/components/ui/ripple-grid-background';

const LOGIN_PILLARS = [
  { icon: Mic, label: 'AI Mock Interviews' },
  { icon: Code2, label: 'Coding Arena' },
  { icon: Brain, label: 'Aptitude Drills' },
  { icon: BarChart2, label: 'Real Analytics' },
];

const REMEMBERED_EMAIL_KEY = 'nexhire_remembered_email';

async function offerBrowserSavePassword(email, password, name) {
  try {
    if (
      typeof window !== 'undefined' &&
      'PasswordCredential' in window &&
      navigator.credentials?.store
    ) {
      const cred = new window.PasswordCredential({
        id: email,
        password,
        ...(name ? { name } : {}),
      });
      await navigator.credentials.store(cred);
    }
  } catch {
    // Non-blocking: browsers without Credential Management API still use form autocomplete
  }
}

const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { theme, setTheme } = useTheme();

  const [formData, setFormData] = useState(() => {
    const savedEmail = localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
    return { email: savedEmail, password: '' };
  });
  const [rememberMe, setRememberMe] = useState(
    () => localStorage.getItem('nexhire_remember_me') !== 'false'
  );
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await axiosInstance.post('/auth/login', {
        ...formData,
        rememberMe,
      });

      if (rememberMe) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, formData.email.trim().toLowerCase());
        localStorage.setItem('nexhire_remember_me', 'true');
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        localStorage.setItem('nexhire_remember_me', 'false');
      }

      // Prompt Chrome / Edge / supporting browsers to offer saving credentials
      await offerBrowserSavePassword(
        formData.email.trim().toLowerCase(),
        formData.password,
        res.data.user?.name
      );

      login(res.data.user, res.data.token, rememberMe);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <RippleGridBackground className="min-h-screen">
      <div className="min-h-screen grid lg:grid-cols-2">
        {/* Left Brand Showcase — solid neumorphic panel with masked dot pattern */}
        <div className="nh-neu-panel pointer-events-auto relative z-10 hidden overflow-hidden lg:flex flex-col justify-between p-12">
          <div aria-hidden="true" className="nh-auth-dots" />
          <Link
            to="/"
            aria-label="Back to NexHire home"
            className="relative z-10 inline-flex self-start rounded-lg transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <BrandWordmark height={20} />
          </Link>

        <div className="relative z-10 flex flex-col items-center text-center space-y-8">
          {/* Live infinite ripple waves with clickable central NexHire emblem */}
          <div className="relative grid size-64 place-items-center">
            {[0, 1, 2].map((i) => (
              <span
                key={`ripple-${i}`}
                aria-hidden="true"
                className="nh-ripple-ring pointer-events-none absolute size-40 rounded-full"
                style={{ animationDelay: `${i * 1.2}s` }}
              />
            ))}
            <Link
              to="/"
              aria-label="Go to NexHire landing page"
              className="neu-raised relative grid size-28 place-items-center rounded-[28px] px-3 transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <BrandMark size={40} />
            </Link>
          </div>

          <div className="max-w-sm space-y-2">
            <SlitRiseText
              as="h1"
              text="Prepare Smarter. Get Hired."
              trigger="mount"
              staggerDuration={0.016}
              className="font-display text-2xl font-bold tracking-tight text-foreground"
            />
            <p className="text-sm text-muted leading-relaxed">
              Sign in to pick up your mock interviews, DSA streaks, aptitude tests, and application pipeline right where you left off.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
            {LOGIN_PILLARS.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="nh-neu-chip flex items-center gap-2.5 px-3.5 py-2.5 text-left"
              >
                <span className="neu-raised-sm grid size-7 shrink-0 place-items-center rounded-lg text-primary">
                  <Icon size={14} aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-foreground truncate">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-subtle">
          NexHire — Prepare Smarter. Interview Better. Get Hired.
        </p>
      </div>

      {/* Right Auth Column */}
      <div className="relative flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="absolute top-5 right-5 nh-neu-icon-btn">
          <ThemeRevealToggle theme={theme} onThemeChange={setTheme} className="size-10 border-0 bg-transparent" iconClassName="size-[18px]" />
        </div>

        <div className="w-full max-w-md">
          <div className="lg:hidden flex flex-col items-center text-center mb-8">
            <Link to="/" aria-label="Go to NexHire landing page" className="inline-flex">
              <BrandMark size={36} />
            </Link>
            <p className="text-xs text-muted mt-2">
              Prepare Smarter. Interview Better. Get Hired.
            </p>
          </div>

          <SlitRiseCard trigger="mount">
            <div className="nh-neu-card p-7 sm:p-8">
              <div className="mb-6">
                <SlitRiseText
                  as="h2"
                  text="Welcome back"
                  trigger="mount"
                  className="font-display text-2xl font-bold tracking-tight text-foreground"
                />
                <p className="text-sm text-muted mt-1">
                  Enter your credentials to access your dashboard
                </p>
              </div>

              {error && (
                <div className="nh-neu-error text-sm px-4 py-3 mb-5">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} method="post" autoComplete="on" className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-medium text-foreground mb-1.5">
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    autoComplete="email username"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="you@example.com"
                    className="nh-neu-input w-full h-11 px-4 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-medium text-foreground mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete="current-password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      placeholder="••••••••"
                      className="nh-neu-input w-full h-11 pl-4 pr-11 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 grid size-7 place-items-center rounded-lg text-subtle hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <label
                  htmlFor="login-remember"
                  className="flex items-center gap-2.5 cursor-pointer select-none pt-0.5 text-xs text-muted hover:text-foreground transition-colors"
                >
                  <input
                    id="login-remember"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="size-4 rounded border border-border accent-primary cursor-pointer"
                  />
                  <span>Remember me on this device</span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="nh-neu-btn w-full h-12 mt-2 inline-flex items-center justify-center gap-2 text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                      Signing in…
                    </>
                  ) : (
                    <>
                      Sign in
                      <ArrowRight size={15} />
                    </>
                  )}
                </button>
              </form>

              <p className="text-center text-sm text-muted mt-6">
                Don&apos;t have an account?{' '}
                <Link to="/register" className="text-primary font-medium hover:underline">
                  Create one
                </Link>
              </p>
            </div>
          </SlitRiseCard>
        </div>
      </div>
      </div>
    </RippleGridBackground>
  );
};

export default LoginPage;
