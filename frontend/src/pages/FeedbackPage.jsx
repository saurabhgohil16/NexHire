import { useEffect, useState } from 'react';
import { useNavigate, useLocation, useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  RotateCcw,
  BarChart2,
  ChevronRight,
  ChevronDown,
  Star,
  MessageSquare,
  Lightbulb,
  BookOpen,
  History,
  Sparkles,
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

const getScoreMeta = (score) => {
  if (score >= 8) return { variant: 'success', label: 'Excellent' };
  if (score >= 6) return { variant: 'primary', label: 'Good' };
  if (score >= 4) return { variant: 'warning', label: 'Average' };
  return { variant: 'destructive', label: 'Needs Work' };
};

const QuestionBreakdownCard = ({ item, index }) => {
  const [open, setOpen] = useState(index === 0);
  const meta = getScoreMeta(item.score || 0);
  const hasDetails =
    (item.strengths && item.strengths.length > 0) ||
    (item.missingPoints && item.missingPoints.length > 0) ||
    Boolean(item.improvement) ||
    Boolean(item.modelAnswer);

  return (
    <SlitRiseCard delay={Math.min(index * 0.04, 0.25)}>
      <Card className="overflow-hidden">
        <div className="p-5 flex items-start gap-4">
          <ProgressRing score={item.score || 0} max={10} size={52} strokeWidth={4.5} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-subtle uppercase tracking-wider">
                  Q{index + 1}
                </span>
                <Badge variant={meta.variant}>{meta.label}</Badge>
              </div>
              {hasDetails && (
                <button
                  type="button"
                  onClick={() => setOpen((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  {open ? 'Hide details' : 'Details'}
                  <ChevronDown size={14} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
                </button>
              )}
            </div>

            <SlitRiseText
              as="p"
              text={item.question || 'Interview question'}
              splitBy="words"
              staggerDuration={0.012}
              className="text-sm font-medium text-foreground leading-relaxed"
            />

            {item.feedback && (
              <div className="flex items-start gap-2 mt-3 pt-3 border-t border-border">
                <MessageSquare size={14} className="text-subtle mt-0.5 shrink-0" />
                <p className="text-xs text-muted leading-relaxed">{item.feedback}</p>
              </div>
            )}
          </div>
        </div>

        {hasDetails && open && (
          <div className="border-t border-border bg-surface-muted/40 p-5 space-y-4 text-xs">
            {item.strengths?.length > 0 && (
              <div>
                <p className="font-semibold text-success mb-1.5">Answered well</p>
                <ul className="list-disc pl-4 space-y-1 text-foreground">
                  {item.strengths.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            )}

            {item.missingPoints?.length > 0 && (
              <div>
                <p className="font-semibold text-warning mb-1.5">Missing points</p>
                <ul className="list-disc pl-4 space-y-1 text-foreground">
                  {item.missingPoints.map((m, i) => <li key={i}>{m}</li>)}
                </ul>
              </div>
            )}

            {item.improvement && (
              <div className="flex items-start gap-2 bg-surface border border-border rounded-xl p-3">
                <Lightbulb size={14} className="text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground mb-0.5">How to improve</p>
                  <p className="text-muted leading-relaxed">{item.improvement}</p>
                </div>
              </div>
            )}

            {item.modelAnswer && (
              <div className="flex items-start gap-2 bg-primary-soft/50 border border-primary/20 rounded-xl p-3">
                <Sparkles size={14} className="text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-primary mb-0.5">Example strong answer</p>
                  <p className="text-foreground leading-relaxed">{item.modelAnswer}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>
    </SlitRiseCard>
  );
};

const FeedbackPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { sessionId: paramSessionId } = useParams();

  const stateData = location.state || {};
  const [sessionInfo, setSessionInfo] = useState(
    stateData.evaluation
      ? {
          evaluation: stateData.evaluation,
          topic: stateData.topic || 'Interview',
          subject: stateData.subject || 'DSA',
          role: stateData.role || 'Software Engineer',
          interviewType: stateData.interviewType || 'technical',
          difficulty: stateData.difficulty || 'intermediate',
        }
      : null
  );
  const [loading, setLoading] = useState(!stateData.evaluation && Boolean(paramSessionId));
  const [error, setError] = useState('');

  useEffect(() => {
    if (sessionInfo || !paramSessionId) {
      if (!sessionInfo && !paramSessionId) {
        navigate('/history', { replace: true });
      }
      return;
    }

    const fetchSession = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axiosInstance.get(`/session/${paramSessionId}`);
        const s = res.data.session;
        if (!s?.evaluation) {
          setError('No evaluation is available for this session yet.');
        } else {
          setSessionInfo({
            evaluation: s.evaluation,
            topic: s.topic,
            subject: s.subject,
            role: s.role,
            interviewType: s.interviewType,
            difficulty: s.difficulty,
          });
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load interview feedback.');
      } finally {
        setLoading(false);
      }
    };

    fetchSession();
  }, [paramSessionId, sessionInfo, navigate]);

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading interview feedback…" />
      </PageWrapper>
    );
  }

  if (error || !sessionInfo) {
    return (
      <PageWrapper>
        <ErrorState
          message={error || 'Evaluation not found.'}
          onRetry={() => navigate('/history')}
        />
      </PageWrapper>
    );
  }

  const { evaluation, topic, subject, role, interviewType, difficulty } = sessionInfo;
  const {
    scores = [],
    overall = 0,
    technicalScore = null,
    communicationScore = null,
    relevanceScore = null,
    strengths = [],
    weakAreas = [],
    improve = [],
    recommendedTopics = [],
    nextSteps = [],
  } = evaluation;

  const overallMeta = getScoreMeta(overall);
  const avgScore = scores.length
    ? (scores.reduce((sum, s) => sum + (Number(s.score) || 0), 0) / scores.length).toFixed(1)
    : Number(overall || 0).toFixed(1);

  const criteriaMetrics = [
    { label: 'Technical Knowledge', value: technicalScore },
    { label: 'Communication', value: communicationScore },
    { label: 'Answer Relevance', value: relevanceScore },
  ].filter((m) => m.value !== null && m.value !== undefined);

  return (
    <PageWrapper>
      <div className="max-w-3xl mx-auto space-y-6">
        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text="Session Feedback"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description={`${role} · ${interviewType} · ${difficulty} · ${topic} (${subject})`}
          action={
            <Badge variant="success">
              <CheckCircle2 size={13} />
              Completed
            </Badge>
          }
        />

        {/* Overall Hero */}
        <SlitRiseCard trigger="mount">
          <Card className="overflow-hidden">
            <div className="text-center py-9 px-6">
              <div className="flex justify-center mb-4">
                <ProgressRing score={overall} max={10} size={104} strokeWidth={7} />
              </div>
              <div className="flex items-center justify-center gap-2">
                <h2 className="font-display text-3xl font-bold text-foreground tabular-nums">
                  {overall}
                </h2>
                <span className="text-lg text-subtle">/ 10</span>
              </div>
              <div className="mt-2">
                <Badge variant={overallMeta.variant}>{overallMeta.label}</Badge>
              </div>
              <p className="text-sm text-muted mt-3">
                Average across {scores.length || 1} evaluated item{scores.length === 1 ? '' : 's'}:{' '}
                <strong className="text-foreground">{avgScore}/10</strong>
              </p>
            </div>

            {criteriaMetrics.length > 0 && (
              <div className="border-t border-border bg-surface-muted/40 px-6 py-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
                {criteriaMetrics.map((metric) => (
                  <div key={metric.label}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-muted font-medium">{metric.label}</span>
                      <span className="font-bold text-foreground tabular-nums">{metric.value}/10</span>
                    </div>
                    <ProgressBar value={metric.value} max={10} />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </SlitRiseCard>

        {/* Strengths & Weak Areas */}
        {(strengths.length > 0 || weakAreas.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {strengths.length > 0 && (
              <Card className="p-5 bg-success-soft/50 border-success/20">
                <h3 className="text-sm font-semibold text-foreground mb-2.5 flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-success" />
                  Key Strengths
                </h3>
                <ul className="space-y-1.5 text-sm text-foreground">
                  {strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-success mt-1">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {weakAreas.length > 0 && (
              <Card className="p-5 bg-warning-soft/50 border-warning/20">
                <h3 className="text-sm font-semibold text-foreground mb-2.5 flex items-center gap-2">
                  <AlertTriangle size={15} className="text-warning" />
                  Weak Areas
                </h3>
                <ul className="space-y-1.5 text-sm text-foreground">
                  {weakAreas.map((w, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-warning mt-1">•</span>
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        )}

        {/* Per-Question Breakdown */}
        {scores.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Star size={16} className="text-primary" />
              <SectionHeader title="Question-by-Question Evaluation" />
            </div>
            {scores.map((item, idx) => (
              <QuestionBreakdownCard key={idx} item={item} index={idx} />
            ))}
          </section>
        )}

        {/* Improvement Suggestions & Next Steps */}
        {(improve.length > 0 || recommendedTopics.length > 0 || nextSteps.length > 0) && (
          <section className="space-y-4">
            {improve.length > 0 && (
              <Card className="p-5 bg-warning-soft/40 border-warning/25 space-y-2">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp size={16} className="text-warning" />
                  <h3 className="text-sm font-semibold text-foreground">Improvement Suggestions</h3>
                </div>
                {improve.map((area, idx) => (
                  <p key={idx} className="text-sm text-foreground flex items-start gap-2">
                    <span className="text-warning">→</span>
                    <span>{area}</span>
                  </p>
                ))}
              </Card>
            )}

            {recommendedTopics.length > 0 && (
              <Card className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <BookOpen size={15} className="text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">Recommended Topics to Revise</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recommendedTopics.map((rt, i) => (
                    <Badge key={i} variant="primary">{rt}</Badge>
                  ))}
                </div>
              </Card>
            )}

            {nextSteps.length > 0 && (
              <Card className="p-5">
                <h3 className="text-sm font-semibold text-foreground mb-2">Actionable Next Steps</h3>
                <ul className="list-disc pl-5 space-y-1 text-sm text-muted">
                  {nextSteps.map((step, i) => <li key={i}>{step}</li>)}
                </ul>
              </Card>
            )}
          </section>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button
            size="lg"
            className="flex-1"
            onClick={() => navigate('/topics', { state: { preselect: { topic, subject } } })}
          >
            <RotateCcw size={16} />
            Practice Again
          </Button>
          <Button
            size="lg"
            variant="secondary"
            className="flex-1"
            onClick={() => navigate('/progress')}
          >
            <BarChart2 size={16} />
            View Analytics
          </Button>
          <Link to="/history" className="flex-1">
            <Button size="lg" variant="secondary" className="w-full">
              <History size={16} />
              History
            </Button>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="w-full inline-flex items-center justify-center gap-1 text-sm text-muted hover:text-foreground transition-colors py-2"
        >
          Back to Dashboard
          <ChevronRight size={14} />
        </button>
      </div>
    </PageWrapper>
  );
};

export default FeedbackPage;
