import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Target,
  Calendar,
  Layers,
  AlertTriangle,
  ChevronRight,
  BarChart2,
  Flame,
  Trophy,
  Code2,
  Brain,
  BookOpen,
  FileText,
  Building2,
  Briefcase,
  CheckCircle2,
  Info,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import axiosInstance from '@/api/axiosInstance';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/components/ui/ToastProvider';
import { useOptimisticMutation } from '@/hooks/useOptimisticMutation';
import PageWrapper from '@/components/layout/PageWrapper';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  ProgressBar,
  ProgressRing,
  SectionHeader,
  StatCard,
  Tabs,
} from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import {
  RecommendationsPanel,
  WeeklyPlanPanel,
} from '@/components/analytics/AnalyticsPanels';
import { cn } from '@/lib/utils';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend
);

const SUBJECTS = ['DSA', 'OS', 'DBMS', 'CN', 'OOP', 'HR'];

const ANALYTICS_TABS = [
  { value: 'overview', label: 'Overview & Readiness' },
  { value: 'modules', label: 'Module Analytics' },
  { value: 'recommendations', label: 'AI Recommendations' },
  { value: 'planner', label: 'Weekly Planner' },
];

const ScoreBadge = ({ score }) => {
  if (!score) return <span className="text-xs text-subtle">No sessions</span>;
  const variant =
    score >= 8 ? 'success' : score >= 6 ? 'primary' : score >= 4 ? 'warning' : 'destructive';
  return <Badge variant={variant}>{score.toFixed(1)}/10</Badge>;
};

const TrendArrow = ({ scoreHistory = [] }) => {
  if (scoreHistory.length < 2) return <Minus size={14} className="text-subtle" />;
  const diff =
    (scoreHistory[scoreHistory.length - 1]?.score || 0) -
    (scoreHistory[scoreHistory.length - 2]?.score || 0);
  if (diff > 0.5) return <TrendingUp size={14} className="text-success" />;
  if (diff < -0.5) return <TrendingDown size={14} className="text-destructive" />;
  return <Minus size={14} className="text-subtle" />;
};

const CONFIDENCE_VARIANTS = {
  'not-started': { label: 'Not Started', variant: 'neutral' },
  beginner: { label: 'Beginner', variant: 'warning' },
  intermediate: { label: 'Intermediate', variant: 'info' },
  strong: { label: 'Strong', variant: 'success' },
};

const SubjectCard = ({ subject, topics, onPractice }) => {
  const [expanded, setExpanded] = useState(false);
  const practiced = topics.filter((t) => t.totalSessionsCompleted > 0);
  const avgScore = practiced.length
    ? practiced.reduce((s, t) => s + t.averageScore, 0) / practiced.length
    : 0;

  return (
    <SlitRiseCard>
      <Card className="overflow-hidden">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="w-full flex items-center justify-between px-5 py-4 bg-surface hover:bg-surface-muted/60 transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-sm text-foreground">{subject}</span>
            <Badge variant="neutral">
              {practiced.length}/{topics.length} practiced
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            {avgScore > 0 && <ScoreBadge score={avgScore} />}
            <ChevronRight
              size={15}
              className={cn('text-subtle transition-transform', expanded && 'rotate-90')}
            />
          </div>
        </button>

        {expanded && (
          <div className="border-t border-border px-5 divide-y divide-border">
            {topics.length === 0 ? (
              <p className="text-xs text-subtle py-5 text-center">
                No topics practiced in {subject} yet.
              </p>
            ) : (
              topics.map((topic) => {
                const conf =
                  CONFIDENCE_VARIANTS[topic.confidenceLevel] ||
                  CONFIDENCE_VARIANTS['not-started'];
                const lastDate = topic.lastPracticed
                  ? new Date(topic.lastPracticed).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })
                  : null;
                return (
                  <div
                    key={topic.topic}
                    className="flex items-center justify-between gap-3 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground truncate">
                          {topic.topic}
                        </span>
                        <TrendArrow scoreHistory={topic.scoreHistory} />
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge variant={conf.variant}>{conf.label}</Badge>
                        {lastDate && (
                          <span className="text-xs text-subtle inline-flex items-center gap-1">
                            <Calendar size={11} />
                            {lastDate}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <ScoreBadge score={topic.averageScore} />
                      <Button variant="ghost" size="sm" onClick={() => onPractice(topic)}>
                        Practice
                        <ChevronRight size={13} />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </Card>
    </SlitRiseCard>
  );
};

const ProgressPage = () => {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const { showToast } = useToast();
  const optimistic = useOptimisticMutation();

  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  const [recData, setRecData] = useState(null);
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState(null);

  const [weeklyPlan, setWeeklyPlan] = useState(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [planGenerating, setPlanGenerating] = useState(false);
  const updatingIndex = null;

  const fetchOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axiosInstance.get('/analytics/overview');
      setAnalytics(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load analytics overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRecommendations = useCallback(async () => {
    try {
      setRecLoading(true);
      setRecError(null);
      const res = await axiosInstance.get('/analytics/recommendations');
      setRecData(res.data);
    } catch (err) {
      setRecError(err.response?.data?.message || 'Failed to fetch recommendations.');
    } finally {
      setRecLoading(false);
    }
  }, []);

  const fetchWeeklyPlan = useCallback(async () => {
    try {
      setPlanLoading(true);
      const res = await axiosInstance.get('/analytics/weekly-plan');
      setWeeklyPlan(res.data.plan || null);
    } catch {
      // Leave null silently; user can generate a plan
    } finally {
      setPlanLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (tab === 'recommendations' && !recData && !recLoading) {
      fetchRecommendations();
    }
    if (tab === 'planner' && !weeklyPlan && !planLoading) {
      fetchWeeklyPlan();
    }
  }, [tab, recData, recLoading, fetchRecommendations, weeklyPlan, planLoading, fetchWeeklyPlan]);

  const handleGeneratePlan = async () => {
    try {
      setPlanGenerating(true);
      const res = await axiosInstance.post('/analytics/weekly-plan/generate');
      setWeeklyPlan(res.data.plan);
      showToast('Weekly preparation plan generated.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to generate weekly plan.', 'error');
    } finally {
      setPlanGenerating(false);
    }
  };

  const handleToggleTask = (taskIndex, completed) => {
    if (!weeklyPlan?.tasks?.[taskIndex]) return;

    optimistic.execute({
      key: `weekly-task:${weeklyPlan.weekStart}:${taskIndex}`,
      applyOptimistic: () => {
        const prevPlan = weeklyPlan;
        const nextTasks = weeklyPlan.tasks.map((t, i) =>
          i === taskIndex ? { ...t, completed } : t
        );
        setWeeklyPlan({ ...weeklyPlan, tasks: nextTasks });
        return prevPlan;
      },
      request: () =>
        axiosInstance.patch(`/analytics/weekly-plan/tasks/${taskIndex}`, {
          completed,
          weekStart: weeklyPlan?.weekStart,
        }),
      onConfirm: (res) => {
        if (res.data?.plan) {
          setWeeklyPlan(res.data.plan);
        }
        // Refresh server-derived overview analytics silently after confirmation
        axiosInstance
          .get('/analytics/overview')
          .then((overviewRes) => setAnalytics(overviewRes.data))
          .catch(() => {});
      },
      onRollback: (prevPlan) => {
        setWeeklyPlan(prevPlan);
      },
      onError: (info, retryFn) => {
        showToast(
          info.message,
          'error',
          5000,
          info.retryable ? { label: 'Retry', onClick: retryFn } : null
        );
      },
    });
  };

  const handlePractice = (topic) => {
    navigate('/interview', { state: { topic: topic.topic, subject: topic.subject } });
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Aggregating your NexHire analytics…" />
      </PageWrapper>
    );
  }

  if (error || !analytics) {
    return (
      <PageWrapper>
        <ErrorState message={error || 'Unable to load analytics.'} onRetry={fetchOverview} />
      </PageWrapper>
    );
  }

  const { readiness, activity, modules, strengths = [], weaknesses = [], topicsProgress = [] } = analytics;
  const practicedTopics = topicsProgress.filter((t) => t.totalSessionsCompleted > 0);
  const topicsBySubject = SUBJECTS.reduce((acc, subj) => {
    acc[subj] = topicsProgress.filter((t) => t.subject === subj);
    return acc;
  }, {});

  const gridColor = isDark ? 'rgba(51, 65, 85, 0.35)' : 'rgba(226, 232, 240, 0.9)';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const baseTooltip = {
    backgroundColor: isDark ? '#161A23' : '#0F172A',
    titleColor: '#F8FAFC',
    bodyColor: '#CBD5E1',
    padding: 10,
    cornerRadius: 10,
  };

  const dailyChartData = {
    labels: (activity?.daily || []).map((d) => d.label),
    datasets: [
      {
        label: 'Actions',
        data: (activity?.daily || []).map((d) => d.total),
        backgroundColor: isDark ? 'rgba(74, 222, 128, 0.88)' : 'rgba(21, 128, 61, 0.88)',
        borderRadius: 6,
        borderSkipped: false,
      },
    ],
  };

  const dailyChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: baseTooltip },
    scales: {
      x: { grid: { display: false }, ticks: { color: tickColor, font: { size: 10 } } },
      y: {
        beginAtZero: true,
        ticks: { color: tickColor, font: { size: 11 }, stepSize: 1 },
        grid: { color: gridColor },
      },
    },
  };

  const interviewTrendData = {
    labels: (modules.interviews.trend || []).map((p) => p.label),
    datasets: [
      {
        label: 'Interview Score (/10)',
        data: (modules.interviews.trend || []).map((p) => p.score),
        borderColor: isDark ? '#4ADE80' : '#15803D',
        backgroundColor: isDark ? 'rgba(74, 222, 128, 0.16)' : 'rgba(21, 128, 61, 0.12)',
        tension: 0.3,
        pointRadius: 4,
      },
    ],
  };

  const interviewTrendOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: baseTooltip },
    scales: {
      x: { grid: { display: false }, ticks: { color: tickColor, font: { size: 11 } } },
      y: { min: 0, max: 10, ticks: { color: tickColor, stepSize: 2 }, grid: { color: gridColor } },
    },
  };

  const topicBarData = {
    labels: practicedTopics.map((t) =>
      t.topic.length > 16 ? `${t.topic.slice(0, 14)}…` : t.topic
    ),
    datasets: [
      {
        label: 'Avg Score',
        data: practicedTopics.map((t) => Number(t.averageScore.toFixed(1))),
        backgroundColor: practicedTopics.map((t) => {
          const s = t.averageScore;
          if (s >= 8) return isDark ? 'rgba(74, 222, 128, 0.9)' : 'rgba(21, 128, 61, 0.88)';
          if (s >= 6) return isDark ? 'rgba(134, 239, 172, 0.85)' : 'rgba(34, 197, 94, 0.82)';
          if (s >= 4) return isDark ? 'rgba(250, 204, 21, 0.88)' : 'rgba(161, 98, 7, 0.85)';
          return isDark ? 'rgba(248, 113, 113, 0.88)' : 'rgba(185, 28, 28, 0.85)';
        }),
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text="Student Progress Analytics"
              trigger="mount"
              staggerDuration={0.016}
            />
          }
          description="Unified preparation readiness, real cross-module metrics, AI recommendations, and your weekly plan."
          action={
            <Tabs items={ANALYTICS_TABS} value={tab} onChange={setTab} className="overflow-x-auto max-w-full" />
          }
        />

        {tab === 'overview' && (
          <div className="space-y-6">
            {/* Readiness Hero Card */}
            <SlitRiseCard>
              <Card className="p-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-4 flex flex-col sm:flex-row items-center gap-5">
                    <ProgressRing
                      score={readiness.overallScore}
                      max={100}
                      size={112}
                      strokeWidth={9}
                      label={`${Math.round(readiness.overallScore)}`}
                    />
                    <div className="text-center sm:text-left space-y-1.5">
                      <Badge variant={readiness.insufficientData ? 'neutral' : 'primary'}>
                        {readiness.activeModules}/{readiness.totalModules} modules active
                      </Badge>
                      <h2 className="font-display text-xl font-bold text-foreground">
                        Preparation Readiness
                      </h2>
                      <p className="text-xs text-muted leading-relaxed">
                        {readiness.insufficientData
                          ? 'No recorded activity yet. Complete an interview, coding problem, or aptitude test to start tracking.'
                          : `Weighted total: ${readiness.overallScore}/100 (active modules avg: ${readiness.activeOnlyScore}/100).`}
                      </p>
                    </div>
                  </div>

                  <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
                    {(readiness.categories || []).map((cat) => (
                      <div key={cat.key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="font-medium text-foreground">
                            {cat.label} <span className="text-subtle">({cat.weight}%)</span>
                          </span>
                          <span className="font-semibold tabular-nums text-foreground">
                            {cat.hasData ? `${cat.contribution}/${cat.weight}` : '—'}
                          </span>
                        </div>
                        <ProgressBar value={cat.score ?? 0} max={100} />
                        <p className="text-[11px] text-subtle truncate">{cat.basis}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-border flex items-start gap-2 text-xs text-subtle">
                  <Info size={14} className="shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-muted">Methodology:</strong> {readiness.methodology}{' '}
                    {readiness.disclaimer}
                  </span>
                </div>
              </Card>
            </SlitRiseCard>

            {/* Cross-Module KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <SlitRiseCard delay={0.02}>
                <StatCard
                  icon={Flame}
                  label="Current Streak"
                  value={`${activity.streak}d`}
                  sub={`${activity.totalActionsLast30Days} actions in 30d`}
                  tone="warning"
                />
              </SlitRiseCard>
              <SlitRiseCard delay={0.04}>
                <StatCard
                  icon={Trophy}
                  label="Interviews"
                  value={modules.interviews.completed}
                  sub={
                    modules.interviews.completed > 0
                      ? `Avg ${modules.interviews.averageScore}/10`
                      : 'None completed'
                  }
                  tone="primary"
                />
              </SlitRiseCard>
              <SlitRiseCard delay={0.06}>
                <StatCard
                  icon={Code2}
                  label="Coding Solved"
                  value={`${modules.coding.solved}/${modules.coding.totalProblems}`}
                  sub={`${modules.coding.accuracyPercent}% accuracy`}
                  tone="success"
                />
              </SlitRiseCard>
              <SlitRiseCard delay={0.08}>
                <StatCard
                  icon={Briefcase}
                  label="Applications"
                  value={modules.placementTracker.totalApplications}
                  sub={`${modules.placementTracker.activeApplications} active`}
                  tone="info"
                />
              </SlitRiseCard>
            </div>

            {/* 14-Day Activity Chart */}
            <SlitRiseCard>
              <Card className="p-6">
                <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
                  <div className="flex items-center gap-2">
                    <BarChart2 size={16} className="text-primary" />
                    <SectionHeader
                      title="14-Day Activity Trend"
                      description="Combined sessions, submissions, aptitude tests, learning, resumes, and applications"
                    />
                  </div>
                  <Badge variant="neutral">{activity.activeDaysCount} total active days</Badge>
                </div>
                {activity.daily.some((d) => d.total > 0) ? (
                  <div className="h-56">
                    <Bar data={dailyChartData} options={dailyChartOptions} />
                  </div>
                ) : (
                  <EmptyState
                    icon={Target}
                    title="No activity in the last 14 days"
                    description="Start practicing in any module to see your daily consistency chart."
                    action={
                      <Button size="sm" onClick={() => navigate('/topics')}>
                        Start a Session
                      </Button>
                    }
                  />
                )}
              </Card>
            </SlitRiseCard>

            {/* Strengths & Weaknesses */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SlitRiseCard>
                <Card className="p-5 h-full space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-success" />
                    <h3 className="font-display font-semibold text-sm text-foreground">Strengths</h3>
                  </div>
                  {strengths.length === 0 ? (
                    <p className="text-xs text-muted">
                      Complete interviews (7.5+/10) or aptitude sets (75%+) to surface your verified strengths.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {strengths.map((s, i) => (
                        <div
                          key={`${s.topic}-${i}`}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-success-soft/40 border border-success/20"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{s.topic}</p>
                            <p className="text-[11px] text-muted">{s.source} • {s.detail}</p>
                          </div>
                          <Badge variant="success">{s.metric}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </SlitRiseCard>

              <SlitRiseCard>
                <Card className="p-5 h-full space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={16} className="text-warning" />
                    <h3 className="font-display font-semibold text-sm text-foreground">Focus Areas</h3>
                  </div>
                  {weaknesses.length === 0 ? (
                    <p className="text-xs text-muted">
                      No weak topics flagged yet from your recorded sessions, aptitude tests, or resume reports.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {weaknesses.map((w, i) => (
                        <button
                          key={`${w.topic}-${i}`}
                          type="button"
                          onClick={() => navigate(w.targetRoute || '/progress')}
                          className="w-full text-left flex items-center justify-between gap-2 p-2.5 rounded-xl bg-warning-soft/40 border border-warning/25 hover:border-warning transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{w.topic}</p>
                            <p className="text-[11px] text-muted">{w.source} • {w.detail}</p>
                          </div>
                          <Badge variant="warning">{w.metric}</Badge>
                        </button>
                      ))}
                    </div>
                  )}
                </Card>
              </SlitRiseCard>
            </div>
          </div>
        )}

        {tab === 'modules' && (
          <div className="space-y-6">
            {/* Compact Module Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card className="p-5 space-y-2">
                <div className="flex items-center gap-2 text-primary">
                  <Brain size={16} />
                  <span className="font-display font-semibold text-sm text-foreground">Aptitude</span>
                </div>
                <p className="text-2xl font-display font-bold tabular-nums text-foreground">
                  {modules.aptitude.averageAccuracy}%
                </p>
                <p className="text-xs text-muted">
                  {modules.aptitude.completedAttempts} completed test(s)
                </p>
                {modules.aptitude.categories.map((c) => (
                  <div key={c.category} className="space-y-1 pt-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted truncate">{c.category}</span>
                      <span className="font-medium text-foreground">{c.accuracy}%</span>
                    </div>
                    <ProgressBar value={c.accuracy} max={100} />
                  </div>
                ))}
              </Card>

              <Card className="p-5 space-y-2">
                <div className="flex items-center gap-2 text-success">
                  <Code2 size={16} />
                  <span className="font-display font-semibold text-sm text-foreground">Coding Arena</span>
                </div>
                <p className="text-2xl font-display font-bold tabular-nums text-foreground">
                  {modules.coding.solved}/{modules.coding.totalProblems}
                </p>
                <p className="text-xs text-muted">
                  {modules.coding.totalSubmissions} submissions • {modules.coding.accuracyPercent}% accepted
                </p>
                <div className="flex gap-2 flex-wrap pt-2">
                  <Badge variant="success">Easy: {modules.coding.byDifficulty.easy}</Badge>
                  <Badge variant="warning">Med: {modules.coding.byDifficulty.medium}</Badge>
                  <Badge variant="destructive">Hard: {modules.coding.byDifficulty.hard}</Badge>
                </div>
              </Card>

              <Card className="p-5 space-y-2">
                <div className="flex items-center gap-2 text-info">
                  <BookOpen size={16} />
                  <span className="font-display font-semibold text-sm text-foreground">Knowledge Hub</span>
                </div>
                <p className="text-2xl font-display font-bold tabular-nums text-foreground">
                  {modules.knowledgeHub.completionPercent}%
                </p>
                <p className="text-xs text-muted">
                  {modules.knowledgeHub.completed}/{modules.knowledgeHub.totalTopics} completed •{' '}
                  {modules.knowledgeHub.bookmarked} bookmarked
                </p>
                <ProgressBar value={modules.knowledgeHub.completionPercent} max={100} />
              </Card>

              <Card className="p-5 space-y-2">
                <div className="flex items-center gap-2 text-primary">
                  <FileText size={16} />
                  <span className="font-display font-semibold text-sm text-foreground">Resume Analyzer</span>
                </div>
                <p className="text-2xl font-display font-bold tabular-nums text-foreground">
                  {modules.resume.totalAnalyses > 0 ? `${modules.resume.latestScore}/100` : '—'}
                </p>
                <p className="text-xs text-muted">
                  {modules.resume.totalAnalyses > 0
                    ? `ATS ${modules.resume.latestAts}/100 • ${modules.resume.totalAnalyses} report(s)`
                    : 'No resume analyzed yet'}
                </p>
              </Card>

              <Card className="p-5 space-y-2">
                <div className="flex items-center gap-2 text-warning">
                  <Building2 size={16} />
                  <span className="font-display font-semibold text-sm text-foreground">Company Prep</span>
                </div>
                <p className="text-2xl font-display font-bold tabular-nums text-foreground">
                  {modules.companyPrep.savedCompanies}
                </p>
                <p className="text-xs text-muted">
                  saved companies • {modules.companyPrep.practicedQuestions} Qs practiced
                </p>
              </Card>

              <Card className="p-5 space-y-2">
                <div className="flex items-center gap-2 text-info">
                  <Briefcase size={16} />
                  <span className="font-display font-semibold text-sm text-foreground">Placement Tracker</span>
                </div>
                <p className="text-2xl font-display font-bold tabular-nums text-foreground">
                  {modules.placementTracker.offersReceived + modules.placementTracker.selectedCount}
                </p>
                <p className="text-xs text-muted">
                  offers/selected • {modules.placementTracker.activeApplications} active •{' '}
                  {modules.placementTracker.pendingReminders} reminders
                </p>
              </Card>
            </div>

            {/* Interview Score Trend */}
            {modules.interviews.trend.length > 0 && (
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp size={16} className="text-primary" />
                  <SectionHeader title="Interview Score Trend" />
                </div>
                <div className="h-56">
                  <Line data={interviewTrendData} options={interviewTrendOptions} />
                </div>
              </Card>
            )}

            {/* Average Score by Interview Topic */}
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Layers size={16} className="text-primary" />
                <SectionHeader title="Average Score by Interview Topic" />
              </div>
              {practicedTopics.length > 0 ? (
                <div className="h-64">
                  <Bar
                    data={topicBarData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false }, tooltip: baseTooltip },
                      scales: {
                        x: { grid: { display: false }, ticks: { color: tickColor, font: { size: 11 } } },
                        y: { min: 0, max: 10, ticks: { color: tickColor, stepSize: 2 }, grid: { color: gridColor } },
                      },
                    }}
                  />
                </div>
              ) : (
                <EmptyState
                  icon={Target}
                  title="No completed interviews yet"
                  description="Complete an interview to populate your topic score chart."
                  action={
                    <Button size="sm" onClick={() => navigate('/topics')}>
                      Start First Interview
                    </Button>
                  }
                />
              )}
            </Card>

            {/* Per-Subject Breakdown */}
            <div className="space-y-3">
              <SectionHeader title="Interview Breakdown by Subject" />
              {SUBJECTS.map((subject) => (
                <SubjectCard
                  key={subject}
                  subject={subject}
                  topics={topicsBySubject[subject]}
                  onPractice={handlePractice}
                />
              ))}
            </div>
          </div>
        )}

        {tab === 'recommendations' && (
          <RecommendationsPanel
            data={recData}
            loading={recLoading}
            error={recError}
            onRefresh={fetchRecommendations}
          />
        )}

        {tab === 'planner' && (
          <WeeklyPlanPanel
            plan={weeklyPlan}
            loading={planLoading}
            generating={planGenerating}
            updatingIndex={updatingIndex}
            onGenerate={handleGeneratePlan}
            onToggleTask={handleToggleTask}
          />
        )}
      </div>
    </PageWrapper>
  );
};

export default ProgressPage;
