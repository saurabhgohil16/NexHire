import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Clock, Calendar, Brain, ChevronRight } from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import { Badge, Button, Card, PageHeader } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import SlitRiseText from '@/components/ui/slit-rise-text';

const formatTime = (sec = 0) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
};

const AptitudeHistoryPage = () => {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get('/aptitude/history');
      setAttempts(res.data.attempts || []);
    } catch {
      setError('Could not load aptitude test history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading test history…" />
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
              text="Aptitude Test History"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description="Review previous timed mock tests, resume unfinished attempts, and inspect explanations."
          action={
            <Link to="/aptitude">
              <Button variant="secondary" size="sm">
                <ChevronLeft size={14} />
                Back to Aptitude
              </Button>
            </Link>
          }
        />

        <Card className="overflow-hidden">
          {attempts.length === 0 ? (
            <EmptyState
              icon={Brain}
              title="No attempts yet"
              description="Start a timed mock test or topic-wise practice set to build your history."
              action={
                <Link to="/aptitude">
                  <Button size="sm">Start Practice</Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-border">
              {attempts.map((a) => {
                const isActive = a.status === 'in_progress';
                const accVariant =
                  a.accuracyPercent >= 75
                    ? 'success'
                    : a.accuracyPercent >= 50
                    ? 'warning'
                    : 'destructive';

                return (
                  <div
                    key={a._id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-muted/40 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-semibold text-sm text-foreground">
                          {a.title}
                        </span>
                        <Badge variant="neutral" className="capitalize">{a.mode}</Badge>
                        {isActive && <Badge variant="info">In Progress</Badge>}
                        {a.status === 'expired' && <Badge variant="warning">Auto-submitted</Badge>}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-subtle flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} />
                          {new Date(a.startedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                        {!isActive && (
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} />
                            {formatTime(a.timeTakenSeconds)}
                          </span>
                        )}
                        <span className="tabular-nums">{a.totalQuestions} Qs</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {!isActive && (
                        <>
                          <span className="text-sm font-bold text-foreground tabular-nums">
                            {a.score}/{a.totalQuestions}
                          </span>
                          <Badge variant={accVariant}>{a.accuracyPercent}%</Badge>
                        </>
                      )}
                      <Link
                        to={
                          isActive
                            ? `/aptitude/test/${a._id}`
                            : `/aptitude/result/${a._id}`
                        }
                      >
                        <Button variant={isActive ? 'primary' : 'secondary'} size="sm">
                          {isActive ? 'Resume' : 'Review'}
                          <ChevronRight size={14} />
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </PageWrapper>
  );
};

export default AptitudeHistoryPage;
