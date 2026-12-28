import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Code2,
  CheckCircle2,
  Clock,
  Target,
  History,
  ChevronRight,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  ProgressBar,
  SearchBar,
  SectionHeader,
  Select,
  StatCard,
} from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import { cn } from '@/lib/utils';

const DIFF_META = {
  easy: { label: 'Easy', variant: 'success' },
  medium: { label: 'Medium', variant: 'warning' },
  hard: { label: 'Hard', variant: 'destructive' },
};

const STATUS_META = {
  solved: { label: 'Solved', variant: 'success' },
  attempted: { label: 'Attempted', variant: 'warning' },
  unsolved: { label: 'Unsolved', variant: 'neutral' },
};

const CodingArenaPage = () => {
  const [dashboard, setDashboard] = useState(null);
  const [problems, setProblems] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [topicFilter, setTopicFilter] = useState('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const PAGE_SIZE = 25;

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (topicFilter !== 'ALL') params.set('topic', topicFilter);
      if (difficultyFilter !== 'ALL') params.set('difficulty', difficultyFilter);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      params.set('page', String(page));
      params.set('limit', String(PAGE_SIZE));

      const [dashRes, probRes] = await Promise.all([
        axiosInstance.get('/coding/dashboard'),
        axiosInstance.get(`/coding/problems?${params.toString()}`),
      ]);

      setDashboard(dashRes.data);
      setProblems(probRes.data.problems || []);
      setTopics(probRes.data.topics || []);
      setTotalFiltered(Number(probRes.data.total || 0));
    } catch {
      setError('Could not load Coding Arena data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [topicFilter, difficultyFilter, statusFilter, searchQuery, page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading && !dashboard) {
    return (
      <PageWrapper>
        <LoadingState message="Loading Coding Arena…" />
      </PageWrapper>
    );
  }

  if (error && !dashboard) {
    return (
      <PageWrapper>
        <ErrorState message={error} onRetry={fetchData} />
      </PageWrapper>
    );
  }

  const byDiff = dashboard?.byDifficulty || {
    easy: { total: 0, solved: 0 },
    medium: { total: 0, solved: 0 },
    hard: { total: 0, solved: 0 },
  };
  const recommendedTopics = dashboard?.recommendedTopics || [];
  const providerConfigured = Boolean(dashboard?.providerConfigured);

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text="Coding Arena"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description="Practice original placement-focused DSA problems with isolated sandboxed execution."
          action={
            <Link to="/coding/submissions">
              <Button variant="secondary" size="sm">
                <History size={14} />
                Submission History
              </Button>
            </Link>
          }
        />

        {!providerConfigured && (
          <SlitRiseCard trigger="mount">
            <Card className="p-4 bg-warning-soft/60 border-warning/30 flex items-start gap-3">
              <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-foreground">
                  Sandboxed execution provider not configured
                </p>
                <p className="text-xs text-muted mt-0.5">
                  You can browse problems, write code, and save drafts locally. To enable live Run &amp; Submit, configure <code className="font-mono text-foreground">ONLINECOMPILER_API_KEY</code> in <code className="font-mono text-foreground">backend/.env</code>.
                </p>
              </div>
            </Card>
          </SlitRiseCard>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SlitRiseCard delay={0.03}>
            <StatCard
              icon={Code2}
              label="Total Problems"
              value={dashboard?.totalProblems ?? 0}
              sub="curated original set"
              tone="primary"
            />
          </SlitRiseCard>
          <SlitRiseCard delay={0.06}>
            <StatCard
              icon={CheckCircle2}
              label="Solved"
              value={dashboard?.solvedCount ?? 0}
              sub={`${dashboard?.completionPercent ?? 0}% overall completion`}
              tone="success"
            />
          </SlitRiseCard>
          <SlitRiseCard delay={0.09}>
            <StatCard
              icon={Clock}
              label="Attempted"
              value={dashboard?.attemptedCount ?? 0}
              sub="problems tried so far"
              tone="warning"
            />
          </SlitRiseCard>
          <SlitRiseCard delay={0.12}>
            <StatCard
              icon={Target}
              label="Next Focus"
              value={recommendedTopics[0] || 'All Clear'}
              sub="recommended topic"
              tone="info"
            />
          </SlitRiseCard>
        </div>

        {/* Difficulty Progress + Recommended Topics */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SlitRiseCard className="lg:col-span-2">
            <Card className="p-6 space-y-4">
              <SectionHeader
                title="Difficulty Progress"
                description="Real progress across Easy, Medium, and Hard problems"
              />
              <div className="space-y-4 pt-1">
                {(['easy', 'medium', 'hard']).map((diff) => {
                  const row = byDiff[diff] || { total: 0, solved: 0 };
                  const barColor =
                    diff === 'easy'
                      ? 'bg-success'
                      : diff === 'medium'
                      ? 'bg-warning'
                      : 'bg-destructive';
                  return (
                    <div key={diff}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold capitalize text-foreground">{diff}</span>
                        <span className="text-muted tabular-nums">
                          {row.solved} / {row.total} solved
                        </span>
                      </div>
                      <ProgressBar value={row.solved} max={row.total || 1} barClassName={barColor} />
                    </div>
                  );
                })}
              </div>
            </Card>
          </SlitRiseCard>

          <SlitRiseCard>
            <Card className="p-6 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles size={15} className="text-primary" />
                  <SectionHeader title="Recommended Topics" />
                </div>
                <p className="text-xs text-muted mb-4">
                  Click any topic below to filter the problem library.
                </p>
                <div className="flex flex-wrap gap-2">
                  {recommendedTopics.length > 0 ? (
                    recommendedTopics.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => setTopicFilter(topic)}
                        className="px-3 py-1.5 rounded-full bg-primary-soft text-primary border border-primary/20 text-xs font-medium hover:opacity-85 transition-opacity"
                      >
                        {topic}
                      </button>
                    ))
                  ) : (
                    <span className="text-xs text-subtle">All current topics solved!</span>
                  )}
                </div>
              </div>
            </Card>
          </SlitRiseCard>
        </div>

        {/* Filters */}
        <Card className="p-4 flex flex-col md:flex-row gap-3">
          <SearchBar
            value={searchQuery}
            onChange={(val) => {
              setSearchQuery(val);
              setPage(1);
            }}
            placeholder="Search problems or topics…"
            className="flex-1"
          />
          <Select
            value={topicFilter}
            onChange={(e) => {
              setTopicFilter(e.target.value);
              setPage(1);
            }}
            className="md:w-56"
            aria-label="Filter by topic"
          >
            <option value="ALL">All Topics ({dashboard?.totalProblems ?? 0})</option>
            {topics.map((t) => {
              const found = (dashboard?.byTopic || []).find((row) => row.topic === t);
              return (
                <option key={t} value={t}>
                  {t}{found ? ` (${found.total})` : ''}
                </option>
              );
            })}
          </Select>
          <Select
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value);
              setPage(1);
            }}
            className="md:w-36"
            aria-label="Filter by difficulty"
          >
            <option value="ALL">All Levels</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="md:w-36"
            aria-label="Filter by status"
          >
            <option value="ALL">All Status</option>
            <option value="solved">Solved</option>
            <option value="attempted">Attempted</option>
            <option value="unsolved">Unsolved</option>
          </Select>
        </Card>

        {/* Problem List */}
        <Card className="overflow-hidden">
          {problems.length === 0 ? (
            <EmptyState
              icon={Code2}
              title="No matching problems"
              description="Try clearing your search or adjusting the selected filters."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setTopicFilter('ALL');
                    setDifficultyFilter('ALL');
                    setStatusFilter('ALL');
                    setSearchQuery('');
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <>
              {/* Mobile stacked cards — zero clipping at 320px+ */}
              <div className="divide-y divide-border md:hidden">
                {problems.map((p) => {
                  const diff = DIFF_META[p.difficulty] || DIFF_META.easy;
                  const st = STATUS_META[p.userStatus] || STATUS_META.unsolved;
                  return (
                    <div key={p.slug} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          to={`/coding/${p.slug}`}
                          className="font-semibold text-sm text-foreground hover:text-primary transition-colors min-w-0 leading-snug"
                        >
                          {p.title}
                        </Link>
                        <Link to={`/coding/${p.slug}`} className="shrink-0">
                          <Button
                            variant={p.userStatus === 'solved' ? 'secondary' : 'primary'}
                            size="sm"
                            className={cn(p.userStatus === 'solved' && 'text-muted')}
                          >
                            {p.userStatus === 'solved' ? 'Review' : 'Solve'}
                            <ChevronRight size={13} />
                          </Button>
                        </Link>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={diff.variant}>{diff.label}</Badge>
                        <Badge variant={st.variant}>{st.label}</Badge>
                        {(p.topics || []).slice(0, 2).map((t) => (
                          <span
                            key={t}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-surface-muted text-muted border border-border"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Tablet & desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted/50 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                      <th className="py-3 px-5">Problem</th>
                      <th className="py-3 px-4">Topics</th>
                      <th className="py-3 px-4">Difficulty</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-sm">
                    {problems.map((p) => {
                      const diff = DIFF_META[p.difficulty] || DIFF_META.easy;
                      const st = STATUS_META[p.userStatus] || STATUS_META.unsolved;
                      return (
                        <tr
                          key={p.slug}
                          className="hover:bg-surface-muted/40 transition-colors"
                        >
                          <td className="py-3.5 px-5">
                            <Link
                              to={`/coding/${p.slug}`}
                              className="font-semibold text-foreground hover:text-primary transition-colors"
                            >
                              {p.title}
                            </Link>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1.5">
                              {(p.topics || []).slice(0, 3).map((t) => (
                                <span
                                  key={t}
                                  className="text-[11px] px-2 py-0.5 rounded-md bg-surface-muted text-muted border border-border"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <Badge variant={diff.variant}>{diff.label}</Badge>
                          </td>
                          <td className="py-3.5 px-4">
                            <Badge variant={st.variant}>{st.label}</Badge>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <Link to={`/coding/${p.slug}`}>
                              <Button
                                variant={p.userStatus === 'solved' ? 'secondary' : 'primary'}
                                size="sm"
                                className={cn(p.userStatus === 'solved' && 'text-muted')}
                              >
                                {p.userStatus === 'solved' ? 'Review' : 'Solve'}
                                <ChevronRight size={13} />
                              </Button>
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {totalFiltered > PAGE_SIZE && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-border text-xs text-muted">
              <span className="tabular-nums">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalFiltered)} of {totalFiltered}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page * PAGE_SIZE >= totalFiltered}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </PageWrapper>
  );
};

export default CodingArenaPage;

