import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ExternalLink,
  Plus,
  Trash2,
  Calendar,
  Mic,
  Code2,
  Brain,
  BookOpen,
  FileSearch,
  Building2,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import {
  Badge,
  Button,
  Card,
  Input,
  SectionHeader,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import { useOptimisticMutation } from '@/hooks/useOptimisticMutation';
import SlitRiseText from '@/components/ui/slit-rise-text';

const ALL_STATUSES = [
  'Interested',
  'Preparing',
  'Applied',
  'Online Assessment',
  'Technical Interview',
  'HR Interview',
  'Offer Received',
  'Selected',
  'Rejected',
  'Withdrawn',
];

const OUTCOME_VARIANT = {
  Pending: 'warning',
  Passed: 'success',
  Failed: 'destructive',
  Rescheduled: 'info',
};

const ApplicationDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const optimistic = useOptimisticMutation();

  const [app, setApp] = useState(null);
  const [rounds, setRounds] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [roundForm, setRoundForm] = useState({
    roundType: 'Technical',
    scheduledAt: '',
    mode: 'Online',
    prepNotes: '',
  });

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get(`/applications/${id}`);
      setApp(res.data.application);
      setNotes(res.data.application.notes || '');
      setRounds(res.data.rounds || []);
      setReminders(res.data.reminders || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Application not found.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const updateApp = (patch, msg) => {
    const key = patch.status !== undefined ? `app-status:${id}` : `app-notes:${id}`;
    optimistic.execute({
      key,
      applyOptimistic: () => {
        const snapshot = app;
        setApp((prev) => (prev ? { ...prev, ...patch } : prev));
        return snapshot;
      },
      request: () => axiosInstance.put(`/applications/${id}`, patch),
      onConfirm: (res) => {
        if (res.data?.application) setApp(res.data.application);
        if (msg) showToast(msg, 'success');
      },
      onRollback: (snapshot) => {
        setApp(snapshot);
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

  const handleDeleteApp = async () => {
    try {
      await axiosInstance.delete(`/applications/${id}`);
      showToast('Application deleted.', 'info');
      navigate('/tracker');
    } catch {
      showToast('Failed to delete application.', 'error');
    }
  };

  const handleAddRound = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post(`/applications/${id}/rounds`, roundForm);
      showToast('Interview round added!', 'success');
      setRoundForm({ roundType: 'Technical', scheduledAt: '', mode: 'Online', prepNotes: '' });
      fetchDetail();
    } catch {
      showToast('Could not add round.', 'error');
    }
  };

  const handleRoundOutcome = (roundId, outcome) => {
    const target = rounds.find((r) => r._id === roundId);
    if (!target) return;

    optimistic.execute({
      key: `round-outcome:${roundId}`,
      applyOptimistic: () => {
        const snapshot = target.outcome;
        setRounds((prev) =>
          prev.map((r) => (r._id === roundId ? { ...r, outcome } : r))
        );
        return snapshot;
      },
      request: () =>
        axiosInstance.put(`/applications/${id}/rounds/${roundId}`, { outcome }),
      onConfirm: (res) => {
        if (res.data?.round) {
          setRounds((prev) =>
            prev.map((r) => (r._id === roundId ? res.data.round : r))
          );
        }
      },
      onRollback: (prevOutcome) => {
        setRounds((prev) =>
          prev.map((r) => (r._id === roundId ? { ...r, outcome: prevOutcome } : r))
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

  const handleDeleteRound = (roundId) => {
    optimistic.execute({
      key: `round-delete:${roundId}`,
      dedupe: true,
      applyOptimistic: () => {
        const snapshot = rounds;
        setRounds((prev) => prev.filter((r) => r._id !== roundId));
        return snapshot;
      },
      request: () => axiosInstance.delete(`/applications/${id}/rounds/${roundId}`),
      onConfirm: () => {
        showToast('Interview round deleted.', 'info');
      },
      onRollback: (snapshot) => {
        setRounds(snapshot);
      },
      onError: (info) => {
        showToast(info.message, 'error');
      },
    });
  };

  if (loading) return <PageWrapper><LoadingState message="Loading application…" /></PageWrapper>;
  if (error || !app) return <PageWrapper><ErrorState message={error || 'Not found.'} onRetry={() => navigate('/tracker')} /></PageWrapper>;

  return (
    <PageWrapper>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Link to="/tracker">
            <Button variant="secondary" size="sm"><ChevronLeft size={14} /> Back to Tracker</Button>
          </Link>
          <div className="flex items-center gap-2">
            {app.applicationLink && (
              <a href={app.applicationLink} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary" size="sm">Job Posting <ExternalLink size={13} /></Button>
              </a>
            )}
            <Button variant="destructive" size="sm" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={14} /> Delete
            </Button>
          </div>
        </div>

        {/* Header Card */}
        <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <SlitRiseText
              as="h1"
              text={app.companyName}
              trigger="mount"
              className="font-display text-2xl font-bold text-foreground"
            />
            <p className="text-sm text-muted">
              {app.role} · {app.jobType}{app.location ? ` · ${app.location}` : ''}
            </p>
            <div className="flex items-center gap-3 text-xs text-subtle pt-1 flex-wrap">
              {app.appliedDate && (
                <span>Applied {new Date(app.appliedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              )}
              {app.deadline && (
                <span className="text-warning font-medium">
                  Deadline {new Date(app.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              )}
              {app.source && <span>Source: {app.source}</span>}
            </div>
          </div>

          <div className="shrink-0">
            <label className="block text-[11px] font-medium text-subtle mb-1">Status</label>
            <Select
              value={app.status}
              onChange={(e) => updateApp({ status: e.target.value }, `Status updated to ${e.target.value}`)}
              className="w-48"
            >
              {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left 2 columns: Interview Rounds + Notes */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6 space-y-4">
              <SectionHeader title={`Interview Rounds (${rounds.length})`} description="Track every scheduled round, mode, outcome, and notes" />

              {rounds.length > 0 && (
                <div className="space-y-3">
                  {rounds.map((r) => (
                    <div key={r._id} className="p-4 rounded-xl bg-surface-muted/60 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-primary">Round {r.roundNumber}</span>
                          <span className="text-sm font-semibold text-foreground">{r.roundType}</span>
                          <Badge variant="neutral">{r.mode}</Badge>
                          <Badge variant={OUTCOME_VARIANT[r.outcome] || 'neutral'}>{r.outcome}</Badge>
                        </div>
                        {r.scheduledAt && (
                          <p className="text-xs text-subtle inline-flex items-center gap-1">
                            <Calendar size={12} />
                            {new Date(r.scheduledAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        )}
                        {r.prepNotes && <p className="text-xs text-muted">{r.prepNotes}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Select value={r.outcome} onChange={(e) => handleRoundOutcome(r._id, e.target.value)} className="h-8 text-xs w-32">
                          {['Pending', 'Passed', 'Failed', 'Rescheduled'].map((o) => <option key={o} value={o}>{o}</option>)}
                        </Select>
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteRound(r._id)} className="text-destructive">
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAddRound} className="pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select value={roundForm.roundType} onChange={(e) => setRoundForm({ ...roundForm, roundType: e.target.value })}>
                  {['Online Assessment', 'Technical', 'System Design', 'Managerial', 'HR', 'Other'].map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
                <Input type="datetime-local" value={roundForm.scheduledAt} onChange={(e) => setRoundForm({ ...roundForm, scheduledAt: e.target.value })} />
                <Select value={roundForm.mode} onChange={(e) => setRoundForm({ ...roundForm, mode: e.target.value })}>
                  <option value="Online">Online</option>
                  <option value="Offline">Offline</option>
                </Select>
                <Input placeholder="Prep notes (optional)…" value={roundForm.prepNotes} onChange={(e) => setRoundForm({ ...roundForm, prepNotes: e.target.value })} className="sm:col-span-2" />
                <Button type="submit" size="sm"><Plus size={14} /> Add Round</Button>
              </form>
            </Card>

            <Card className="p-6 space-y-3">
              <SectionHeader title="Personal Notes" />
              <Textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Write referrals, follow-up contacts, or reflections…" />
              <div className="flex justify-end">
                <Button size="sm" onClick={() => updateApp({ notes }, 'Notes saved!')}>Save Notes</Button>
              </div>
            </Card>
          </div>

          {/* Right column: Smart Preparation Integration */}
          <div className="space-y-4">
            <Card className="p-5 space-y-3">
              <SectionHeader title="Smart Preparation" description={`Jump into NexHire modules for ${app.companyName}`} />
              <div className="space-y-2">
                <Link to="/topics" className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-muted/70 hover:bg-surface-muted border border-border text-sm font-medium text-foreground">
                  <Mic size={16} className="text-primary" /> AI Interview Studio
                </Link>
                <Link to="/coding" className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-muted/70 hover:bg-surface-muted border border-border text-sm font-medium text-foreground">
                  <Code2 size={16} className="text-success" /> Coding Arena
                </Link>
                <Link to="/aptitude" className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-muted/70 hover:bg-surface-muted border border-border text-sm font-medium text-foreground">
                  <Brain size={16} className="text-info" /> Aptitude Practice
                </Link>
                <Link to="/learn" className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-muted/70 hover:bg-surface-muted border border-border text-sm font-medium text-foreground">
                  <BookOpen size={16} className="text-warning" /> Knowledge Hub
                </Link>
                <Link to="/resume" className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-muted/70 hover:bg-surface-muted border border-border text-sm font-medium text-foreground">
                  <FileSearch size={16} className="text-primary" /> Resume Analyzer
                </Link>
                <Link to="/companies" className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-muted/70 hover:bg-surface-muted border border-border text-sm font-medium text-foreground">
                  <Building2 size={16} className="text-subtle" /> Company Prep Hub
                </Link>
              </div>
            </Card>

            {reminders.length > 0 && (
              <Card className="p-5 space-y-2">
                <SectionHeader title="Linked Reminders" />
                {reminders.map((r) => (
                  <p key={r._id} className="text-xs text-muted">
                    • {r.title} ({new Date(r.dueAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})
                  </p>
                ))}
              </Card>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this application?"
        description="This permanently removes this application along with its interview rounds and reminders."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleDeleteApp}
        onCancel={() => setConfirmDelete(false)}
      />
    </PageWrapper>
  );
};

export default ApplicationDetailPage;
