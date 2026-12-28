import { useState, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Play,
  History,
  Sparkles,
  CheckCircle2,
  Briefcase,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import PageWrapper from '@/components/layout/PageWrapper';
import { TopicsData } from '@/utils/TopicsData';
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  SearchBar,
  SectionHeader,
  Textarea,
} from '@/components/ui/primitives';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import { cn } from '@/lib/utils';

const ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Python Developer',
  'Java Developer',
  'Data Analyst',
  'Data Scientist',
  'AI/ML Engineer',
  'Custom Role',
];

const INTERVIEW_TYPES = [
  { value: 'technical', label: 'Technical', desc: 'Depth, concepts & trade-offs' },
  { value: 'hr', label: 'HR', desc: 'Goals, fit & motivation' },
  { value: 'behavioral', label: 'Behavioral', desc: 'STAR scenarios & teamwork' },
  { value: 'mixed', label: 'Mixed', desc: 'Technical + HR blend' },
];

const DIFFICULTIES = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const QUESTION_COUNTS = [5, 10, 15];
const SUBJECTS = Object.keys(TopicsData);

const TopicSelectPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const preselect = location.state?.preselect || null;

  const [roleChoice, setRoleChoice] = useState('Full Stack Developer');
  const [customRole, setCustomRole] = useState('');
  const [interviewType, setInterviewType] = useState(
    preselect?.subject === 'HR' ? 'hr' : 'technical'
  );
  const [difficulty, setDifficulty] = useState('intermediate');
  const [questionCount, setQuestionCount] = useState(5);
  const [activeSubject, setActiveSubject] = useState(preselect?.subject || 'DSA');
  const [selectedTopics, setSelectedTopics] = useState(
    preselect ? [{ topic: preselect.topic, subject: preselect.subject }] : []
  );
  const [topicDistribution, setTopicDistribution] = useState('balanced');
  const [query, setQuery] = useState('');
  const [topicError, setTopicError] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');

  const effectiveRole =
    roleChoice === 'Custom Role' ? customRole.trim() || 'Software Engineer' : roleChoice;

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = TopicsData[activeSubject] || [];
    if (!q) return list;
    return list.filter((t) => t.toLowerCase().includes(q));
  }, [activeSubject, query]);

  const toggleTopic = (topic, subject) => {
    setTopicError('');
    setSelectedTopics((prev) => {
      const exists = prev.some((item) => item.topic === topic && item.subject === subject);
      if (exists) {
        return prev.filter((item) => !(item.topic === topic && item.subject === subject));
      }
      if (prev.length >= 20) {
        setTopicError('You can select up to 20 topics per session.');
        return prev;
      }
      return [...prev, { topic, subject }];
    });
  };

  const removeTopic = (topic, subject) => {
    setSelectedTopics((prev) =>
      prev.filter((item) => !(item.topic === topic && item.subject === subject))
    );
  };

  const handleSelectAllVisible = () => {
    setTopicError('');
    setSelectedTopics((prev) => {
      const next = [...prev];
      const existing = new Set(prev.map((i) => `${i.subject}::${i.topic}`));
      for (const topic of filteredTopics) {
        const key = `${activeSubject}::${topic}`;
        if (!existing.has(key) && next.length < 20) {
          existing.add(key);
          next.push({ topic, subject: activeSubject });
        }
      }
      return next;
    });
  };

  const handleClearAll = () => {
    setSelectedTopics([]);
    setTopicError('');
  };

  const handleStart = () => {
    if (selectedTopics.length === 0) {
      setTopicError('Please select at least one topic to start the interview.');
      return;
    }
    const primary = selectedTopics[0];
    navigate('/interview', {
      state: {
        topic: primary.topic,
        subject: primary.subject,
        config: {
          role: effectiveRole,
          interviewType,
          difficulty,
          questionCount,
          topics: selectedTopics.map((item) => item.topic),
          topicDistribution,
          jobDescription: jobDescription.trim(),
          customInstructions: customInstructions.trim(),
        },
      },
    });
  };

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text="AI Interview Studio"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description="Configure a tailored mock interview by role, format, difficulty, and topic."
          action={
            <Link to="/history">
              <Button variant="secondary" size="sm">
                <History size={14} />
                Interview History
              </Button>
            </Link>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left 2 columns: configuration */}
          <div className="lg:col-span-2 space-y-5">
            {/* Step 1: Role */}
            <SlitRiseCard delay={0.02}>
              <Card className="p-5 sm:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Briefcase size={16} className="text-primary" />
                  <SectionHeader title="1. Target Role" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {ROLES.map((r) => {
                    const active = roleChoice === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRoleChoice(r)}
                        className={cn(
                          'px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium',
                          active ? 'neu-pill-active' : 'neu-pill'
                        )}
                      >
                        {r}
                      </button>
                    );
                  })}
                </div>
                {roleChoice === 'Custom Role' && (
                  <Input
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    placeholder="Enter custom role (e.g. Cloud Security Engineer)"
                    className="mt-3"
                  />
                )}
              </Card>
            </SlitRiseCard>

            {/* Step 2: Format, Difficulty & Length */}
            <SlitRiseCard delay={0.05}>
              <Card className="p-5 sm:p-6 space-y-5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal size={16} className="text-primary" />
                  <SectionHeader title="2. Interview Format & Difficulty" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {INTERVIEW_TYPES.map((t) => {
                    const active = interviewType === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => {
                          setInterviewType(t.value);
                          if (t.value === 'hr' || t.value === 'behavioral') {
                            setActiveSubject('HR');
                          }
                        }}
                        className={cn(
                          'text-left p-3.5 rounded-xl',
                          active ? 'neu-option-active' : 'neu-option'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className={cn('text-sm font-semibold', active ? 'text-primary' : 'text-foreground')}>
                            {t.label}
                          </span>
                          {active && <CheckCircle2 size={15} className="text-primary" />}
                        </div>
                        <p className="text-xs text-muted mt-0.5">{t.desc}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <p className="text-xs font-medium text-subtle mb-2">Difficulty</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {DIFFICULTIES.map((d) => (
                        <button
                          key={d.value}
                          type="button"
                          onClick={() => setDifficulty(d.value)}
                          className={cn(
                            'py-2 rounded-xl text-xs font-medium',
                            difficulty === d.value ? 'neu-pill-active' : 'neu-pill text-muted hover:text-foreground'
                          )}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-subtle mb-2">Number of Questions</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {QUESTION_COUNTS.map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setQuestionCount(count)}
                          className={cn(
                            'py-2 rounded-xl text-xs font-medium tabular-nums',
                            questionCount === count ? 'neu-pill-active' : 'neu-pill text-muted hover:text-foreground'
                          )}
                        >
                          {count} Qs
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </SlitRiseCard>

            {/* Step 3: Primary Focus Topic — no blur-fade-in animation */}
            <Card className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <SectionHeader
                  title="3. Primary Focus Topic"
                  description="Select one or more topics to cover evenly during your interview"
                />
                <Badge variant={selectedTopics.length > 0 ? 'primary' : 'neutral'} className="tabular-nums">
                  {selectedTopics.length} selected
                </Badge>
              </div>

              {selectedTopics.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pb-1">
                  {selectedTopics.map((item) => (
                    <span
                      key={`${item.subject}::${item.topic}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft border border-primary/25 px-2.5 py-1 text-xs font-medium text-primary"
                    >
                      <span className="text-[10px] opacity-75">{item.subject}</span>
                      <span>{item.topic}</span>
                      <button
                        type="button"
                        onClick={() => removeTopic(item.topic, item.subject)}
                        aria-label={`Remove ${item.topic}`}
                        className="rounded-full hover:bg-primary/20 p-0.5 transition-colors"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {SUBJECTS.map((subj) => (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => setActiveSubject(subj)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap',
                        activeSubject === subj ? 'neu-pill-active' : 'neu-pill text-muted hover:text-foreground'
                      )}
                    >
                      {subj}
                    </button>
                  ))}
                </div>
                <SearchBar
                  value={query}
                  onChange={setQuery}
                  placeholder="Filter topics…"
                  className="sm:w-56 sm:ml-auto"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAllVisible}
                    className="font-medium text-primary hover:underline"
                  >
                    Select all ({filteredTopics.length})
                  </button>
                  {selectedTopics.length > 0 && (
                    <>
                      <span className="text-subtle">·</span>
                      <button
                        type="button"
                        onClick={handleClearAll}
                        className="font-medium text-muted hover:text-destructive transition-colors"
                      >
                        Clear all
                      </button>
                    </>
                  )}
                </div>

                {selectedTopics.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-subtle">Distribution:</span>
                    {['balanced', 'sequential'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setTopicDistribution(mode)}
                        className={cn(
                          'px-2.5 py-1 rounded-lg capitalize font-medium',
                          topicDistribution === mode ? 'neu-pill-active' : 'neu-pill text-muted hover:text-foreground'
                        )}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {topicError && (
                <p className="text-xs text-destructive" role="alert">
                  {topicError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredTopics.map((topic) => {
                  const isSelected = selectedTopics.some(
                    (item) => item.topic === topic && item.subject === activeSubject
                  );
                  return (
                    <button
                      key={`${activeSubject}::${topic}`}
                      type="button"
                      role="checkbox"
                      aria-checked={isSelected}
                      onClick={() => toggleTopic(topic, activeSubject)}
                      className={cn(
                        'flex items-center justify-between gap-2 text-left px-4 py-3 rounded-xl text-sm',
                        isSelected
                          ? 'neu-option-active text-primary font-semibold'
                          : 'neu-option text-foreground'
                      )}
                    >
                      <span className="truncate">{topic}</span>
                      {isSelected && <CheckCircle2 size={15} className="text-primary shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Step 4: Optional Context */}
            <SlitRiseCard delay={0.11}>
              <Card className="p-5 sm:p-6 space-y-4">
                <SectionHeader
                  title="4. Optional Context"
                  description="Paste a job description or focus instructions to tailor questions"
                />
                <div>
                  <label htmlFor="cfg-jd" className="block text-xs font-medium text-foreground mb-1.5">
                    Job Description (optional)
                  </label>
                  <Textarea
                    id="cfg-jd"
                    rows={3}
                    maxLength={2000}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste key requirements or responsibilities from the role…"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-inst" className="block text-xs font-medium text-foreground mb-1.5">
                    Custom Instructions (optional)
                  </label>
                  <Input
                    id="cfg-inst"
                    maxLength={600}
                    value={customInstructions}
                    onChange={(e) => setCustomInstructions(e.target.value)}
                    placeholder="e.g. Emphasize time/space complexity and real-world system trade-offs"
                  />
                </div>
              </Card>
            </SlitRiseCard>
          </div>

          {/* Right column: Sticky Interview Summary */}
          <div className="lg:sticky lg:top-24">
            <SlitRiseCard delay={0.08}>
              <Card className="p-6 shadow-elevated space-y-5">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-primary-soft text-primary">
                    <Sparkles size={16} />
                  </div>
                  <h2 className="font-display text-base font-bold text-foreground">
                    Interview Summary
                  </h2>
                </div>

                <dl className="space-y-3 text-sm border-y border-border py-4">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Role</dt>
                    <dd className="font-medium text-foreground text-right truncate max-w-[160px]">
                      {effectiveRole}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Format</dt>
                    <dd>
                      <Badge variant="primary" className="capitalize">{interviewType}</Badge>
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Difficulty</dt>
                    <dd className="font-medium text-foreground capitalize">{difficulty}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Length</dt>
                    <dd className="font-medium text-foreground tabular-nums">{questionCount} questions</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Topics</dt>
                    <dd className="font-medium text-foreground text-right truncate max-w-[175px]">
                      {selectedTopics.length === 0
                        ? 'Not selected'
                        : selectedTopics.length === 1
                        ? `${selectedTopics[0].subject} · ${selectedTopics[0].topic}`
                        : `${selectedTopics.length} topics (${topicDistribution})`}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Context</dt>
                    <dd className="text-muted text-right">
                      {jobDescription || customInstructions ? 'Custom added' : 'Default'}
                    </dd>
                  </div>
                </dl>

                <Button
                  size="lg"
                  className="w-full"
                  disabled={selectedTopics.length === 0}
                  onClick={handleStart}
                >
                  <Play size={15} />
                  Start Interview
                </Button>
                {selectedTopics.length === 0 && (
                  <p className="text-xs text-subtle text-center">
                    Select at least one focus topic in step 3 to start.
                  </p>
                )}
              </Card>
            </SlitRiseCard>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
};

export default TopicSelectPage;
