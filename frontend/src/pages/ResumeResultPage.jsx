import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  Sparkles,
  History,
  ListChecks,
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
import { useToast } from '@/components/ui/ToastProvider';
import ResumeImprovementPromptCard from '@/components/resume/ResumeImprovementPromptCard';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import { cn } from '@/lib/utils';

const SECTION_STATUS = {
  strong: { label: 'Strong', variant: 'success', icon: CheckCircle2 },
  needs_improvement: { label: 'Needs Work', variant: 'warning', icon: AlertTriangle },
  missing: { label: 'Missing', variant: 'destructive', icon: XCircle },
};

const SCORE_LABELS = [
  { key: 'atsCompatibility', label: 'ATS Compatibility' },
  { key: 'skillsRelevance', label: 'Skills Relevance' },
  { key: 'projectPresentation', label: 'Project Presentation' },
  { key: 'experienceAchievements', label: 'Experience & Achievements' },
  { key: 'contentClarity', label: 'Content Clarity' },
];

const ResumeResultPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [analysis, setAnalysis] = useState(location.state?.analysis || null);
  const [loading, setLoading] = useState(!location.state?.analysis);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    if (analysis && String(analysis._id) === String(id)) return;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axiosInstance.get(`/resume/${id}`);
        setAnalysis(res.data.analysis);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load resume analysis.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, analysis]);

  const copyText = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // ignore
    }
  };

  const patchState = async (payload, toastMsg) => {
    try {
      const res = await axiosInstance.patch(`/resume/${id}/apply`, payload);
      setAnalysis(res.data.analysis);
      if (toastMsg) showToast(toastMsg, 'success');
    } catch {
      showToast('Could not save update.', 'error');
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading analysis report…" />
      </PageWrapper>
    );
  }

  if (error || !analysis) {
    return (
      <PageWrapper>
        <ErrorState message={error || 'Analysis not found.'} onRetry={() => navigate('/resume/history')} />
      </PageWrapper>
    );
  }

  const scores = analysis.scores || {};
  const explanations = analysis.scoreExplanations || {};
  const overall = scores.overall ?? 0;

  return (
    <PageWrapper>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Link to="/resume">
            <Button variant="secondary" size="sm">
              <ChevronLeft size={14} />
              Analyze Another
            </Button>
          </Link>
          <Link to="/resume/history">
            <Button variant="secondary" size="sm">
              <History size={14} />
              History
            </Button>
          </Link>
        </div>

        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text="Resume Analysis Report"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description={`${analysis.fileName} · Target: ${analysis.targetRole}`}
          action={
            <Badge variant={overall >= 75 ? 'success' : overall >= 50 ? 'warning' : 'destructive'}>
              Overall {overall}/100
            </Badge>
          }
        />

        {/* Score Overview */}
        <SlitRiseCard trigger="mount">
          <Card className="p-6 sm:p-7 space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <ProgressRing
                score={overall}
                max={100}
                size={112}
                strokeWidth={8}
                label={`${overall}`}
              />
              <div className="text-center sm:text-left space-y-1.5 flex-1">
                <h2 className="font-display text-xl font-bold text-foreground">
                  Overall Quality Score
                </h2>
                <p className="text-sm text-muted leading-relaxed">
                  {explanations.overall || 'Evidence-based evaluation grounded in your uploaded document.'}
                </p>
                <div className="pt-1 flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                  <Badge variant="primary">ATS: {scores.atsCompatibility ?? 0}/100</Badge>
                  <Badge variant="neutral">File: {String(analysis.fileType || 'text').toUpperCase()}</Badge>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-5 border-t border-border">
              {SCORE_LABELS.map(({ key, label }) => (
                <div key={key} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-foreground">{label}</span>
                    <span className="font-bold text-foreground tabular-nums">{scores[key] ?? 0}/100</span>
                  </div>
                  <ProgressBar value={scores[key] ?? 0} max={100} />
                  {explanations[key] && (
                    <p className="text-[11px] text-muted leading-relaxed">{explanations[key]}</p>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </SlitRiseCard>

        {/* Skills Gap / Job Matching */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-5 space-y-3 bg-success-soft/40 border-success/20">
            <h3 className="text-sm font-semibold text-foreground">Matching Skills Found</h3>
            <div className="flex flex-wrap gap-1.5">
              {analysis.matchingSkills?.length > 0 ? (
                analysis.matchingSkills.map((s, i) => (
                  <Badge key={i} variant="success">{s}</Badge>
                ))
              ) : (
                <span className="text-xs text-muted">No matching skills extracted.</span>
              )}
            </div>
          </Card>

          <Card className="p-5 space-y-3 bg-warning-soft/40 border-warning/20">
            <h3 className="text-sm font-semibold text-foreground">Missing / Recommended Skills</h3>
            <div className="flex flex-wrap gap-1.5">
              {analysis.missingSkills?.length > 0 ? (
                analysis.missingSkills.map((s, i) => (
                  <Badge key={i} variant="warning">{s}</Badge>
                ))
              ) : (
                <span className="text-xs text-muted">No critical gaps flagged.</span>
              )}
            </div>
          </Card>
        </div>

        {/* Improved Summary Editor */}
        {analysis.improvedSummary && (
          <Card className="p-6 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-primary" />
                <SectionHeader
                  title="Suggested Professional Summary"
                  description="AI-generated draft grounded strictly in your resume facts — review before using"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => copyText('summary', analysis.improvedSummary)}
                >
                  {copiedKey === 'summary' ? <Check size={13} className="text-success" /> : <Copy size={13} />}
                  {copiedKey === 'summary' ? 'Copied' : 'Copy'}
                </Button>
                <Button
                  variant={analysis.appliedSummary ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={() =>
                    patchState(
                      { appliedSummary: !analysis.appliedSummary },
                      !analysis.appliedSummary ? 'Marked summary as applied!' : 'Unmarked summary.'
                    )
                  }
                >
                  <CheckCircle2 size={13} className={analysis.appliedSummary ? 'text-success' : ''} />
                  {analysis.appliedSummary ? 'Applied' : 'Mark Applied'}
                </Button>
              </div>
            </div>
            <p className="text-sm text-foreground leading-relaxed bg-primary-soft/50 border border-primary/20 rounded-xl p-4">
              {analysis.improvedSummary}
            </p>
          </Card>
        )}

        {/* Bullet Point Improvements */}
        {analysis.bulletImprovements?.length > 0 && (
          <Card className="p-6 space-y-4">
            <SectionHeader
              title="Bullet Point Improvements"
              description="Review stronger action-verb rewrites before updating your resume"
            />
            <div className="space-y-4">
              {analysis.bulletImprovements.map((b, i) => (
                <div key={i} className="p-4 rounded-xl border border-border bg-surface-muted/40 space-y-2.5 text-sm">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-subtle">Original</span>
                    <p className="text-muted mt-0.5">{b.original}</p>
                  </div>
                  <div className="pt-2 border-t border-border">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-success">Improved</span>
                    <p className="text-foreground font-medium mt-0.5">{b.improved}</p>
                  </div>
                  {b.reason && <p className="text-xs text-subtle italic">{b.reason}</p>}
                  <div className="flex items-center gap-2 pt-1">
                    <Button variant="secondary" size="sm" onClick={() => copyText(`b-${i}`, b.improved)}>
                      {copiedKey === `b-${i}` ? <Check size={12} className="text-success" /> : <Copy size={12} />}
                      Copy
                    </Button>
                    <Button
                      variant={b.applied ? 'soft' : 'secondary'}
                      size="sm"
                      onClick={() => patchState({ bulletIndex: i, applied: !b.applied })}
                    >
                      {b.applied ? 'Applied' : 'Mark Applied'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Section-by-Section Audit */}
        {analysis.sections?.length > 0 && (
          <Card className="p-6 space-y-4">
            <SectionHeader title="Section-by-Section Review" />
            <div className="divide-y divide-border">
              {analysis.sections.map((sec, i) => {
                const meta = SECTION_STATUS[sec.status] || SECTION_STATUS.needs_improvement;
                return (
                  <div key={i} className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">{sec.name}</span>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>
                      <p className="text-xs text-muted leading-relaxed">{sec.feedback}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Improvement Checklist */}
        {analysis.checklist?.length > 0 && (
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ListChecks size={17} className="text-primary" />
              <SectionHeader title="Improvement Checklist" description="Track your edits before applying to roles" />
            </div>
            <div className="space-y-2">
              {analysis.checklist.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => patchState({ checklistIndex: i, done: !item.done })}
                  className={cn(
                    'w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left text-sm transition-colors',
                    item.done
                      ? 'bg-success-soft/40 border-success/30 text-muted line-through'
                      : 'bg-surface border-border text-foreground hover:bg-surface-muted'
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <CheckCircle2 size={16} className={item.done ? 'text-success shrink-0' : 'text-subtle shrink-0'} />
                    {item.label}
                  </span>
                  <Badge variant={item.priority === 'high' ? 'destructive' : item.priority === 'medium' ? 'warning' : 'neutral'}>
                    {item.priority}
                  </Badge>
                </button>
              ))}
            </div>
          </Card>
        )}

        {/* One-Click Personalized Resume Improvement Prompt */}
        <ResumeImprovementPromptCard analysis={analysis} />
      </div>
    </PageWrapper>
  );
};

export default ResumeResultPage;
