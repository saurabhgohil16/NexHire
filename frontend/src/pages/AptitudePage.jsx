import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Brain,
  Timer,
  Trophy,
  Target,
  Play,
  History,
  AlertTriangle,
  Building2,
  BookOpen,
  RotateCcw,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import axiosInstance from '@/api/axiosInstance';
import { useTheme } from '@/context/ThemeContext';
import PageWrapper from '@/components/layout/PageWrapper';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  ProgressBar,
  SectionHeader,
  Select,
  StatCard,
  Tabs,
} from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import { useToast } from '@/components/ui/ToastProvider';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const AptitudePage = () => {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const { showToast } = useToast();

  const [dashboard, setDashboard] = useState(null);
  const [topicsMeta, setTopicsMeta] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);

  const [mode, setMode] = useState('mock');
  const [category, setCategory] = useState('Quantitative Aptitude');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [companyTag, setCompanyTag] = useState('TCS NQT Pattern');
  const [questionCount, setQuestionCount] = useState(8);
  const [durationMinutes, setDurationMinutes] = useState(10);

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, topicRes] = await Promise.all([
        axiosInstance.get('/aptitude/dashboard'),
        axiosInstance.get('/aptitude/topics'),
      ]);
      setDashboard(dashRes.data);
      setTopicsMeta(topicRes.data.topics || []);
    } catch {
      setError('Could not load Aptitude Preparation dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleStart = async (override = {}) => {
    setStarting(true);
    try {
      const payload = {
        mode: override.mode || mode,
        category: override.category ?? (mode === 'topic' ? category : ''),
        topic: override.topic ?? (mode === 'topic' ? topic : ''),
        difficulty: override.difficulty ?? difficulty,
        companyTag: override.companyTag ?? (mode === 'company' ? companyTag : ''),
        questionCount: override.questionCount ?? questionCount,
        durationMinutes: override.durationMinutes ?? durationMinutes,
      };
      const res = await axiosInstance.post('/aptitude/start', payload);
      navigate(`/aptitude/test/${res.data.attemptId}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not start aptitude test.', 'error');
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading Aptitude Preparation…" />
      </PageWrapper>
    );
  }

  if (error || !dashboard) {
    return (
      <PageWrapper>
        <ErrorState message={error || 'Unable to load module.'} onRetry={fetchDashboard} />
      </PageWrapper>
    );
  }

  const categories = dashboard.categories || [];
  const companyPatterns = dashboard.companyPatterns || [];
  const categoryStats = dashboard.categoryStats || [];
  const weakTopics = dashboard.weakTopics || [];
  const activeAttempt = dashboard.activeAttempt;
  const filteredTopics = topicsMeta.filter((t) => t.category === category);

  const chartData = {
    labels: categoryStats.map((c) => c.category.replace(' Aptitude', '').replace(' Reasoning', '').replace(' Ability', '').replace(' Interpretation', '')),
    datasets: [
      {
        label: 'Accuracy %',
        data: categoryStats.map((c) => c.accuracy),
        backgroundColor: isDark ? 'rgba(74, 222, 128, 0.88)' : 'rgba(21, 128, 61, 0.88)',
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#161A23' : '#0F172A',
        padding: 10,
        cornerRadius: 10,
        callbacks: { label: (ctx) => ` Accuracy: ${ctx.parsed.y}%` },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: isDark ? '#94A3B8' : '#64748B', font: { size: 11 } },
      },
      y: {
        min: 0,
        max: 100,
        grid: { color: isDark ? 'rgba(51, 65, 85, 0.35)' : 'rgba(226, 232, 240, 0.9)' },
        ticks: { color: isDark ? '#94A3B8' : '#64748B', font: { size: 11 }, callback: (v) => `${v}%` },
      },
    },
  };

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text="Aptitude Preparation"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description="Sharpen Quantitative, Logical Reasoning, Verbal Ability, and Data Interpretation with timed tests."
          action={
            <Link to="/aptitude/history">
              <Button variant="secondary" size="sm">
                <History size={14} />
                Test History
              </Button>
            </Link>
          }
        />

        {/* Resume Unfinished Test */}
        {activeAttempt && (
          <SlitRiseCard trigger="mount">
            <Card className="p-5 bg-primary-soft/70 border-primary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-primary text-primary-foreground shrink-0">
                  <RotateCcw size={17} />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold text-foreground">
                    Resume unfinished test: {activeAttempt.title}
                  </h2>
                  <p className="text-xs text-muted mt-0.5 tabular-nums">
                    {activeAttempt.totalQuestions} questions · {Math.ceil(activeAttempt.remainingSeconds / 60)} min left
                  </p>
                </div>
              </div>
              <Link to={`/aptitude/test/${activeAttempt.id}`}>
                <Button size="sm">
                  Resume Test
                  <Play size={13} />
                </Button>
              </Link>
            </Card>
          </SlitRiseCard>
        )}

        {/* Real KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SlitRiseCard delay={0.03}>
            <StatCard icon={BookOpen} label="Question Bank" value={dashboard.totalQuestions} sub="original verified MCQs" tone="primary" />
          </SlitRiseCard>
          <SlitRiseCard delay={0.06}>
            <StatCard icon={Brain} label="Tests Completed" value={dashboard.testsCompleted} sub="timed & topic runs" tone="info" />
          </SlitRiseCard>
          <SlitRiseCard delay={0.09}>
            <StatCard icon={Target} label="Avg Accuracy" value={dashboard.testsCompleted > 0 ? `${dashboard.averageAccuracy}%` : '—'} sub="across all attempts" tone="success" />
          </SlitRiseCard>
          <SlitRiseCard delay={0.12}>
            <StatCard icon={Trophy} label="Best Score" value={dashboard.testsCompleted > 0 ? `${dashboard.bestScore}%` : '—'} sub="personal record" tone="warning" />
          </SlitRiseCard>
        </div>

        {/* Test Launcher */}
        <SlitRiseCard delay={0.08}>
          <Card className="p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <SectionHeader
                title="Start a Practice Session"
                description="Questions are randomized and strictly graded on the server."
              />
              <Tabs
                value={mode}
                onChange={(next) => {
                  setMode(next);
                  setTopic('');
                }}
                items={[
                  { value: 'mock', label: 'Mock Test' },
                  { value: 'topic', label: 'Topic-wise' },
                  { value: 'company', label: 'Company Pattern' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {mode === 'topic' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-subtle mb-1.5">Category</label>
                    <Select
                      value={category}
                      onChange={(e) => {
                        setCategory(e.target.value);
                        setTopic('');
                      }}
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-subtle mb-1.5">Topic (optional)</label>
                    <Select value={topic} onChange={(e) => setTopic(e.target.value)}>
                      <option value="">All Topics in Category</option>
                      {filteredTopics.map((t) => (
                        <option key={t.topic} value={t.topic}>
                          {t.topic} ({t.count})
                        </option>
                      ))}
                    </Select>
                  </div>
                </>
              )}

              {mode === 'company' && (
                <div>
                  <label className="block text-xs font-medium text-subtle mb-1.5">Practice Pattern</label>
                  <Select value={companyTag} onChange={(e) => setCompanyTag(e.target.value)}>
                    {companyPatterns.map((cp) => (
                      <option key={cp} value={cp}>{cp}</option>
                    ))}
                  </Select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-subtle mb-1.5">Difficulty</label>
                <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  <option value="">Mixed</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-medium text-subtle mb-1.5">Questions</label>
                <Select value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))}>
                  <option value={5}>5 Questions</option>
                  <option value={8}>8 Questions</option>
                  <option value={12}>12 Questions</option>
                  <option value={16}>16 Questions</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-medium text-subtle mb-1.5">Time Limit</label>
                <Select value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))}>
                  <option value={5}>5 Minutes</option>
                  <option value={10}>10 Minutes</option>
                  <option value={15}>15 Minutes</option>
                  <option value={25}>25 Minutes</option>
                </Select>
              </div>
            </div>

            {mode === 'company' && (
              <p className="text-xs text-subtle flex items-center gap-1.5">
                <Building2 size={13} />
                Company pattern tracks group our original aptitude questions by common exam style.
              </p>
            )}

            <div className="flex justify-end pt-1">
              <Button size="lg" loading={starting} onClick={() => handleStart()}>
                {!starting && <Timer size={16} />}
                Start Timed Test
              </Button>
            </div>
          </Card>
        </SlitRiseCard>

        {/* Analytics Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SlitRiseCard className="lg:col-span-2">
            <Card className="p-6 h-full">
              <SectionHeader
                title="Category Accuracy"
                description="Calculated strictly from your completed aptitude attempts"
              />
              {dashboard.testsCompleted === 0 ? (
                <EmptyState
                  icon={Target}
                  title="No test data yet"
                  description="Complete your first timed test to view category-wise accuracy."
                  className="py-12"
                />
              ) : (
                <div className="h-56 mt-4">
                  <Bar data={chartData} options={chartOptions} />
                </div>
              )}
            </Card>
          </SlitRiseCard>

          <SlitRiseCard>
            <Card className="p-6 h-full space-y-4">
              <SectionHeader title="Category Breakdown" />
              <div className="space-y-3.5">
                {categoryStats.map((c) => (
                  <div key={c.category}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-foreground truncate pr-2">{c.category}</span>
                      <span className="text-muted tabular-nums shrink-0">
                        {c.total > 0 ? `${c.accuracy}%` : '—'}
                      </span>
                    </div>
                    <ProgressBar value={c.accuracy} max={100} />
                  </div>
                ))}
              </div>

              {weakTopics.length > 0 && (
                <div className="pt-4 border-t border-border">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-warning mb-2">
                    <AlertTriangle size={13} />
                    Weak Topics
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {weakTopics.map((wt) => (
                      <Badge key={wt.topic} variant="warning">{wt.topic}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </SlitRiseCard>
        </div>
      </div>
    </PageWrapper>
  );
};

export default AptitudePage;
