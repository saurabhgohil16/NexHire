import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  RefreshCw,
  ChevronRight,
  CheckCircle2,
  Circle,
  Clock,
  Calendar,
  AlertCircle,
  Cpu,
  ListChecks,
} from 'lucide-react';
import { Badge, Button, Card, ProgressBar, SectionHeader } from '@/components/ui/primitives';
import { EmptyState, LoadingState } from '@/components/ui/StateViews';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import { cn } from '@/lib/utils';

const PRIORITY_BADGE = {
  high: 'destructive',
  medium: 'warning',
  low: 'info',
};

export const RecommendationsPanel = ({
  data,
  loading,
  error,
  onRefresh,
}) => {
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <SectionHeader
            title="Personalized Recommendations"
            description="Generated from your actual activity across NexHire modules."
          />
          {data && (
            <Badge variant={data.source === 'ai' ? 'primary' : 'neutral'}>
              <Cpu size={12} />
              {data.source === 'ai'
                ? `AI (${data.providerUsed || 'configured'})`
                : 'Analytics Fallback'}
            </Badge>
          )}
        </div>
        <Button variant="secondary" size="sm" onClick={onRefresh} loading={loading}>
          <RefreshCw size={14} />
          {data ? 'Refresh' : 'Generate'}
        </Button>
      </div>

      {loading && !data && <LoadingState message="Analyzing your cross-module progress…" />}

      {error && (
        <Card className="p-4 border-destructive/30 bg-destructive-soft/40 flex items-center gap-2 text-sm text-destructive">
          <AlertCircle size={16} />
          <span>{error}</span>
        </Card>
      )}

      {data?.summary && (
        <SlitRiseCard>
          <Card className="p-4 bg-primary-soft/35 border-primary/20">
            <div className="flex items-start gap-2.5">
              <Sparkles size={16} className="text-primary mt-0.5 shrink-0" />
              <p className="text-sm text-foreground leading-relaxed">{data.summary}</p>
            </div>
          </Card>
        </SlitRiseCard>
      )}

      {!loading && data?.recommendations?.length === 0 && (
        <EmptyState
          icon={Sparkles}
          title="No recommendations available yet"
          description="Complete a practice session, coding problem, or aptitude test to unlock tailored next steps."
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data?.recommendations || []).map((rec, idx) => (
          <SlitRiseCard key={`${rec.title}-${idx}`} delay={idx * 0.04}>
            <Card className="p-5 h-full flex flex-col justify-between gap-4 hover:border-border-strong transition-colors">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <Badge variant={PRIORITY_BADGE[rec.priority] || 'neutral'}>
                    {rec.priority} priority
                  </Badge>
                  <Badge variant="neutral">{rec.module}</Badge>
                </div>
                <h3 className="font-display font-semibold text-base text-foreground">
                  {rec.title}
                </h3>
                <p className="text-sm text-muted leading-relaxed">{rec.description}</p>
              </div>
              <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
                <span className="text-xs text-subtle truncate">{rec.reason}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(rec.targetRoute || '/progress')}
                  className="shrink-0"
                >
                  Open
                  <ChevronRight size={13} />
                </Button>
              </div>
            </Card>
          </SlitRiseCard>
        ))}
      </div>
    </div>
  );
};

export const WeeklyPlanPanel = ({
  plan,
  loading,
  generating,
  updatingIndex,
  onGenerate,
  onToggleTask,
}) => {
  const navigate = useNavigate();
  const tasks = plan?.tasks || [];
  const completedCount = tasks.filter((t) => t.completed).length;
  const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <SectionHeader
              title="Weekly Preparation Plan"
              description={
                plan
                  ? `Week of ${plan.weekStart} • ${completedCount}/${tasks.length} tasks done`
                  : 'Generate a personalized 7-day study plan from your weak areas and upcoming deadlines.'
              }
            />
            {plan && (
              <Badge variant={plan.source === 'ai' ? 'primary' : 'neutral'}>
                {plan.source === 'ai' ? `AI (${plan.providerUsed || 'configured'})` : 'Analytics Plan'}
              </Badge>
            )}
          </div>
        </div>
        {plan && (
          <Button size="sm" onClick={onGenerate} loading={generating}>
            <RefreshCw size={14} />
            Regenerate Plan
          </Button>
        )}
      </div>

      {loading && !plan && (
        <Card className="p-8">
          <LoadingState message="Loading your weekly plan…" />
        </Card>
      )}

      {!loading && !plan && (
        <Card className="p-8 sm:p-10">
          <EmptyState
            icon={ListChecks}
            title="No weekly plan generated yet"
            description="Create a structured weekly plan tailored to your real performance, weak topics, and upcoming interviews."
            action={
              <Button size="sm" onClick={onGenerate} loading={generating}>
                <Sparkles size={14} />
                Generate Weekly Plan
              </Button>
            }
          />
        </Card>
      )}

      {plan && (
        <>
          <SlitRiseCard>
            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-foreground">{plan.focusSummary}</span>
                <span className="font-display font-bold text-primary tabular-nums shrink-0">
                  {pct}%
                </span>
              </div>
              <ProgressBar value={pct} max={100} />
            </Card>
          </SlitRiseCard>

          <div className="space-y-2.5">
            {tasks.map((task, idx) => (
              <SlitRiseCard key={task._id || `${task.title}-${idx}`} delay={idx * 0.03}>
                <Card
                  className={cn(
                    'p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors',
                    task.completed && 'opacity-75 bg-surface-muted/40'
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      disabled={updatingIndex === idx}
                      onClick={() => onToggleTask(idx, !task.completed)}
                      aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}
                      className="mt-0.5 shrink-0 text-muted hover:text-primary transition-colors disabled:opacity-50"
                    >
                      {task.completed ? (
                        <CheckCircle2 size={20} className="text-success" />
                      ) : (
                        <Circle size={20} />
                      )}
                    </button>
                    <div className="min-w-0 space-y-1">
                      <p
                        className={cn(
                          'text-sm font-semibold text-foreground',
                          task.completed && 'line-through text-muted'
                        )}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="text-xs text-muted leading-relaxed">{task.description}</p>
                      )}
                      <div className="flex items-center gap-2 flex-wrap pt-0.5">
                        <Badge variant="neutral">{task.module}</Badge>
                        <Badge variant={PRIORITY_BADGE[task.priority] || 'neutral'}>
                          {task.priority}
                        </Badge>
                        {task.dayLabel && (
                          <span className="text-xs text-subtle inline-flex items-center gap-1">
                            <Calendar size={11} />
                            {task.dayLabel}
                          </span>
                        )}
                        {task.estimatedMinutes && (
                          <span className="text-xs text-subtle inline-flex items-center gap-1">
                            <Clock size={11} />
                            {task.estimatedMinutes}m
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(task.targetRoute || '/dashboard')}
                    className="shrink-0 self-end sm:self-center"
                  >
                    Go
                    <ChevronRight size={13} />
                  </Button>
                </Card>
              </SlitRiseCard>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
