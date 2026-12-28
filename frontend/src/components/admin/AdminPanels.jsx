import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  Shield,
  Database,
  Server,
  Cpu,
  Code2,
  Brain,
  BookOpen,
  Building2,
  FileSearch,
  Briefcase,
  Activity,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Trash2,
  Plus,
  Pencil,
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
import {
  Badge,
  Button,
  Card,
  Input,
  SearchBar,
  SectionHeader,
  Select,
  StatCard,
  Switch,
  Textarea,
} from '@/components/ui/primitives';
import { EmptyState, LoadingState } from '@/components/ui/StateViews';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import AdminKnowledgeEditor from '@/components/admin/AdminKnowledgeEditor';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

export const AdminOverviewPanel = ({ data, isDark }) => {
  if (!data) return null;
  const { users, activity, content, recentAuditLogs = [] } = data;

  const chartData = {
    labels: (users.registrationsTrend || []).map((d) => d.label),
    datasets: [
      {
        label: 'New Registrations',
        data: (users.registrationsTrend || []).map((d) => d.count),
        backgroundColor: isDark ? 'rgba(74, 222, 128, 0.88)' : 'rgba(21, 128, 61, 0.88)',
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { color: isDark ? '#94A3B8' : '#64748B', font: { size: 10 } } },
      y: {
        beginAtZero: true,
        ticks: { color: isDark ? '#94A3B8' : '#64748B', stepSize: 1 },
        grid: { color: isDark ? 'rgba(51,65,85,0.35)' : 'rgba(226,232,240,0.9)' },
      },
    },
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Total Users" value={users.total} sub={`${users.students} students · ${users.admins} admins`} tone="primary" />
        <StatCard icon={UserCheck} label="Active Accounts" value={users.active} sub={`${users.inactive} deactivated`} tone="success" />
        <StatCard icon={Activity} label="Interviews Done" value={activity.interviewsCompleted} sub={`${activity.interviewsTotal} total sessions`} tone="info" />
        <StatCard icon={Code2} label="Coding Subs" value={activity.codingSubmissions} sub={`${activity.codingAccepted} accepted`} tone="warning" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Brain} label="Aptitude Done" value={activity.aptitudeCompleted} tone="primary" />
        <StatCard icon={BookOpen} label="Topics Done" value={activity.knowledgeCompleted} tone="success" />
        <StatCard icon={FileSearch} label="Resumes Scanned" value={activity.resumesAnalyzed} tone="info" />
        <StatCard icon={Briefcase} label="Applications" value={activity.placementApplications} sub={`${activity.companyPrepRecords} company logs`} tone="warning" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="p-6 lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <SectionHeader title="New Registrations (14 Days)" description={`${users.newLast30Days} joined in the last 30 days`} />
          </div>
          <div className="h-56">
            <Bar data={chartData} options={chartOptions} />
          </div>
        </Card>

        <Card className="p-6 lg:col-span-5 space-y-3">
          <SectionHeader title="Content Inventory" />
          <div className="space-y-2.5 text-sm">
            {[
              { label: 'Coding Problems', value: content.codingProblems, icon: Code2 },
              { label: 'Aptitude Questions', value: content.aptitudeQuestions, icon: Brain },
              { label: 'Knowledge Topics', value: content.knowledgeTopics, icon: BookOpen },
              { label: 'Company Profiles', value: content.companies, icon: Building2 },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="flex items-center justify-between p-3 rounded-xl bg-surface-muted/60 border border-border">
                <span className="flex items-center gap-2 text-foreground font-medium">
                  <Icon size={15} className="text-primary" />
                  {label}
                </span>
                <Badge variant="neutral">{value}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5 space-y-3">
        <SectionHeader title="Recent Administrative Activity" />
        {recentAuditLogs.length === 0 ? (
          <p className="text-xs text-muted">No admin actions recorded yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {recentAuditLogs.map((log) => (
              <div key={log._id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate">{log.summary || log.action}</p>
                  <p className="text-xs text-subtle">{log.actorEmail || 'system'}</p>
                </div>
                <span className="text-xs text-subtle shrink-0">{fmtDate(log.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export const AdminUsersPanel = ({
  users,
  pagination,
  loading,
  filters,
  onFilterChange,
  onPageChange,
  onInspect,
  inspectedUser,
  onCloseInspect,
  onToggleStatus,
  onChangeRole,
  onDeleteUser,
  currentAdminId,
}) => {
  const [confirmAction, setConfirmAction] = useState(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <SearchBar
          value={filters.search}
          onChange={(val) => onFilterChange({ search: val })}
          placeholder="Search students by name or email…"
          className="flex-1"
        />
        <Select
          value={filters.status}
          onChange={(e) => onFilterChange({ status: e.target.value })}
          className="sm:w-40"
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </Select>
        <Select
          value={filters.role}
          onChange={(e) => onFilterChange({ role: e.target.value })}
          className="sm:w-36"
        >
          <option value="">All Roles</option>
          <option value="student">Student</option>
          <option value="admin">Admin</option>
        </Select>
      </div>

      {loading ? (
        <LoadingState message="Loading users…" />
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No matching users" description="Adjust your search or filter criteria." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-surface-muted/70 text-xs uppercase tracking-wider text-subtle border-b border-border">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => {
                  const isSelf = String(u._id) === String(currentAdminId);
                  return (
                    <tr key={u._id} className="hover:bg-surface-muted/40 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{u.name}</p>
                        <p className="text-xs text-subtle">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.role === 'admin' ? 'primary' : 'neutral'}>{u.role}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.isActive ? 'success' : 'destructive'}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">{fmtDate(u.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                          <Button variant="ghost" size="sm" onClick={() => onInspect(u._id)}>
                            Details
                          </Button>
                          {!isSelf && (
                            <>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() =>
                                  setConfirmAction({
                                    type: 'role',
                                    user: u,
                                    nextRole: u.role === 'admin' ? 'student' : 'admin',
                                    title: `Change role for ${u.name}?`,
                                    message: `This will change ${u.email} from ${u.role} to ${u.role === 'admin' ? 'student' : 'admin'}.`,
                                  })
                                }
                              >
                                <Shield size={13} />
                                {u.role === 'admin' ? 'Make Student' : 'Make Admin'}
                              </Button>
                              <Button
                                variant={u.isActive ? 'destructive' : 'soft'}
                                size="sm"
                                onClick={() =>
                                  setConfirmAction({
                                    type: 'status',
                                    user: u,
                                    nextActive: !u.isActive,
                                    title: `${u.isActive ? 'Deactivate' : 'Activate'} ${u.name}?`,
                                    message: u.isActive
                                      ? `${u.email} will no longer be able to sign in until reactivated. Their data is preserved.`
                                      : `${u.email} will regain access to NexHire.`,
                                  })
                                }
                              >
                                {u.isActive ? <UserX size={13} /> : <UserCheck size={13} />}
                                {u.isActive ? 'Deactivate' : 'Activate'}
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() =>
                                  setConfirmAction({
                                    type: 'delete',
                                    user: u,
                                    title: `Delete ${u.name}'s account?`,
                                    message: `This will permanently delete ${u.email} and all their interviews, coding submissions, aptitude attempts, resume analyses, and placement tracker data. This action cannot be undone.`,
                                  })
                                }
                              >
                                <Trash2 size={13} />
                                Delete
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border text-xs text-muted">
              <span>
                Page {pagination.page} of {pagination.pages} ({pagination.total} total)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => onPageChange(pagination.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => onPageChange(pagination.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {inspectedUser && (
        <Card className="p-5 border-primary/30 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-base text-foreground">
                {inspectedUser.user.name}
              </h3>
              <p className="text-xs text-subtle">{inspectedUser.user.email}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={onCloseInspect}>Close</Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {[
              ['Interviews', inspectedUser.activity.interviewsCompleted],
              ['Coding Solved', inspectedUser.activity.codingSolved],
              ['Aptitude Tests', inspectedUser.activity.aptitudeCompleted],
              ['Topics Done', inspectedUser.activity.knowledgeCompleted],
              ['Resumes', inspectedUser.activity.resumesAnalyzed],
              ['Applications', inspectedUser.activity.applicationsTracked],
              ['Saved Companies', inspectedUser.activity.companyPrepSaved],
              ['Last Login', inspectedUser.user.lastLoginAt ? fmtDate(inspectedUser.user.lastLoginAt) : 'Not recorded'],
            ].map(([label, val]) => (
              <div key={label} className="p-3 rounded-xl bg-surface-muted/60 border border-border">
                <p className="text-subtle">{label}</p>
                <p className="font-semibold text-foreground mt-0.5">{val}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        description={confirmAction?.message || ''}
        confirmLabel={confirmAction?.type === 'delete' ? 'Delete Account' : 'Confirm'}
        variant={
          confirmAction?.type === 'delete' ||
          (confirmAction?.type === 'status' && !confirmAction?.nextActive)
            ? 'destructive'
            : 'primary'
        }
        onCancel={() => setConfirmAction(null)}
        onConfirm={async () => {
          const act = confirmAction;
          setConfirmAction(null);
          if (act.type === 'status') await onToggleStatus(act.user._id, act.nextActive);
          if (act.type === 'role') await onChangeRole(act.user._id, act.nextRole);
          if (act.type === 'delete' && onDeleteUser) await onDeleteUser(act.user._id);
        }}
      />
    </div>
  );
};

export const AdminContentPanel = ({
  contentType,
  onTypeChange,
  items,
  loading,
  search,
  onSearchChange,
  onTogglePublish,
  onRefresh,
}) => {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTopicId, setEditingTopicId] = useState(null);

  const TYPES = [
    { key: 'problems', label: 'Coding Problems' },
    { key: 'aptitude', label: 'Aptitude Questions' },
    { key: 'knowledge', label: 'Knowledge Topics' },
    { key: 'companies', label: 'Companies' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <Button
              key={t.key}
              variant={contentType === t.key ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => onTypeChange(t.key)}
            >
              {t.label}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {contentType === 'knowledge' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingTopicId(null);
                setEditorOpen(true);
              }}
            >
              <Plus size={13} /> New Topic
            </Button>
          )}
          {contentType === 'companies' && (
            <Link to="/companies/admin">
              <Button variant="soft" size="sm">
                Full Company Editor <ExternalLink size={13} />
              </Button>
            </Link>
          )}
        </div>
      </div>

      <SearchBar value={search} onChange={onSearchChange} placeholder="Filter content by title or slug…" />

      {loading ? (
        <LoadingState message="Loading content…" />
      ) : items.length === 0 ? (
        <EmptyState icon={BookOpen} title="No content items found" description="Try a different category or search query." />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {items.map((item) => (
            <div key={item._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-sm text-foreground">{item.label}</span>
                  {item.category && <Badge variant="neutral">{item.category}</Badge>}
                  {item.difficulty && <Badge variant="info">{item.difficulty}</Badge>}
                  <Badge variant={item.isPublished ? 'success' : 'warning'}>
                    {item.isPublished ? 'Published' : 'Archived'}
                  </Badge>
                </div>
                {item.preview && <p className="text-xs text-muted truncate max-w-2xl">{item.preview}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {contentType === 'knowledge' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setEditingTopicId(item._id);
                      setEditorOpen(true);
                    }}
                  >
                    <Pencil size={13} />
                    Edit
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  className="shrink-0"
                  onClick={() => onTogglePublish(item._id, !item.isPublished)}
                >
                  {item.isPublished ? <EyeOff size={13} /> : <Eye size={13} />}
                  {item.isPublished ? 'Unpublish' : 'Publish'}
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}

      <AdminKnowledgeEditor
        open={editorOpen}
        topicId={editingTopicId}
        onClose={() => setEditorOpen(false)}
        onSaved={() => onRefresh?.()}
      />
    </div>
  );
};

export const AdminMonitoringPanel = ({ data, loading, onRefresh }) => {
  if (loading && !data) return <LoadingState message="Checking system health…" />;
  if (!data) return null;

  const { service, database, providers, recentAdminActions = [] } = data;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <SectionHeader title="System Health & Provider Status" description="Live safe status metadata — no secrets or env values exposed." />
        <Button variant="secondary" size="sm" onClick={onRefresh} loading={loading}>
          <RefreshCw size={14} /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-subtle">
            <span>Backend Service</span>
            <Server size={15} className="text-success" />
          </div>
          <p className="font-display font-bold text-lg text-foreground">v{service.version}</p>
          <p className="text-xs text-muted">{service.environment} · {service.memoryMb} MB RSS · up {service.uptimeSeconds}s</p>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-subtle">
            <span>Database</span>
            <Database size={15} className={database.healthy ? 'text-success' : 'text-destructive'} />
          </div>
          <p className="font-display font-bold text-lg capitalize text-foreground">{database.status}</p>
          <Badge variant={database.healthy ? 'success' : 'destructive'}>
            {database.healthy ? 'Healthy' : 'Degraded'}
          </Badge>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-subtle">
            <span>AI Providers</span>
            <Cpu size={15} className="text-primary" />
          </div>
          <div className="flex flex-col gap-1 pt-1 text-xs">
            <span className="flex items-center justify-between">
              <span>Gemini</span>
              <Badge variant={providers.gemini.configured ? 'success' : 'warning'}>
                {providers.gemini.configured ? 'Configured' : 'Not configured'}
              </Badge>
            </span>
            <span className="flex items-center justify-between">
              <span>OpenAI</span>
              <Badge variant={providers.openai.configured ? 'success' : 'warning'}>
                {providers.openai.configured ? 'Configured' : 'Not configured'}
              </Badge>
            </span>
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-subtle">
            <span>Code Execution (Judge0)</span>
            <Code2 size={15} className="text-info" />
          </div>
          <p className="font-display font-bold text-sm text-foreground pt-1">
            {providers.judge0.configured ? 'Configured' : 'Not configured'}
          </p>
          <Badge variant={providers.judge0.configured ? 'success' : 'warning'}>
            {providers.judge0.configured ? 'Ready' : 'Setup required'}
          </Badge>
        </Card>
      </div>

      <Card className="p-5 space-y-3">
        <SectionHeader title="Recent Admin Actions" />
        <div className="divide-y divide-border text-sm">
          {recentAdminActions.length === 0 ? (
            <p className="text-xs text-muted">No recent actions logged.</p>
          ) : (
            recentAdminActions.map((log) => (
              <div key={log._id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate">{log.summary || log.action}</p>
                  <p className="text-xs text-subtle">{log.action} · {log.actorEmail}</p>
                </div>
                <span className="text-xs text-subtle shrink-0">{fmtDate(log.createdAt)}</span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};

export const AdminAuditLogsPanel = ({ logs, pagination, loading, onPageChange }) => (
  <div className="space-y-4">
    {loading ? (
      <LoadingState message="Loading audit logs…" />
    ) : logs.length === 0 ? (
      <EmptyState icon={Shield} title="No audit logs yet" description="Sensitive admin operations will appear here automatically." />
    ) : (
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface-muted/70 text-xs uppercase tracking-wider text-subtle border-b border-border">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Resource</th>
                <th className="px-4 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log._id} className="hover:bg-surface-muted/40">
                  <td className="px-4 py-3 text-xs text-subtle whitespace-nowrap">{fmtDate(log.createdAt)}</td>
                  <td className="px-4 py-3 text-xs font-medium text-foreground">{log.actorEmail || 'system'}</td>
                  <td className="px-4 py-3"><Badge variant="primary">{log.action}</Badge></td>
                  <td className="px-4 py-3 text-xs text-muted">{log.resourceType}</td>
                  <td className="px-4 py-3 text-xs text-muted">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border text-xs text-muted">
            <span>Page {pagination.page} of {pagination.pages} ({pagination.total} logs)</span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={pagination.page <= 1} onClick={() => onPageChange(pagination.page - 1)}>Previous</Button>
              <Button variant="secondary" size="sm" disabled={pagination.page >= pagination.pages} onClick={() => onPageChange(pagination.page + 1)}>Next</Button>
            </div>
          </div>
        )}
      </Card>
    )}
  </div>
);

export const AdminSettingsPanel = ({ settings, providers, saving, onSave }) => {
  const [form, setForm] = useState(
    settings || {
      platformName: 'NexHire',
      tagline: 'Prepare Smarter. Interview Better. Get Hired.',
      registrationEnabled: true,
      maintenanceMode: false,
      maintenanceMessage: '',
      supportEmail: '',
      defaultDifficulty: 'intermediate',
    }
  );

  return (
    <Card className="p-6 space-y-5 max-w-2xl">
      <SectionHeader title="Platform Settings" description="Controlled global settings. Credentials and environment variables cannot be edited here." />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">Platform Name</label>
          <Input value={form.platformName || ''} onChange={(e) => setForm({ ...form, platformName: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">Default Difficulty</label>
          <Select value={form.defaultDifficulty || 'intermediate'} onChange={(e) => setForm({ ...form, defaultDifficulty: e.target.value })}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">Tagline</label>
        <Input value={form.tagline || ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">Support Email</label>
        <Input type="email" value={form.supportEmail || ''} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} placeholder="support@yourdomain.com" />
      </div>

      <div className="space-y-3 pt-2 border-t border-border">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-foreground">Allow New Registrations</p>
            <p className="text-xs text-muted">When disabled, new signups receive a 403 notice.</p>
          </div>
          <Switch checked={Boolean(form.registrationEnabled)} onChange={(val) => setForm({ ...form, registrationEnabled: val })} label="Allow new registrations" />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-foreground">Maintenance Mode</p>
            <p className="text-xs text-muted">Flags platform status for upcoming maintenance notices.</p>
          </div>
          <Switch checked={Boolean(form.maintenanceMode)} onChange={(val) => setForm({ ...form, maintenanceMode: val })} label="Maintenance mode" />
        </div>

        {form.maintenanceMode && (
          <Textarea
            rows={2}
            value={form.maintenanceMessage || ''}
            onChange={(e) => setForm({ ...form, maintenanceMessage: e.target.value })}
            placeholder="Maintenance notice message…"
          />
        )}
      </div>

      {providers && (
        <div className="pt-3 border-t border-border space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-subtle">Read-only Provider Status</p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(providers).map(([name, info]) => (
              <Badge key={name} variant={info.configured ? 'success' : 'warning'}>
                {info.configured ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                {name}: {info.configured ? 'Configured' : 'Not configured'}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="pt-2">
        <Button onClick={() => onSave(form)} loading={saving}>Save Platform Settings</Button>
      </div>
    </Card>
  );
};
