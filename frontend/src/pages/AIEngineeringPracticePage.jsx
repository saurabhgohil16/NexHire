import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  MessageSquare,
  Mic,
  Play,
  RotateCcw,
  Save,
  Shuffle,
  Video,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import { Badge, Button, Card, PageHeader, ProgressBar, Select } from '@/components/ui/primitives';
import PillTabs from '@/components/ui/PillTabs';
import { useToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/utils';

const RESOURCE_ICON = {
  video: Video,
  article: FileText,
  newsletter: FileText,
  social: MessageSquare,
};

function formatClock(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const AIEngineeringPracticePage = () => {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'ALL');
  const [difficulty, setDifficulty] = useState('ALL');
  const [questionCount, setQuestionCount] = useState(10);
  const [onlyUnseen, setOnlyUnseen] = useState(false);

  const [mode, setMode] = useState('setup'); // 'setup' | 'active' | 'summary'
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [loadingStart, setLoadingStart] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [sessionRatings, setSessionRatings] = useState({});

  useEffect(() => {
    axiosInstance
      .get('/ai-engineering/categories')
      .then((res) => setCategories(res.data?.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (mode !== 'active') return undefined;
    const timer = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [mode]);

  const current = queue[index] || null;

  useEffect(() => {
    setNotes(current?.userState?.notes || '');
  }, [current]);

  const startSession = async () => {
    setLoadingStart(true);
    try {
      const params = new URLSearchParams();
      params.set('count', String(questionCount));
      if (selectedCategory !== 'ALL') params.set('category', selectedCategory);
      if (difficulty !== 'ALL') params.set('difficulty', difficulty);
      if (onlyUnseen) params.set('status', 'unseen');

      const res = await axiosInstance.get(`/ai-engineering/questions/random?${params.toString()}`);
      const list = res.data?.questions || [];
      if (list.length === 0) {
        showToast('No questions match your filters', 'info');
        return;
      }
      setQueue(list);
      setIndex(0);
      setRevealed(false);
      setElapsedSeconds(0);
      setSessionRatings({});
      setMode('active');
    } catch {
      showToast('Could not start practice session', 'error');
    } finally {
      setLoadingStart(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!current) return;
    const nextVal = !current.userState?.bookmarked;
    setQueue((prev) =>
      prev.map((q, i) =>
        i === index ? { ...q, userState: { ...q.userState, bookmarked: nextVal } } : q
      )
    );
    try {
      await axiosInstance.patch(`/ai-engineering/questions/${current.questionId}/bookmark`);
    } catch {
      setQueue((prev) =>
        prev.map((q, i) =>
          i === index ? { ...q, userState: { ...q.userState, bookmarked: !nextVal } } : q
        )
      );
      showToast('Could not update bookmark', 'error');
    }
  };

  const handleSaveNotes = async () => {
    if (!current) return;
    setSavingNotes(true);
    try {
      const res = await axiosInstance.patch(
        `/ai-engineering/questions/${current.questionId}/progress`,
        { notes }
      );
      setQueue((prev) =>
        prev.map((q, i) => (i === index ? { ...q, userState: res.data.userState } : q))
      );
      showToast('Notes saved', 'success');
    } catch {
      showToast('Could not save notes', 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleRateAndAdvance = async (status) => {
    if (!current) return;
    setSessionRatings((prev) => ({ ...prev, [current.questionId]: status }));
    try {
      const res = await axiosInstance.patch(
        `/ai-engineering/questions/${current.questionId}/progress`,
        { status, incrementPractice: status !== 'unseen' }
      );
      setQueue((prev) =>
        prev.map((q, i) => (i === index ? { ...q, userState: res.data.userState } : q))
      );
    } catch {
      showToast('Could not save rating', 'error');
    }

    if (index + 1 >= queue.length) {
      setMode('summary');
    } else {
      setIndex((i) => i + 1);
      setRevealed(false);
    }
  };

  const counts = Object.values(sessionRatings).reduce(
    (acc, val) => {
      acc[val] = (acc[val] || 0) + 1;
      return acc;
    },
    { unseen: 0, practiced: 0, confident: 0 }
  );

  return (
    <PageWrapper>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/ai-engineering"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Question Bank
          </Link>
          <Link
            to="/topics"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <Mic className="h-3.5 w-3.5" />
            Want a live AI interview? Go to Interview Studio
          </Link>
        </div>

        {mode === 'setup' && (
          <>
            <PageHeader
              eyebrow="Self-Paced Practice"
              title="AI Engineering Practice Session"
              description="Run flashcard-style practice sessions directly from the curated question bank. Works independently of external AI providers."
            />

            <Card className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Category
                  </label>
                  <Select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                  >
                    <option value="ALL">All categories (Random mix)</option>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name} ({c.total})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Difficulty*
                  </label>
                  <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                    <option value="ALL">All levels</option>
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Session Length
                </label>
                <PillTabs
                  value={questionCount}
                  onChange={setQuestionCount}
                  items={[5, 10, 15, 20].map((n) => ({
                    value: n,
                    label: `${n} questions`,
                  }))}
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyUnseen}
                  onChange={(e) => setOnlyUnseen(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary"
                />
                Focus only on unseen questions
              </label>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border/60">
                <p className="text-xs text-muted-foreground">
                  *Difficulty tags are inferred by NexHire (not present in source repo).
                </p>
                <Button onClick={startSession} disabled={loadingStart}>
                  {loadingStart ? <Shuffle className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  {loadingStart ? 'Preparing…' : 'Start Practice'}
                </Button>
              </div>
            </Card>
          </>
        )}

        {mode === 'active' && current && (
          <div className="space-y-5">
            {/* Session Header Bar */}
            <div className="neu-raised rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Badge variant="neutral">
                    {index + 1} / {queue.length}
                  </Badge>
                  <span className="truncate">{current.category}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1 text-xs font-mono font-medium text-foreground">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    {formatClock(elapsedSeconds)}
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleBookmark}
                    aria-label="Bookmark question"
                    className={cn(
                      'h-8 w-8 rounded-xl inline-flex items-center justify-center transition-colors',
                      current.userState?.bookmarked
                        ? 'neu-pill-active text-primary'
                        : 'neu-raised-sm text-muted-foreground'
                    )}
                  >
                    <Bookmark className={cn('h-4 w-4', current.userState?.bookmarked && 'fill-current')} />
                  </button>
                </div>
              </div>
              <ProgressBar value={Math.round(((index + 1) / queue.length) * 100)} className="h-1.5" />
            </div>

            {/* Flashcard */}
            <AnimatePresence mode="wait">
              <motion.div
                key={current.questionId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                <Card className="p-6 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">{current.subcategory}*</Badge>
                    <Badge variant="neutral" className="capitalize">{current.difficulty}*</Badge>
                    <Badge variant={current.answerAvailability === 'external_links_only' ? 'info' : 'neutral'}>
                      {current.answerAvailability === 'external_links_only'
                        ? `${current.referenceLinks.length} reference${current.referenceLinks.length > 1 ? 's' : ''}`
                        : 'Question only'}
                    </Badge>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-bold text-foreground leading-snug">
                    {current.question}
                  </h2>

                  {!revealed ? (
                    <Button variant="secondary" onClick={() => setRevealed(true)} className="w-full sm:w-auto">
                      <Eye className="h-4 w-4" />
                      Reveal Resources & Answer Status
                    </Button>
                  ) : (
                    <div className="space-y-3 pt-4 border-t border-border/60">
                      {current.referenceLinks?.length > 0 ? (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            External resources from original repository (no inline written answer):
                          </p>
                          <div className="grid grid-cols-1 gap-2">
                            {current.referenceLinks.map((link, i) => {
                              const Icon = RESOURCE_ICON[link.resourceType] || FileText;
                              return (
                                <a
                                  key={`${link.url}-${i}`}
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="neu-raised-sm rounded-xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs hover:text-primary transition-colors"
                                >
                                  <span className="inline-flex items-center gap-2 min-w-0">
                                    <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                                    <span className="truncate font-medium">{link.title}</span>
                                  </span>
                                  <ExternalLink className="h-3 w-3 shrink-0" />
                                </a>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground neu-inset rounded-xl px-4 py-3">
                          No answer or reference link is provided in the source repository for this question.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Personal Notes */}
                  <div className="space-y-2 pt-3 border-t border-border/60">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Personal Notes
                      </label>
                      <button
                        type="button"
                        onClick={handleSaveNotes}
                        disabled={savingNotes}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        <Save className="h-3 w-3" />
                        {savingNotes ? 'Saving…' : 'Save note'}
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Jot down key points before revealing or moving on…"
                      className="w-full rounded-xl neu-inset bg-transparent px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y"
                    />
                  </div>

                  {/* Self-assessment Controls */}
                  <div className="space-y-2 pt-2">
                    <p className="text-xs text-muted-foreground">
                      How did you feel about this question? Selecting a rating advances to the next card.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <Button variant="secondary" onClick={() => handleRateAndAdvance('unseen')}>
                        Unseen
                      </Button>
                      <Button variant="secondary" onClick={() => handleRateAndAdvance('practiced')}>
                        Practiced
                      </Button>
                      <Button onClick={() => handleRateAndAdvance('confident')}>
                        <CheckCircle2 className="h-4 w-4" />
                        Confident
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        {mode === 'summary' && (
          <Card className="p-6 sm:p-8 space-y-6 text-center">
            <div className="mx-auto h-12 w-12 rounded-2xl neu-raised-sm inline-flex items-center justify-center text-primary">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-2xl font-bold text-foreground">Practice session complete</h2>
              <p className="text-sm text-muted-foreground">
                Reviewed {queue.length} question{queue.length !== 1 ? 's' : ''} in {formatClock(elapsedSeconds)}.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-md mx-auto">
              <div className="neu-inset rounded-xl p-3">
                <p className="text-xl font-bold text-foreground">{counts.unseen}</p>
                <p className="text-xs text-muted-foreground">Unseen</p>
              </div>
              <div className="neu-inset rounded-xl p-3">
                <p className="text-xl font-bold text-foreground">{counts.practiced}</p>
                <p className="text-xs text-muted-foreground">Practiced</p>
              </div>
              <div className="neu-inset rounded-xl p-3">
                <p className="text-xl font-bold text-primary">{counts.confident}</p>
                <p className="text-xs text-muted-foreground">Confident</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button variant="secondary" onClick={() => setMode('setup')}>
                <RotateCcw className="h-4 w-4" />
                New Session
              </Button>
              <Link to="/ai-engineering">
                <Button>Back to Question Bank</Button>
              </Link>
              <Link to="/topics">
                <Button variant="ghost">
                  <Mic className="h-4 w-4" />
                  Try Live AI Interview
                </Button>
              </Link>
            </div>
          </Card>
        )}
      </div>
    </PageWrapper>
  );
};

export default AIEngineeringPracticePage;
