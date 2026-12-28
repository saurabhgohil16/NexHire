import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import axiosInstance from '@/api/axiosInstance';
import { BrandLogo } from '@/components/ui/BrandLogo';
import ThemeRevealToggle from '@/components/ui/theme-reveal-toggle';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import RippleGridBackground from '@/components/ui/ripple-grid-background';
import {
  PasswordStrengthMeter,
  VaultPadlock,
  usePasswordChoreography,
} from '@/components/password-strength/PasswordStrengthWidgets';
import { suggestStrongPassword } from '@/components/password-strength/passwordStrength';

const RegisterPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { theme, setTheme } = useTheme();
  const rootRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { strength, specs } = usePasswordChoreography(rootRef, formData.password, {
    theme,
    accent: theme === 'dark' ? '#4ADE80' : '#15803D',
  });

  const handleSuggestPassword = () => {
    const suggested = suggestStrongPassword();
    setFormData((prev) => ({
      ...prev,
      password: suggested,
      confirmPassword: suggested,
    }));
    setShowPassword(true);
    setError('');
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await axiosInstance.post('/auth/register', {
        name: formData.name,
        email: formData.email,
        password: formData.password,
      });
      // Offer browser password manager save dialog after account creation
      try {
        if (
          typeof window !== 'undefined' &&
          'PasswordCredential' in window &&
          navigator.credentials?.store
        ) {
          const cred = new window.PasswordCredential({
            id: formData.email.trim().toLowerCase(),
            password: formData.password,
            name: formData.name.trim(),
          });
          await navigator.credentials.store(cred);
        }
      } catch {
        // non-blocking
      }
      localStorage.setItem('nexhire_remembered_email', formData.email.trim().toLowerCase());
      login(res.data.user, res.data.token, true);
      navigate('/onboarding');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <RippleGridBackground className="min-h-screen">
      <div ref={rootRef} className="nh-psw min-h-screen grid lg:grid-cols-2">
        {/* Left Brand Showcase — solid neumorphic panel with masked dot pattern & Vault Padlock */}
        <div className="nh-neu-panel pointer-events-auto relative z-10 hidden overflow-hidden lg:flex flex-col justify-between p-12">
          <div aria-hidden="true" className="nh-auth-dots" />
          <Link
            to="/"
            aria-label="Go to NexHire landing page"
            className="relative z-10 inline-flex self-start rounded-lg transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <BrandLogo size={34} />
          </Link>

        <div className="relative z-10 flex flex-col items-center text-center space-y-4">
          <VaultPadlock
            size={128}
            specs={specs}
            password={formData.password}
            strength={strength}
          />
          <div className="max-w-sm space-y-2 pt-2">
            <SlitRiseText
              as="h1"
              text="Secure your NexHire workspace"
              trigger="mount"
              staggerDuration={0.016}
              className="font-display text-2xl font-bold tracking-tight text-foreground"
            />
            <p className="text-sm text-muted leading-relaxed">
              Your interview history, coding progress, and resume analyses stay protected in one account.
            </p>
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
              <BrandLogo size={36} />
            </Link>
            <p className="text-xs text-muted mt-2">
              Start your placement preparation today
            </p>
          </div>

          <SlitRiseCard trigger="mount">
            <div className="nh-neu-card p-7 sm:p-8">
              <div className="mb-6">
                <SlitRiseText
                  as="h2"
                  text="Create your account"
                  trigger="mount"
                  className="font-display text-2xl font-bold tracking-tight text-foreground"
                />
                <p className="text-sm text-muted mt-1">
                  Get started with your AI mock interview coach
                </p>
              </div>

              {error && (
                <div className="nh-neu-error text-sm px-4 py-3 mb-5">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} method="post" autoComplete="on" className="space-y-4">
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-medium text-foreground mb-1.5">
                    Full name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    name="name"
                    autoComplete="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Your full name"
                    className="nh-neu-input w-full h-11 px-4 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-xs font-medium text-foreground mb-1.5">
                    Email address
                  </label>
                  <input
                    id="reg-email"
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
                  <label htmlFor="reg-password" className="block text-xs font-medium text-foreground mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete="new-password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      placeholder="Min. 6 characters"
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
                  <PasswordStrengthMeter
                    password={formData.password}
                    strength={strength}
                    onSuggest={handleSuggestPassword}
                  />
                </div>

                <div>
                  <label htmlFor="reg-confirm" className="block text-xs font-medium text-foreground mb-1.5">
                    Confirm password
                  </label>
                  <input
                    id="reg-confirm"
                    type="password"
                    name="confirmPassword"
                    autoComplete="new-password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    placeholder="Re-enter password"
                    className="nh-neu-input w-full h-11 px-4 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="nh-neu-btn w-full h-12 mt-2 inline-flex items-center justify-center gap-2 text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                      Creating account…
                    </>
                  ) : (
                    <>
                      Create account
                      <ArrowRight size={15} />
                    </>
                  )}
                </button>
              </form>

              <p className="text-center text-sm text-muted mt-6">
                Already have an account?{' '}
                <Link to="/login" className="text-primary font-medium hover:underline">
                  Sign in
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

export default RegisterPage;
