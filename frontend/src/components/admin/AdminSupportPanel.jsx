import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, MessageSquare, Send, Trash2, Plus } from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import { Badge, Button, Card, SearchBar, Select, StatCard } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';

const STATUS_OPTS = ['open', 'in_progress', 'waiting_for_student', 'resolved', 'closed'];
const PRIORITY_OPTS = ['low', 'normal', 'high', 'urgent'];

export const AdminSupportPanel = () => {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState('tickets');
  const [overview, setOverview] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [articles, setArticles] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const [activeTicket, setActiveTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');

  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newCategory, setNewCategory] = useState('getting-started');
  const [newContent, setNewContent] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/admin/support/overview');
      setOverview(res.data);
    } catch {
      // silent
    }
  }, []);

  const loadTickets = useCallback(async () => {
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.q = search.trim();
      const res = await axiosInstance.get('/admin/support/tickets', { params });
      setTickets(res.data?.tickets || []);
    } catch {
      showToast('Failed to load support tickets', 'error');
    }
  }, [statusFilter, search, showToast]);

  const loadArticles = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/admin/support/articles');
      setArticles(res.data?.articles || []);
    } catch {
      showToast('Failed to load help articles', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadOverview();
    loadTickets();
    loadArticles();
  }, [loadOverview, loadTickets, loadArticles]);

  const openTicket = async (ticketId) => {
    try {
      const res = await axiosInstance.get(`/support/tickets/${ticketId}`);
      setActiveTicket(res.data.ticket);
      setMessages(res.data.messages || []);
    } catch {
      showToast('Could not open ticket conversation', 'error');
    }
  };

  const updateTicketMeta = async (ticketId, patch) => {
    try {
      const res = await axiosInstance.patch(`/admin/support/tickets/${ticketId}`, patch);
      setTickets((prev) => prev.map((t) => (t._id === ticketId ? { ...t, ...res.data.ticket } : t)));
      if (activeTicket?._id === ticketId) setActiveTicket(res.data.ticket);
      loadOverview();
      showToast('Ticket updated', 'success');
    } catch {
      showToast('Failed to update ticket', 'error');
    }
  };

  const sendAdminReply = async (e) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    try {
      const res = await axiosInstance.post(`/admin/support/tickets/${activeTicket._id}/messages`, {
        body: replyText.trim(),
      });
      setMessages((prev) => [...prev, res.data.message]);
      setActiveTicket(res.data.ticket);
      setReplyText('');
      loadTickets();
      loadOverview();
      showToast('Reply sent (in-app notification delivered)', 'success');
    } catch {
      showToast('Failed to send reply', 'error');
    }
  };

  const handleCreateArticle = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post('/admin/support/articles', {
        title: newTitle.trim(),
        summary: newSummary.trim(),
        categorySlug: newCategory,
        content: newContent.trim(),
      });
      setNewTitle('');
      setNewSummary('');
      setNewContent('');
      loadArticles();
      loadOverview();
      showToast('Article created', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not create article', 'error');
    }
  };

  const handleDeleteArticle = async (id) => {
    try {
      await axiosInstance.delete(`/admin/support/articles/${id}`);
      setArticles((prev) => prev.filter((a) => a._id !== id));
      loadOverview();
      showToast('Article deleted', 'success');
    } catch {
      showToast('Could not delete article', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Total Tickets" value={overview.tickets.total} sub="All time" icon={MessageSquare} />
          <StatCard label="Unresolved" value={overview.tickets.unresolved} sub="Open / In progress / Waiting" icon={CheckCircle2} />
          <StatCard label="KB Articles" value={overview.knowledgeBase.publishedArticles} sub={`${overview.knowledgeBase.categories} categories`} icon={Plus} />
          <StatCard
            label="Helpful Votes"
            value={overview.knowledgeBase.helpfulTotal}
            sub={`${overview.knowledgeBase.notHelpfulTotal} not helpful`}
            icon={CheckCircle2}
          />
        </div>
      )}

      <div className="flex gap-2">
        <Button size="sm" variant={subTab === 'tickets' ? 'primary' : 'secondary'} onClick={() => setSubTab('tickets')}>
          Tickets ({overview?.tickets?.total ?? tickets.length})
        </Button>
        <Button size="sm" variant={subTab === 'articles' ? 'primary' : 'secondary'} onClick={() => setSubTab('articles')}>
          Articles ({articles.length})
        </Button>
      </div>

      {subTab === 'tickets' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <SearchBar value={search} onChange={(val) => setSearch(val)} placeholder="Search tickets…" />
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All statuses</option>
                {STATUS_OPTS.map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {tickets.length === 0 ? (
                <Card className="p-5 text-xs text-muted-foreground text-center">No tickets found.</Card>
              ) : (
                tickets.map((t) => (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => openTicket(t._id)}
                    className={`w-full text-left rounded-2xl p-3.5 transition-colors ${
                      activeTicket?._id === t._id ? 'neu-option-active border border-primary/50' : 'neu-raised'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-mono text-primary">{t.ticketNumber}</span>
                      <Badge variant="neutral" className="capitalize">{t.priority}</Badge>
                    </div>
                    <p className="text-xs font-semibold text-foreground truncate">{t.subject}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {t.userId?.name || 'Student'} · {t.status.replace(/_/g, ' ')}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            {!activeTicket ? (
              <Card className="p-8 text-center text-sm text-muted-foreground">
                Select a ticket on the left to inspect the conversation, update status, or reply.
              </Card>
            ) : (
              <Card className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/60">
                  <div>
                    <p className="text-xs font-mono text-primary">{activeTicket.ticketNumber}</p>
                    <h3 className="text-base font-bold text-foreground">{activeTicket.subject}</h3>
                  </div>
                  <div className="flex gap-2">
                    <Select
                      value={activeTicket.status}
                      onChange={(e) => updateTicketMeta(activeTicket._id, { status: e.target.value })}
                    >
                      {STATUS_OPTS.map((s) => (
                        <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                      ))}
                    </Select>
                    <Select
                      value={activeTicket.priority}
                      onChange={(e) => updateTicketMeta(activeTicket._id, { priority: e.target.value })}
                    >
                      {PRIORITY_OPTS.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                  {messages.map((m) => (
                    <div key={m._id} className="neu-inset rounded-xl p-3 space-y-1">
                      <div className="flex justify-between text-[11px] text-muted-foreground">
                        <span className="font-semibold text-foreground">{m.senderName} ({m.senderRole})</span>
                        <span>{new Date(m.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-xs text-foreground whitespace-pre-wrap">{m.body}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={sendAdminReply} className="space-y-2.5">
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write an official support reply…"
                    className="w-full rounded-xl neu-inset bg-transparent px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  <div className="flex justify-between items-center text-[11px] text-muted-foreground">
                    <span>Email delivery not configured (in-app alert sent).</span>
                    <Button type="submit" size="sm">
                      <Send className="h-3.5 w-3.5" />
                      Send Reply
                    </Button>
                  </div>
                </form>
              </Card>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="text-sm font-bold text-foreground mb-3">Create Knowledge Base Article</h3>
            <form onSubmit={handleCreateArticle} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Article title"
                  className="rounded-xl neu-inset bg-transparent px-3.5 py-2 text-sm text-foreground focus:outline-none"
                />
                <input
                  required
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="Category slug (e.g. getting-started)"
                  className="rounded-xl neu-inset bg-transparent px-3.5 py-2 text-sm text-foreground focus:outline-none"
                />
              </div>
              <input
                required
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="Short summary"
                className="w-full rounded-xl neu-inset bg-transparent px-3.5 py-2 text-sm text-foreground focus:outline-none"
              />
              <textarea
                required
                rows={4}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Markdown article content…"
                className="w-full rounded-xl neu-inset bg-transparent px-3.5 py-2 text-sm text-foreground focus:outline-none"
              />
              <Button type="submit" size="sm">Publish Article</Button>
            </form>
          </Card>

          <div className="space-y-2">
            {articles.map((a) => (
              <div key={a._id} className="neu-raised rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.categorySlug} · {a.views} views · 👍 {a.helpfulCount} / 👎 {a.notHelpfulCount}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => handleDeleteArticle(a._id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSupportPanel;
