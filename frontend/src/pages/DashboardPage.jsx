import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import {
  Flame,
  BookOpen,
  AlertTriangle,
  TrendingUp,
  Play,
  ArrowRight,
  Clock,
  Target,
  CheckCircle2,
} from 'lucide-react';
import PageWrapper from '@/components/layout/PageWrapper';
import axiosInstance from '@/api/axiosInstance';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  SectionHeader,
  StatCard,
} from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const SUBJECT_ORDER = ['DSA', 'OS', 'DBMS', 'CN', 'OOP', 'HR'];

const CONFIDENCE_MAP = {
  'not-started': { label: 'Not Started', variant: 'neutral' },
  beginner: { label: 'Beginner', variant: 'warning' },
  intermediate: { label: 'Intermediate', variant: 'info' },
  strong: { label: 'Strong', variant: 'success' },
};

const ScoreBarChart = ({ topicsProgress, isDark }) => {
  const practiced = topicsProgress.filter((t) => t.totalSessionsCompleted > 0);

  if (practiced.length === 0) {
    return (
      <EmptyState
        icon={TrendingUp}
        title="No interview scores yet"
        description="Complete your first mock interview to unlock topic-wise performance insights."
        action={
          <Link to="/topics">
            <Button size="sm">
              <Play size={13} />
              Start First Interview
            </Button>
          </Link>
        }
      />
    );
  }

  const data = {
    labels: practiced.map((t) =>
      t.topic.length > 14 ? `${t.topic.slice(0, 12)}…` : t.topic
    ),
    datasets: [
      {
        label: 'Avg Score',
        data: practiced.map((t) => Number(t.averageScore.toFixed(1))),
        backgroundColor: practiced.map((t) =>
          t.averageScore >= 7
            ? (isDark ? 'rgba(74, 222, 128, 0.88)' : 'rgba(21, 128, 61, 0.88)')
            : t.averageScore >= 4
            ? (isDark ? 'rgba(250, 204, 21, 0.88)' : 'rgba(161, 98, 7, 0.85)')
            : (isDark ? 'rgba(248, 113, 113, 0.88)' : 'rgba(185, 28, 28, 0.85)')
        ),
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#121614' : '#0A0A0A',
        titleColor: '#FFFFFF',
        bodyColor: '#CBD5D0',
        padding: 10,
        cornerRadius: 10,
        callbacks: {
          label: (ctx) => ` Average: ${ctx.parsed.y} / 10`,
        },
      },
    },
    scales: {
      x: {
        ticks: { color: isDark ? '#94A3B8' : '#64748B', font: { size: 11 } },
        grid: { display: false },
      },
      y: {
        min: 0,
        max: 10,
        ticks: { color: isDark ? '#94A3B8' : '#64748B', font: { size: 11 }, stepSize: 2 },
        grid: { color: isDark ? 'rgba(51, 65, 85, 0.35)' : 'rgba(226, 232, 240, 0.9)' },
      },
    },
  };

  return <Bar data={data} options={options} />;
};

const DashboardPage = () => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get('/progress/dashboard');
      setData(res.data);
    } catch {
      setError('Could not load dashboard data. Please make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading your dashboard…" />
      </PageWrapper>
    );
  }

  if (error) {
    return (
      <PageWrapper>
        <ErrorState message={error} onRetry={fetchDashboard} />
      </PageWrapper>
    );
  }

  const topicsProgress = data?.topicsProgress || [];
  const practicedCount = topicsProgress.filter((t) => t.totalSessionsCompleted > 0).length;
  const weakTopics = data?.weakTopics || [];
  const recentActivities = data?.recentActivities || [];
  const firstName = user?.name?.split(' ')[0] || 'there';

  const grouped = SUBJECT_ORDER.reduce((acc, subject) => {
    const topics = topicsProgress.filter((t) => t.subject === subject);
    if (topics.length > 0) acc[subject] = topics;
    return acc;
  }, {});

  return (
    <PageWrapper>
      <div className="space-y-6">
        {/* Welcome Header */}
        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text={`Welcome back, ${firstName}`}
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description="Track your real placement readiness and jump straight into your next mock interview."
          action={
            <Link to="/topics">
              <Button>
                <Play size={14} />
                Start Interview
              </Button>
            </Link>
          }
        />

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={Flame}
            label="Day Streak"
            value={data?.streak ?? 0}
            sub={data?.streak > 0 ? 'consecutive active days' : 'Complete a session today'}
            tone="warning"
          />
          <StatCard
            icon={CheckCircle2}
            label="Completed"
            value={data?.completedInterviews ?? data?.totalSessions ?? 0}
            sub="mock interviews finished"
            tone="primary"
          />
          <StatCard
            icon={TrendingUp}
            label="Average Score"
            value={data?.averageScore ? `${Number(data.averageScore).toFixed(1)}/10` : '—'}
            sub={`${practicedCount} topic${practicedCount === 1 ? '' : 's'} practiced`}
            tone="success"
          />
          <StatCard
            icon={AlertTriangle}
            label="Focus Areas"
            value={weakTopics.length}
            sub="topics below 5.0"
            tone={weakTopics.length > 0 ? 'destructive' : 'info'}
          />
        </div>

        {/* New User Callout */}
        {practicedCount === 0 && (
          <Card className="p-5 border-primary/25 bg-primary-soft/35">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-foreground">
                  Start your first mock interview
                </h2>
                <p className="text-sm text-muted mt-0.5">
                  Pick a topic from DSA, OS, DBMS, CN, OOP, or HR to establish your baseline score.
                </p>
              </div>
              <Link to="/topics" className="shrink-0">
                <Button>
                  Choose a Topic
                  <ArrowRight size={15} />
                </Button>
              </Link>
            </div>
          </Card>
        )}

        {/* Focus Alert */}
        {weakTopics.length > 0 && (
          <SlitRiseCard>
            <Card className="p-5 border-warning/30 bg-warning-soft/50">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle size={16} className="text-warning" />
                <h3 className="text-sm font-semibold text-foreground">Recommended Focus Areas</h3>
              </div>
              <p className="text-xs text-muted mb-3">
                These topics currently average below 5.0. Revisit them in your next practice session.
              </p>
              <div className="flex flex-wrap gap-2">
                {weakTopics.map((t) => (
                  <Link
                    key={t.topic}
                    to="/interview"
                    state={{ topic: t.topic, subject: t.subject }}
                  >
                    <Badge variant="warning" className="hover:opacity-85 transition-opacity cursor-pointer">
                      {t.topic} · {Number(t.averageScore).toFixed(1)}
                    </Badge>
                  </Link>
                ))}
              </div>
            </Card>
          </SlitRiseCard>
        )}

        {/* Main Grid: Chart + Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SlitRiseCard className="lg:col-span-2">
            <Card className="p-6 h-full">
              <SectionHeader
                title="Topic-wise Average Score"
                description="Calculated from your completed mock interview evaluations"
                action={
                  <Link to="/progress" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1">
                    Full analytics
                    <ArrowRight size={13} />
                  </Link>
                }
              />
              <div className="flex items-center gap-4 text-xs text-subtle mt-3 mb-5 flex-wrap">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-primary" /> Strong (7+)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-warning" /> Mid (4–6.9)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-destructive" /> Weak (&lt;4)
                </span>
              </div>
              <div className="h-60">
                <ScoreBarChart topicsProgress={topicsProgress} isDark={isDark} />
              </div>
            </Card>
          </SlitRiseCard>

          <SlitRiseCard>
            <Card className="p-6 h-full flex flex-col">
              <SectionHeader
                title="Recent Activity"
                description="Latest completed sessions"
              />
              <div className="mt-4 flex-1">
                {recentActivities.length === 0 ? (
                  <EmptyState
                    icon={Clock}
                    title="No activity yet"
                    description="Finished interview sessions will appear here automatically."
                    className="py-10"
                  />
                ) : (
                  <ul className="divide-y divide-border">
                    {recentActivities.slice(0, 6).map((act) => (
                      <li key={act.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {act.topic}
                          </p>
                          <p className="text-xs text-subtle mt-0.5">
                            {act.subject} ·{' '}
                            {new Date(act.date).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })}
                          </p>
                        </div>
                        <Badge
                          variant={
                            act.score >= 7 ? 'success' : act.score >= 4 ? 'warning' : 'destructive'
                          }
                        >
                          {Number(act.score || 0).toFixed(1)}/10
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          </SlitRiseCard>
        </div>

        {/* Topic Breakdown */}
        <SlitRiseCard>
          <Card className="p-6">
            <SectionHeader
              title="Topic Breakdown"
              description="Your tracked mastery across core interview subjects"
              action={
                <Link to="/topics">
                  <Button variant="secondary" size="sm">
                    <Target size={14} />
                    Practice Topic
                  </Button>
                </Link>
              }
            />

            {Object.keys(grouped).length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No topic history yet"
                description="Start an interview to build your personal progress map."
                action={
                  <Link to="/topics">
                    <Button size="sm">Go to AI Interview Studio</Button>
                  </Link>
                }
              />
            ) : (
              <div className="mt-6 space-y-6">
                {Object.entries(grouped).map(([subject, topics]) => (
                  <div key={subject}>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-subtle">
                        {subject}
                      </h3>
                      <span className="text-xs text-subtle">
                        {topics.length} topic{topics.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="divide-y divide-border">
                      {topics.map((t) => {
                        const conf = CONFIDENCE_MAP[t.confidenceLevel || 'not-started'] || CONFIDENCE_MAP['not-started'];
                        const score = t.averageScore ? t.averageScore.toFixed(1) : '—';
                        return (
                          <div
                            key={t.topic}
                            className="flex items-center justify-between gap-3 py-3 hover:bg-surface-muted/40 px-2 -mx-2 rounded-lg transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-foreground truncate">{t.topic}</p>
                              <p className="text-xs text-subtle mt-0.5">
                                {t.totalSessionsCompleted} session{t.totalSessionsCompleted !== 1 ? 's' : ''}
                                {t.lastPracticed
                                  ? ` · ${new Date(t.lastPracticed).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                                  : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <Badge variant={conf.variant}>{conf.label}</Badge>
                              <span className="text-sm font-semibold text-foreground w-8 text-right tabular-nums">
                                {score}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </SlitRiseCard>
      </div>
    </PageWrapper>
  );
};

export default DashboardPage;
