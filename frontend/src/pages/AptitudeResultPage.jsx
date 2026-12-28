import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  History,
  AlertTriangle,
  MinusCircle,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  ProgressBar,
  ProgressRing,
  SectionHeader,
} from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import { cn } from '@/lib/utils';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const formatTime = (sec = 0) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
};

const AptitudeResultPage = () => {
  const { attemptId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const stateData = location.state || {};
  const [attempt, setAttempt] = useState(stateData.attempt || null);
  const [review, setReview] = useState(stateData.review || []);
  const [loading, setLoading] = useState(!stateData.attempt);
  const [error, setError] = useState('');

  useEffect(() => {
    if (attempt) return;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axiosInstance.get(`/aptitude/attempts/${attemptId}`);
        if (res.data.attempt?.status === 'in_progress') {
          navigate(`/aptitude/test/${attemptId}`, { replace: true });
          return;
        }
        setAttempt(res.data.attempt);
        setReview(res.data.review || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load test results.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [attempt, attemptId, navigate]);

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading test results…" />
      </PageWrapper>
    );
  }

  if (error || !attempt) {
    return (
      <PageWrapper>
        <ErrorState message={error || 'Results unavailable.'} onRetry={() => navigate('/aptitude/history')} />
      </PageWrapper>
    );
  }

  const accVariant =
    attempt.accuracyPercent >= 75
      ? 'success'
      : attempt.accuracyPercent >= 50
      ? 'warning'
      : 'destructive';

  return (
    <PageWrapper>
      <div className="max-w-3xl mx-auto space-y-6">
        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text="Test Results"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description={attempt.title}
          action={
            <Badge variant={accVariant}>
              {attempt.status === 'expired' ? 'Auto-submitted' : 'Completed'}
            </Badge>
          }
        />

        {/* Summary Hero */}
        <SlitRiseCard trigger="mount">
          <Card className="overflow-hidden">
            <div className="py-8 px-6 text-center">
              <div className="flex justify-center mb-4">
                <ProgressRing
                  score={attempt.accuracyPercent}
                  max={100}
                  size={108}
                  strokeWidth={7}
                  label={`${attempt.accuracyPercent}%`}
                />
              </div>
              <h2 className="font-display text-3xl font-bold text-foreground tabular-nums">
                {attempt.score} <span className="text-lg text-subtle font-normal">/ {attempt.totalQuestions}</span>
              </h2>
              <p className="text-sm text-muted mt-1 inline-flex items-center gap-1.5">
                <Clock size={14} /> Time taken: {formatTime(attempt.timeTakenSeconds)}
              </p>
            </div>

            <div className="grid grid-cols-3 divide-x divide-border border-t border-border bg-surface-muted/40">
              <div className="py-4 text-center">
                <p className="font-display text-lg font-bold text-success tabular-nums">
                  {attempt.correctCount}
                </p>
                <p className="text-xs text-subtle">Correct</p>
              </div>
              <div className="py-4 text-center">
                <p className="font-display text-lg font-bold text-destructive tabular-nums">
                  {attempt.incorrectCount}
                </p>
                <p className="text-xs text-subtle">Incorrect</p>
              </div>
              <div className="py-4 text-center">
                <p className="font-display text-lg font-bold text-muted tabular-nums">
                  {attempt.unansweredCount}
                </p>
                <p className="text-xs text-subtle">Unanswered</p>
              </div>
            </div>
          </Card>
        </SlitRiseCard>

        {/* Category Breakdown */}
        {attempt.categoryBreakdown?.length > 0 && (
          <Card className="p-6 space-y-4">
            <SectionHeader title="Category Breakdown" />
            <div className="space-y-3">
              {attempt.categoryBreakdown.map((cb) => (
                <div key={cb.category}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-foreground">{cb.category}</span>
                    <span className="text-muted tabular-nums">
                      {cb.correct}/{cb.total} ({cb.accuracy}%)
                    </span>
                  </div>
                  <ProgressBar value={cb.accuracy} max={100} />
                </div>
              ))}
            </div>
            {attempt.weakTopics?.length > 0 && (
              <div className="pt-3 border-t border-border flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-warning inline-flex items-center gap-1">
                  <AlertTriangle size={13} /> Needs revision:
                </span>
                {attempt.weakTopics.map((t) => (
                  <Badge key={t} variant="warning">{t}</Badge>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* Question-by-Question Review */}
        <section className="space-y-3">
          <SectionHeader title="Answer Review & Explanations" />
          {review.map((q, idx) => {
            const isUnanswered = q.selectedIndex === null || q.selectedIndex === undefined;
            return (
              <SlitRiseCard key={q.id || idx} delay={Math.min(idx * 0.03, 0.2)}>
                <Card className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-subtle">Q{idx + 1}</span>
                      <Badge variant="neutral">{q.category}</Badge>
                      <Badge variant="neutral">{q.topic}</Badge>
                    </div>
                    {isUnanswered ? (
                      <Badge variant="neutral"><MinusCircle size={12} /> Unanswered</Badge>
                    ) : q.isCorrect ? (
                      <Badge variant="success"><CheckCircle2 size={12} /> Correct</Badge>
                    ) : (
                      <Badge variant="destructive"><XCircle size={12} /> Incorrect</Badge>
                    )}
                  </div>

                  <p className="text-sm font-medium text-foreground leading-relaxed">{q.prompt}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {q.options.map((opt, optIdx) => {
                      const isCorrectOpt = optIdx === q.correctIndex;
                      const isSelectedOpt = optIdx === q.selectedIndex;
                      return (
                        <div
                          key={optIdx}
                          className={cn(
                            'px-3 py-2 rounded-lg border flex items-center gap-2',
                            isCorrectOpt
                              ? 'bg-success-soft border-success/40 text-foreground font-medium'
                              : isSelectedOpt
                              ? 'bg-destructive-soft border-destructive/40 text-destructive'
                              : 'bg-surface-muted/50 border-border text-muted'
                          )}
                        >
                          <span className="font-bold">{OPTION_LETTERS[optIdx]}.</span>
                          <span>{opt}</span>
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="bg-primary-soft/50 border border-primary/20 rounded-xl p-3 text-xs text-foreground leading-relaxed">
                      <strong className="text-primary">Explanation:</strong> {q.explanation}
                    </div>
                  )}
                </Card>
              </SlitRiseCard>
            );
          })}
        </section>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link to="/aptitude" className="flex-1">
            <Button size="lg" className="w-full">
              <RotateCcw size={16} />
              Take Another Test
            </Button>
          </Link>
          <Link to="/aptitude/history" className="flex-1">
            <Button size="lg" variant="secondary" className="w-full">
              <History size={16} />
              Test History
            </Button>
          </Link>
        </div>
      </div>
    </PageWrapper>
  );
};

export default AptitudeResultPage;
