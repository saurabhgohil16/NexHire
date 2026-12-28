import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Bookmark,
  Clock,
  ChevronRight,
  Sparkles,
  Award,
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

const LEVEL_META = {
  beginner: { label: 'Beginner', variant: 'success' },
  intermediate: { label: 'Intermediate', variant: 'warning' },
  advanced: { label: 'Advanced', variant: 'destructive' },
};

const KnowledgeHubPage = () => {
  const [dashboard, setDashboard] = useState(null);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (categoryFilter !== 'ALL') params.set('category', categoryFilter);
      if (levelFilter !== 'ALL') params.set('level', levelFilter);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const [dashRes, topicsRes] = await Promise.all([
        axiosInstance.get('/learn/dashboard'),
        axiosInstance.get(`/learn/topics?${params.toString()}`),
      ]);
      setDashboard(dashRes.data);
      setTopics(topicsRes.data.topics || []);
    } catch {
      setError('Could not load Technical Knowledge Hub.');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, levelFilter, statusFilter, searchQuery]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const toggleBookmark = async (e, slug) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await axiosInstance.patch(`/learn/topics/${slug}/bookmark`);
      setTopics((prev) =>
        prev.map((t) => (t.slug === slug ? { ...t, bookmarked: res.data.bookmarked } : t))
      );
      setDashboard((prev) =>
        prev
          ? {
              ...prev,
              bookmarkedCount: Math.max(
                0,
                prev.bookmarkedCount + (res.data.bookmarked ? 1 : -1)
              ),
            }
          : prev
      );
    } catch {
      // silent
    }
  };

  if (loading && !dashboard) {
    return (
      <PageWrapper>
        <LoadingState message="Loading Technical Knowledge Hub…" />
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

  const categories = dashboard?.categories || [];
  const recommended = dashboard?.recommendedTopics || [];
  const byCategory = dashboard?.byCategory || [];

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text="Technical Knowledge Hub"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description={`Structured revision guides, code examples, interview Q&As, and quick quizzes across ${dashboard?.totalTopics ?? 33} core engineering topics.`}
        />

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SlitRiseCard delay={0.03}>
            <StatCard icon={BookOpen} label="Total Topics" value={dashboard?.totalTopics ?? 0} sub={`${categories.length || 6} core tracks`} tone="primary" />
          </SlitRiseCard>
          <SlitRiseCard delay={0.06}>
            <StatCard icon={CheckCircle2} label="Completed" value={dashboard?.completedCount ?? 0} sub={`${dashboard?.completionPercent ?? 0}% complete`} tone="success" />
          </SlitRiseCard>
          <SlitRiseCard delay={0.09}>
            <StatCard icon={Bookmark} label="Bookmarked" value={dashboard?.bookmarkedCount ?? 0} sub="saved for revision" tone="info" />
          </SlitRiseCard>
          <SlitRiseCard delay={0.12}>
            <StatCard icon={Award} label="Mastery Tracks" value={categories.length} sub="CS, Web, AI, SD & Prep" tone="warning" />
          </SlitRiseCard>
        </div>

        {/* Category Progress + Personalized Recommendations */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SlitRiseCard className="lg:col-span-2">
            <Card className="p-6 space-y-4">
              <SectionHeader title="Track Progress" description="Click any category to filter guides below" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {byCategory.map((c) => (
                  <button
                    key={c.category}
                    type="button"
                    onClick={() => setCategoryFilter(categoryFilter === c.category ? 'ALL' : c.category)}
                    className={cn(
                      'text-left p-4 rounded-xl border transition-all',
                      categoryFilter === c.category
                        ? 'bg-primary-soft/70 border-primary'
                        : 'bg-surface-muted/50 border-border hover:border-border-strong'
                    )}
                  >
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-semibold text-foreground">{c.category}</span>
                      <span className="text-muted tabular-nums">{c.completed}/{c.total}</span>
                    </div>
                    <ProgressBar value={c.completed} max={c.total || 1} />
                  </button>
                ))}
              </div>
            </Card>
          </SlitRiseCard>

          <SlitRiseCard>
            <Card className="p-6 h-full space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-primary" />
                <SectionHeader title="Recommended Next" />
              </div>
              <div className="space-y-2.5">
                {recommended.map((item) => (
                  <Link
                    key={item.slug}
                    to={`/learn/${item.slug}`}
                    className="block p-3 rounded-xl bg-surface-muted/60 hover:bg-surface-muted border border-border transition-colors"
                  >
                    <p className="text-sm font-semibold text-foreground truncate">{item.title}</p>
                    <p className="text-[11px] text-subtle mt-0.5">{item.reason}</p>
                  </Link>
                ))}
              </div>
            </Card>
          </SlitRiseCard>
        </div>

        {/* Filters */}
        <Card className="p-4 flex flex-col md:flex-row gap-3">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search guides (e.g. React, SQL, Deadlocks, Transformers)…"
            className="flex-1"
          />
          <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="md:w-52" aria-label="Filter by category">
            <option value="ALL">All Categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} className="md:w-36" aria-label="Filter by level">
            <option value="ALL">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="md:w-36" aria-label="Filter by status">
            <option value="ALL">All Status</option>
            <option value="completed">Completed</option>
            <option value="bookmarked">Bookmarked</option>
            <option value="unstarted">Not Completed</option>
          </Select>
        </Card>

        {/* Topic Grid */}
        {topics.length === 0 ? (
          <Card className="p-8">
            <EmptyState
              icon={BookOpen}
              title="No matching topics"
              description="Try clearing your filters or searching a different keyword."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setCategoryFilter('ALL');
                    setLevelFilter('ALL');
                    setStatusFilter('ALL');
                    setSearchQuery('');
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {topics.map((t, idx) => {
              const lvl = LEVEL_META[t.level] || LEVEL_META.beginner;
              return (
                <SlitRiseCard key={t.slug} delay={Math.min(idx * 0.025, 0.25)}>
                  <Link to={`/learn/${t.slug}`} className="block h-full">
                    <Card className="p-5 h-full flex flex-col justify-between hover:shadow-card-hover hover:border-border-strong transition-all">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge variant="primary">{t.subject}</Badge>
                            <Badge variant={lvl.variant}>{lvl.label}</Badge>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => toggleBookmark(e, t.slug)}
                            aria-label={t.bookmarked ? 'Remove bookmark' : 'Bookmark topic'}
                            className={cn(
                              'p-1.5 rounded-lg transition-colors',
                              t.bookmarked
                                ? 'text-primary bg-primary-soft'
                                : 'text-subtle hover:text-foreground hover:bg-surface-muted'
                            )}
                          >
                            <Bookmark size={15} className={t.bookmarked ? 'fill-current' : ''} />
                          </button>
                        </div>

                        <div>
                          <h3 className="font-display font-bold text-base text-foreground leading-snug">
                            {t.title}
                          </h3>
                          <p className="text-xs text-muted mt-1.5 line-clamp-2 leading-relaxed">
                            {t.summary}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-border flex items-center justify-between text-xs text-subtle">
                        <span className="inline-flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} /> {t.readMinutes} min
                          </span>
                          {t.completed && (
                            <span className="inline-flex items-center gap-1 text-success font-medium">
                              <CheckCircle2 size={12} /> Done
                            </span>
                          )}
                          {t.bestQuizScore !== null && (
                            <span className="font-medium text-foreground tabular-nums">
                              Quiz: {t.bestQuizScore}%
                            </span>
                          )}
                        </span>
                        <ChevronRight size={14} className="text-subtle" />
                      </div>
                    </Card>
                  </Link>
                </SlitRiseCard>
              );
            })}
          </div>
        )}
      </div>
    </PageWrapper>
  );
};

export default KnowledgeHubPage;
