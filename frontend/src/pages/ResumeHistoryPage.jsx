import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, FileText, Trash2, ChevronRight, Calendar } from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { Badge, Button, Card, PageHeader } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import SlitRiseText from '@/components/ui/slit-rise-text';

const ResumeHistoryPage = () => {
  const { showToast } = useToast();
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get('/resume/history');
      setAnalyses(res.data.analyses || []);
    } catch {
      setError('Could not load resume analysis history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await axiosInstance.delete(`/resume/${deleteTarget}`);
      setAnalyses((prev) => prev.filter((a) => a._id !== deleteTarget));
      showToast('Analysis deleted.', 'info');
    } catch {
      showToast('Could not delete analysis.', 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading analysis history…" />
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
              text="Resume Analysis History"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description="Compare previous evaluations, track score improvements, or remove old reports."
          action={
            <Link to="/resume">
              <Button variant="secondary" size="sm">
                <ChevronLeft size={14} />
                New Analysis
              </Button>
            </Link>
          }
        />

        <Card className="overflow-hidden">
          {analyses.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No resume analyses yet"
              description="Upload your PDF or DOCX resume to generate your first scored analysis."
              action={
                <Link to="/resume">
                  <Button size="sm">Analyze Resume</Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-border">
              {analyses.map((a) => (
                <div
                  key={a._id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-muted/40 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-semibold text-sm text-foreground truncate">
                        {a.fileName}
                      </span>
                      <Badge variant="neutral" className="uppercase text-[10px]">
                        {a.fileType}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted">{a.targetRole}</p>
                    <p className="text-xs text-subtle inline-flex items-center gap-1">
                      <Calendar size={12} />
                      {new Date(a.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <Badge variant={a.scores?.overall >= 75 ? 'success' : a.scores?.overall >= 50 ? 'warning' : 'destructive'}>
                      {a.scores?.overall ?? 0}/100
                    </Badge>
                    <Badge variant="primary">
                      ATS {a.scores?.atsCompatibility ?? 0}
                    </Badge>
                    <Link to={`/resume/${a._id}`}>
                      <Button variant="secondary" size="sm">
                        Open
                        <ChevronRight size={13} />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(a._id)}
                      aria-label="Delete analysis"
                      className="text-destructive hover:bg-destructive-soft"
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this resume analysis?"
        description="This permanently removes the saved analysis report from your history."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </PageWrapper>
  );
};

export default ResumeHistoryPage;
