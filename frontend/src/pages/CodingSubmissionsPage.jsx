import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Code2, Eye, X, Clock, Cpu } from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import { Badge, Button, Card, PageHeader, Select } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import SlitRiseText from '@/components/ui/slit-rise-text';

const STATUS_META = {
  accepted: { label: 'Accepted', variant: 'success' },
  wrong_answer: { label: 'Wrong Answer', variant: 'destructive' },
  compilation_error: { label: 'Compilation Error', variant: 'destructive' },
  runtime_error: { label: 'Runtime Error', variant: 'destructive' },
  time_limit_exceeded: { label: 'TLE', variant: 'warning' },
  error: { label: 'Error', variant: 'destructive' },
};

const CodingSubmissionsPage = () => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedSub, setSelectedSub] = useState(null);
  const [loadingCode, setLoadingCode] = useState(false);

  const fetchSubmissions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = statusFilter !== 'ALL' ? `?status=${statusFilter}` : '';
      const res = await axiosInstance.get(`/coding/submissions${qs}`);
      setSubmissions(res.data.submissions || []);
    } catch {
      setError('Could not load submission history.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  const openSubmission = async (id) => {
    setLoadingCode(true);
    try {
      const res = await axiosInstance.get(`/coding/submissions/${id}`);
      setSelectedSub(res.data.submission);
    } catch {
      // ignore
    } finally {
      setLoadingCode(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading submissions…" />
      </PageWrapper>
    );
  }

  if (error) {
    return (
      <PageWrapper>
        <ErrorState message={error} onRetry={fetchSubmissions} />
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
              text="Submission History"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description="Review your past Coding Arena attempts, test pass counts, and submitted code."
          action={
            <Link to="/coding">
              <Button variant="secondary" size="sm">
                <ChevronLeft size={14} />
                Back to Arena
              </Button>
            </Link>
          }
        />

        <div className="flex justify-end">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-48"
            aria-label="Filter submissions by status"
          >
            <option value="ALL">All Statuses</option>
            <option value="accepted">Accepted</option>
            <option value="wrong_answer">Wrong Answer</option>
            <option value="compilation_error">Compilation Error</option>
            <option value="runtime_error">Runtime Error</option>
            <option value="time_limit_exceeded">Time Limit Exceeded</option>
          </Select>
        </div>

        <Card className="overflow-hidden">
          {submissions.length === 0 ? (
            <EmptyState
              icon={Code2}
              title="No submissions yet"
              description="Submitted solutions evaluated by the sandboxed provider will appear here."
              action={
                <Link to="/coding">
                  <Button size="sm">Explore Problems</Button>
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-muted/50 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                    <th className="py-3 px-5">Problem</th>
                    <th className="py-3 px-4">Language</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Tests</th>
                    <th className="py-3 px-4 hidden md:table-cell">Submitted</th>
                    <th className="py-3 px-5 text-right">Code</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {submissions.map((sub) => {
                    const meta = STATUS_META[sub.status] || STATUS_META.error;
                    return (
                      <tr key={sub._id} className="hover:bg-surface-muted/40 transition-colors">
                        <td className="py-3.5 px-5">
                          <Link
                            to={`/coding/${sub.problemSlug}`}
                            className="font-semibold text-foreground hover:text-primary transition-colors"
                          >
                            {sub.problemTitle}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 capitalize text-muted">{sub.language}</td>
                        <td className="py-3.5 px-4">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                          {sub.passedCount}/{sub.totalCount}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-subtle hidden md:table-cell">
                          {new Date(sub.submittedAt).toLocaleString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={loadingCode}
                            onClick={() => openSubmission(sub._id)}
                          >
                            <Eye size={13} />
                            View
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Submission Code Modal */}
      {selectedSub && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedSub(null)}
        >
          <Card
            className="w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-elevated"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div>
                <h2 className="font-display font-bold text-base text-foreground">
                  {selectedSub.problemTitle}
                </h2>
                <div className="flex items-center gap-3 text-xs text-muted mt-1">
                  <Badge variant={(STATUS_META[selectedSub.status] || STATUS_META.error).variant}>
                    {(STATUS_META[selectedSub.status] || STATUS_META.error).label}
                  </Badge>
                  <span className="capitalize">{selectedSub.language}</span>
                  {selectedSub.executionTimeMs !== null && (
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} /> {selectedSub.executionTimeMs} ms
                    </span>
                  )}
                  {selectedSub.memoryKb !== null && (
                    <span className="inline-flex items-center gap-1">
                      <Cpu size={12} /> {Math.round(selectedSub.memoryKb / 1024)} MB
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSub(null)}
                className="text-subtle hover:text-foreground transition-colors"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-auto bg-background">
              <pre className="text-xs font-mono text-foreground whitespace-pre-wrap leading-6">
                {selectedSub.code}
              </pre>
            </div>
          </Card>
        </div>
      )}
    </PageWrapper>
  );
};

export default CodingSubmissionsPage;

