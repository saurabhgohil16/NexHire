import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Paperclip,
  Send,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/utils';

const STATUS_BADGE = {
  open: { label: 'Open', variant: 'info' },
  in_progress: { label: 'In Progress', variant: 'warning' },
  waiting_for_student: { label: 'Waiting for you', variant: 'warning' },
  resolved: { label: 'Resolved', variant: 'success' },
  closed: { label: 'Closed', variant: 'neutral' },
};

const SupportTicketDetailPage = () => {
  const { id } = useParams();
  const { showToast } = useToast();

  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [reply, setReply] = useState('');
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get(`/support/tickets/${id}`);
      setTicket(res.data.ticket);
      setMessages(res.data.messages || []);
      setCategory(res.data.category);
    } catch {
      setError('Could not load this support ticket.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!reply.trim()) return;
    setSending(true);
    try {
      const form = new FormData();
      form.append('body', reply.trim());
      files.forEach((f) => form.append('attachments', f));

      const res = await axiosInstance.post(`/support/tickets/${id}/messages`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessages((prev) => [...prev, res.data.message]);
      setTicket(res.data.ticket);
      setReply('');
      setFiles([]);
      showToast('Reply sent', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send reply', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleClose = async () => {
    try {
      const res = await axiosInstance.patch(`/support/tickets/${id}/close`);
      setTicket(res.data.ticket);
      showToast('Ticket closed', 'success');
    } catch {
      showToast('Could not close ticket', 'error');
    }
  };

  const handleDownload = async (storedName, originalName) => {
    try {
      const res = await axiosInstance.get(`/support/tickets/${id}/attachments/${storedName}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = originalName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      showToast('Could not download attachment', 'error');
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading ticket conversation…" />
      </PageWrapper>
    );
  }

  if (error || !ticket) {
    return (
      <PageWrapper>
        <ErrorState message={error || 'Ticket not found'} onRetry={loadTicket} />
      </PageWrapper>
    );
  }

  const st = STATUS_BADGE[ticket.status] || STATUS_BADGE.open;

  return (
    <PageWrapper>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/support/tickets"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Tickets
          </Link>
          {ticket.status !== 'closed' && (
            <Button variant="secondary" size="sm" onClick={handleClose}>
              <CheckCircle2 className="h-4 w-4" />
              Close Ticket
            </Button>
          )}
        </div>

        <Card className="p-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono font-semibold text-primary">{ticket.ticketNumber}</span>
            <Badge variant={st.variant}>{st.label}</Badge>
            <Badge variant="neutral" className="capitalize">{ticket.priority}</Badge>
            <Badge variant="neutral">{category?.name || ticket.categorySlug}</Badge>
          </div>
          <h1 className="text-xl font-bold text-foreground">{ticket.subject}</h1>
          <p className="text-xs text-muted-foreground">
            Created {new Date(ticket.createdAt).toLocaleString()} · In-app notifications only
          </p>
        </Card>

        {/* Messages Thread */}
        <div className="space-y-3">
          {messages.map((m) => (
            <div
              key={m._id}
              className={cn(
                'rounded-2xl p-4 sm:p-5 space-y-2',
                m.senderRole === 'admin'
                  ? 'neu-option-active border border-primary/40'
                  : 'neu-raised'
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">
                  {m.senderName}{' '}
                  <Badge variant={m.senderRole === 'admin' ? 'success' : 'neutral'} className="ml-1">
                    {m.senderRole === 'admin' ? 'Support Team' : 'You'}
                  </Badge>
                </span>
                <span className="text-muted-foreground">{new Date(m.createdAt).toLocaleString()}</span>
              </div>
              <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{m.body}</p>
              {m.attachments?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {m.attachments.map((att) => (
                    <button
                      key={att.storedName}
                      type="button"
                      onClick={() => handleDownload(att.storedName, att.originalName)}
                      className="neu-raised-sm rounded-xl px-3 py-1.5 inline-flex items-center gap-1.5 text-xs hover:text-primary"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {att.originalName}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Reply Composer */}
        {ticket.status !== 'closed' ? (
          <Card className="p-5">
            <form onSubmit={handleReply} className="space-y-3">
              <textarea
                rows={3}
                required
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Write your reply…"
                className="w-full rounded-xl neu-inset bg-transparent px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer neu-pill px-3 py-2 rounded-xl hover:text-foreground">
                  <Paperclip className="h-3.5 w-3.5 text-primary" />
                  <span>{files.length > 0 ? `${files.length} file(s)` : 'Attach files'}</span>
                  <input
                    type="file"
                    multiple
                    accept=".png,.jpg,.jpeg,.webp,.pdf,.txt"
                    className="hidden"
                    onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 3))}
                  />
                </label>
                <Button type="submit" size="sm" disabled={sending}>
                  <Send className="h-4 w-4" />
                  {sending ? 'Sending…' : 'Send Reply'}
                </Button>
              </div>
            </form>
          </Card>
        ) : (
          <Card className="p-4 text-xs text-muted-foreground text-center">
            This ticket is closed and cannot receive new replies.
          </Card>
        )}
      </div>
    </PageWrapper>
  );
};

export default SupportTicketDetailPage;
