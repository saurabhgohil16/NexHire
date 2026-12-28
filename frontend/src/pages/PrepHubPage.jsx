import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Cpu,
  ExternalLink,
  FileText,
  Layers,
  Map as MapIcon,
  ShieldAlert,
  Shuffle,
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
  Select,
} from '@/components/ui/primitives';
import { EmptyState, ErrorState } from '@/components/ui/StateViews';
import PillTabs from '@/components/ui/PillTabs';
import SkeletonHandoff from '@/components/ui/SkeletonHandoff';
import useDebouncedValue from '@/hooks/useDebouncedValue';
import { useToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/utils';

const SECTION_TABS = [
  { id: 'ai_ml', label: 'AI & ML Roles', icon: Sparkles, desc: '40 scenario Q&As with full written answers' },
  { id: 'cs_roadmap', label: 'CS Roadmap', icon: MapIcon, desc: '463 study items + 10 PDF links (CC BY-SA 4.0)' },
  { id: 'placement_dsa', label: 'Placement DSA', icon: Code2, desc: '498 unique problems (deduplicated from 720)' },
];

const LICENSE_BADGE = {
  imported: { label: 'CC BY-SA 4.0', variant: 'success' },
  reference_only: { label: 'Reference only', variant: 'info' },
  pending_license_review: { label: 'License review', variant: 'warning' },
};

const ListSkeleton = () => (
  <div className="space-y-3">
    {[1, 2, 3, 4, 5].map((n) => (
      <div key={n} className="neu-raised rounded-2xl p-5 animate-pulse space-y-2.5">
        <div className="flex gap-2">
          <div className="h-5 w-24 rounded-full bg-surface-2" />
          <div className="h-5 w-20 rounded-full bg-surface-2" />
        </div>
        <div className="h-4 w-3/4 rounded bg-surface-2" />
      </div>
    ))}
  </div>
);

const PrepHubPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [overview, setOverview] = useState(null);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loadingList, setLoadingList] = useState(true);
  const [error, setError] = useState('');
  const [pickingRandom, setPickingRandom] = useState(false);

  const [section, setSection] = useState(searchParams.get('section') || 'ai_ml');
  const [category, setCategory] = useState(searchParams.get('category') || 'ALL');
  const [difficulty, setDifficulty] = useState(searchParams.get('difficulty') || 'ALL');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'ALL');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(searchParams.get('bookmarked') === 'true');
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get('page')) || 1));

  const debouncedSearch = useDebouncedValue(searchInput, 250);

  const fetchOverview = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/prep-hub/overview');
      setOverview(res.data);
    } catch {
      // handled alongside list
    }
  }, []);

  const fetchItems = useCallback(async () => {
    setLoadingList(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('section', section);
      params.set('page', String(page));
      params.set('limit', '15');
      if (category !== 'ALL') params.set('category', category);
      if (difficulty !== 'ALL') params.set('difficulty', difficulty);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (bookmarkedOnly) params.set('bookmarked', 'true');
      if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());

      const res = await axiosInstance.get(`/prep-hub/items?${params.toString()}`);
      setItems(res.data.items || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch {
      setError('Could not load Preparation Hub content.');
    } finally {
      setLoadingList(false);
    }
  }, [section, category, difficulty, statusFilter, bookmarkedOnly, debouncedSearch, page]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    fetchItems();
    const next = new URLSearchParams();
    next.set('section', section);
    if (category !== 'ALL') next.set('category', category);
    if (difficulty !== 'ALL') next.set('difficulty', difficulty);
    if (statusFilter !== 'ALL') next.set('status', statusFilter);
    if (bookmarkedOnly) next.set('bookmarked', 'true');
    if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim());
    if (page > 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
  }, [fetchItems, section, category, difficulty, statusFilter, bookmarkedOnly, debouncedSearch, page, setSearchParams]);

  const switchSection = (nextSection) => {
    setSection(nextSection);
    setCategory('ALL');
    setPage(1);
  };

  const handleToggleBookmark = async (e, contentId) => {
    e.preventDefault();
    e.stopPropagation();
    const prev = items;
    const target = items.find((i) => i.contentId === contentId);
    if (!target) return;
    const nextVal = !target.userState?.bookmarked;
    setItems((curr) =>
      curr.map((i) =>
        i.contentId === contentId ? { ...i, userState: { ...i.userState, bookmarked: nextVal } } : i
      )
    );
    try {
      await axiosInstance.patch(`/prep-hub/items/${contentId}/bookmark`);
      fetchOverview();
    } catch {
      setItems(prev);
      showToast('Could not update bookmark', 'error');
    }
  };

  const handleToggleComplete = async (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    const isDone = item.userState?.status === 'completed' || item.userState?.status === 'confident';
    const nextStatus = isDone ? 'unseen' : 'completed';
    const prev = items;
    setItems((curr) =>
      curr.map((i) =>
        i.contentId === item.contentId ? { ...i, userState: { ...i.userState, status: nextStatus } } : i
      )
    );
    try {
      await axiosInstance.patch(`/prep-hub/items/${item.contentId}/progress`, {
        status: nextStatus,
        incrementPractice: nextStatus === 'completed',
      });
      fetchOverview();
    } catch {
      setItems(prev);
      showToast('Could not update completion', 'error');
    }
  };

  const handleRandom = async () => {
    setPickingRandom(true);
    try {
      const params = new URLSearchParams({ section, count: '1' });
      if (category !== 'ALL') params.set('category', category);
      if (difficulty !== 'ALL') params.set('difficulty', difficulty);
      const res = await axiosInstance.get(`/prep-hub/items/random?${params.toString()}`);
      const first = res.data?.items?.[0];
      if (first) navigate(`/prep-hub/${first.contentId}`);
      else showToast('No matching items found', 'info');
    } catch {
      showToast('Could not pick a random item', 'error');
    } finally {
      setPickingRandom(false);
    }
  };

  const activeCategories = overview?.categoriesBySection?.[section] || [];

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Unified Hub"
          title="Placement Preparation Hub"
          description="One workspace for AI & ML role interviews, the Computer Science roadmap, deduplicated DSA problems, and the AI Engineering question bank."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleRandom} disabled={pickingRandom}>
                <Shuffle className="h-4 w-4" />
                {pickingRandom ? 'Picking…' : 'Random Item'}
              </Button>
              <Link to="/ai-engineering">
                <Button size="sm">
                  <Cpu className="h-4 w-4" />
                  AI Engineering ({overview?.aiEngineeringBankCount ?? 628})
                </Button>
              </Link>
            </div>
          }
        />

        {/* 4-Pillar Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {SECTION_TABS.map(({ id, label, icon: Icon, desc }) => {
            const st = overview?.sections?.[id] || { total: 0, completed: 0, bookmarked: 0 };
            const pct = st.total > 0 ? Math.round((st.completed / st.total) * 100) : 0;
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchSection(id)}
                className={cn(
                  'text-left rounded-2xl p-4 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                  active ? 'neu-option-active border border-primary/50' : 'neu-raised hover:-translate-y-0.5'
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className={cn('inline-flex items-center gap-2 text-sm font-semibold', active ? 'text-primary' : 'text-foreground')}>
                    <Icon className="h-4 w-4" />
                    {label}
                  </span>
                  <span className="text-xs font-mono font-medium text-muted-foreground">{st.total}</span>
                </div>
                <p className="text-[11px] text-muted-foreground mb-3 line-clamp-1">{desc}</p>
                <ProgressBar value={pct} className="h-1.5 mb-1.5" />
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>{st.completed} done</span>
                  <span>{st.bookmarked} saved</span>
                </div>
              </button>
            );
          })}

          <Link
            to="/ai-engineering"
            className="text-left rounded-2xl p-4 neu-raised hover:-translate-y-0.5 transition-all duration-200 block"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                <Cpu className="h-4 w-4 text-primary" />
                AI Engineering Bank
              </span>
              <span className="text-xs font-mono font-medium text-muted-foreground">
                {overview?.aiEngineeringBankCount ?? 628}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mb-3 line-clamp-1">
              628 Qs + 6 Must Know (Apache 2.0)
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
              Open dedicated bank
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>

        {/* Category Pills with gliding active pill */}
        {activeCategories.length > 0 && (
          <PillTabs
            value={category}
            onChange={(nextVal) => {
              setCategory(category === nextVal && nextVal !== 'ALL' ? 'ALL' : nextVal);
              setPage(1);
            }}
            items={[
              { value: 'ALL', label: 'All topics' },
              ...activeCategories.map((cat) => ({
                value: cat.slug,
                label: cat.name,
                count: cat.total,
              })),
            ]}
          />
        )}

        {/* Search & Filters */}
        <Card className="p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5">
              <SearchBar
                value={searchInput}
                onChange={(val) => {
                  setSearchInput(val);
                  setPage(1);
                }}
                placeholder="Search titles, topics, or tags…"
              />
            </div>
            <div className="md:col-span-2">
              <Select
                value={difficulty}
                onChange={(e) => {
                  setDifficulty(e.target.value);
                  setPage(1);
                }}
              >
                <option value="ALL">All levels*</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </Select>
            </div>
            <div className="md:col-span-3">
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="ALL">All progress</option>
                <option value="unseen">Unseen</option>
                <option value="practiced">Practiced</option>
                <option value="completed">Completed</option>
                <option value="confident">Confident</option>
              </Select>
            </div>
            <div className="md:col-span-2 flex items-center">
              <button
                type="button"
                onClick={() => {
                  setBookmarkedOnly(!bookmarkedOnly);
                  setPage(1);
                }}
                className={cn(
                  'w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors',
                  bookmarkedOnly ? 'neu-pill-active text-primary' : 'neu-pill text-muted-foreground'
                )}
              >
                <Bookmark className={cn('h-3.5 w-3.5', bookmarkedOnly && 'fill-current')} />
                Saved
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span>*Difficulty tags are inferred by NexHire. No third-party PDFs are hosted locally.</span>
            <span>{pagination.total} items</span>
          </div>
        </Card>

        {/* Items List with smooth skeleton handoff */}
        {error ? (
          <ErrorState message={error} onRetry={fetchItems} />
        ) : (
          <SkeletonHandoff loading={loadingList} skeleton={<ListSkeleton />}>
            {items.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="No matching items"
                description="Adjust your search or clear active filters."
              />
            ) : (
              <div className="space-y-3">
                {items.map((item) => {
                  const licBadge = LICENSE_BADGE[item.importStatus] || LICENSE_BADGE.reference_only;
                  const isDone = item.userState?.status === 'completed' || item.userState?.status === 'confident';
                  const isPdf = item.contentType === 'pdf_resource';

                  return (
                    <article
                      key={item.contentId}
                      className="neu-raised rounded-2xl p-4 sm:p-5 transition-transform hover:-translate-y-0.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={(e) => handleToggleComplete(e, item)}
                            aria-label={isDone ? 'Mark unseen' : 'Mark completed'}
                            className={cn(
                              'mt-0.5 h-6 w-6 rounded-lg shrink-0 inline-flex items-center justify-center transition-colors',
                              isDone ? 'neu-pill-active text-primary' : 'neu-inset text-muted-foreground hover:text-foreground'
                            )}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>

                          <Link to={`/prep-hub/${item.contentId}`} className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="neutral">{item.category}</Badge>
                              <Badge variant={licBadge.variant}>{licBadge.label}</Badge>
                              {item.answerAvailability === 'written' && (
                                <Badge variant="success">Written Q&A</Badge>
                              )}
                              {isPdf && <Badge variant="info">PDF Metadata</Badge>}
                              {item.sources?.length > 1 && (
                                <Badge variant="neutral">{item.sources.length} merged sources</Badge>
                              )}
                            </div>
                            <h3
                              className={cn(
                                'text-sm sm:text-[15px] font-semibold leading-snug',
                                isDone ? 'text-muted-foreground line-through' : 'text-foreground'
                              )}
                            >
                              {item.title}
                            </h3>
                            {item.description && (
                              <p className="text-xs text-muted-foreground line-clamp-1">{item.description}</p>
                            )}
                          </Link>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.referenceLinks?.[0]?.url && (
                            <a
                              href={item.referenceLinks[0].url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Open external resource"
                              className="h-8 w-8 rounded-xl neu-raised-sm inline-flex items-center justify-center text-muted-foreground hover:text-primary"
                            >
                              {isPdf ? <FileText className="h-4 w-4" /> : <ExternalLink className="h-4 w-4" />}
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={(e) => handleToggleBookmark(e, item.contentId)}
                            aria-label="Bookmark item"
                            className={cn(
                              'h-8 w-8 rounded-xl inline-flex items-center justify-center transition-colors',
                              item.userState?.bookmarked
                                ? 'neu-pill-active text-primary'
                                : 'neu-raised-sm text-muted-foreground hover:text-foreground'
                            )}
                          >
                            <Bookmark className={cn('h-4 w-4', item.userState?.bookmarked && 'fill-current')} />
                          </button>
                        </div>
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

        {/* License Notice */}
        <footer className="neu-inset rounded-2xl p-4 text-xs text-muted-foreground flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 text-warning shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-foreground">License & Attribution:</strong> CS Roadmap checklist items are licensed under{' '}
            <span className="text-foreground font-medium">CC BY-SA 4.0</span> (John Washam, Coding Interview University). PDF cheat sheets link to upstream GitHub files only. Items marked{' '}
            <span className="text-foreground font-medium">License review</span> or{' '}
            <span className="text-foreground font-medium">Reference only</span> originate from unlicensed local repositories and are restricted to local development use until redistribution permissions are verified.
            <BookOpen className="inline h-3.5 w-3.5 mx-1 opacity-70" />
            AI Engineering Question Bank retains its Apache 2.0 license under <Link to="/ai-engineering" className="text-primary hover:underline">/ai-engineering</Link>.
          </p>
        </footer>
      </div>
    </PageWrapper>
  );
};

export default PrepHubPage;
