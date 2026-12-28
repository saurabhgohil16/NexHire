import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Upload, FileText, X, ArrowLeft, ArrowRight } from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import { useTheme } from '@/context/ThemeContext';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button, Card, ProgressBar, Select } from '@/components/ui/primitives';
import ThemeRevealToggle from '@/components/ui/theme-reveal-toggle';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import { cn } from '@/lib/utils';

const COMPANIES = ['TCS', 'Infosys', 'Wipro', 'Cognizant', 'Capgemini', 'HCL'];

const PREP_LEVELS = [
  { value: 'beginner', label: 'Beginner', desc: 'Just started, building core fundamentals' },
  { value: 'intermediate', label: 'Intermediate', desc: 'Revised most topics at least once' },
  { value: 'advanced', label: 'Advanced', desc: 'Confident, focused on realistic mock practice' },
];

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const STEP_LABELS = ['Target Companies', 'Prep Level', 'Resume (Optional)'];

const StepCompanies = ({ selected, onChange }) => (
  <div>
    <SlitRiseText
      as="h2"
      text="Target Companies"
      trigger="mount"
      className="font-display text-xl font-bold text-foreground mb-1"
    />
    <p className="text-sm text-muted mb-6">
      Select all companies you&apos;re targeting. Pick at least one.
    </p>
    <div className="grid grid-cols-2 gap-3">
      {COMPANIES.map((company) => {
        const isSelected = selected.includes(company);
        return (
          <button
            key={company}
            type="button"
            onClick={() =>
              onChange(
                isSelected ? selected.filter((c) => c !== company) : [...selected, company]
              )
            }
            className={cn(
              'flex items-center justify-between rounded-xl px-4 py-3.5 border text-sm font-medium transition-all',
              isSelected
                ? 'bg-primary-soft border-primary text-primary'
                : 'bg-surface border-border text-foreground hover:border-border-strong hover:bg-surface-muted'
            )}
          >
            <span>{company}</span>
            {isSelected && <CheckCircle2 size={16} className="text-primary shrink-0" />}
          </button>
        );
      })}
    </div>
  </div>
);

const StepPrepLevel = ({ prepLevel, semester, onPrepChange, onSemesterChange }) => (
  <div>
    <SlitRiseText
      as="h2"
      text="Your Preparation Level"
      trigger="mount"
      className="font-display text-xl font-bold text-foreground mb-1"
    />
    <p className="text-sm text-muted mb-6">
      This calibrates the starting difficulty of your interviews.
    </p>

    <div className="space-y-3 mb-6">
      {PREP_LEVELS.map((level) => {
        const isSelected = prepLevel === level.value;
        return (
          <button
            key={level.value}
            type="button"
            onClick={() => onPrepChange(level.value)}
            className={cn(
              'w-full flex items-start gap-3 rounded-xl px-4 py-3.5 border text-left transition-all',
              isSelected
                ? 'bg-primary-soft border-primary'
                : 'bg-surface border-border hover:border-border-strong hover:bg-surface-muted'
            )}
          >
            <span
              className={cn(
                'mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center',
                isSelected ? 'border-primary' : 'border-border-strong'
              )}
            >
              {isSelected && <span className="w-2 h-2 rounded-full bg-primary" />}
            </span>
            <div>
              <p className={cn('text-sm font-semibold', isSelected ? 'text-primary' : 'text-foreground')}>
                {level.label}
              </p>
              <p className="text-xs text-muted mt-0.5">{level.desc}</p>
            </div>
          </button>
        );
      })}
    </div>

    <div>
      <label htmlFor="onb-semester" className="block text-xs font-medium text-foreground mb-1.5">
        Current Semester
      </label>
      <Select
        id="onb-semester"
        value={semester}
        onChange={(e) => onSemesterChange(Number(e.target.value))}
      >
        {SEMESTERS.map((s) => (
          <option key={s} value={s}>
            Semester {s}
          </option>
        ))}
      </Select>
    </div>
  </div>
);

const StepResume = ({ resumeText, fileName, onFileUpload, onClear }) => {
  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      onFileUpload(String(event.target.result || '').slice(0, 3000), file.name);
    };
    reader.readAsText(file);
  };

  return (
    <div>
      <SlitRiseText
        as="h2"
        text="Upload Your Resume"
        trigger="mount"
        className="font-display text-xl font-bold text-foreground mb-1"
      />
      <p className="text-sm text-muted mb-6">
        The AI uses your resume to ask project-specific questions.{' '}
        <span className="text-primary font-medium">Optional — you can skip this.</span>
      </p>

      {!resumeText ? (
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-border-strong rounded-2xl py-10 px-4 cursor-pointer hover:border-primary hover:bg-primary-soft/50 transition group">
          <div className="w-11 h-11 rounded-2xl bg-surface-muted group-hover:bg-primary-soft flex items-center justify-center mb-3 transition-colors">
            <Upload size={20} className="text-subtle group-hover:text-primary transition-colors" />
          </div>
          <p className="text-sm font-medium text-foreground">Click to upload resume</p>
          <p className="text-xs text-subtle mt-1">.txt or .pdf — up to 3,000 characters used</p>
          <input type="file" accept=".txt,.pdf" onChange={handleFile} className="hidden" />
        </label>
      ) : (
        <div className="bg-surface-muted border border-border rounded-2xl p-4 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-primary-soft text-primary shrink-0">
            <FileText size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-foreground font-medium truncate">{fileName}</p>
            <p className="text-xs text-muted mt-0.5">{resumeText.length} characters extracted</p>
            <p className="text-xs text-subtle mt-2 line-clamp-2">{resumeText.slice(0, 120)}…</p>
          </div>
          <button
            type="button"
            onClick={onClear}
            aria-label="Remove resume"
            className="text-subtle hover:text-destructive transition-colors shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

const OnboardingPage = () => {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [step, setStep] = useState(0);
  const [companies, setCompanies] = useState([]);
  const [prepLevel, setPrepLevel] = useState('beginner');
  const [semester, setSemester] = useState(6);
  const [resumeText, setResumeText] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const canProceed = () => {
    if (step === 0) return companies.length > 0;
    if (step === 1) return Boolean(prepLevel);
    return true;
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      await axiosInstance.post('/user/onboarding', {
        targetCompanies: companies,
        preparationLevel: prepLevel,
        currentSemester: semester,
        resumeText,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  const handleNext = () => {
    setError('');
    if (step < 2) {
      setStep(step + 1);
    } else {
      handleSubmit();
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center px-4 py-10 relative">
      <div className="absolute top-5 right-5">
        <ThemeRevealToggle theme={theme} onThemeChange={setTheme} className="size-10" iconClassName="size-[18px]" />
      </div>

      <div className="w-full max-w-lg">
        <div className="flex flex-col items-center text-center mb-8">
          <BrandLogo size={34} />
          <p className="text-sm text-muted mt-2">
            Let&apos;s personalize your workspace — takes about 60 seconds
          </p>
        </div>

        <SlitRiseCard trigger="mount">
          <Card className="p-7 sm:p-8 shadow-elevated">
            <div className="mb-7">
              <div className="flex items-center justify-between text-xs font-medium text-subtle mb-2">
                <span>Step {step + 1} of 3</span>
                <span className="text-foreground">{STEP_LABELS[step]}</span>
              </div>
              <ProgressBar value={step + 1} max={3} />
            </div>

            {step === 0 && <StepCompanies selected={companies} onChange={setCompanies} />}
            {step === 1 && (
              <StepPrepLevel
                prepLevel={prepLevel}
                semester={semester}
                onPrepChange={setPrepLevel}
                onSemesterChange={setSemester}
              />
            )}
            {step === 2 && (
              <StepResume
                resumeText={resumeText}
                fileName={resumeFileName}
                onFileUpload={(text, name) => {
                  setResumeText(text);
                  setResumeFileName(name);
                }}
                onClear={() => {
                  setResumeText('');
                  setResumeFileName('');
                }}
              />
            )}

            {error && (
              <div className="mt-5 bg-destructive-soft border border-destructive/20 text-destructive text-sm rounded-xl px-4 py-3">
                {error}
              </div>
            )}

            <div className="flex gap-3 mt-8">
              {step > 0 && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setError('');
                    setStep(step - 1);
                  }}
                  disabled={loading}
                  className="flex-1"
                >
                  <ArrowLeft size={15} />
                  Back
                </Button>
              )}
              <Button
                type="button"
                onClick={handleNext}
                disabled={!canProceed()}
                loading={loading}
                className="flex-1"
              >
                {loading ? 'Saving…' : step === 2 ? 'Finish Setup' : (
                  <>
                    Continue
                    <ArrowRight size={15} />
                  </>
                )}
              </Button>
            </div>

            {step === 2 && !loading && (
              <button
                type="button"
                onClick={handleSubmit}
                className="w-full text-center text-xs text-subtle hover:text-foreground mt-3 transition-colors"
              >
                Skip resume upload for now
              </button>
            )}
          </Card>
        </SlitRiseCard>
      </div>
    </div>
  );
};

export default OnboardingPage;
