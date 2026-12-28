import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Layers,
  Mic,
  Play,
  Shuffle,
  Sparkles,
  Video,
  MessageSquare,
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
  Select,
  StatCard,
} from '@/components/ui/primitives';
import { EmptyState, ErrorState } from '@/components/ui/StateViews';
import SkeletonHandoff from '@/components/ui/SkeletonHandoff';
import useDebouncedValue from '@/hooks/useDebouncedValue';
import { useToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/utils';

const DIFFICULTY_META = {
  beginner: { label: 'Beginner', variant: 'success' },
  intermediate: { label: 'Intermediate', variant: 'warning' },
  advanced: { label: 'Advanced', variant: 'destructive' },
};

const STATUS_META = {
  unseen: { label: 'Unseen', variant: 'neutral' },
  practiced: { label: 'Practiced', variant: 'warning' },
  confident: { label: 'Confident', variant: 'success' },
};

const RESOURCE_ICON = {
  video: Video,
  article: FileText,
  newsletter: FileText,
  social: MessageSquare,
};

const QuestionRowSkeleton = () => (
  <div className="space-y-3">
    {[1, 2, 3, 4, 5].map((n) => (
      <div key={n} className="neu-raised rounded-2xl p-5 animate-pulse">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2.5 flex-1">
            <div className="flex gap-2">
              <div className="h-5 w-24 rounded-full bg-surface-2" />
              <div className="h-5 w-20 rounded-full bg-surface-2" />
            </div>
            <div className="h-4 w-3/4 rounded bg-surface-2" />
          </div>
          <div className="h-8 w-8 rounded-xl bg-surface-2" />
        </div>
      </div>
    ))}
  </div>
);

const AIEngineeringHubPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [meta, setMeta] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [loadingList, setLoadingList] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [samplingRandom, setSamplingRandom] = useState(false);

  const [category, setCategory] = useState(searchParams.get('category') || 'ALL');
  const [subcategory, setSubcategory] = useState(searchParams.get('subcategory') || 'ALL');
  const [difficulty, setDifficulty] = useState(searchParams.get('difficulty') || 'ALL');
  const [availability, setAvailability] = useState(searchParams.get('availability') || 'ALL');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'ALL');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(searchParams.get('bookmarked') === 'true');
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get('page')) || 1));

  const debouncedSearch = useDebouncedValue(searchInput, 250);

  const fetchMeta = useCallback(async () => {
    setLoadingMeta(true);
    try {
      const res = await axiosInstance.get('/ai-engineering/categories');
      setMeta(res.data);
    } catch {
      setError('Could not load AI Engineering Question Bank metadata.');
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  const fetchQuestions = useCallback(async () => {
    setLoadingList(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '15');
      if (category !== 'ALL') params.set('category', category);
      if (subcategory !== 'ALL') params.set('subcategory', subcategory);
      if (difficulty !== 'ALL') params.set('difficulty', difficulty);
      if (availability !== 'ALL') params.set('answerAvailability', availability);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (bookmarkedOnly) params.set('bookmarked', 'true');
      if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());

      const res = await axiosInstance.get(`/ai-engineering/questions?${params.toString()}`);
      setQuestions(res.data.questions || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch {
      setError('Could not load questions. Please retry.');
    } finally {
      setLoadingList(false);
    }
  }, [page, category, subcategory, difficulty, availability, statusFilter, bookmarkedOnly, debouncedSearch]);

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  useEffect(() => {
    fetchQuestions();
    const next = new URLSearchParams();
    if (category !== 'ALL') next.set('category', category);
    if (subcategory !== 'ALL') next.set('subcategory', subcategory);
    if (difficulty !== 'ALL') next.set('difficulty', difficulty);
    if (availability !== 'ALL') next.set('availability', availability);
    if (statusFilter !== 'ALL') next.set('status', statusFilter);
    if (bookmarkedOnly) next.set('bookmarked', 'true');
    if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim());
    if (page > 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
  }, [fetchQuestions, category, subcategory, difficulty, availability, statusFilter, bookmarkedOnly, debouncedSearch, page, setSearchParams]);

  const resetPageAndSet = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const handleToggleBookmark = async (e, qId) => {
    e.preventDefault();
    e.stopPropagation();
    const prevList = questions;
    const target = questions.find((q) => q.questionId === qId);
    if (!target) return;
    const nextVal = !target.userState?.bookmarked;

    setQuestions((prev) =>
      prev.map((q) =>
        q.questionId === qId
          ? { ...q, userState: { ...q.userState, bookmarked: nextVal } }
          : q
      )
    );
    try {
      await axiosInstance.patch(`/ai-engineering/questions/${qId}/bookmark`);
      setMeta((prev) =>
        prev
          ? {
              ...prev,
              userSummary: {
                ...prev.userSummary,
                bookmarked: Math.max(0, prev.userSummary.bookmarked + (nextVal ? 1 : -1)),
              },
            }
          : prev
      );
    } catch {
      setQuestions(prevList);
      showToast('Could not update bookmark', 'error');
    }
  };

  const handleSetStatus = async (qId, nextStatus) => {
    const prevList = questions;
    setQuestions((prev) =>
      prev.map((q) =>
        q.questionId === qId
          ? { ...q, userState: { ...q.userState, status: nextStatus } }
          : q
      )
    );
    try {
      const res = await axiosInstance.patch(`/ai-engineering/questions/${qId}/progress`, {
        status: nextStatus,
        incrementPractice: nextStatus !== 'unseen',
      });
      setQuestions((prev) =>
        prev.map((q) =>
          q.questionId === qId ? { ...q, userState: res.data.userState } : q
        )
      );
      fetchMeta();
    } catch {
      setQuestions(prevList);
      showToast('Could not save progress', 'error');
    }
  };

  const handleRandomQuestion = async () => {
    setSamplingRandom(true);
    try {
      const params = new URLSearchParams();
      params.set('count', '1');
      if (category !== 'ALL') params.set('category', category);
      if (difficulty !== 'ALL') params.set('difficulty', difficulty);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (bookmarkedOnly) params.set('bookmarked', 'true');
      const res = await axiosInstance.get(`/ai-engineering/questions/random?${params.toString()}`);
      const first = res.data?.questions?.[0];
      if (first) {
        navigate(`/ai-engineering/${first.questionId}`);
      } else {
        showToast('No questions match the current filters', 'info');
      }
    } catch {
      showToast('Could not pick a random question', 'error');
    } finally {
      setSamplingRandom(false);
    }
  };

  const practiceHref =
    category !== 'ALL'
      ? `/ai-engineering/practice?category=${encodeURIComponent(category)}`
      : '/ai-engineering/practice';

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Curated Question Bank"
          title="AI Engineering Interviews"
          description="Browse 628 curated questions across LLMs, RAG, AI Agents, Fine-Tuning, System Design, LLMOps, Safety, Multimodal AI, and Infrastructure."
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleRandomQuestion}
                disabled={samplingRandom}
              >
                <Shuffle className="h-4 w-4" />
                {samplingRandom ? 'Picking…' : 'Random Question'}
              </Button>
              <Link to={practiceHref}>
                <Button size="sm">
                  <Play className="h-4 w-4" />
                  Practice Session
                </Button>
              </Link>
              <Link to="/topics">
                <Button variant="ghost" size="sm">
                  <Mic className="h-4 w-4" />
                  Live AI Interview
                </Button>
              </Link>
            </div>
          }
        />

        {/* Stats Row */}
        {meta && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Questions"
              value={meta.totalQuestions}
              sub={`${meta.totalCategories} categories`}
              icon={Layers}
            />
            <StatCard
              label="External References"
              value={meta.answerCoverage.externalLinksOnly}
              sub={`${meta.answerCoverage.questionOnly} question-only`}
              icon={ExternalLink}
            />
            <StatCard
              label="Practiced / Confident"
              value={meta.userSummary.practiced + meta.userSummary.confident}
              sub={`${meta.userSummary.completionPercent}% complete`}
              icon={CheckCircle2}
            />
            <StatCard
              label="Bookmarked"
              value={meta.userSummary.bookmarked}
              sub={`${meta.userSummary.confident} marked confident`}
              icon={Bookmark}
            />
          </div>
        )}

        {/* Must Know Concept Strip */}
        {meta?.mustKnow?.items?.length > 0 && (
          <Card className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary mr-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  Must Know
                </span>
                {meta.mustKnow.items.map((item) => (
                  <Badge key={item} variant="neutral">
                    {item}
                  </Badge>
                ))}
              </div>
              {meta.mustKnow.referenceLinks?.[0] && (
                <a
                  href={meta.mustKnow.referenceLinks[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline shrink-0"
                >
                  <Video className="h-3.5 w-3.5" />
                  Overview Video
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </Card>
        )}

        {/* Category Cards Grid */}
        {!loadingMeta && meta?.categories?.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Categories
              </h2>
              {category !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => resetPageAndSet(setCategory)('ALL')}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Show all categories
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {meta.categories.map((cat) => {
                const done = cat.practiced + cat.confident;
                const pct = cat.total > 0 ? Math.round((done / cat.total) * 100) : 0;
                const active = category === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => resetPageAndSet(setCategory)(active ? 'ALL' : cat.slug)}
                    className={cn(
                      'text-left rounded-2xl p-4 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                      active
                        ? 'neu-option-active border border-primary/50'
                        : 'neu-raised hover:-translate-y-0.5'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className={cn('text-sm font-semibold leading-snug', active ? 'text-primary' : 'text-foreground')}>
                        {cat.name}
                      </span>
                      <span className="text-xs font-mono font-medium text-muted-foreground shrink-0">
                        {cat.total}
                      </span>
                    </div>
                    <ProgressBar value={pct} className="h-1.5 mb-2" />
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{cat.withLinks} with links</span>
                      <span>{done}/{cat.total} done</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Filters */}
        <Card className="p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4">
              <SearchBar
                value={searchInput}
                onChange={(val) => {
                  setSearchInput(val);
                  setPage(1);
                }}
                placeholder="Search questions, topics, or keywords…"
              />
            </div>
            <div className="md:col-span-2">
              <Select
                aria-label="Filter by difficulty"
                value={difficulty}
                onChange={(e) => resetPageAndSet(setDifficulty)(e.target.value)}
              >
                <option value="ALL">All levels*</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </Select>
            </div>
            <div className="md:col-span-2">
              <Select
                aria-label="Filter by subcategory"
                value={subcategory}
                onChange={(e) => resetPageAndSet(setSubcategory)(e.target.value)}
              >
                <option value="ALL">All types</option>
                {(meta?.subcategories || []).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </div>
            <div className="md:col-span-2">
              <Select
                aria-label="Filter by answer availability"
                value={availability}
                onChange={(e) => resetPageAndSet(setAvailability)(e.target.value)}
              >
                <option value="ALL">All resources</option>
                <option value="external_links_only">Has external links</option>
                <option value="question_only">Question only</option>
              </Select>
            </div>
            <div className="md:col-span-2">
              <Select
                aria-label="Filter by progress status"
                value={statusFilter}
                onChange={(e) => resetPageAndSet(setStatusFilter)(e.target.value)}
              >
                <option value="ALL">All progress</option>
                <option value="unseen">Unseen</option>
                <option value="practiced">Practiced</option>
                <option value="confident">Confident</option>
              </Select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => resetPageAndSet(setBookmarkedOnly)(!bookmarkedOnly)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors',
                  bookmarkedOnly ? 'neu-pill-active text-primary' : 'neu-pill'
                )}
              >
                <Bookmark className={cn('h-3.5 w-3.5', bookmarkedOnly && 'fill-current')} />
                Bookmarked only
              </button>
              <span>*Difficulty and type tags are inferred by NexHire (not in source repo).</span>
            </div>
            <span>{pagination.total} matching questions</span>
          </div>
        </Card>

        {/* Question List with smooth skeleton handoff */}
        {error ? (
          <ErrorState message={error} onRetry={fetchQuestions} />
        ) : (
          <SkeletonHandoff loading={loadingList} skeleton={<QuestionRowSkeleton />}>
            {questions.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No matching questions"
            description="Try adjusting your search query or clearing one of the active filters."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setCategory('ALL');
                  setSubcategory('ALL');
                  setDifficulty('ALL');
                  setAvailability('ALL');
                  setStatusFilter('ALL');
                  setBookmarkedOnly(false);
                  setSearchInput('');
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {questions.map((q) => {
              const isOpen = expandedId === q.questionId;
              const diffMeta = DIFFICULTY_META[q.difficulty] || DIFFICULTY_META.intermediate;
              const statusMeta = STATUS_META[q.userState?.status] || STATUS_META.unseen;
              const hasLinks = q.answerAvailability === 'external_links_only' && q.referenceLinks?.length > 0;

              return (
                <article key={q.questionId} className="neu-raised rounded-2xl overflow-hidden transition-shadow">
                  <div className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : q.questionId)}
                        className="text-left flex-1 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-lg"
                      >
                        <div className="flex flex-wrap items-center gap-1.5 mb-2">
                          <Badge variant="neutral">{q.category}</Badge>
                          <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
                          <Badge variant={hasLinks ? 'info' : 'neutral'}>
                            {hasLinks ? `${q.referenceLinks.length} ref${q.referenceLinks.length > 1 ? 's' : ''}` : 'Question only'}
                          </Badge>
                          {q.userState?.status !== 'unseen' && (
                            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-[15px] font-semibold text-foreground leading-snug">
                          {q.question}
                        </h3>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={q.userState?.bookmarked ? 'Remove bookmark' : 'Bookmark question'}
                          onClick={(e) => handleToggleBookmark(e, q.questionId)}
                          className={cn(
                            'h-8 w-8 rounded-xl inline-flex items-center justify-center transition-colors',
                            q.userState?.bookmarked ? 'neu-pill-active text-primary' : 'neu-raised-sm text-muted-foreground hover:text-foreground'
                          )}
                        >
                          <Bookmark className={cn('h-4 w-4', q.userState?.bookmarked && 'fill-current')} />
                        </button>
                        <button
                          type="button"
                          aria-label={isOpen ? 'Collapse details' : 'Expand details'}
                          onClick={() => setExpandedId(isOpen ? null : q.questionId)}
                          className="h-8 w-8 rounded-xl neu-raised-sm inline-flex items-center justify-center text-muted-foreground hover:text-foreground"
                        >
                          <ChevronDown className={cn('h-4 w-4 transition-transform duration-200', isOpen && 'rotate-180')} />
                        </button>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2, ease: 'easeOut' }}
                          className="overflow-hidden"
                        >
                          <div className="mt-4 pt-4 border-t border-border/60 space-y-3">
                            {hasLinks ? (
                              <div className="space-y-2">
                                <p className="text-xs font-medium text-muted-foreground">
                                  No inline written answer in source repository. External learning resources:
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {q.referenceLinks.map((link, idx) => {
                                    const Icon = RESOURCE_ICON[link.resourceType] || FileText;
                                    return (
                                      <a
                                        key={`${link.url}-${idx}`}
                                        href={link.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="neu-raised-sm rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 text-xs hover:text-primary transition-colors"
                                      >
                                        <span className="inline-flex items-center gap-2 min-w-0">
                                          <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                                          <span className="truncate font-medium">{link.title}</span>
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground shrink-0">
                                          {link.domain}
                                          <ExternalLink className="h-3 w-3" />
                                        </span>
                                      </a>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs text-muted-foreground rounded-xl neu-inset px-3.5 py-2.5">
                                This question has no answer or external reference in the original source repository. Use Practice Mode or your own notes to draft an answer.
                              </p>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] text-muted-foreground mr-1">Self-rating:</span>
                                {(['unseen', 'practiced', 'confident']).map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => handleSetStatus(q.questionId, st)}
                                    className={cn(
                                      'px-2.5 py-1 rounded-full text-[11px] font-medium capitalize transition-colors',
                                      q.userState?.status === st
                                        ? 'neu-pill-active text-primary'
                                        : 'neu-pill text-muted-foreground hover:text-foreground'
                                    )}
                                  >
                                    {st}
                                  </button>
                                ))}
                              </div>
                              <Link
                                to={`/ai-engineering/${q.questionId}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                              >
                                Open full detail & notes
                                <ChevronRight className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </article>
              );
            })}
          </div>
            )}
          </SkeletonHandoff>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-muted-foreground">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Attribution Footer */}
        <footer className="neu-inset rounded-2xl p-4 text-xs text-muted-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p>
            Questions curated from{' '}
            <a
              href="https://github.com/amitshekhariitbhu/ai-engineering-interview-questions"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground hover:text-primary underline underline-offset-2"
            >
              amitshekhariitbhu/ai-engineering-interview-questions
            </a>{' '}
            by <span className="font-medium text-foreground">Amit Shekhar</span> (Outcome School). Licensed under{' '}
            <span className="font-medium text-foreground">Apache License 2.0</span> — Copyright (C) 2026 Outcome School.
          </p>
          <span className="shrink-0">Original wording & links preserved verbatim</span>
        </footer>
      </div>
    </PageWrapper>
  );
};

export default AIEngineeringHubPage;
