import { Link } from 'react-router-dom';
import {
  BarChart2,
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  Code2,
  FileSearch,
  Mic,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { BrandLogo } from '@/components/ui/BrandLogo';
import ThemeRevealToggle from '@/components/ui/theme-reveal-toggle';
import BlurStickyNavbar from '@/components/ui/blur-sticky-navbar';
import OrbitLaunchHero from '@/components/ui/orbit-launch-hero';
import NeedleFieldBackground from '@/components/ui/needle-field-background';
import PointerGlowBorder, { GlowFeature } from '@/components/ui/pointer-glow-border';
import TiltCard from '@/components/ui/tilt-card';
import BlurFade from '@/components/ui/blur-fade';

const MODULES = [
  {
    icon: Mic,
    title: 'AI Interview Studio',
    description: 'Configure technical, HR, behavioral, or mixed mock rounds with adaptive follow-up questions and structured feedback.',
  },
  {
    icon: Code2,
    title: 'Coding Arena',
    description: 'Filter DSA problems by topic and difficulty, save drafts, and track submissions with honest execution provider status.',
  },
  {
    icon: Brain,
    title: 'Aptitude Practice',
    description: 'Timed quantitative, logical, verbal, and data interpretation tests with server-side grading and explanations.',
  },
  {
    icon: BookOpen,
    title: 'Technical Knowledge Hub',
    description: 'Structured CS fundamentals, code examples, interview Q&A, bookmarks, and topic quizzes.',
  },
  {
    icon: FileSearch,
    title: 'Resume Analyzer',
    description: 'Upload PDF or DOCX resumes to review ATS compatibility, skill gaps, and job-description alignment.',
  },
  {
    icon: Building2,
    title: 'Company Preparation',
    description: 'Curated company overviews, interview rounds, roadmaps, and practice question banks.',
  },
  {
    icon: Briefcase,
    title: 'Placement Tracker',
    description: 'Track applications across every status, schedule interview rounds, and manage upcoming reminders.',
  },
  {
    icon: BarChart2,
    title: 'Unified Analytics',
    description: 'Transparent readiness scoring, real cross-module trends, tailored recommendations, and a weekly study plan.',
  },
];

export default function LandingPage() {
  const { token } = useAuth();
  const { theme, setTheme } = useTheme();

  const navLinks = [
    {
      label: 'Modules',
      items: [
        {
          label: 'AI Interview Studio',
          href: '/topics',
          description: 'Adaptive technical, HR & behavioral mock rounds.',
          icon: Mic,
        },
        {
          label: 'Coding Arena',
          href: '/coding',
          description: 'Topic-tagged DSA library & submission tracking.',
          icon: Code2,
        },
        {
          label: 'Aptitude Practice',
          href: '/aptitude',
          description: 'Timed tests with instant grading & explanations.',
          icon: Brain,
        },
        {
          label: 'Knowledge Hub',
          href: '/learn',
          description: 'Structured CS fundamentals, Q&A & topic quizzes.',
          icon: BookOpen,
        },
        {
          label: 'Resume Analyzer',
          href: '/resume',
          description: 'ATS checks, skill gaps & JD alignment.',
          icon: FileSearch,
        },
        {
          label: 'Placement Tracker',
          href: '/tracker',
          description: 'Applications, interview rounds & reminders.',
          icon: Briefcase,
        },
      ],
    },
    { label: 'Overview', href: '#modules' },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <NeedleFieldBackground accent={theme === 'dark' ? '#4ade80' : '#15803d'} className="flex-1 w-full flex flex-col">
        {/* Minimal frosted sticky navbar floating over continuous needle field */}
        <BlurStickyNavbar
          logo={<BrandLogo size={30} />}
          logoHref="/"
          links={navLinks}
          secondaryLabel={token ? '' : 'Sign in'}
          secondaryHref="/login"
          ctaLabel={token ? 'Dashboard' : 'Get started'}
          ctaHref={token ? '/dashboard' : '/register'}
          rightSlot={
            <ThemeRevealToggle
              theme={theme}
              onThemeChange={setTheme}
              className="size-9"
              iconClassName="size-4"
            />
          }
        />

        <main className="flex-1">
          {/* Orbit Launch Hero adapted for NexHire */}
          <OrbitLaunchHero
            title="Prepare for placements in one focused workspace"
            highlight="one focused workspace"
            description="Mock interviews, DSA, aptitude, resume reviews, and application tracking."
            primaryCta={
              token
                ? { label: 'Open dashboard', href: '/dashboard' }
                : { label: 'Create free account', href: '/register' }
            }
            secondaryCta={{ label: 'Explore modules', href: '#modules' }}
            centerValue="7"
            centerLabel="prep modules"
          />

          {/* Seamless modules overview sharing the continuous needle field */}
          <section
            id="modules"
            className="flex min-h-screen items-center"
          >
            <div
              data-scroll-center
              className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8"
            >
              <div className="mx-auto max-w-2xl text-center">
                <BlurFade delay={0.04} yOffset={12}>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                    Inside NexHire
                  </p>
                </BlurFade>
                <BlurFade delay={0.1} yOffset={16}>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                    Every stage of placement prep, connected.
                  </h2>
                </BlurFade>
                <BlurFade delay={0.16} yOffset={14}>
                  <p className="mt-2 text-sm sm:text-base text-muted leading-relaxed">
                    Your activity flows from practice sessions directly into readiness analytics, weak-topic recommendations, and your weekly plan.
                  </p>
                </BlurFade>
              </div>

              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {MODULES.map(({ icon, title, description }, idx) => (
                  <BlurFade
                    key={title}
                    delay={0.1 + idx * 0.055}
                    duration={0.55}
                    yOffset={20}
                    className="h-full"
                  >
                    <TiltCard
                      maxTilt={9}
                      glareColor={
                        theme === 'dark'
                          ? 'rgba(74, 222, 128, 0.14)'
                          : 'rgba(21, 128, 61, 0.1)'
                      }
                      className="rounded-[16px] border-0 bg-transparent shadow-none"
                    >
                      <PointerGlowBorder
                        radius={16}
                        borderWidth={1.5}
                        restingOpacity={0.2}
                        initialAngle={idx * 45}
                        colors={
                          theme === 'dark'
                            ? ['#15803d', '#22c55e', '#4ade80', '#86efac']
                            : ['#166534', '#15803d', '#22c55e', '#4ade80']
                        }
                        className="h-full"
                        contentClassName="bg-background/65 backdrop-blur-md"
                      >
                        <GlowFeature icon={icon} title={title} body={description} />
                      </PointerGlowBorder>
                    </TiltCard>
                  </BlurFade>
                ))}
              </div>
            </div>
          </section>
        </main>
      </NeedleFieldBackground>

      {/* Compact footer */}
      <footer className="border-t border-border bg-background">
        <BlurFade delay={0.05} yOffset={10} blur="6px" amount={0.1}>
          <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-3 px-5 py-6 sm:px-8 text-xs text-subtle">
            <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2.5 text-center sm:text-left">
              <span>NexHire — Prepare Smarter. Interview Better. Get Hired.</span>
              <span className="hidden sm:inline text-border-strong" aria-hidden="true">·</span>
              <span>Built by Saurabh Gohil</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <a
                href="https://portfolio-saurabh-1410.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors"
              >
                My Portfolio ↗
              </a>
              <Link to="/login" className="hover:text-foreground transition-colors">
                Sign in
              </Link>
              <Link to="/register" className="hover:text-foreground transition-colors">
                Create account
              </Link>
            </div>
          </div>
        </BlurFade>
      </footer>
    </div>
  );
}
