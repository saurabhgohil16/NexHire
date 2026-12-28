import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Bookmark,
  CheckCircle2,
  HelpCircle,
  ChevronRight,
  Shield,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import { useAuth } from '@/context/AuthContext';
import PageWrapper from '@/components/layout/PageWrapper';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  ProgressBar,
  SearchBar,
  Select,
  StatCard,
} from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import { useOptimisticMutation } from '@/hooks/useOptimisticMutation';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import { cn } from '@/lib/utils';

const DIFF_META = {
  easy: { label: 'Easy', variant: 'success' },
  medium: { label: 'Medium', variant: 'warning' },
  hard: { label: 'Hard', variant: 'destructive' },
};

const CompanyHubPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const optimistic = useOptimisticMutation();
  const [dashboard, setDashboard] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);
  const [category, setCategory] = useState('ALL');
  const [difficulty, setDifficulty] = useState('ALL');
  const [savedOnly, setSavedOnly] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (category !== 'ALL') params.set('category', category);
      if (difficulty !== 'ALL') params.set('difficulty', difficulty);
      if (savedOnly) params.set('saved', 'true');

      const [dashRes, compRes] = await Promise.all([
        axiosInstance.get('/companies/dashboard'),
        axiosInstance.get(`/companies?${params.toString()}`),
      ]);
      setDashboard(dashRes.data);
      setCompanies(compRes.data.companies || []);
    } catch {
      setError('Could not load Company Preparation Hub.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, difficulty, savedOnly]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const toggleSave = (e, slug) => {
    e.preventDefault();
    e.stopPropagation();

    const target = companies.find((c) => c.slug === slug);
    if (!target) return;
    const nextSaved = !target.saved;
    const delta = nextSaved ? 1 : -1;

    optimistic.execute({
      key: `company-save:${slug}`,
      applyOptimistic: () => {
        const snapshot = {
          saved: Boolean(target.saved),
          delta,
        };
        setCompanies((prev) =>
          prev.map((c) => (c.slug === slug ? { ...c, saved: nextSaved } : c))
        );
        setDashboard((prev) =>
          prev
            ? {
                ...prev,
                savedCompanies: Math.max(0, prev.savedCompanies + delta),
              }
            : prev
        );
        return snapshot;
      },
      request: () => axiosInstance.patch(`/companies/${slug}/save`),
      onConfirm: (res, snapshot) => {
        const confirmed = Boolean(res.data?.saved);
        if (confirmed !== nextSaved) {
          setCompanies((prev) =>
            prev.map((c) => (c.slug === slug ? { ...c, saved: confirmed } : c))
          );
          setDashboard((prev) =>
            prev
              ? {
                  ...prev,
                  savedCompanies: Math.max(0, prev.savedCompanies - snapshot.delta),
                }
              : prev
          );
        }
        showToast(confirmed ? 'Company saved.' : 'Removed from saved.', 'info');
      },
      onRollback: (snapshot) => {
        setCompanies((prev) =>
          prev.map((c) => (c.slug === slug ? { ...c, saved: snapshot.saved } : c))
        );
        setDashboard((prev) =>
          prev
            ? {
                ...prev,
                savedCompanies: Math.max(0, prev.savedCompanies - snapshot.delta),
              }
            : prev
        );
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

  if (loading && !dashboard) {
    return (
      <PageWrapper>
        <LoadingState message="Loading Company Preparation Hub…" />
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

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text="Company Preparation Hub"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description="Explore placement-focused company tracks, roadmaps, and practice questions. Always verify official hiring criteria."
          action={
            user?.role === 'admin' ? (
              <Link to="/companies/admin">
                <Button variant="secondary" size="sm">
                  <Shield size={14} />
                  Manage Companies
                </Button>
              </Link>
            ) : null
          }
        />

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SlitRiseCard delay={0.03}>
            <StatCard icon={Building2} label="Companies" value={dashboard?.totalCompanies ?? 0} sub="curated tracks" tone="primary" />
          </SlitRiseCard>
          <SlitRiseCard delay={0.06}>
            <StatCard icon={Bookmark} label="Saved" value={dashboard?.savedCompanies ?? 0} sub="bookmarked targets" tone="info" />
          </SlitRiseCard>
          <SlitRiseCard delay={0.09}>
            <StatCard icon={HelpCircle} label="Practiced" value={dashboard?.practicedQuestions ?? 0} sub={`of ${dashboard?.totalQuestions ?? 0} questions`} tone="success" />
          </SlitRiseCard>
          <SlitRiseCard delay={0.12}>
            <StatCard icon={CheckCircle2} label="Roadmap Steps" value={dashboard?.completedRoadmapSteps ?? 0} sub="completed milestones" tone="warning" />
          </SlitRiseCard>
        </div>

        {/* Filters */}
        <Card className="p-4 flex flex-col md:flex-row gap-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search companies, roles, or skills…"
            className="flex-1"
          />
          <Select value={category} onChange={(e) => setCategory(e.target.value)} className="md:w-44" aria-label="Filter by category">
            <option value="ALL">All Categories</option>
            <option value="Product-based">Product-based</option>
            <option value="Service-based">Service-based</option>
            <option value="MNC">MNC</option>
            <option value="Startup">Startup</option>
          </Select>
          <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="md:w-36" aria-label="Filter by difficulty">
            <option value="ALL">All Levels</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </Select>
          <Button
            variant={savedOnly ? 'soft' : 'secondary'}
            onClick={() => setSavedOnly((v) => !v)}
          >
            <Bookmark size={14} className={savedOnly ? 'fill-current' : ''} />
            Saved
          </Button>
        </Card>

        {/* Directory Grid */}
        {companies.length === 0 ? (
          <Card className="p-8">
            <EmptyState
              icon={Building2}
              title="No matching companies"
              description="Try clearing your search or toggling off the Saved filter."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setCategory('ALL');
                    setDifficulty('ALL');
                    setSavedOnly(false);
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {companies.map((c, idx) => {
              const diff = DIFF_META[c.difficulty] || DIFF_META.medium;
              return (
                <SlitRiseCard key={c.slug} delay={Math.min(idx * 0.025, 0.25)}>
                  <Link to={`/companies/${c.slug}`} className="block h-full">
                    <Card className="p-5 h-full flex flex-col justify-between hover:shadow-card-hover hover:border-border-strong transition-all">
                      <div className="space-y-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              style={{ backgroundColor: c.accentColor || '#15803D' }}
                              className="w-10 h-10 rounded-xl text-white font-display font-bold text-sm flex items-center justify-center shrink-0 shadow-sm"
                            >
                              {c.shortCode}
                            </span>
                            <div className="min-w-0">
                              <h2 className="font-display font-bold text-base text-foreground truncate">
                                {c.name}
                              </h2>
                              <p className="text-xs text-subtle truncate">{c.industry}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => toggleSave(e, c.slug)}
                            aria-label={c.saved ? 'Remove from saved' : 'Save company'}
                            className={cn(
                              'p-1.5 rounded-lg transition-colors shrink-0',
                              c.saved
                                ? 'text-primary bg-primary-soft'
                                : 'text-subtle hover:text-foreground hover:bg-surface-muted'
                            )}
                          >
                            <Bookmark size={15} className={c.saved ? 'fill-current' : ''} />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge variant="neutral">{c.category}</Badge>
                          <Badge variant={diff.variant}>{diff.label}</Badge>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {(c.skills || []).slice(0, 4).map((s) => (
                            <span
                              key={s}
                              className="text-[11px] px-2 py-0.5 rounded-md bg-surface-muted text-muted border border-border"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-border space-y-2">
                        <div className="flex items-center justify-between text-xs text-subtle">
                          <span className="tabular-nums">
                            Roadmap {c.completedSteps}/{c.totalSteps || 4}
                          </span>
                          <span className="inline-flex items-center gap-1 text-primary font-medium">
                            Prepare <ChevronRight size={13} />
                          </span>
                        </div>
                        <ProgressBar value={c.completedSteps} max={c.totalSteps || 4} className="h-1.5" />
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

export default CompanyHubPage;
