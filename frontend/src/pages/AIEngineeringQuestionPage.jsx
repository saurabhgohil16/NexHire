import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  MessageSquare,
  Mic,
  Save,
  Video,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/utils';

const DIFFICULTY_META = {
  beginner: { label: 'Beginner', variant: 'success' },
  intermediate: { label: 'Intermediate', variant: 'warning' },
  advanced: { label: 'Advanced', variant: 'destructive' },
};

const RESOURCE_ICON = {
  video: Video,
  article: FileText,
  newsletter: FileText,
  social: MessageSquare,
};

const AIEngineeringQuestionPage = () => {
  const { questionId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [item, setItem] = useState(null);
  const [nav, setNav] = useState({ prev: null, next: null });
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingNotes, setSavingNotes] = useState(false);
  const [error, setError] = useState('');

  const loadQuestion = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get(`/ai-engineering/questions/${questionId}`);
      setItem(res.data.question);
      setNav(res.data.navigation || { prev: null, next: null });
      setNotes(res.data.question?.userState?.notes || '');
    } catch {
      setError('Could not load this AI Engineering question.');
    } finally {
      setLoading(false);
    }
  }, [questionId]);

  useEffect(() => {
    loadQuestion();
  }, [loadQuestion]);

  const handleToggleBookmark = async () => {
    if (!item) return;
    const prev = item.userState.bookmarked;
    setItem((curr) => ({ ...curr, userState: { ...curr.userState, bookmarked: !prev } }));
    try {
      await axiosInstance.patch(`/ai-engineering/questions/${item.questionId}/bookmark`);
    } catch {
      setItem((curr) => ({ ...curr, userState: { ...curr.userState, bookmarked: prev } }));
      showToast('Could not update bookmark', 'error');
    }
  };

  const handleSetStatus = async (status) => {
    if (!item) return;
    const prev = item.userState;
    setItem((curr) => ({ ...curr, userState: { ...curr.userState, status } }));
    try {
      const res = await axiosInstance.patch(`/ai-engineering/questions/${item.questionId}/progress`, {
        status,
        incrementPractice: status !== 'unseen',
      });
      setItem((curr) => ({ ...curr, userState: res.data.userState }));
      showToast(`Marked as ${status}`, 'success');
    } catch {
      setItem((curr) => ({ ...curr, userState: prev }));
      showToast('Could not save progress', 'error');
    }
  };

  const handleSaveNotes = async () => {
    if (!item) return;
    setSavingNotes(true);
    try {
      const res = await axiosInstance.patch(`/ai-engineering/questions/${item.questionId}/progress`, {
        notes,
      });
      setItem((curr) => ({ ...curr, userState: res.data.userState }));
      showToast('Notes saved', 'success');
    } catch {
      showToast('Could not save notes', 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading question…" />
      </PageWrapper>
    );
  }

  if (error || !item) {
    return (
      <PageWrapper>
        <ErrorState message={error || 'Question not found'} onRetry={loadQuestion} />
      </PageWrapper>
    );
  }

  const diffMeta = DIFFICULTY_META[item.difficulty] || DIFFICULTY_META.intermediate;
  const hasLinks = item.answerAvailability === 'external_links_only' && item.referenceLinks?.length > 0;

  return (
    <PageWrapper>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/ai-engineering?category=${encodeURIComponent(item.categorySlug)}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {item.category}
          </Link>
          <div className="flex items-center gap-2">
            <Button
              variant={item.userState?.bookmarked ? 'primary' : 'secondary'}
              size="sm"
              onClick={handleToggleBookmark}
            >
              <Bookmark className={cn('h-4 w-4', item.userState?.bookmarked && 'fill-current')} />
              {item.userState?.bookmarked ? 'Bookmarked' : 'Bookmark'}
            </Button>
            <Link to={`/ai-engineering/practice?category=${encodeURIComponent(item.categorySlug)}`}>
              <Button variant="secondary" size="sm">
                Practice Topic
              </Button>
            </Link>
          </div>
        </div>

        <Card className="p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{item.category}</Badge>
            <Badge variant="neutral">{item.subcategory}*</Badge>
            <Badge variant={diffMeta.variant}>{diffMeta.label}*</Badge>
            <Badge variant={hasLinks ? 'info' : 'neutral'}>
              {hasLinks ? 'External references only' : 'Question only'}
            </Badge>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground leading-snug">
            {item.question}
          </h1>

          {/* Self Assessment */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
            <span className="text-xs font-medium text-muted-foreground mr-1">Confidence level:</span>
            {(['unseen', 'practiced', 'confident']).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => handleSetStatus(st)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium capitalize transition-colors',
                  item.userState?.status === st
                    ? 'neu-pill-active text-primary'
                    : 'neu-pill text-muted-foreground hover:text-foreground'
                )}
              >
                {item.userState?.status === st && <CheckCircle2 className="h-3.5 w-3.5" />}
                {st}
              </button>
            ))}
            {item.userState?.practiceCount > 0 && (
              <span className="ml-auto text-xs text-muted-foreground">
                Practiced {item.userState.practiceCount}×
              </span>
            )}
          </div>
        </Card>

        {/* Source Answer / References */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Original Source Resources
            </h2>
            <Badge variant="neutral">Apache 2.0</Badge>
          </div>

          {item.answer ? (
            <div className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{item.answer}</div>
          ) : hasLinks ? (
            <>
              <p className="text-sm text-muted-foreground">
                The source repository does not include an inline written answer for this question. It provides the following curated learning resources:
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                {item.referenceLinks.map((link, idx) => {
                  const Icon = RESOURCE_ICON[link.resourceType] || FileText;
                  return (
                    <a
                      key={`${link.url}-${idx}`}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="neu-raised-sm rounded-xl px-4 py-3 flex items-center justify-between gap-3 hover:text-primary transition-colors"
                    >
                      <span className="inline-flex items-center gap-3 min-w-0">
                        <Icon className="h-4 w-4 text-primary shrink-0" />
                        <span className="text-sm font-medium truncate">{link.title}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
                        {link.domain}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </span>
                    </a>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground neu-inset rounded-xl p-4">
              This question has no written answer or external reference link in the original repository. Draft your own structured response below, or launch a live AI interview session.
            </p>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 text-xs text-muted-foreground">
            <span>
              *Difficulty & type tags are inferred by NexHire (not present in source).
            </span>
            <Link to="/topics" className="inline-flex items-center gap-1 text-primary font-medium hover:underline">
              <Mic className="h-3.5 w-3.5" />
              Practice in live AI Interview Studio
            </Link>
          </div>
        </Card>

        {/* Personal Notes */}
        <Card className="p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Your Study Notes
            </h2>
            <Button size="sm" onClick={handleSaveNotes} disabled={savingNotes}>
              <Save className="h-3.5 w-3.5" />
              {savingNotes ? 'Saving…' : 'Save Notes'}
            </Button>
          </div>
          <textarea
            rows={5}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Write your own structured answer, key trade-offs, examples, or follow-up points…"
            className="w-full rounded-xl neu-inset bg-transparent px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y"
          />
        </Card>

        {/* Prev / Next Navigation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {nav.prev ? (
            <button
              type="button"
              onClick={() => navigate(`/ai-engineering/${nav.prev.questionId}`)}
              className="neu-raised rounded-2xl p-4 text-left flex items-center gap-3 hover:-translate-y-0.5 transition-transform"
            >
              <ChevronLeft className="h-4 w-4 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Previous</p>
                <p className="text-xs font-medium text-foreground truncate">{nav.prev.question}</p>
              </div>
            </button>
          ) : (
            <div />
          )}
          {nav.next && (
            <button
              type="button"
              onClick={() => navigate(`/ai-engineering/${nav.next.questionId}`)}
              className="neu-raised rounded-2xl p-4 text-right flex items-center justify-end gap-3 hover:-translate-y-0.5 transition-transform"
            >
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Next</p>
                <p className="text-xs font-medium text-foreground truncate">{nav.next.question}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-primary shrink-0" />
            </button>
          )}
        </div>

        {/* Attribution */}
        <footer className="neu-inset rounded-2xl p-4 text-xs text-muted-foreground">
          Source:{' '}
          <a
            href={item.sourceRepository?.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground font-medium hover:text-primary underline underline-offset-2"
          >
            {item.sourceRepository?.name}
          </a>{' '}
          ({item.sourceRepository?.file}, line {item.sourceRepository?.lineNumber}) by{' '}
          <span className="font-medium text-foreground">{item.attribution?.author}</span> (
          {item.attribution?.organization}). {item.attribution?.copyright}. Licensed under Apache 2.0.
        </footer>
      </div>
    </PageWrapper>
  );
};

export default AIEngineeringQuestionPage;
