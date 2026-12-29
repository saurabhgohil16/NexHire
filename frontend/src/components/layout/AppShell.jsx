import { useState, useMemo, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  LayoutDashboard,
  Mic,
  Code2,
  Brain,
  BookOpen,
  Building2,
  Cpu,
  Layers,
  FileSearch,
  Briefcase,
  BarChart2,
  History,
  User,
  Settings,
  HelpCircle,
  Search,
  Bell,
  LogOut,
  ChevronRight,
  Shield,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import axiosInstance from '@/api/axiosInstance';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Avatar, Badge, IconButton } from '@/components/ui/primitives';
import ThemeRevealToggle from '@/components/ui/theme-reveal-toggle';
import RailCollapseSidebar from '@/components/ui/rail-collapse-sidebar';
import HoldToConfirmButton from '@/components/ui/HoldToConfirmButton';
import { TopicsData } from '@/utils/TopicsData';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Preparation',
    items: [
      { path: '/topics', label: 'AI Interview Studio', icon: Mic, match: ['/topics', '/interview', '/feedback'] },
      { path: '/history', label: 'Interview History', icon: History },
      { path: '/coding', label: 'Coding Arena', icon: Code2, match: ['/coding'] },
      { path: '/aptitude', label: 'Aptitude Practice', icon: Brain, match: ['/aptitude'] },
      { path: '/learn', label: 'Knowledge Hub', icon: BookOpen, match: ['/learn'] },
      { path: '/ai-engineering', label: 'AI Engineering', icon: Cpu, match: ['/ai-engineering'] },
      { path: '/prep-hub', label: 'Preparation Hub', icon: Layers, match: ['/prep-hub'] },
      { path: '/companies', label: 'Company Prep', icon: Building2, match: ['/companies'] },
    ],
  },
  {
    label: 'Career Tools',
    items: [
      { path: '/resume', label: 'Resume Analyzer', icon: FileSearch, match: ['/resume'] },
      { path: '/tracker', label: 'Placement Tracker', icon: Briefcase, match: ['/tracker'] },
    ],
  },
  {
    label: 'Insights',
    items: [
      { path: '/progress', label: 'Analytics', icon: BarChart2 },
    ],
  },
  {
    label: 'Account',
    items: [
      { path: '/settings', label: 'Settings', icon: Settings },
      { path: '/support', label: 'Help & Support', icon: HelpCircle, match: ['/support'] },
    ],
  },
];

const ROUTE_TITLES = {
  '/dashboard': 'Dashboard',
  '/topics': 'AI Interview Studio',
  '/interview': 'Live Interview',
  '/history': 'Interview History',
  '/feedback': 'Session Feedback',
  '/progress': 'Performance Analytics',
  '/settings': 'Settings',
  '/coding': 'Coding Arena',
  '/coding/submissions': 'Coding Submissions',
  '/aptitude': 'Aptitude Practice',
  '/aptitude/history': 'Aptitude History',
  '/learn': 'Technical Knowledge Hub',
  '/ai-engineering': 'AI Engineering Interviews',
  '/ai-engineering/practice': 'AI Engineering Practice',
  '/prep-hub': 'Placement Preparation Hub',
  '/companies': 'Company Preparation',
  '/companies/admin': 'Manage Companies',
  '/resume': 'Resume Analyzer',
  '/resume/history': 'Resume History',
  '/tracker': 'Placement Tracker',
  '/admin': 'Admin Console',
  '/support': 'Help & Support',
};

const AppShell = ({ children, fullWidth = false }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const reduceMotion = useReducedMotion();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifItems, setNotifItems] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const loadReminders = async () => {
    try {
      setNotifLoading(true);
      const res = await axiosInstance.get('/applications/dashboard');
      const items = [
        ...(res.data?.upcomingRounds || []).map((r) => ({
          id: `int-${r._id}`,
          title: `${r.applicationId?.companyName || 'Interview'} — ${r.roundType} round`,
          date: r.scheduledAt,
          kind: 'Interview',
        })),
        ...(res.data?.pendingReminders || []).map((r) => ({
          id: `rem-${r._id}`,
          title: r.title,
          date: r.dueAt,
          kind: r.type || 'Reminder',
        })),
      ].slice(0, 5);
      setNotifItems(items);
    } catch {
      setNotifItems([]);
    } finally {
      setNotifLoading(false);
    }
  };

  const notifRef = useRef(null);
  const menuRef = useRef(null);

  const pageTitle = ROUTE_TITLES[pathname] || 'NexHire';

  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const all = Object.entries(TopicsData).flatMap(([subject, topics]) =>
      topics.map((topic) => ({ subject, topic }))
    );
    if (!q) return all.slice(0, 8);
    return all
      .filter(
        (item) =>
          item.topic.toLowerCase().includes(q) || item.subject.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [searchQuery]);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  const sidebarGroups = useMemo(() => {
    const mapped = NAV_GROUPS.map((group) => ({
      title: group.label,
      items: group.items.map(({ path, label, icon, soon, match }) => ({
        href: path,
        label,
        icon,
        badge: soon ? 'Soon' : undefined,
        active: match ? match.some((m) => pathname.startsWith(m)) : pathname === path,
      })),
    }));

    if (user?.role === 'admin') {
      mapped.push({
        title: 'Admin',
        items: [
          {
            href: '/admin',
            label: 'Admin Console',
            icon: Shield,
            active: pathname.startsWith('/admin'),
          },
        ],
      });
    }

    return mapped;
  }, [pathname, user?.role]);

  return (
    <RailCollapseSidebar
      groups={sidebarGroups}
      brand={({ collapsed, glideTransition }) => (
        <Link
          to="/"
          aria-label="NexHire Home"
          className="inline-flex items-center focus-visible:outline-none rounded-lg"
        >
          <motion.span
            initial={false}
            animate={{
              x: collapsed ? 2 : 0,
              scale: collapsed ? 0.88 : 1,
            }}
            transition={glideTransition}
            className="inline-flex items-center origin-left"
          >
            <BrandLogo size={24} />
          </motion.span>
        </Link>
      )}
      footer={({ collapsed, glideTransition }) => (
        <div className="flex flex-col gap-1">
          <Link
            to="/settings"
            title={collapsed ? user?.name || 'Profile' : undefined}
            className="flex h-10 items-center overflow-hidden rounded-xl px-2.5 hover:bg-surface-muted transition-colors"
          >
            <motion.span
              initial={false}
              animate={{ x: collapsed ? 0 : 0 }}
              transition={glideTransition}
              className="inline-flex flex-none"
            >
              <Avatar name={user?.name || 'User'} size="sm" />
            </motion.span>
            <motion.div
              initial={false}
              animate={{
                opacity: collapsed ? 0 : 1,
                x: collapsed ? -8 : 0,
                width: collapsed ? 0 : 'auto',
                marginLeft: collapsed ? 0 : 10,
              }}
              transition={glideTransition}
              className="min-w-0 overflow-hidden whitespace-nowrap"
            >
              <p className="text-xs font-semibold text-foreground truncate">
                {user?.name || 'Profile'}
              </p>
              <p className="text-[11px] text-subtle truncate">{user?.email || ''}</p>
            </motion.div>
          </Link>
          <HoldToConfirmButton
            onConfirm={handleLogout}
            durationMs={850}
            title={collapsed ? 'Hold to sign out' : 'Press and hold to sign out'}
            aria-label="Hold to sign out"
            className="flex h-9 w-full items-center overflow-hidden rounded-xl px-3.5 text-xs font-medium text-destructive hover:bg-destructive-soft transition-colors"
          >
            {({ holding }) => (
              <>
                <motion.span
                  initial={false}
                  animate={{ x: collapsed ? 2 : 0 }}
                  transition={glideTransition}
                  className="inline-flex flex-none"
                >
                  <LogOut size={15} />
                </motion.span>
                <motion.span
                  initial={false}
                  animate={{
                    opacity: collapsed ? 0 : 1,
                    x: collapsed ? -8 : 0,
                    width: collapsed ? 0 : 'auto',
                    marginLeft: collapsed ? 0 : 10,
                  }}
                  transition={glideTransition}
                  className="overflow-hidden whitespace-nowrap"
                >
                  {holding ? 'Keep holding…' : 'Sign out'}
                </motion.span>
              </>
            )}
          </HoldToConfirmButton>
        </div>
      )}
    >
      {({ mobileMenuButton }) => (
      <>
        {/* Top Navigation Bar (bottom-only shadow, zero side bleed) */}
        <header className="sticky top-0 z-30 h-14 bg-surface/95 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
          {/* Smooth concave corner curve where sidebar meets top header */}
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="pointer-events-none absolute -bottom-[20px] left-0 hidden h-[20px] w-[20px] md:block"
          >
            <path d="M0 0 H20 A20 20 0 0 0 0 20 Z" className="fill-surface" />
          </svg>
          <div className="flex flex-1 items-center gap-1.5 text-sm min-w-0">
            {mobileMenuButton}
            <Link
              to="/"
              className="text-subtle hover:text-foreground transition-colors hidden sm:inline"
            >
              NexHire
            </Link>
            <ChevronRight size={14} className="text-subtle hidden sm:inline shrink-0" />
            <span className="font-display font-semibold text-foreground truncate">
              {pageTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="neu-inset hidden sm:inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-xs text-subtle hover:text-foreground transition-colors"
            >
              <Search size={14} />
              <span>Search topics…</span>
            </button>

            <IconButton
              className="sm:hidden"
              onClick={() => setSearchOpen(true)}
              aria-label="Search topics"
            >
              <Search size={17} />
            </IconButton>

            {/* Notifications wired to real Placement Tracker reminders */}
            <div className="relative" ref={notifRef}>
              <IconButton
                onClick={() => {
                  const next = !notifOpen;
                  setNotifOpen(next);
                  setMenuOpen(false);
                  if (next) loadReminders();
                }}
                aria-label="Reminders and notifications"
              >
                <Bell size={17} />
              </IconButton>
              {notifOpen && (
                <div className="neu-raised fixed left-3 right-3 top-[60px] rounded-2xl p-3.5 z-40 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-72 sm:p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-foreground">Upcoming Reminders</span>
                    <Link
                      to="/tracker"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-primary hover:underline"
                    >
                      Tracker
                    </Link>
                  </div>
                  {notifLoading ? (
                    <p className="text-xs text-subtle py-4 text-center">Loading reminders…</p>
                  ) : notifItems.length === 0 ? (
                    <p className="text-xs text-muted py-4 text-center">
                      No upcoming interviews or reminders scheduled.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {notifItems.map((item) => (
                        <li key={item.id} className="py-2 text-xs">
                          <p className="font-medium text-foreground truncate">{item.title}</p>
                          <p className="text-subtle">
                            {item.kind}
                            {item.date
                              ? ` · ${new Date(item.date).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                })}`
                              : ''}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Theme toggle with circular reveal */}
            <ThemeRevealToggle theme={theme} onThemeChange={setTheme} />

            {/* User account menu */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="neu-raised-sm flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full hover:text-primary transition-all active:scale-95"
                aria-label="Account menu"
              >
                <Avatar name={user?.name || 'User'} size="sm" />
                <span className="hidden md:inline text-xs font-medium text-foreground max-w-[110px] truncate">
                  {user?.name?.split(' ')[0] || 'Account'}
                </span>
              </button>

              {menuOpen && (
                <div className="neu-raised fixed right-3 top-[60px] w-[min(14rem,calc(100vw-1.5rem))] rounded-2xl py-2 z-40 sm:absolute sm:top-auto sm:right-0 sm:mt-2 sm:w-56">
                  <div className="px-4 py-2.5 border-b border-border">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {user?.name || 'NexHire Student'}
                    </p>
                    <p className="text-xs text-subtle truncate">{user?.email || ''}</p>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <Link
                      to="/settings"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-muted hover:text-foreground hover:bg-surface-muted transition-colors"
                    >
                      <User size={15} />
                      Profile &amp; Settings
                    </Link>
                    <HoldToConfirmButton
                      onConfirm={handleLogout}
                      durationMs={850}
                      aria-label="Hold to sign out"
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-destructive hover:bg-destructive-soft transition-colors"
                    >
                      {({ holding }) => (
                        <>
                          <LogOut size={15} />
                          <span>{holding ? 'Keep holding…' : 'Hold to sign out'}</span>
                        </>
                      )}
                    </HoldToConfirmButton>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Subtle masked micro-dot background behind all app pages (never over sidebar) */}
        <div aria-hidden="true" className="nh-auth-dots !fixed z-0 pointer-events-none" />

        {/* Page body */}
        <div className="relative z-10 flex-1 min-w-0 overflow-x-clip">
          <main
            className={
              fullWidth
                ? 'relative z-10 flex-1 w-full min-w-0 mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-8 py-4 sm:py-5'
                : 'relative z-10 flex-1 w-full min-w-0 mx-auto max-w-6xl px-3 sm:px-6 lg:px-8 py-5 sm:py-8'
            }
          >
            <motion.div
              key={pathname}
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </main>
          <footer className="relative z-10 border-t border-border/60">
            <div
              className={
                fullWidth
                  ? 'mx-auto flex max-w-[1440px] flex-col sm:flex-row items-center justify-between gap-2 px-3 sm:px-6 lg:px-8 py-4 text-xs text-subtle'
                  : 'mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-2 px-3 sm:px-6 lg:px-8 py-4 text-xs text-subtle'
              }
            >
              <span>Built by Saurabh Gohil</span>
              <a
                href="https://portfolio-saurabh-1410.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors"
              >
                My Portfolio ↗
              </a>
            </div>
          </footer>
        </div>

      {/* Topic search modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="neu-raised w-full max-w-lg rounded-2xl shadow-elevated overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 border-b border-border">
              <Search size={16} className="text-subtle shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search interview topics (e.g. Dynamic Programming, SQL, Deadlocks)…"
                className="w-full h-12 bg-transparent text-sm text-foreground placeholder:text-subtle focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-xs text-subtle hover:text-foreground px-1.5 py-0.5 rounded border border-border"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2">
              {searchResults.length === 0 ? (
                <p className="text-sm text-muted text-center py-8">
                  No matching interview topics found.
                </p>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={`${item.subject}-${item.topic}`}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                      navigate('/interview', {
                        state: { topic: item.topic, subject: item.subject },
                      });
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-muted text-left transition-colors"
                  >
                    <span className="text-sm font-medium text-foreground truncate">
                      {item.topic}
                    </span>
                    <Badge variant="primary">{item.subject}</Badge>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </RailCollapseSidebar>
  );
};

export default AppShell;
