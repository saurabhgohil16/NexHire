import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  FileText,
  Save,
  ShieldAlert,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import MarkdownReader from '@/components/prep-hub/MarkdownReader';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/utils';

const PrepContentDetailPage = () => {
  const { contentId } = useParams();
  const { showToast } = useToast();

  const [item, setItem] = useState(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingNotes, setSavingNotes] = useState(false);
  const [error, setError] = useState('');

  const loadItem = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get(`/prep-hub/items/${contentId}`);
      setItem(res.data.item);
      setNotes(res.data.item?.userState?.notes || '');
    } catch {
      setError('Could not load this Preparation Hub item.');
    } finally {
      setLoading(false);
    }
  }, [contentId]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  const handleToggleBookmark = async () => {
    if (!item) return;
    const prev = item.userState.bookmarked;
    setItem((curr) => ({ ...curr, userState: { ...curr.userState, bookmarked: !prev } }));
    try {
      await axiosInstance.patch(`/prep-hub/items/${item.contentId}/bookmark`);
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
      const res = await axiosInstance.patch(`/prep-hub/items/${item.contentId}/progress`, {
        status,
        incrementPractice: status !== 'unseen',
      });
      setItem((curr) => ({ ...curr, userState: res.data.userState }));
      showToast(`Marked as ${status}`, 'success');
    } catch {
      setItem((curr) => ({ ...curr, userState: prev }));
      showToast('Could not save status', 'error');
    }
  };

  const handleSaveNotes = async () => {
    if (!item) return;
    setSavingNotes(true);
    try {
      const res = await axiosInstance.patch(`/prep-hub/items/${item.contentId}/progress`, { notes });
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
        <LoadingState message="Loading resource…" />
      </PageWrapper>
    );
  }

  if (error || !item) {
    return (
      <PageWrapper>
        <ErrorState message={error || 'Item not found'} onRetry={loadItem} />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/prep-hub?section=${item.hubSection}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Preparation Hub
          </Link>
          <Button
            variant={item.userState?.bookmarked ? 'primary' : 'secondary'}
            size="sm"
            onClick={handleToggleBookmark}
          >
            <Bookmark className={cn('h-4 w-4', item.userState?.bookmarked && 'fill-current')} />
            {item.userState?.bookmarked ? 'Bookmarked' : 'Bookmark'}
          </Button>
        </div>

        <Card className="p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{item.category}</Badge>
            <Badge variant={item.license?.redistributionAllowed ? 'success' : 'warning'}>
              {item.license?.name}
            </Badge>
            {item.answerAvailability === 'written' && <Badge variant="success">Written answer</Badge>}
            {item.contentType === 'pdf_resource' && <Badge variant="info">PDF Metadata Only</Badge>}
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-foreground leading-snug">{item.title}</h1>
          {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border/60">
            <span className="text-xs font-medium text-muted-foreground mr-1">Progress:</span>
            {['unseen', 'practiced', 'completed', 'confident'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => handleSetStatus(st)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-colors',
                  item.userState?.status === st
                    ? 'neu-pill-active text-primary'
                    : 'neu-pill text-muted-foreground hover:text-foreground'
                )}
              >
                {item.userState?.status === st && <CheckCircle2 className="h-3.5 w-3.5" />}
                {st}
              </button>
            ))}
          </div>
        </Card>

        {/* Full Written Answer (Markdown Reader) */}
        {item.bodyMarkdown && (
          <Card className="p-6 sm:p-8 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Original Source Answer
            </h2>
            <MarkdownReader content={item.bodyMarkdown} />
          </Card>
        )}

        {/* External References / Upstream PDF Link */}
        {item.referenceLinks?.length > 0 && (
          <Card className="p-6 space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              External Learning Resources
            </h2>
            <div className="grid grid-cols-1 gap-2.5">
              {item.referenceLinks.map((link, idx) => (
                <a
                  key={`${link.url}-${idx}`}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neu-raised-sm rounded-xl px-4 py-3 flex items-center justify-between gap-3 hover:text-primary transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <FileText className="h-4 w-4 text-primary shrink-0" />
                    <span className="text-sm font-medium truncate">{link.title}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                    {link.domain}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </span>
                </a>
              ))}
            </div>
          </Card>
        )}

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
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record your key takeaways, approach, or time/space complexity notes…"
            className="w-full rounded-xl neu-inset bg-transparent px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y"
          />
        </Card>

        {/* Source Origins & License Info */}
        <Card className="p-5 space-y-2.5 text-xs text-muted-foreground">
          <div className="flex items-center gap-2 text-foreground font-semibold">
            <ShieldAlert className="h-4 w-4 text-warning" />
            Source Provenance & License
          </div>
          <p>{item.license?.notes}</p>
          <p>
            <strong className="text-foreground">Attribution:</strong> {item.attribution?.author} ({item.attribution?.organization})
          </p>
          {item.sources?.length > 0 && (
            <ul className="list-disc pl-5 space-y-1 pt-1">
              {item.sources.map((src, idx) => (
                <li key={idx}>
                  <span className="text-foreground font-medium">{src.repository}</span> — <code>{src.filePath}</code>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </PageWrapper>
  );
};

export default PrepContentDetailPage;
