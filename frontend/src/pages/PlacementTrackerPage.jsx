import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Briefcase,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  Trash2,
  ChevronRight,
  Trophy,
  X,
  Bell,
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
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  SearchBar,
  SectionHeader,
  Select,
  StatCard,
  Tabs,
  Textarea,
} from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import { useOptimisticMutation } from '@/hooks/useOptimisticMutation';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import { cn } from '@/lib/utils';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const ALL_STATUSES = [
  'Interested',
  'Preparing',
  'Applied',
  'Online Assessment',
  'Technical Interview',
  'HR Interview',
  'Offer Received',
  'Selected',
  'Rejected',
  'Withdrawn',
];

const KANBAN_COLUMNS = [
  { key: 'Interested', label: 'Interested', statuses: ['Interested'], targetStatus: 'Interested' },
  { key: 'Preparing', label: 'Preparing', statuses: ['Preparing'], targetStatus: 'Preparing' },
  { key: 'Applied', label: 'Applied', statuses: ['Applied'], targetStatus: 'Applied' },
  { key: 'Assessment', label: 'Assessment', statuses: ['Online Assessment'], targetStatus: 'Online Assessment' },
  { key: 'Interview', label: 'Interview', statuses: ['Technical Interview', 'HR Interview'], targetStatus: 'Technical Interview' },
  { key: 'Offer', label: 'Offer', statuses: ['Offer Received'], targetStatus: 'Offer Received' },
  { key: 'Final', label: 'Final Outcome', statuses: ['Selected', 'Rejected', 'Withdrawn'], targetStatus: 'Selected' },
];

const STATUS_VARIANT = {
  Interested: 'neutral',
  Preparing: 'info',
  Applied: 'primary',
  'Online Assessment': 'warning',
  'Technical Interview': 'warning',
  'HR Interview': 'info',
  'Offer Received': 'success',
  Selected: 'success',
  Rejected: 'destructive',
  Withdrawn: 'neutral',
};

const PlacementTrackerPage = () => {
  const { isDark } = useTheme();
  const { showToast } = useToast();
  const optimistic = useOptimisticMutation();

  const [tab, setTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [applications, setApplications] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [addOpen, setAddOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [draggedAppId, setDraggedAppId] = useState(null);

  const [form, setForm] = useState({
    companyName: '',
    role: '',
    jobType: 'Full-time',
    status: 'Applied',
    location: '',
    appliedDate: '',
    deadline: '',
    applicationLink: '',
    source: '',
    notes: '',
  });
  const [remForm, setRemForm] = useState({ title: '', type: 'follow_up', dueAt: '' });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim());
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);

      const [dashRes, appRes, remRes, calRes] = await Promise.all([
        axiosInstance.get('/applications/dashboard'),
        axiosInstance.get(`/applications?${qs.toString()}`),
        axiosInstance.get('/applications/reminders/all'),
        axiosInstance.get('/applications/calendar/events'),
      ]);
      setDashboard(dashRes.data);
      setApplications(appRes.data.applications || []);
      setReminders(remRes.data.reminders || []);
      setEvents(calRes.data.events || []);
    } catch {
      setError('Could not load Placement Tracker.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post('/applications', form);
      showToast('Application added!', 'success');
      setAddOpen(false);
      setForm({
        companyName: '',
        role: '',
        jobType: 'Full-time',
        status: 'Applied',
        location: '',
        appliedDate: '',
        deadline: '',
        applicationLink: '',
        source: '',
        notes: '',
      });
      fetchAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add application.', 'error');
    }
  };

  const handleStatusChange = (appId, nextStatus) => {
    const existing = applications.find((a) => a._id === appId);
    if (!existing || existing.status === nextStatus) return;

    optimistic.execute({
      key: `app-status:${appId}`,
      applyOptimistic: () => {
        const snapshot = existing.status;
        setApplications((prev) =>
          prev.map((a) => (a._id === appId ? { ...a, status: nextStatus } : a))
        );
        return snapshot;
      },
      request: () => axiosInstance.put(`/applications/${appId}`, { status: nextStatus }),
      onConfirm: async (res) => {
        const confirmedStatus = res.data?.application?.status || nextStatus;
        setApplications((prev) =>
          prev.map((a) => (a._id === appId ? { ...a, status: confirmedStatus } : a))
        );
        showToast(`Moved to ${confirmedStatus}`, 'success');
        // Quietly reconcile server-derived dashboard aggregates
        try {
          const dashRes = await axiosInstance.get('/applications/dashboard');
          setDashboard(dashRes.data);
        } catch {
          // keep current dashboard until next load
        }
      },
      onRollback: (prevStatus) => {
        setApplications((prev) =>
          prev.map((a) => (a._id === appId ? { ...a, status: prevStatus } : a))
        );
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

  const handleDelete = () => {
    if (!deleteId) return;
    const idToDelete = deleteId;
    const removedApp = applications.find((a) => a._id === idToDelete);
    setDeleteId(null);

    optimistic.execute({
      key: `app-delete:${idToDelete}`,
      dedupe: true,
      applyOptimistic: () => {
        const snapshot = applications;
        setApplications((prev) => prev.filter((a) => a._id !== idToDelete));
        return snapshot;
      },
      request: () => axiosInstance.delete(`/applications/${idToDelete}`),
      onConfirm: async () => {
        showToast('Application deleted.', 'info');
        try {
          const dashRes = await axiosInstance.get('/applications/dashboard');
          setDashboard(dashRes.data);
        } catch {
          // silent
        }
      },
      onRollback: (snapshot) => {
        setApplications(removedApp ? snapshot : (prev) => prev);
      },
      onError: (info) => {
        showToast(info.message, 'error');
      },
    });
  };

  const handleAddReminder = async (e) => {
    e.preventDefault();
    if (!remForm.title || !remForm.dueAt) return;
    try {
      await axiosInstance.post('/applications/reminders', remForm);
      showToast('Reminder added!', 'success');
      setRemForm({ title: '', type: 'follow_up', dueAt: '' });
      fetchAll();
    } catch {
      showToast('Could not add reminder.', 'error');
    }
  };

  const handleToggleReminder = (id) => {
    const target = reminders.find((r) => r._id === id);
    if (!target) return;
    const nextDone = !target.completed;

    optimistic.execute({
      key: `rem-toggle:${id}`,
      applyOptimistic: () => {
        const snapshot = Boolean(target.completed);
        setReminders((prev) =>
          prev.map((r) => (r._id === id ? { ...r, completed: nextDone } : r))
        );
        return snapshot;
      },
      request: () => axiosInstance.patch(`/applications/reminders/${id}/toggle`),
      onConfirm: (res) => {
        if (res.data?.reminder) {
          setReminders((prev) =>
            prev.map((r) => (r._id === id ? res.data.reminder : r))
          );
        }
      },
      onRollback: (prevDone) => {
        setReminders((prev) =>
          prev.map((r) => (r._id === id ? { ...r, completed: prevDone } : r))
        );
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

  const handleDeleteReminder = (id) => {
    optimistic.execute({
      key: `rem-delete:${id}`,
      dedupe: true,
      applyOptimistic: () => {
        const snapshot = reminders;
        setReminders((prev) => prev.filter((r) => r._id !== id));
        return snapshot;
      },
      request: () => axiosInstance.delete(`/applications/reminders/${id}`),
      onConfirm: () => {
        showToast('Reminder deleted.', 'info');
      },
      onRollback: (snapshot) => {
        setReminders(snapshot);
      },
      onError: (info) => {
        showToast(info.message, 'error');
      },
    });
  };

  if (loading && !dashboard) return <PageWrapper><LoadingState message="Loading Placement Tracker…" /></PageWrapper>;
  if (error && !dashboard) return <PageWrapper><ErrorState message={error} onRetry={fetchAll} /></PageWrapper>;

  const statusChartData = {
    labels: (dashboard?.statusDistribution || []).map((s) => s.status),
    datasets: [{
      label: 'Applications',
      data: (dashboard?.statusDistribution || []).map((s) => s.count),
      backgroundColor: 'rgba(21, 128, 61, 0.86)',
      borderRadius: 8,
    }],
  };

  const monthlyChartData = {
    labels: (dashboard?.monthlyActivity || []).map((m) => m.month),
    datasets: [{
      label: 'Applications',
      data: (dashboard?.monthlyActivity || []).map((m) => m.count),
      backgroundColor: 'rgba(13, 148, 136, 0.85)',
      borderRadius: 8,
    }],
  };

  const chartOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { color: isDark ? '#94A3B8' : '#64748B', font: { size: 11 } } },
      y: { beginAtZero: true, ticks: { stepSize: 1, color: isDark ? '#94A3B8' : '#64748B' }, grid: { color: isDark ? 'rgba(51,65,85,0.35)' : 'rgba(226,232,240,0.9)' } },
    },
  };

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          title={
            <SlitRiseText
              as="span"
              text="Placement Tracker"
              trigger="mount"
              staggerDuration={0.018}
            />
          }
          description="Track applications, drag-and-drop your pipeline, schedule interview rounds, and manage deadlines."
          action={
            <Button onClick={() => setAddOpen(true)}>
              <Plus size={15} />
              Add Application
            </Button>
          }
        />

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <SlitRiseCard delay={0.02}><StatCard icon={Briefcase} label="Total" value={dashboard?.totalApplications ?? 0} tone="primary" /></SlitRiseCard>
          <SlitRiseCard delay={0.04}><StatCard icon={Clock} label="Active" value={dashboard?.activeApplications ?? 0} tone="info" /></SlitRiseCard>
          <SlitRiseCard delay={0.06}><StatCard icon={CalendarIcon} label="Upcoming" value={dashboard?.upcomingInterviews ?? 0} sub="interviews" tone="warning" /></SlitRiseCard>
          <SlitRiseCard delay={0.08}><StatCard icon={Trophy} label="Offers" value={(dashboard?.offersReceived ?? 0) + (dashboard?.selectedCount ?? 0)} tone="success" /></SlitRiseCard>
          <SlitRiseCard delay={0.1}><StatCard icon={CheckCircle2} label="Conversion" value={`${dashboard?.conversionRate ?? 0}%`} sub="offer/selected rate" tone="primary" /></SlitRiseCard>
        </div>

        <div className="overflow-x-auto pb-1">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: 'overview', label: 'Overview & Analytics' },
              { value: 'kanban', label: 'Kanban Pipeline' },
              { value: 'list', label: `Applications (${applications.length})` },
              { value: 'calendar', label: `Calendar (${events.length})` },
              { value: 'reminders', label: `Reminders (${reminders.filter((r) => !r.completed).length})` },
            ]}
          />
        </div>

        {/* Overview & Analytics */}
        {tab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <SectionHeader title="Application Status Distribution" />
              {dashboard?.statusDistribution?.length > 0 ? (
                <div className="h-60 mt-4"><Bar data={statusChartData} options={chartOpts} /></div>
              ) : (
                <EmptyState icon={Briefcase} title="No applications yet" description="Add your first job application to view real status analytics." />
              )}
            </Card>
            <Card className="p-6">
              <SectionHeader title="Monthly Application Activity" />
              {dashboard?.monthlyActivity?.length > 0 ? (
                <div className="h-60 mt-4"><Bar data={monthlyChartData} options={chartOpts} /></div>
              ) : (
                <EmptyState icon={CalendarIcon} title="No monthly data yet" description="Your application activity over time will appear here." />
              )}
            </Card>
          </div>
        )}

        {/* Kanban Pipeline (Native Drag & Drop) */}
        {tab === 'kanban' && (
          <div className="overflow-x-auto pb-4">
            <div className="grid grid-flow-col auto-cols-[240px] gap-3">
              {KANBAN_COLUMNS.map((col) => {
                const colApps = applications.filter((a) => col.statuses.includes(a.status));
                return (
                  <div
                    key={col.key}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedAppId) {
                        handleStatusChange(draggedAppId, col.targetStatus);
                        setDraggedAppId(null);
                      }
                    }}
                    className="bg-surface-muted/60 border border-border rounded-2xl p-3 space-y-2.5 min-h-[300px]"
                  >
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-semibold text-foreground">{col.label}</span>
                      <Badge variant="neutral">{colApps.length}</Badge>
                    </div>
                    {colApps.map((app) => (
                      <div
                        key={app._id}
                        draggable
                        onDragStart={() => setDraggedAppId(app._id)}
                        className="bg-surface border border-border rounded-xl p-3 shadow-card cursor-grab active:cursor-grabbing hover:border-primary/40 transition-colors space-y-1.5"
                      >
                        <Link to={`/tracker/${app._id}`} className="font-semibold text-sm text-foreground hover:text-primary block truncate">
                          {app.companyName}
                        </Link>
                        <p className="text-xs text-muted truncate">{app.role}</p>
                        <Badge variant={STATUS_VARIANT[app.status] || 'neutral'}>{app.status}</Badge>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Applications List */}
        {tab === 'list' && (
          <div className="space-y-4">
            <Card className="p-4 flex flex-col sm:flex-row gap-3">
              <SearchBar value={search} onChange={setSearch} placeholder="Search company, role, location…" className="flex-1" />
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="sm:w-48">
                <option value="ALL">All Statuses</option>
                {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </Card>

            <Card className="overflow-hidden">
              {applications.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No applications found"
                  description="Add a new application or clear your filters."
                  action={<Button size="sm" onClick={() => setAddOpen(true)}><Plus size={14} /> Add Application</Button>}
                />
              ) : (
                <div className="divide-y divide-border">
                  {applications.map((a) => (
                    <div key={a._id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-muted/40 transition-colors">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link to={`/tracker/${a._id}`} className="font-display font-semibold text-sm text-foreground hover:text-primary">
                            {a.companyName}
                          </Link>
                          <Badge variant="neutral">{a.jobType}</Badge>
                        </div>
                        <p className="text-xs text-muted">{a.role}{a.location ? ` · ${a.location}` : ''}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <Select
                          value={a.status}
                          onChange={(e) => handleStatusChange(a._id, e.target.value)}
                          className="h-8 text-xs w-44"
                        >
                          {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </Select>
                        <Link to={`/tracker/${a._id}`}>
                          <Button variant="secondary" size="sm">Open <ChevronRight size={13} /></Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteId(a._id)}
                          aria-label="Delete application"
                          className="text-destructive hover:bg-destructive-soft"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {/* Calendar Events */}
        {tab === 'calendar' && (
          <Card className="p-6 space-y-4">
            <SectionHeader title="Upcoming Schedule" description="Scheduled interview rounds, application deadlines, and active reminders" />
            {events.length === 0 ? (
              <EmptyState icon={CalendarIcon} title="No upcoming events" description="Add deadlines, interview rounds, or reminders to see your schedule here." />
            ) : (
              <div className="divide-y divide-border">
                {events.map((ev) => (
                  <div key={ev.id} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant={ev.kind === 'interview' ? 'warning' : ev.kind === 'deadline' ? 'destructive' : 'info'} className="capitalize">
                          {ev.kind}
                        </Badge>
                        <span className="text-sm font-semibold text-foreground truncate">{ev.title}</span>
                      </div>
                      {ev.subtitle && <p className="text-xs text-muted mt-0.5">{ev.subtitle}</p>}
                    </div>
                    <span className="text-xs font-mono text-subtle shrink-0">
                      {new Date(ev.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* Reminders */}
        {tab === 'reminders' && (
          <div className="space-y-4">
            <Card className="p-5">
              <SectionHeader title="Add In-App Reminder" description="Stored in NexHire (external email/SMS delivery is not configured)." />
              <form onSubmit={handleAddReminder} className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Input required placeholder="Reminder title…" value={remForm.title} onChange={(e) => setRemForm({ ...remForm, title: e.target.value })} className="sm:col-span-2" />
                <Select value={remForm.type} onChange={(e) => setRemForm({ ...remForm, type: e.target.value })}>
                  <option value="follow_up">Follow-up</option>
                  <option value="deadline">Deadline</option>
                  <option value="interview">Interview</option>
                  <option value="prep">Preparation</option>
                </Select>
                <Input required type="date" value={remForm.dueAt} onChange={(e) => setRemForm({ ...remForm, dueAt: e.target.value })} />
                <div className="sm:col-span-4 flex justify-end">
                  <Button type="submit" size="sm"><Bell size={14} /> Add Reminder</Button>
                </div>
              </form>
            </Card>

            <Card className="divide-y divide-border overflow-hidden">
              {reminders.length === 0 ? (
                <EmptyState icon={Bell} title="No reminders yet" description="Create deadline, interview, or follow-up reminders above." />
              ) : (
                reminders.map((rem) => (
                  <div key={rem._id} className="p-4 flex items-center justify-between gap-3">
                    <button type="button" onClick={() => handleToggleReminder(rem._id)} className="flex items-center gap-3 text-left flex-1 min-w-0">
                      <CheckCircle2 size={18} className={rem.completed ? 'text-success shrink-0' : 'text-subtle shrink-0'} />
                      <div className="min-w-0">
                        <p className={cn('text-sm font-medium truncate', rem.completed ? 'text-muted line-through' : 'text-foreground')}>{rem.title}</p>
                        <p className="text-xs text-subtle">
                          Due {new Date(rem.dueAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {rem.type}
                        </p>
                      </div>
                    </button>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteReminder(rem._id)} className="text-destructive hover:bg-destructive-soft">
                      <Trash2 size={14} />
                    </Button>
                  </div>
                ))
              )}
            </Card>
          </div>
        )}
      </div>

      {/* Add Application Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAddOpen(false)}>
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-elevated" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-foreground">Add Application</h2>
              <button type="button" onClick={() => setAddOpen(false)} className="text-subtle hover:text-foreground"><X size={18} /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <Input required placeholder="Company Name *" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              <Input required placeholder="Job Role *" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <Select value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })}>
                  <option value="Full-time">Full-time</option>
                  <option value="Internship">Internship</option>
                  <option value="Trainee">Trainee</option>
                  <option value="Contract">Contract</option>
                </Select>
                <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-subtle mb-1">Applied Date</label>
                  <Input type="date" value={form.appliedDate} onChange={(e) => setForm({ ...form, appliedDate: e.target.value })} />
                </div>
                <div>
                  <label className="block text-[11px] text-subtle mb-1">Deadline</label>
                  <Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
                </div>
              </div>
              <Input placeholder="Location (optional)" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              <Input placeholder="Application URL (optional)" value={form.applicationLink} onChange={(e) => setForm({ ...form, applicationLink: e.target.value })} />
              <Input placeholder="Source (e.g. Campus Drive, LinkedIn)" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
              <Textarea rows={2} placeholder="Personal notes…" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
                <Button type="submit">Save Application</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete this application?"
        description="This also deletes its linked interview rounds and reminders."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </PageWrapper>
  );
};

export default PlacementTrackerPage;
