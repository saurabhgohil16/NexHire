import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '@/api/axiosInstance';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/components/ui/ToastProvider';
import { useOptimisticMutation } from '@/hooks/useOptimisticMutation';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import PageWrapper from '@/components/layout/PageWrapper';
import { PageHeader, Tabs } from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import SlitRiseText from '@/components/ui/slit-rise-text';
import {
  AdminOverviewPanel,
  AdminUsersPanel,
  AdminContentPanel,
  AdminMonitoringPanel,
  AdminAuditLogsPanel,
  AdminSettingsPanel,
} from '@/components/admin/AdminPanels';
import AdminSupportPanel from '@/components/admin/AdminSupportPanel';

const ADMIN_TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'users', label: 'Users' },
  { value: 'content', label: 'Content' },
  { value: 'support', label: 'Support' },
  { value: 'monitoring', label: 'Monitoring' },
  { value: 'audit', label: 'Audit Logs' },
  { value: 'settings', label: 'Settings' },
];

const AdminDashboardPage = () => {
  const { user: currentAdmin } = useAuth();
  const { isDark } = useTheme();
  const { showToast } = useToast();
  const optimistic = useOptimisticMutation();

  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [users, setUsers] = useState([]);
  const [usersPagination, setUsersPagination] = useState(null);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userFilters, setUserFilters] = useState({ search: '', status: '', role: '', page: 1 });
  const [inspectedUser, setInspectedUser] = useState(null);

  const [contentType, setContentType] = useState('problems');
  const [contentSearch, setContentSearch] = useState('');
  const debouncedContentSearch = useDebouncedValue(contentSearch, 250);
  const [contentItems, setContentItems] = useState([]);
  const [contentLoading, setContentLoading] = useState(false);

  const [monitoring, setMonitoring] = useState(null);
  const [monitoringLoading, setMonitoringLoading] = useState(false);

  const [logs, setLogs] = useState([]);
  const [logsPagination, setLogsPagination] = useState(null);
  const [logsLoading, setLogsLoading] = useState(false);

  const [settingsData, setSettingsData] = useState(null);
  const [settingsSaving, setSettingsSaving] = useState(false);

  const fetchOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axiosInstance.get('/admin/overview');
      setOverview(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchUsers = useCallback(async (params = userFilters) => {
    try {
      setUsersLoading(true);
      const res = await axiosInstance.get('/admin/users', { params });
      setUsers(res.data.users || []);
      setUsersPagination(res.data.pagination);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load users.', 'error');
    } finally {
      setUsersLoading(false);
    }
  }, [userFilters, showToast]);

  const fetchContent = useCallback(async (type = contentType, search = contentSearch) => {
    try {
      setContentLoading(true);
      const res = await axiosInstance.get(`/admin/content/${type}`, { params: { search } });
      setContentItems(res.data.items || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load content.', 'error');
    } finally {
      setContentLoading(false);
    }
  }, [contentType, contentSearch, showToast]);

  const fetchMonitoring = useCallback(async () => {
    try {
      setMonitoringLoading(true);
      const res = await axiosInstance.get('/admin/monitoring');
      setMonitoring(res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load system status.', 'error');
    } finally {
      setMonitoringLoading(false);
    }
  }, [showToast]);

  const fetchLogs = useCallback(async (page = 1) => {
    try {
      setLogsLoading(true);
      const res = await axiosInstance.get('/admin/audit-logs', { params: { page } });
      setLogs(res.data.logs || []);
      setLogsPagination(res.data.pagination);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load audit logs.', 'error');
    } finally {
      setLogsLoading(false);
    }
  }, [showToast]);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/admin/settings');
      setSettingsData(res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load settings.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (tab === 'users') fetchUsers(userFilters);
  }, [tab, userFilters, fetchUsers]);

  useEffect(() => {
    if (tab === 'content') fetchContent(contentType, debouncedContentSearch);
  }, [tab, contentType, debouncedContentSearch, fetchContent]);

  useEffect(() => {
    if (tab === 'monitoring' && !monitoring) fetchMonitoring();
    if (tab === 'audit') fetchLogs(1);
    if (tab === 'settings' && !settingsData) fetchSettings();
  }, [tab, monitoring, settingsData, fetchMonitoring, fetchLogs, fetchSettings]);

  const handleInspectUser = async (id) => {
    try {
      const res = await axiosInstance.get(`/admin/users/${id}`);
      setInspectedUser(res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load user details.', 'error');
    }
  };

  const handleToggleUserStatus = (id, isActive) => {
    const existing = users.find((u) => (u._id || u.id) === id);
    if (!existing) return;

    optimistic.execute({
      key: `admin-user-status:${id}`,
      dedupe: true,
      applyOptimistic: () => {
        const prevActive = existing.isActive;
        setUsers((prev) =>
          prev.map((u) => ((u._id || u.id) === id ? { ...u, isActive } : u))
        );
        return prevActive;
      },
      request: () => axiosInstance.patch(`/admin/users/${id}/status`, { isActive }),
      onConfirm: () => {
        showToast(`Account ${isActive ? 'activated' : 'deactivated'}.`, 'success');
        // Refresh aggregate overview counts quietly
        axiosInstance
          .get('/admin/overview')
          .then((res) => setOverview(res.data))
          .catch(() => {});
      },
      onRollback: (prevActive) => {
        setUsers((prev) =>
          prev.map((u) => ((u._id || u.id) === id ? { ...u, isActive: prevActive } : u))
        );
      },
      onError: (info) => {
        showToast(info.message, 'error');
      },
    });
  };

  const handleChangeUserRole = (id, role) => {
    const existing = users.find((u) => (u._id || u.id) === id);
    if (!existing) return;

    optimistic.execute({
      key: `admin-user-role:${id}`,
      dedupe: true,
      applyOptimistic: () => {
        const prevRole = existing.role;
        setUsers((prev) =>
          prev.map((u) => ((u._id || u.id) === id ? { ...u, role } : u))
        );
        return prevRole;
      },
      request: () => axiosInstance.patch(`/admin/users/${id}/role`, { role }),
      onConfirm: () => {
        showToast(`Role updated to ${role}.`, 'success');
      },
      onRollback: (prevRole) => {
        setUsers((prev) =>
          prev.map((u) => ((u._id || u.id) === id ? { ...u, role: prevRole } : u))
        );
      },
      onError: (info) => {
        showToast(info.message, 'error');
      },
    });
  };

  const handleDeleteUser = async (id) => {
    try {
      const res = await axiosInstance.delete(`/admin/users/${id}`);
      setUsers((prev) => prev.filter((u) => String(u._id || u.id) !== String(id)));
      setUsersPagination((prev) =>
        prev ? { ...prev, total: Math.max(0, (prev.total || 1) - 1) } : prev
      );
      if (inspectedUser && String(inspectedUser.user?._id) === String(id)) {
        setInspectedUser(null);
      }
      showToast(res.data?.message || 'User account deleted.', 'success');
      axiosInstance
        .get('/admin/overview')
        .then((r) => setOverview(r.data))
        .catch(() => {});
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete user account.', 'error');
    }
  };

  const handleTogglePublish = (id, isPublished) => {
    const existing = contentItems.find((item) => (item._id || item.id) === id);
    if (!existing) return;

    optimistic.execute({
      key: `admin-publish:${contentType}:${id}`,
      dedupe: true,
      applyOptimistic: () => {
        const prevPublished = existing.isPublished;
        setContentItems((prev) =>
          prev.map((item) =>
            (item._id || item.id) === id ? { ...item, isPublished } : item
          )
        );
        return prevPublished;
      },
      request: () =>
        axiosInstance.patch(`/admin/content/${contentType}/${id}/publish`, {
          isPublished,
        }),
      onConfirm: () => {
        showToast(`Item ${isPublished ? 'published' : 'archived'}.`, 'success');
      },
      onRollback: (prevPublished) => {
        setContentItems((prev) =>
          prev.map((item) =>
            (item._id || item.id) === id ? { ...item, isPublished: prevPublished } : item
          )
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

  const handleSaveSettings = async (form) => {
    try {
      setSettingsSaving(true);
      const res = await axiosInstance.put('/admin/settings', form);
      setSettingsData(res.data);
      showToast('Platform settings saved.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save settings.', 'error');
    } finally {
      setSettingsSaving(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading Admin Console…" />
      </PageWrapper>
    );
  }

  if (error) {
    return (
      <PageWrapper>
        <ErrorState message={error} onRetry={fetchOverview} />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          title={
            <SlitRiseText as="span" text="Admin Console" trigger="mount" staggerDuration={0.018} />
          }
          description="Manage users, platform content, system health, audit logs, and global configuration."
          action={<Tabs items={ADMIN_TABS} value={tab} onChange={setTab} className="overflow-x-auto max-w-full" />}
        />

        {tab === 'overview' && <AdminOverviewPanel data={overview} isDark={isDark} />}

        {tab === 'users' && (
          <AdminUsersPanel
            users={users}
            pagination={usersPagination}
            loading={usersLoading}
            filters={userFilters}
            onFilterChange={(patch) => setUserFilters((prev) => ({ ...prev, ...patch, page: 1 }))}
            onPageChange={(page) => setUserFilters((prev) => ({ ...prev, page }))}
            onInspect={handleInspectUser}
            inspectedUser={inspectedUser}
            onCloseInspect={() => setInspectedUser(null)}
            onToggleStatus={handleToggleUserStatus}
            onChangeRole={handleChangeUserRole}
            onDeleteUser={handleDeleteUser}
            currentAdminId={currentAdmin?.id || currentAdmin?._id}
          />
        )}

        {tab === 'content' && (
          <AdminContentPanel
            contentType={contentType}
            onTypeChange={setContentType}
            items={contentItems}
            loading={contentLoading}
            search={contentSearch}
            onSearchChange={setContentSearch}
            onTogglePublish={handleTogglePublish}
            onRefresh={() => fetchContent(contentType, debouncedContentSearch)}
          />
        )}

        {tab === 'support' && <AdminSupportPanel />}

        {tab === 'monitoring' && (
          <AdminMonitoringPanel data={monitoring} loading={monitoringLoading} onRefresh={fetchMonitoring} />
        )}

        {tab === 'audit' && (
          <AdminAuditLogsPanel logs={logs} pagination={logsPagination} loading={logsLoading} onPageChange={fetchLogs} />
        )}

        {tab === 'settings' && (
          <AdminSettingsPanel
            settings={settingsData?.settings}
            providers={settingsData?.providers}
            saving={settingsSaving}
            onSave={handleSaveSettings}
          />
        )}
      </div>
    </PageWrapper>
  );
};

export default AdminDashboardPage;
