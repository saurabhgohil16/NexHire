import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  Bookmark,
  ExternalLink,
  CheckCircle2,
  Info,
  Mic,
  Code2,
  Brain,
  ChevronDown,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import {
  Badge,
  Button,
  Card,
  ProgressBar,
  SectionHeader,
  Tabs,
} from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import { useOptimisticMutation } from '@/hooks/useOptimisticMutation';
import SlitRiseText from '@/components/ui/slit-rise-text';
import { cn } from '@/lib/utils';

const DIFF_META = {
  easy: { label: 'Easy', variant: 'success' },
  medium: { label: 'Medium', variant: 'warning' },
  hard: { label: 'Hard', variant: 'destructive' },
};

const CompanyDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const optimistic = useOptimisticMutation();

  const [company, setCompany] = useState(null);
  const [progress, setProgress] = useState({ saved: false, completedRoadmapSteps: [] });
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('overview');
  const [qCategory, setQCategory] = useState('ALL');
  const [openQ, setOpenQ] = useState({});

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get(`/companies/${slug}`);
      setCompany(res.data.company);
      setProgress(res.data.progress || { saved: false, completedRoadmapSteps: [] });
      setQuestions(res.data.questions || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Company not found.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const toggleSave = () => {
    const nextSaved = !progress.saved;
    optimistic.execute({
      key: `company-save:${slug}`,
      applyOptimistic: () => {
        const snapshot = Boolean(progress.saved);
        setProgress((prev) => ({ ...prev, saved: nextSaved }));
        return snapshot;
      },
      request: () => axiosInstance.patch(`/companies/${slug}/save`),
      onConfirm: (res) => {
        const confirmed = Boolean(res.data?.saved);
        setProgress((prev) => ({ ...prev, saved: confirmed }));
        showToast(confirmed ? 'Company saved.' : 'Removed from saved.', 'info');
      },
      onRollback: (snapshot) => {
        setProgress((prev) => ({ ...prev, saved: snapshot }));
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

  const toggleStep = (step) => {
    optimistic.execute({
      key: `company-roadmap:${slug}:${step}`,
      applyOptimistic: () => {
        const prevSteps = progress.completedRoadmapSteps || [];
        const hasStep = prevSteps.includes(step);
        const nextSteps = hasStep
          ? prevSteps.filter((s) => s !== step)
          : [...prevSteps, step].sort((a, b) => a - b);
        setProgress((prev) => ({ ...prev, completedRoadmapSteps: nextSteps }));
        return prevSteps;
      },
      request: () => axiosInstance.patch(`/companies/${slug}/roadmap/${step}`),
      onConfirm: (res) => {
        if (Array.isArray(res.data?.completedRoadmapSteps)) {
          setProgress((prev) => ({
            ...prev,
            completedRoadmapSteps: res.data.completedRoadmapSteps,
          }));
        }
      },
      onRollback: (prevSteps) => {
        setProgress((prev) => ({ ...prev, completedRoadmapSteps: prevSteps }));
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

  const toggleQuestion = (questionId, action) => {
    const key = action === 'practice' ? 'practiced' : 'bookmarked';
    const current = questions.find((q) => q.id === questionId);
    if (!current) return;
    const nextVal = !current[key];

    optimistic.execute({
      key: `company-q:${slug}:${questionId}:${action}`,
      applyOptimistic: () => {
        const snapshot = Boolean(current[key]);
        setQuestions((prev) =>
          prev.map((q) => (q.id === questionId ? { ...q, [key]: nextVal } : q))
        );
        return snapshot;
      },
      request: () =>
        axiosInstance.patch(`/companies/${slug}/questions/${questionId}/${action}`),
      onConfirm: (res) => {
        const confirmed = Boolean(res.data?.[key]);
        setQuestions((prev) =>
          prev.map((q) => (q.id === questionId ? { ...q, [key]: confirmed } : q))
        );
      },
      onRollback: (snapshot) => {
        setQuestions((prev) =>
          prev.map((q) => (q.id === questionId ? { ...q, [key]: snapshot } : q))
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

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading company guide…" />
      </PageWrapper>
    );
  }

  if (error || !company) {
    return (
      <PageWrapper>
        <ErrorState message={error || 'Company not found.'} onRetry={() => navigate('/companies')} />
      </PageWrapper>
    );
  }

  const diff = DIFF_META[company.difficulty] || DIFF_META.medium;
  const completedSteps = progress.completedRoadmapSteps || [];
  const totalSteps = company.roadmap?.length || 0;
  const visibleQuestions =
    qCategory === 'ALL' ? questions : questions.filter((q) => q.category === qCategory);
  const categories = ['ALL', ...Array.from(new Set(questions.map((q) => q.category)))];

  return (
    <PageWrapper>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Link to="/companies">
            <Button variant="secondary" size="sm">
              <ChevronLeft size={14} />
              All Companies
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            {company.website && (
              <a href={company.website} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary" size="sm">
                  Careers <ExternalLink size={13} />
                </Button>
              </a>
            )}
            <Button variant={progress.saved ? 'soft' : 'primary'} size="sm" onClick={toggleSave}>
              <Bookmark size={14} className={progress.saved ? 'fill-current' : ''} />
              {progress.saved ? 'Saved' : 'Save Company'}
            </Button>
          </div>
        </div>

        {/* Hero Header */}
        <Card className="p-6 sm:p-7 space-y-4">
          <div className="flex items-start gap-4">
            <span
              style={{ backgroundColor: company.accentColor || '#15803D' }}
              className="w-14 h-14 rounded-2xl text-white font-display font-bold text-xl flex items-center justify-center shrink-0 shadow-sm"
            >
              {company.shortCode || company.name.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <SlitRiseText
                  as="h1"
                  text={company.name}
                  trigger="mount"
                  className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight"
                />
                <Badge variant="neutral">{company.category}</Badge>
                <Badge variant={diff.variant}>{diff.label}</Badge>
              </div>
              <p className="text-sm text-muted">{company.industry}</p>
            </div>
          </div>

          <p className="text-sm text-foreground/90 leading-relaxed">{company.overview}</p>

          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-info-soft/60 border border-info/20 text-xs text-muted">
            <Info size={14} className="text-info shrink-0 mt-0.5" />
            <span>
              <strong className="text-foreground">General Guidance:</strong> {company.dataNotice}
            </span>
          </div>
        </Card>

        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'overview', label: 'Overview & Process' },
            { value: 'questions', label: `Questions (${questions.length})` },
            { value: 'roadmap', label: `Roadmap (${completedSteps.length}/${totalSteps})` },
            { value: 'mock', label: 'Mock Preparation' },
          ]}
        />

        {/* Tab 1: Overview */}
        {tab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-5 space-y-3">
                <SectionHeader title="Common Job Roles" />
                <div className="flex flex-wrap gap-2">
                  {(company.roles || []).map((r) => (
                    <Badge key={r} variant="primary">{r}</Badge>
                  ))}
                </div>
              </Card>
              <Card className="p-5 space-y-3">
                <SectionHeader title="Key Preparation Skills" />
                <div className="flex flex-wrap gap-2">
                  {(company.skills || []).map((s) => (
                    <Badge key={s} variant="neutral">{s}</Badge>
                  ))}
                </div>
              </Card>
            </div>

            {company.rounds?.length > 0 && (
              <Card className="p-6 space-y-4">
                <SectionHeader title="Typical Interview Process" description="General placement pattern" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {company.rounds.map((r, i) => (
                    <div key={i} className="p-4 rounded-xl bg-surface-muted/60 border border-border space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-primary">Round {i + 1}</span>
                        <Badge variant="neutral">{r.label || 'General Guidance'}</Badge>
                      </div>
                      <h3 className="font-display font-semibold text-sm text-foreground">{r.name}</h3>
                      <p className="text-xs text-muted leading-relaxed">{r.description}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {company.faqs?.length > 0 && (
              <Card className="p-6 space-y-3">
                <SectionHeader title="Frequently Asked Questions" />
                <div className="divide-y divide-border">
                  {company.faqs.map((f, i) => (
                    <div key={i} className="py-3">
                      <p className="text-sm font-semibold text-foreground">{f.question}</p>
                      <p className="text-xs text-muted mt-1 leading-relaxed">{f.answer}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}

        {/* Tab 2: Question Bank */}
        {tab === 'questions' && (
          <div className="space-y-4">
            <div className="flex items-center gap-1.5 flex-wrap">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setQCategory(cat)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-medium',
                    qCategory === cat ? 'neu-pill-active' : 'neu-pill text-muted hover:text-foreground'
                  )}
                >
                  {cat === 'ALL' ? 'All Categories' : cat}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {visibleQuestions.map((q) => {
                const isOpen = Boolean(openQ[q.id]);
                return (
                  <Card key={q.id} className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge variant="primary">{q.category}</Badge>
                          <Badge variant={(DIFF_META[q.difficulty] || DIFF_META.medium).variant}>
                            {(DIFF_META[q.difficulty] || DIFF_META.medium).label}
                          </Badge>
                          <Badge variant="neutral">{q.sourceLabel}</Badge>
                        </div>
                        <p className="text-sm font-semibold text-foreground leading-relaxed">{q.prompt}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          variant={q.bookmarked ? 'soft' : 'ghost'}
                          size="sm"
                          onClick={() => toggleQuestion(q.id, 'bookmark')}
                          aria-label="Bookmark question"
                        >
                          <Bookmark size={14} className={q.bookmarked ? 'fill-current' : ''} />
                        </Button>
                        <Button
                          variant={q.practiced ? 'secondary' : 'primary'}
                          size="sm"
                          onClick={() => toggleQuestion(q.id, 'practice')}
                        >
                          <CheckCircle2 size={14} className={q.practiced ? 'text-success' : ''} />
                          {q.practiced ? 'Practiced' : 'Mark Done'}
                        </Button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setOpenQ((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      {isOpen ? 'Hide explanation' : 'Show explanation'}
                      <ChevronDown size={13} className={isOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
                    </button>
                    {isOpen && (
                      <p className="text-xs text-muted bg-surface-muted/70 border border-border rounded-xl p-3.5 leading-relaxed">
                        {q.explanation}
                      </p>
                    )}
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: Roadmap */}
        {tab === 'roadmap' && (
          <Card className="p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <SectionHeader title={`${company.name} Preparation Roadmap`} />
              <span className="text-xs font-semibold text-foreground tabular-nums">
                {completedSteps.length} / {totalSteps} completed
              </span>
            </div>
            <ProgressBar value={completedSteps.length} max={totalSteps || 1} />

            <div className="space-y-3">
              {(company.roadmap || []).map((r) => {
                const done = completedSteps.includes(r.step);
                return (
                  <button
                    key={r.step}
                    type="button"
                    onClick={() => toggleStep(r.step)}
                    className={cn(
                      'w-full text-left p-4 rounded-xl flex items-start gap-3.5',
                      done ? 'neu-option-active' : 'neu-option'
                    )}
                  >
                    <CheckCircle2
                      size={20}
                      className={cn('shrink-0 mt-0.5', done ? 'text-success' : 'text-subtle')}
                    />
                    <div className="space-y-1">
                      <p className={cn('text-sm font-semibold', done ? 'text-muted line-through' : 'text-foreground')}>
                        Step {r.step}: {r.title}
                      </p>
                      <ul className="list-disc pl-4 space-y-0.5 text-xs text-muted">
                        {(r.tasks || []).map((task, idx) => <li key={idx}>{task}</li>)}
                      </ul>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        )}

        {/* Tab 4: Mock Preparation (Reuses existing NexHire modules directly) */}
        {tab === 'mock' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-6 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="p-2.5 w-fit rounded-xl bg-primary-soft text-primary">
                  <Mic size={18} />
                </div>
                <h3 className="font-display font-bold text-base text-foreground">AI Mock Interview</h3>
                <p className="text-xs text-muted leading-relaxed">
                  Launch a tailored interview in NexHire’s AI Interview Studio configured for {company.name}.
                </p>
              </div>
              <Button
                className="w-full"
                onClick={() =>
                  navigate('/topics', {
                    state: { preselect: { topic: 'Arrays & Strings', subject: 'DSA' } },
                  })
                }
              >
                Open Interview Studio
              </Button>
            </Card>

            <Card className="p-6 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="p-2.5 w-fit rounded-xl bg-info-soft text-info">
                  <Brain size={18} />
                </div>
                <h3 className="font-display font-bold text-base text-foreground">Aptitude Practice</h3>
                <p className="text-xs text-muted leading-relaxed">
                  Take timed Quantitative, Logical, Verbal &amp; DI mock tests using the Aptitude module.
                </p>
              </div>
              <Link to="/aptitude">
                <Button variant="secondary" className="w-full">Open Aptitude</Button>
              </Link>
            </Card>

            <Card className="p-6 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="p-2.5 w-fit rounded-xl bg-success-soft text-success">
                  <Code2 size={18} />
                </div>
                <h3 className="font-display font-bold text-base text-foreground">DSA Coding Practice</h3>
                <p className="text-xs text-muted leading-relaxed">
                  Sharpen core coding skills in NexHire’s sandboxed Coding Arena.
                </p>
              </div>
              <Link to="/coding">
                <Button variant="secondary" className="w-full">Open Coding Arena</Button>
              </Link>
            </Card>
          </div>
        )}
      </div>
    </PageWrapper>
  );
};

export default CompanyDetailPage;
