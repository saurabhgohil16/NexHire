import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Sparkles,
  History,
  ShieldCheck,
  Target,
  TrendingUp,
} from 'lucide-react';
import ResumeUploadCloud from '@/components/resume/ResumeUploadCloud';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  SectionHeader,
  StatCard,
  Tabs,
  Textarea,
} from '@/components/ui/primitives';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import { useToast } from '@/components/ui/ToastProvider';

const MAX_MB = 5;

const ResumeAnalyzerPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [history, setHistory] = useState([]);
  const [inputMode, setInputMode] = useState('file'); // 'file' | 'text'
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    axiosInstance
      .get('/resume/history')
      .then((res) => setHistory(res.data.analyses || []))
      .catch(() => {
        // non-blocking dashboard preview
      });
  }, []);

  const handleFileChange = (selected) => {
    setError('');
    if (!selected) return;
    const ext = selected.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'docx'].includes(ext)) {
      setError('Please upload a PDF (.pdf) or DOCX (.docx) file.');
      return;
    }
    if (selected.size > MAX_MB * 1024 * 1024) {
      setError(`File exceeds the ${MAX_MB} MB size limit.`);
      return;
    }
    setFile(selected);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError('');

    if (inputMode === 'file' && !file) {
      setError('Please select a PDF or DOCX resume file.');
      return;
    }
    if (inputMode === 'text' && resumeText.trim().length < 40) {
      setError('Please paste at least 40 characters of your resume.');
      return;
    }

    setAnalyzing(true);
    try {
      let res;
      if (inputMode === 'file') {
        const formData = new FormData();
        formData.append('resume', file);
        formData.append('targetRole', targetRole);
        formData.append('jobDescription', jobDescription);
        res = await axiosInstance.post('/resume/analyze', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        res = await axiosInstance.post('/resume/analyze', {
          resumeText,
          targetRole,
          jobDescription,
          fileName: 'Pasted Resume',
        });
      }
      showToast('Resume analysis complete!', 'success');
      navigate(`/resume/${res.data.analysis._id}`, {
        state: { analysis: res.data.analysis },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to analyze resume right now. Please check your AI provider settings.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const latest = history[0] || null;
  const avgOverall = history.length
    ? Math.round(history.reduce((s, a) => s + (a.scores?.overall || 0), 0) / history.length)
    : null;

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text="AI Resume Analyzer"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description="Upload your PDF or DOCX resume for evidence-based scoring, ATS checks, and job description matching."
          action={
            <Link to="/resume/history">
              <Button variant="secondary" size="sm">
                <History size={14} />
                Analysis History ({history.length})
              </Button>
            </Link>
          }
        />

        {/* Real Summary Stats */}
        {history.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <SlitRiseCard delay={0.03}>
              <StatCard
                icon={FileText}
                label="Analyses Saved"
                value={history.length}
                sub="user-scoped reports"
                tone="primary"
              />
            </SlitRiseCard>
            <SlitRiseCard delay={0.06}>
              <StatCard
                icon={TrendingUp}
                label="Latest Score"
                value={`${latest?.scores?.overall ?? 0}/100`}
                sub={`ATS: ${latest?.scores?.atsCompatibility ?? 0}/100`}
                tone="success"
              />
            </SlitRiseCard>
            <SlitRiseCard delay={0.09}>
              <StatCard
                icon={Target}
                label="Average Score"
                value={`${avgOverall}/100`}
                sub="across all uploads"
                tone="info"
              />
            </SlitRiseCard>
          </div>
        )}

        {/* Processing Cloud Stage */}
        {analyzing ? (
          <SlitRiseCard trigger="mount">
            <Card className="p-6 sm:p-10">
              <ResumeUploadCloud
                file={file}
                analyzing
                maxMb={MAX_MB}
                className="min-h-[280px]"
              />
            </Card>
          </SlitRiseCard>
        ) : (
          <form onSubmit={handleAnalyze} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Upload / Paste Column */}
            <SlitRiseCard className="lg:col-span-2">
              <Card className="p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <SectionHeader
                    title="1. Provide Your Resume"
                    description="Processed strictly in memory — files are never saved publicly"
                  />
                  <Tabs
                    value={inputMode}
                    onChange={(next) => {
                      setInputMode(next);
                      setError('');
                    }}
                    items={[
                      { value: 'file', label: 'Upload PDF / DOCX' },
                      { value: 'text', label: 'Paste Text' },
                    ]}
                  />
                </div>

                {inputMode === 'file' ? (
                  <ResumeUploadCloud
                    file={file}
                    onSelectFile={handleFileChange}
                    onClearFile={() => setFile(null)}
                    maxMb={MAX_MB}
                  />
                ) : (
                  <Textarea
                    rows={10}
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Paste your plain-text resume content here…"
                  />
                )}

                {error && (
                  <div className="bg-destructive-soft border border-destructive/20 text-destructive text-sm rounded-xl px-4 py-3">
                    {error}
                  </div>
                )}

                <div className="flex items-center gap-2 text-xs text-subtle pt-1">
                  <ShieldCheck size={14} className="text-primary shrink-0" />
                  <span>
                    Documents are parsed in memory and protected with prompt-injection fencing. AI suggestions never fabricate qualifications.
                  </span>
                </div>
              </Card>
            </SlitRiseCard>

            {/* Target Role & JD Matcher */}
            <SlitRiseCard delay={0.06}>
              <Card className="p-6 space-y-4">
                <SectionHeader
                  title="2. Target Role & JD"
                  description="Optional job description enables exact skills-gap matching"
                />
                <div>
                  <label htmlFor="res-role" className="block text-xs font-medium text-foreground mb-1.5">
                    Target Role
                  </label>
                  <Input
                    id="res-role"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Full Stack Developer"
                  />
                </div>
                <div>
                  <label htmlFor="res-jd" className="block text-xs font-medium text-foreground mb-1.5">
                    Job Description (Optional)
                  </label>
                  <Textarea
                    id="res-jd"
                    rows={6}
                    maxLength={4000}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste job requirements to highlight matching & missing skills…"
                  />
                </div>

                <Button type="submit" size="lg" className="w-full mt-2">
                  <Sparkles size={16} />
                  Analyze Resume
                </Button>
              </Card>
            </SlitRiseCard>
          </form>
        )}

        {/* Recent History Preview */}
        {history.length > 0 && !analyzing && (
          <Card className="p-6 space-y-4">
            <SectionHeader
              title="Recent Analyses"
              action={
                <Link to="/resume/history" className="text-xs font-medium text-primary hover:underline">
                  View all
                </Link>
              }
            />
            <div className="divide-y divide-border">
              {history.slice(0, 3).map((item) => (
                <Link
                  key={item._id}
                  to={`/resume/${item._id}`}
                  className="py-3 flex items-center justify-between gap-3 hover:opacity-85 transition-opacity"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{item.fileName}</p>
                    <p className="text-xs text-subtle mt-0.5">
                      {item.targetRole} ·{' '}
                      {new Date(item.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <Badge variant={item.scores?.overall >= 75 ? 'success' : item.scores?.overall >= 50 ? 'warning' : 'destructive'}>
                    {item.scores?.overall ?? 0}/100
                  </Badge>
                </Link>
              ))}
            </div>
          </Card>
        )}
      </div>
    </PageWrapper>
  );
};

export default ResumeAnalyzerPage;
