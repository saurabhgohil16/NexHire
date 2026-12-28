import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Play, ChevronRight, Trash2, History as HistoryIcon } from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { Badge, Button, Card, IconButton, PageHeader } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';

const formatDuration = (seconds = 0) => {
  if (!seconds || seconds <= 0) return '—';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
};

const STATUS_BADGE = {
  completed: { label: 'Completed', variant: 'success' },
  'in-progress': { label: 'In Progress', variant: 'info' },
  abandoned: { label: 'Abandoned', variant: 'neutral' },
};

const HistoryPage = () => {
  const { showToast } = useToast();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get('/session/history');
      setSessions(res.data.sessions || []);
    } catch {
      setError('Could not load interview history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await axiosInstance.delete(`/session/${deleteTarget.id}`);
      setSessions((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      try {
        if (sessionStorage.getItem('nexhire_active_interview_id') === String(deleteTarget.id)) {
          sessionStorage.removeItem('nexhire_active_interview_id');
        }
      } catch {
        // ignore storage errors
      }
      showToast('Interview session deleted.', 'success', 4000);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete interview session.', 'error', 5000);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading interview history…" />
      </PageWrapper>
    );
  }

  if (error) {
    return (
      <PageWrapper>
        <ErrorState message={error} onRetry={fetchHistory} />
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
              text="Interview History"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description="Review your past mock interviews, scores, and detailed feedback reports."
          action={
            <Link to="/topics">
              <Button>
                <Play size={14} />
                New Interview
              </Button>
            </Link>
          }
        />

        {sessions.length === 0 ? (
          <Card className="p-8">
            <EmptyState
              icon={HistoryIcon}
              title="No interviews recorded yet"
              description="Complete a session in the AI Interview Studio to build your history and track growth over time."
              action={
                <Link to="/topics">
                  <Button>Start First Interview</Button>
                </Link>
              }
            />
          </Card>
        ) : (
          <div className="space-y-3">
            {sessions.map((s, idx) => {
              const statusMeta = STATUS_BADGE[s.status] || STATUS_BADGE.abandoned;
              const scoreVariant =
                s.overallScore >= 8
                  ? 'success'
                  : s.overallScore >= 6
                  ? 'primary'
                  : s.overallScore >= 4
                  ? 'warning'
                  : 'destructive';

              return (
                <SlitRiseCard key={s.id} delay={Math.min(idx * 0.03, 0.25)}>
                  <Card className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-card-hover hover:border-border-strong transition-all">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-display font-semibold text-sm text-foreground">
                          {s.topic}
                        </h2>
                        <Badge variant="neutral">{s.subject}</Badge>
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      </div>
                      <p className="text-xs text-muted">
                        {s.role} · <span className="capitalize">{s.interviewType}</span> ·{' '}
                        <span className="capitalize">{s.difficulty}</span>
                      </p>
                      <div className="flex items-center gap-4 text-xs text-subtle">
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} />
                          {new Date(s.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} />
                          {formatDuration(s.durationSeconds)}
                        </span>
                        <span className="tabular-nums">
                          {s.questionsAnswered}/{s.questionCountTarget} Qs
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {s.status === 'in-progress' && (
                        <Link to="/interview" state={{ resumeSessionId: s.id }}>
                          <Button size="sm">
                            <Play size={13} />
                            Resume
                          </Button>
                        </Link>
                      )}
                      {s.status === 'completed' && (
                        <>
                          <Badge variant={scoreVariant} className="text-sm px-3 py-1 tabular-nums">
                            {Number(s.overallScore || 0).toFixed(1)}/10
                          </Badge>
                          <Link to={`/feedback/${s.id}`}>
                            <Button variant="secondary" size="sm">
                              Feedback
                              <ChevronRight size={14} />
                            </Button>
                          </Link>
                        </>
                      )}
                      <IconButton
                        size="sm"
                        onClick={() => setDeleteTarget(s)}
                        title="Delete interview session"
                        aria-label={`Delete ${s.topic} interview session`}
                        className="text-subtle hover:text-destructive hover:bg-destructive-soft"
                      >
                        <Trash2 size={15} />
                      </IconButton>
                    </div>
                  </Card>
                </SlitRiseCard>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete interview session?"
        description={
          deleteTarget
            ? `This will permanently delete "${deleteTarget.topic}" and its saved questions, answers, and feedback.`
            : ''
        }
        confirmLabel={deleting ? 'Deleting…' : 'Delete Session'}
        cancelLabel="Cancel"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </PageWrapper>
  );
};

export default HistoryPage;
