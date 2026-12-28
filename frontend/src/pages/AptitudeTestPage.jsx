import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  Send,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { Badge, Button, Card, ProgressBar } from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import OptimisticStatus from '@/components/ui/OptimisticStatus';
import { createVersionTracker, MUTATION_STATUS } from '@/lib/optimistic';
import { cn } from '@/lib/utils';

const formatClock = (sec) => {
  const s = Math.max(0, sec);
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const rem = String(s % 60).padStart(2, '0');
  return `${mins}:${rem}`;
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const AptitudeTestPage = () => {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [meta, setMeta] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({}); // { [questionId]: { selectedIndex, markedForReview } }
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const answersRef = useRef({});
  const submittedRef = useRef(false);
  const saveTrackerRef = useRef(null);
  if (!saveTrackerRef.current) saveTrackerRef.current = createVersionTracker();
  const [saveStatus, setSaveStatus] = useState(MUTATION_STATUS.IDLE);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const toAnswerArray = (mapObj, qList) =>
    qList.map((q) => ({
      questionId: q.id,
      selectedIndex: mapObj[q.id]?.selectedIndex ?? null,
      markedForReview: Boolean(mapObj[q.id]?.markedForReview),
    }));

  const submitTest = useCallback(
    async (isAuto = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      setConfirmOpen(false);
      try {
        const res = await axiosInstance.post(`/aptitude/attempts/${attemptId}/submit`, {
          answers: toAnswerArray(answersRef.current, questions),
        });
        if (isAuto) {
          showToast('Time is up — your test was submitted automatically.', 'info');
        }
        navigate(`/aptitude/result/${attemptId}`, {
          replace: true,
          state: { attempt: res.data.attempt, review: res.data.review },
        });
      } catch (err) {
        submittedRef.current = false;
        showToast(err.response?.data?.message || 'Failed to submit test.', 'error');
      } finally {
        setSubmitting(false);
      }
    },
    [attemptId, navigate, questions, showToast]
  );

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axiosInstance.get(`/aptitude/attempts/${attemptId}`);
        const att = res.data.attempt;
        if (att.status !== 'in_progress') {
          navigate(`/aptitude/result/${attemptId}`, {
            replace: true,
            state: { attempt: att, review: res.data.review },
          });
          return;
        }
        const qs = res.data.questions || [];
        const initMap = {};
        (att.answers || []).forEach((a) => {
          initMap[String(a.questionId)] = {
            selectedIndex: a.selectedIndex ?? null,
            markedForReview: Boolean(a.markedForReview),
          };
        });
        setMeta(att);
        setQuestions(qs);
        setAnswers(initMap);
        setRemaining(att.remainingSeconds || 0);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load test attempt.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [attemptId, navigate]);

  // Countdown timer with automatic submission
  useEffect(() => {
    if (loading || error || !meta) return;
    if (remaining <= 0) {
      if (questions.length > 0 && !submittedRef.current) {
        submitTest(true);
      }
      return;
    }
    const timer = setInterval(() => {
      setRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, error, meta, remaining, questions.length, submitTest]);

  const persistProgress = useCallback(
    (nextMap) => {
      if (submittedRef.current) return;
      const version = saveTrackerRef.current.next('save');
      setSaveStatus(MUTATION_STATUS.PENDING);

      axiosInstance
        .patch(`/aptitude/attempts/${attemptId}/save`, {
          answers: toAnswerArray(nextMap, questions),
        })
        .then(() => {
          if (saveTrackerRef.current.isLatest('save', version)) {
            setSaveStatus(MUTATION_STATUS.CONFIRMED);
            setTimeout(() => {
              if (saveTrackerRef.current.isLatest('save', version)) {
                setSaveStatus(MUTATION_STATUS.IDLE);
              }
            }, 1500);
          }
        })
        .catch(() => {
          if (saveTrackerRef.current.isLatest('save', version)) {
            setSaveStatus(MUTATION_STATUS.FAILED);
          }
        });
    },
    [attemptId, questions]
  );

  const selectOption = (qId, optIdx) => {
    setAnswers((prev) => {
      const next = {
        ...prev,
        [qId]: {
          selectedIndex: optIdx,
          markedForReview: Boolean(prev[qId]?.markedForReview),
        },
      };
      persistProgress(next);
      return next;
    });
  };

  const toggleReview = (qId) => {
    setAnswers((prev) => {
      const next = {
        ...prev,
        [qId]: {
          selectedIndex: prev[qId]?.selectedIndex ?? null,
          markedForReview: !prev[qId]?.markedForReview,
        },
      };
      persistProgress(next);
      return next;
    });
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading test session…" />
      </PageWrapper>
    );
  }

  if (error || !meta || questions.length === 0) {
    return (
      <PageWrapper>
        <ErrorState message={error || 'Test not found.'} onRetry={() => navigate('/aptitude')} />
      </PageWrapper>
    );
  }

  const currentQ = questions[currentIdx];
  const currentAns = answers[currentQ.id] || { selectedIndex: null, markedForReview: false };
  const answeredCount = questions.filter(
    (q) => answers[q.id]?.selectedIndex !== null && answers[q.id]?.selectedIndex !== undefined
  ).length;
  const markedCount = questions.filter((q) => answers[q.id]?.markedForReview).length;
  const lowTime = remaining <= 60;

  return (
    <PageWrapper>
      <div className="space-y-5">
        {/* Test Header */}
        <Card className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display font-bold text-base text-foreground truncate">
              {meta.title}
            </h1>
            <p className="text-xs text-subtle mt-0.5 tabular-nums">
              Answered {answeredCount} of {questions.length} · Marked {markedCount}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0 flex-wrap justify-end">
            <OptimisticStatus
              status={saveStatus}
              pendingLabel="Syncing…"
              confirmedLabel="Synced"
              failedLabel="Unsaved"
              onRetry={() => persistProgress(answersRef.current)}
            />
            <Badge
              variant={lowTime ? 'destructive' : 'primary'}
              className={cn('px-3 py-1 font-mono text-sm tabular-nums', lowTime && 'animate-pulse')}
            >
              <Clock size={14} />
              {formatClock(remaining)}
            </Badge>
            <Button onClick={() => setConfirmOpen(true)} loading={submitting}>
              <Send size={14} />
              Submit
            </Button>
          </div>
        </Card>

        <ProgressBar value={answeredCount} max={questions.length} />

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-start">
          {/* Active Question Panel */}
          <Card className="lg:col-span-3 p-6 sm:p-7 space-y-6">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="primary">Question {currentIdx + 1} / {questions.length}</Badge>
                <Badge variant="neutral">{currentQ.category}</Badge>
                <Badge variant="neutral" className="capitalize">{currentQ.difficulty}</Badge>
              </div>
              <Button
                variant={currentAns.markedForReview ? 'soft' : 'secondary'}
                size="sm"
                onClick={() => toggleReview(currentQ.id)}
              >
                <Flag size={13} />
                {currentAns.markedForReview ? 'Marked for Review' : 'Mark for Review'}
              </Button>
            </div>

            <p className="text-base font-medium text-foreground leading-relaxed">
              {currentQ.prompt}
            </p>

            <div className="space-y-3">
              {currentQ.options.map((opt, idx) => {
                const selected = currentAns.selectedIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectOption(currentQ.id, idx)}
                    className={cn(
                      'w-full flex items-center gap-3.5 text-left px-4 py-3.5 rounded-xl text-sm',
                      selected
                        ? 'neu-option-active text-foreground font-medium'
                        : 'neu-option text-foreground'
                    )}
                  >
                    <span
                      className={cn(
                        'w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 border',
                        selected
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-surface-muted text-muted border-border'
                      )}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="leading-snug">{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border">
              <Button
                variant="secondary"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={15} />
                Previous
              </Button>
              {currentIdx < questions.length - 1 ? (
                <Button onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}>
                  Next
                  <ChevronRight size={15} />
                </Button>
              ) : (
                <Button onClick={() => setConfirmOpen(true)} loading={submitting}>
                  <Send size={14} />
                  Finish &amp; Submit
                </Button>
              )}
            </div>
          </Card>

          {/* Question Palette */}
          <Card className="p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-foreground">Question Palette</h2>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const ans = answers[q.id];
                const isAnswered = ans?.selectedIndex !== null && ans?.selectedIndex !== undefined;
                const isMarked = Boolean(ans?.markedForReview);
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={cn(
                      'h-9 rounded-lg text-xs font-semibold border transition-all tabular-nums',
                      isCurrent && 'ring-2 ring-primary ring-offset-1 ring-offset-surface',
                      isMarked
                        ? 'bg-warning-soft text-warning border-warning/40'
                        : isAnswered
                        ? 'bg-success-soft text-success border-success/40'
                        : 'bg-surface-muted text-muted border-border hover:border-border-strong'
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="space-y-1.5 text-[11px] text-muted pt-3 border-t border-border">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-success-soft border border-success/40" /> Answered
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-warning-soft border border-warning/40" /> Marked for Review
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-surface-muted border border-border" /> Unanswered
              </div>
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit this test?"
        description={`You have answered ${answeredCount} of ${questions.length} questions (${questions.length - answeredCount} unanswered). Once submitted, your answers will be graded immediately.`}
        confirmLabel="Submit Test"
        cancelLabel="Continue Test"
        onConfirm={() => submitTest(false)}
        onCancel={() => setConfirmOpen(false)}
      />
    </PageWrapper>
  );
};

export default AptitudeTestPage;
