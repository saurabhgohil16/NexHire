import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Plus, Ticket } from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import { Badge, Button, PageHeader, Select } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';

const STATUS_BADGE = {
  open: { label: 'Open', variant: 'info' },
  in_progress: { label: 'In Progress', variant: 'warning' },
  waiting_for_student: { label: 'Waiting for you', variant: 'warning' },
  resolved: { label: 'Resolved', variant: 'success' },
  closed: { label: 'Closed', variant: 'neutral' },
};

const PRIORITY_BADGE = {
  low: 'neutral',
  normal: 'info',
  high: 'warning',
  urgent: 'destructive',
};

const SupportTicketsPage = () => {
  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = statusFilter !== 'ALL' ? `?status=${statusFilter}` : '';
      const res = await axiosInstance.get(`/support/tickets${params}`);
      setTickets(res.data?.tickets || []);
    } catch {
      setError('Could not load your support tickets.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Help & Support"
          title="My Support Tickets"
          description="Track status updates, view replies, and manage your submitted support requests. Notifications are delivered in-app."
          actions={
            <div className="flex items-center gap-2">
              <Link to="/support">
                <Button variant="secondary" size="sm">
                  <ArrowLeft className="h-4 w-4" />
                  Help Center
                </Button>
              </Link>
              <Link to="/support">
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  New Ticket
                </Button>
              </Link>
            </div>
          }
        />

        <div className="max-w-xs">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="waiting_for_student">Waiting for Student</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </Select>
        </div>

        {loading ? (
          <LoadingState message="Loading tickets…" />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchTickets} />
        ) : tickets.length === 0 ? (
          <EmptyState
            icon={Ticket}
            title="No support tickets yet"
            description="Submit a ticket from the Help Center whenever you need assistance."
            action={
              <Link to="/support">
                <Button size="sm">Go to Help Center</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {tickets.map((t) => {
              const st = STATUS_BADGE[t.status] || STATUS_BADGE.open;
              return (
                <Link
                  key={t._id}
                  to={`/support/tickets/${t._id}`}
                  className="neu-raised rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 hover:-translate-y-0.5 transition-transform"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-primary">{t.ticketNumber}</span>
                      <Badge variant={st.variant}>{st.label}</Badge>
                      <Badge variant={PRIORITY_BADGE[t.priority] || 'neutral'} className="capitalize">
                        {t.priority}
                      </Badge>
                    </div>
                    <h3 className="text-sm font-semibold text-foreground truncate">{t.subject}</h3>
                    <p className="text-xs text-muted-foreground">
                      Updated {new Date(t.updatedAt).toLocaleString()}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </PageWrapper>
  );
};

export default SupportTicketsPage;
