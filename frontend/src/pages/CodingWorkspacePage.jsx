import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  Play,
  Send,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Clock,
  Cpu,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import CodeEditor from '@/components/coding/CodeEditor';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { Badge, Button, Card, Select, Tabs } from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';

const DIFF_META = {
  easy: { label: 'Easy', variant: 'success' },
  medium: { label: 'Medium', variant: 'warning' },
  hard: { label: 'Hard', variant: 'destructive' },
};

const RESULT_META = {
  queued: { label: 'Queued', variant: 'info' },
  running: { label: 'Running', variant: 'info' },
  accepted: { label: 'Accepted', variant: 'success' },
  wrong_answer: { label: 'Wrong Answer', variant: 'destructive' },
  compilation_error: { label: 'Compilation Error', variant: 'destructive' },
  runtime_error: { label: 'Runtime Error', variant: 'destructive' },
  time_limit_exceeded: { label: 'Time Limit Exceeded', variant: 'warning' },
  rate_limited: { label: 'Temporarily Busy / Rate Limited', variant: 'warning' },
  unavailable: { label: 'Provider Not Configured', variant: 'warning' },
  error: { label: 'Execution Error', variant: 'destructive' },
};

const LANGUAGE_LABELS = {
  python: 'Python 3',
  cpp: 'C++ (GCC)',
  java: 'Java',
};

const draftKey = (slug, lang) => `nexhire-draft:${slug}:${lang}`;

const CodingWorkspacePage = () => {
  const { slug } = useParams();
  const { showToast } = useToast();

  const [problem, setProblem] = useState(null);
  const [progress, setProgress] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [providerConfigured, setProviderConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [leftTab, setLeftTab] = useState('description');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [execResult, setExecResult] = useState(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const loadCodeForLang = useCallback(
    (prob, lang) => {
      try {
        const saved = localStorage.getItem(draftKey(prob.slug, lang));
        if (saved !== null) return saved;
      } catch {
        // ignore storage errors
      }
      return prob.starterCode?.[lang] || '';
    },
    []
  );

  const fetchProblem = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get(`/coding/problems/${slug}`);
      const prob = res.data.problem;
      setProblem(prob);
      setProgress(res.data.progress || null);
      setSubmissions(res.data.recentSubmissions || []);
      setProviderConfigured(Boolean(res.data.providerConfigured));
      const initialLang = prob.supportedLanguages?.[0] || 'python';
      setLanguage(initialLang);
      setCode(loadCodeForLang(prob, initialLang));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load problem.');
    } finally {
      setLoading(false);
    }
  }, [slug, loadCodeForLang]);

  useEffect(() => {
    fetchProblem();
  }, [fetchProblem]);

  // Persist code drafts locally
  useEffect(() => {
    if (!problem || !language) return;
    try {
      localStorage.setItem(draftKey(problem.slug, language), code);
    } catch {
      // ignore storage errors
    }
  }, [problem, language, code]);

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    if (problem) {
      setCode(loadCodeForLang(problem, nextLang));
    }
  };

  const handleReset = () => {
    if (!problem) return;
    const starter = problem.starterCode?.[language] || '';
    setCode(starter);
    try {
      localStorage.removeItem(draftKey(problem.slug, language));
    } catch {
      // ignore
    }
    setConfirmResetOpen(false);
    showToast('Code reset to starter template.', 'info');
  };

  const execute = async (mode) => {
    if (!problem || running || submitting) return;
    const setBusy = mode === 'run' ? setRunning : setSubmitting;
    setBusy(true);
    setExecResult(null);

    try {
      const endpoint = mode === 'run' ? '/coding/run' : '/coding/submit';
      const res = await axiosInstance.post(endpoint, {
        slug: problem.slug,
        language,
        code,
      });
      setExecResult({ ...res.data, mode });
      if (mode === 'submit') {
        if (res.data.status === 'accepted') {
          showToast('All test cases passed!', 'success');
        } else {
          showToast(`Submission status: ${RESULT_META[res.data.status]?.label || res.data.status}`, 'error');
        }
        // Refresh progress & submission list
        const refresh = await axiosInstance.get(`/coding/problems/${slug}`);
        setProgress(refresh.data.progress || null);
        setSubmissions(refresh.data.recentSubmissions || []);
      }
    } catch (err) {
      const payload = err.response?.data;
      if (err.response?.status === 503 || payload?.configured === false) {
        setProviderConfigured(false);
        setExecResult({
          configured: false,
          status: 'unavailable',
          message:
            payload?.message ||
            'Code execution provider is not configured on this server. Set ONLINECOMPILER_API_KEY in backend/.env.',
        });
      } else if (err.response?.status === 429) {
        setExecResult({
          configured: true,
          status: 'rate_limited',
          errorOutput: payload?.message || 'Temporarily busy. Please retry in a few seconds.',
        });
      } else if (err.response?.status === 409) {
        setExecResult({
          configured: true,
          status: 'running',
          errorOutput: payload?.message || 'Execution is already in progress for this problem.',
        });
      } else {
        setExecResult({
          configured: true,
          status: 'error',
          errorOutput: payload?.message || 'Execution request failed.',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading coding workspace…" />
      </PageWrapper>
    );
  }

  if (error || !problem) {
    return (
      <PageWrapper>
        <ErrorState message={error || 'Problem not found.'} onRetry={fetchProblem} />
      </PageWrapper>
    );
  }

  const diff = DIFF_META[problem.difficulty] || DIFF_META.easy;
  const resultMeta = execResult ? RESULT_META[execResult.status] || RESULT_META.error : null;

  return (
    <PageWrapper fullWidth>
      <div className="space-y-4">
        {/* Top bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/coding">
              <Button variant="secondary" size="sm">
                <ChevronLeft size={14} />
                Problems
              </Button>
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display text-lg font-bold text-foreground truncate">
                  {problem.title}
                </h1>
                <Badge variant={diff.variant}>{diff.label}</Badge>
                {progress?.status === 'solved' && <Badge variant="success">Solved</Badge>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="h-9 w-36 text-xs"
              aria-label="Select programming language"
            >
              {(problem.supportedLanguages || ['python', 'cpp', 'java']).map((lang) => (
                <option key={lang} value={lang}>
                  {LANGUAGE_LABELS[lang] || lang}
                </option>
              ))}
            </Select>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmResetOpen(true)}
              title="Reset code to starter template"
            >
              <RotateCcw size={14} />
              Reset
            </Button>
          </div>
        </div>

        {!providerConfigured && (
          <Card className="p-3.5 bg-warning-soft/60 border-warning/30 flex items-start gap-2.5">
            <AlertTriangle size={16} className="text-warning shrink-0 mt-0.5" />
            <p className="text-xs text-muted">
              <strong className="text-foreground">Execution provider unconfigured:</strong> Run &amp; Submit will show a safe configuration-required state until <code className="font-mono text-foreground">JUDGE0_API_URL</code> is set in <code className="font-mono text-foreground">backend/.env</code>. Your code drafts are saved automatically in your browser.
            </p>
          </Card>
        )}

        {/* Split workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* Left Panel: Problem / Hints / Submissions */}
          <Card className="p-5 space-y-4 lg:max-h-[calc(100vh-12rem)] lg:overflow-y-auto">
            <Tabs
              value={leftTab}
              onChange={setLeftTab}
              items={[
                { value: 'description', label: 'Description' },
                { value: 'hints', label: `Hints (${problem.hints?.length || 0})` },
                { value: 'submissions', label: `Submissions (${submissions.length})` },
              ]}
            />

            {leftTab === 'description' && (
              <div className="space-y-5 text-sm">
                <div className="flex flex-wrap gap-1.5">
                  {(problem.topics || []).map((t) => (
                    <Badge key={t} variant="neutral">{t}</Badge>
                  ))}
                </div>

                <p className="text-foreground leading-relaxed whitespace-pre-line">
                  {problem.description}
                </p>

                {problem.inputFormat && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-subtle mb-1">
                      Input Format
                    </h3>
                    <p className="text-xs text-muted whitespace-pre-line font-mono bg-surface-muted p-3 rounded-xl border border-border">
                      {problem.inputFormat}
                    </p>
                  </div>
                )}

                {problem.outputFormat && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-subtle mb-1">
                      Output Format
                    </h3>
                    <p className="text-xs text-muted whitespace-pre-line font-mono bg-surface-muted p-3 rounded-xl border border-border">
                      {problem.outputFormat}
                    </p>
                  </div>
                )}

                {problem.examples?.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-subtle">
                      Examples
                    </h3>
                    {problem.examples.map((ex, i) => (
                      <div key={i} className="bg-surface-muted/70 border border-border rounded-xl p-3.5 space-y-2 text-xs font-mono">
                        <div>
                          <span className="text-subtle">Input:</span>
                          <pre className="mt-1 text-foreground whitespace-pre-wrap">{ex.input}</pre>
                        </div>
                        <div>
                          <span className="text-subtle">Output:</span>
                          <pre className="mt-1 text-foreground whitespace-pre-wrap">{ex.expectedOutput}</pre>
                        </div>
                        {ex.explanation && (
                          <p className="font-sans text-muted pt-1 border-t border-border">
                            {ex.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {problem.constraints?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-subtle mb-1.5">
                      Constraints
                    </h3>
                    <ul className="list-disc pl-5 space-y-1 text-xs font-mono text-muted">
                      {problem.constraints.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {leftTab === 'hints' && (
              <div className="space-y-3">
                {problem.hints?.length > 0 ? (
                  problem.hints.map((h, i) => (
                    <div key={i} className="flex items-start gap-2.5 p-3.5 rounded-xl bg-primary-soft/50 border border-primary/20 text-sm">
                      <Lightbulb size={15} className="text-primary shrink-0 mt-0.5" />
                      <span className="text-foreground">{h}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted py-6 text-center">No hints for this problem.</p>
                )}
              </div>
            )}

            {leftTab === 'submissions' && (
              <div className="space-y-2">
                {submissions.length === 0 ? (
                  <p className="text-sm text-muted py-6 text-center">
                    No submissions for this problem yet.
                  </p>
                ) : (
                  submissions.map((sub) => {
                    const meta = RESULT_META[sub.status] || RESULT_META.error;
                    return (
                      <div
                        key={sub._id}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl bg-surface-muted/60 border border-border text-xs"
                      >
                        <div className="space-y-0.5">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                          <p className="text-subtle">
                            {LANGUAGE_LABELS[sub.language] || sub.language} ·{' '}
                            {new Date(sub.submittedAt).toLocaleString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                        <span className="font-mono text-foreground tabular-nums">
                          {sub.passedCount}/{sub.totalCount}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </Card>

          {/* Right Panel: Editor + Actions + Output */}
          <div className="space-y-4">
            <Card className="p-4 space-y-3">
              <CodeEditor
                value={code}
                onChange={setCode}
                language={language}
                className="h-[380px]"
              />

              <div className="flex items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-subtle">Draft auto-saved locally</p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => execute('run')}
                    loading={running}
                    disabled={submitting || !code.trim()}
                  >
                    {!running && <Play size={14} />}
                    Run Sample
                  </Button>
                  <Button
                    onClick={() => execute('submit')}
                    loading={submitting}
                    disabled={running || !code.trim()}
                  >
                    {!submitting && <Send size={14} />}
                    Submit
                  </Button>
                </div>
              </div>
            </Card>

            {/* Execution Output Panel */}
            {execResult && (
              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-subtle">
                      Execution Result
                    </span>
                    <Badge variant={resultMeta.variant}>{resultMeta.label}</Badge>
                  </div>
                  {execResult.configured !== false && execResult.totalCount > 0 && (
                    <span className="text-xs font-mono text-foreground tabular-nums">
                      Passed {execResult.passedCount}/{execResult.totalCount} tests
                    </span>
                  )}
                </div>

                {execResult.configured === false ? (
                  <p className="text-sm text-muted leading-relaxed">
                    {execResult.message}
                  </p>
                ) : (
                  <>
                    {(execResult.executionTimeMs !== null || execResult.memoryKb !== null) && (
                      <div className="flex items-center gap-4 text-xs text-muted">
                        {execResult.executionTimeMs !== null && (
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} /> {execResult.executionTimeMs} ms
                          </span>
                        )}
                        {execResult.memoryKb !== null && (
                          <span className="inline-flex items-center gap-1">
                            <Cpu size={12} /> {Math.round(execResult.memoryKb / 1024)} MB
                          </span>
                        )}
                      </div>
                    )}

                    {execResult.errorOutput && (
                      <pre className="text-xs font-mono bg-destructive-soft text-destructive border border-destructive/20 rounded-xl p-3 overflow-x-auto whitespace-pre-wrap">
                        {execResult.errorOutput}
                      </pre>
                    )}

                    {execResult.results?.length > 0 && (
                      <div className="space-y-2">
                        {execResult.results.map((r) => (
                          <div
                            key={r.index}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-muted/70 border border-border text-xs"
                          >
                            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                              {r.passed ? (
                                <CheckCircle2 size={14} className="text-success" />
                              ) : (
                                <XCircle size={14} className="text-destructive" />
                              )}
                              Test Case #{r.index}
                            </span>
                            <span className="text-subtle capitalize">
                              {String(r.status || '').replace(/_/g, ' ')}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </Card>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset code to starter template?"
        description="This will replace your current code draft for this language with the original starter code."
        confirmLabel="Reset Code"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleReset}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </PageWrapper>
  );
};

export default CodingWorkspacePage;
