import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  ChevronDown,
  HelpCircle,
  Sparkles,
  XCircle,
  Lightbulb,
  ArrowRight,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import CodeBlock from '@/components/learn/CodeBlock';
import { Badge, Button, Card, SectionHeader } from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import OptimisticStatus from '@/components/ui/OptimisticStatus';
import { useOptimisticMutation } from '@/hooks/useOptimisticMutation';
import SlitRiseText from '@/components/ui/slit-rise-text';
import { cn } from '@/lib/utils';

const LEVEL_META = {
  beginner: { label: 'Beginner', variant: 'success' },
  intermediate: { label: 'Intermediate', variant: 'warning' },
  advanced: { label: 'Advanced', variant: 'destructive' },
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const KnowledgeTopicPage = () => {
  const { slug } = useParams();
  const { showToast } = useToast();
  const optimistic = useOptimisticMutation();

  const [topic, setTopic] = useState(null);
  const [progress, setProgress] = useState({ completed: false, bookmarked: false, bestQuizScore: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [openQA, setOpenQA] = useState({ 0: true });
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [grading, setGrading] = useState(false);

  const fetchTopic = useCallback(async () => {
    setLoading(true);
    setError('');
    setQuizAnswers({});
    setQuizResult(null);
    try {
      const res = await axiosInstance.get(`/learn/topics/${slug}`);
      setTopic(res.data.topic);
      setProgress(res.data.progress || { completed: false, bookmarked: false, bestQuizScore: null });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load topic.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchTopic();
  }, [fetchTopic]);

  const handleToggleBookmark = () => {
    const nextBookmarked = !progress.bookmarked;
    optimistic.execute({
      key: `learn-bookmark:${slug}`,
      applyOptimistic: () => {
        const snapshot = progress.bookmarked;
        setProgress((prev) => ({ ...prev, bookmarked: nextBookmarked }));
        return snapshot;
      },
      request: () => axiosInstance.patch(`/learn/topics/${slug}/bookmark`),
      onConfirm: (res) => {
        const confirmed = Boolean(res.data?.bookmarked);
        setProgress((prev) => ({ ...prev, bookmarked: confirmed }));
        showToast(confirmed ? 'Topic bookmarked.' : 'Bookmark removed.', 'info');
      },
      onRollback: (snapshot) => {
        setProgress((prev) => ({ ...prev, bookmarked: snapshot }));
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

  const handleToggleComplete = () => {
    const nextCompleted = !progress.completed;
    optimistic.execute({
      key: `learn-complete:${slug}`,
      applyOptimistic: () => {
        const snapshot = progress.completed;
        setProgress((prev) => ({ ...prev, completed: nextCompleted }));
        return snapshot;
      },
      request: () => axiosInstance.patch(`/learn/topics/${slug}/complete`),
      onConfirm: (res) => {
        const confirmed = Boolean(res.data?.completed);
        setProgress((prev) => ({ ...prev, completed: confirmed }));
        showToast(
          confirmed ? 'Marked as completed!' : 'Moved back to in-progress.',
          'success'
        );
      },
      onRollback: (snapshot) => {
        setProgress((prev) => ({ ...prev, completed: snapshot }));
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

  const handleSubmitQuiz = async () => {
    if (!topic?.quiz?.length) return;
    setGrading(true);
    try {
      const answersArr = topic.quiz.map((_, i) =>
        quizAnswers[i] !== undefined ? quizAnswers[i] : null
      );
      const res = await axiosInstance.post(`/learn/topics/${slug}/quiz`, { answers: answersArr });
      setQuizResult(res.data);
      setProgress((prev) => ({ ...prev, bestQuizScore: res.data.bestQuizScore }));
      showToast(`Quiz score: ${res.data.score}/${res.data.total} (${res.data.percent}%)`, res.data.percent >= 60 ? 'success' : 'info');
    } catch {
      showToast('Could not grade quiz.', 'error');
    } finally {
      setGrading(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading guide…" />
      </PageWrapper>
    );
  }

  if (error || !topic) {
    return (
      <PageWrapper>
        <ErrorState message={error || 'Topic not found.'} onRetry={fetchTopic} />
      </PageWrapper>
    );
  }

  const lvl = LEVEL_META[topic.level] || LEVEL_META.beginner;

  return (
    <PageWrapper>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Navigation & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link to="/learn">
            <Button variant="secondary" size="sm">
              <ChevronLeft size={14} />
              Back to Knowledge Hub
            </Button>
          </Link>
          <div className="flex items-center gap-2 flex-wrap">
            <OptimisticStatus
              status={
                optimistic.isPending(`learn-complete:${slug}`) ||
                optimistic.isPending(`learn-bookmark:${slug}`)
                  ? 'pending'
                  : optimistic.getStatus(`learn-complete:${slug}`) !== 'idle'
                  ? optimistic.getStatus(`learn-complete:${slug}`)
                  : optimistic.getStatus(`learn-bookmark:${slug}`)
              }
              onRetry={() => {
                if (optimistic.getStatus(`learn-complete:${slug}`) === 'reverted') {
                  optimistic.retry(`learn-complete:${slug}`);
                } else {
                  optimistic.retry(`learn-bookmark:${slug}`);
                }
              }}
            />
            <Button
              variant={progress.bookmarked ? 'soft' : 'secondary'}
              size="sm"
              onClick={handleToggleBookmark}
            >
              <Bookmark size={14} className={progress.bookmarked ? 'fill-current' : ''} />
              {progress.bookmarked ? 'Bookmarked' : 'Bookmark'}
            </Button>
            <Button
              variant={progress.completed ? 'secondary' : 'primary'}
              size="sm"
              onClick={handleToggleComplete}
            >
              <CheckCircle2 size={14} className={progress.completed ? 'text-success' : ''} />
              {progress.completed ? 'Completed' : 'Mark Complete'}
            </Button>
          </div>
        </div>

        {/* Article Header */}
        <Card className="p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="primary">{topic.category}</Badge>
            <Badge variant="neutral">{topic.subject}</Badge>
            <Badge variant={lvl.variant}>{lvl.label}</Badge>
            <span className="text-xs text-subtle inline-flex items-center gap-1 ml-1">
              <Clock size={12} /> {topic.readMinutes} min read
            </span>
          </div>
          <SlitRiseText
            as="h1"
            text={topic.title}
            trigger="mount"
            staggerDuration={0.016}
            className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight"
          />
          <p className="text-sm sm:text-base text-muted leading-relaxed">{topic.summary}</p>
        </Card>

        {/* Concept Sections */}
        <div className="space-y-4">
          {(topic.sections || []).map((sec, idx) => (
            <Card key={idx} className="p-6 sm:p-7 space-y-4">
              <h2 className="font-display text-lg font-bold text-foreground">{sec.heading}</h2>
              <p className="text-sm sm:text-[15px] text-foreground/90 leading-relaxed whitespace-pre-line">
                {sec.body}
              </p>
              {sec.codeExample && (
                <CodeBlock code={sec.codeExample} language={sec.language || 'text'} />
              )}
            </Card>
          ))}
        </div>

        {/* Interview Q&A */}
        {topic.interviewQA?.length > 0 && (
          <Card className="p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2">
              <HelpCircle size={18} className="text-primary" />
              <SectionHeader
                title="Frequently Asked Interview Questions"
                description="Click a question to reveal a concise, interview-ready answer"
              />
            </div>
            <div className="divide-y divide-border border-t border-border">
              {topic.interviewQA.map((qa, idx) => {
                const isOpen = Boolean(openQA[idx]);
                return (
                  <div key={idx} className="py-3.5">
                    <button
                      type="button"
                      onClick={() => setOpenQA((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                      className="w-full flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-foreground">{qa.question}</span>
                        {qa.frequent && <Badge variant="warning">Frequent</Badge>}
                      </div>
                      <ChevronDown
                        size={16}
                        className={cn('text-subtle shrink-0 transition-transform', isOpen && 'rotate-180')}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-sm text-muted leading-relaxed">{qa.answer}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Quick Topic Quiz */}
        {topic.quiz?.length > 0 && (
          <Card className="p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-primary" />
                <SectionHeader
                  title="Quick Knowledge Check"
                  description="Graded server-side with instant explanations"
                />
              </div>
              {progress.bestQuizScore !== null && (
                <Badge variant="success">Best: {progress.bestQuizScore}%</Badge>
              )}
            </div>

            <div className="space-y-6">
              {topic.quiz.map((q, qIdx) => {
                const resultItem = quizResult?.results?.[qIdx];
                return (
                  <div key={qIdx} className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        {qIdx + 1}. {q.prompt}
                      </p>
                      {resultItem && (
                        resultItem.isCorrect ? (
                          <Badge variant="success"><CheckCircle2 size={12} /> Correct</Badge>
                        ) : (
                          <Badge variant="destructive"><XCircle size={12} /> Incorrect</Badge>
                        )
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const isSelected = quizAnswers[qIdx] === oIdx;
                        const isCorrectOpt = resultItem && resultItem.correctIndex === oIdx;
                        const isWrongSelected = resultItem && isSelected && !resultItem.isCorrect;

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                            className={cn(
                              'flex items-center gap-2.5 text-left px-3.5 py-2.5 rounded-xl text-xs sm:text-sm',
                              isCorrectOpt
                                ? 'neu-option-active text-foreground font-medium'
                                : isWrongSelected
                                ? 'bg-destructive-soft border border-destructive/50 text-destructive'
                                : isSelected
                                ? 'neu-option-active text-primary font-medium'
                                : 'neu-option text-foreground'
                            )}
                          >
                            <span className="font-bold">{OPTION_LETTERS[oIdx]}.</span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {resultItem?.explanation && (
                      <p className="text-xs text-muted bg-primary-soft/50 border border-primary/20 rounded-xl px-3.5 py-2.5">
                        <strong className="text-primary">Explanation:</strong> {resultItem.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border">
              {quizResult ? (
                <p className="text-sm font-semibold text-foreground">
                  Score: {quizResult.score}/{quizResult.total} ({quizResult.percent}%)
                </p>
              ) : (
                <span className="text-xs text-subtle">Select an option for each question</span>
              )}
              <Button onClick={handleSubmitQuiz} loading={grading}>
                {quizResult ? 'Retake & Grade' : 'Check Answers'}
              </Button>
            </div>
          </Card>
        )}

        {/* Key Takeaways */}
        {topic.keyTakeaways?.length > 0 && (
          <Card className="p-6 sm:p-7 space-y-3 bg-primary-soft/25 border-primary/20">
            <div className="flex items-center gap-2">
              <Lightbulb size={18} className="text-primary shrink-0" />
              <SectionHeader title="Key Takeaways" />
            </div>
            <ul className="space-y-2 text-sm text-foreground/90">
              {topic.keyTakeaways.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 size={15} className="text-primary mt-0.5 shrink-0" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* Related Published Topics */}
        {topic.relatedTopics?.length > 0 && (
          <Card className="p-6 sm:p-7 space-y-4">
            <SectionHeader
              title="Related Topics"
              description="Continue building connected placement fundamentals"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {topic.relatedTopics.map((rel) => {
                const relLvl = LEVEL_META[rel.level] || LEVEL_META.beginner;
                return (
                  <Link
                    key={rel.slug}
                    to={`/learn/${rel.slug}`}
                    className="group p-4 rounded-xl border border-border bg-surface-muted/40 hover:border-primary/40 hover:bg-surface-muted/80 transition-colors flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant="neutral">{rel.subject}</Badge>
                        <Badge variant={relLvl.variant}>{relLvl.label}</Badge>
                      </div>
                      <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                        {rel.title}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                      Read guide <ArrowRight size={12} />
                    </span>
                  </Link>
                );
              })}
            </div>
          </Card>
        )}
      </div>
    </PageWrapper>
  );
};

export default KnowledgeTopicPage;
