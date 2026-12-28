import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  ChevronRight,
  Clock,
  FileQuestion,
  LifeBuoy,
  Paperclip,
  Send,
  Ticket,
  Wrench,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  SearchBar,
  Select,
} from '@/components/ui/primitives';
import { EmptyState } from '@/components/ui/StateViews';
import PillTabs from '@/components/ui/PillTabs';
import useDebouncedValue from '@/hooks/useDebouncedValue';
import { useToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/utils';

const SupportCenterPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [articles, setArticles] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [searchInput, setSearchInput] = useState('');
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const debouncedSearch = useDebouncedValue(searchInput, 250);

  // Ticket creation form state
  const [ticketOpen, setTicketOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [categorySlug, setCategorySlug] = useState('technical-issues');
  const [priority, setPriority] = useState('normal');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const loadBase = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, faqRes, notifRes] = await Promise.all([
        axiosInstance.get('/support/categories'),
        axiosInstance.get('/support/articles?type=faq&limit=10'),
        axiosInstance.get('/support/notifications'),
      ]);
      setCategories(catRes.data?.categories || []);
      setFaqs(faqRes.data?.articles || []);
      setNotifications(notifRes.data?.notifications || []);
      setUnreadCount(notifRes.data?.unreadCount || 0);
    } catch {
      showToast('Failed to load Help Center data', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const loadArticles = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (selectedCat !== 'ALL') params.set('category', selectedCat);
      if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());
      params.set('limit', '20');
      const res = await axiosInstance.get(`/support/articles?${params.toString()}`);
      setArticles(res.data?.articles || []);
    } catch {
      // silent
    }
  }, [selectedCat, debouncedSearch]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  const handleMarkNotifsRead = async () => {
    try {
      await axiosInstance.patch('/support/notifications/read');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // silent
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (subject.trim().length < 4 || description.trim().length < 10) {
      showToast('Please enter a subject (4+ chars) and description (10+ chars).', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const form = new FormData();
      form.append('subject', subject.trim());
      form.append('description', description.trim());
      form.append('categorySlug', categorySlug);
      form.append('priority', priority);
      files.forEach((f) => form.append('attachments', f));

      const res = await axiosInstance.post('/support/tickets', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast(`Ticket ${res.data.ticket.ticketNumber} created (in-app notifications enabled).`, 'success');
      setSubject('');
      setDescription('');
      setFiles([]);
      setTicketOpen(false);
      navigate(`/support/tickets/${res.data.ticket._id}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create ticket', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const popularArticles = articles.filter((a) => a.isPopular).slice(0, 4);

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Help & Support"
          title="How can we help you?"
          description="Search NexHire guides, troubleshoot issues, browse FAQs, or open a real support ticket tracked with our team."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/support/tickets">
                <Button variant="secondary" size="sm">
                  <Ticket className="h-4 w-4" />
                  My Tickets
                  {unreadCount > 0 && (
                    <Badge variant="warning" className="ml-1">{unreadCount}</Badge>
                  )}
                </Button>
              </Link>
              <Button size="sm" onClick={() => setTicketOpen((o) => !o)}>
                <LifeBuoy className="h-4 w-4" />
                Contact Support
              </Button>
            </div>
          }
        />

        {/* In-app Support Notifications Strip */}
        {unreadCount > 0 && (
          <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-primary/30">
            <div className="flex items-start gap-2.5 text-sm">
              <Bell className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">
                  You have {unreadCount} unread support update{unreadCount > 1 ? 's' : ''}
                </p>
                <p className="text-xs text-muted-foreground">
                  {notifications.find((n) => !n.read)?.title} — notifications are in-app only (email not configured).
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link to="/support/tickets">
                <Button variant="secondary" size="sm">View Tickets</Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={handleMarkNotifsRead}>
                Mark read
              </Button>
            </div>
          </Card>
        )}

        {/* Prominent Live Search */}
        <Card className="p-5 space-y-3">
          <SearchBar
            value={searchInput}
            onChange={(val) => setSearchInput(val)}
            placeholder="Search help articles, troubleshooting guides, or FAQs…"
          />
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Quick filters:</span>
            <PillTabs
              value={selectedCat}
              onChange={setSelectedCat}
              items={['ALL', 'getting-started', 'ai-interview-studio', 'technical-issues', 'resume-analyzer'].map((slug) => ({
                value: slug,
                label: slug === 'ALL' ? 'All topics' : slug.replace(/-/g, ' '),
              }))}
            />
          </div>
        </Card>

        {/* Inline Contact Support Form */}
        {ticketOpen && (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-foreground">Create a Support Ticket</h2>
                <p className="text-xs text-muted-foreground">
                  Updates appear in-app under My Tickets. External email notifications are not configured.
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setTicketOpen(false)}>Cancel</Button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Category</label>
                  <Select value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)}>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>{c.name}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Priority</label>
                  <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of the issue"
                  className="w-full rounded-xl neu-inset bg-transparent px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Description</label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what happened, steps to reproduce, and any error messages…"
                  className="w-full rounded-xl neu-inset bg-transparent px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer neu-pill px-3 py-2 rounded-xl hover:text-foreground">
                  <Paperclip className="h-3.5 w-3.5 text-primary" />
                  <span>{files.length > 0 ? `${files.length} file(s) selected` : 'Attach files (PNG/JPG/WebP/PDF/TXT, max 5MB)'}</span>
                  <input
                    type="file"
                    multiple
                    accept=".png,.jpg,.jpeg,.webp,.pdf,.txt"
                    className="hidden"
                    onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 3))}
                  />
                </label>
                <Button type="submit" disabled={submitting}>
                  <Send className="h-4 w-4" />
                  {submitting ? 'Submitting…' : 'Submit Ticket'}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Categories Grid */}
        {!loading && categories.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Browse by Category
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {categories.map((cat) => {
                const active = selectedCat === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => setSelectedCat(active ? 'ALL' : cat.slug)}
                    className={cn(
                      'text-left rounded-2xl p-4 transition-all duration-200',
                      active ? 'neu-option-active border border-primary/50' : 'neu-raised hover:-translate-y-0.5'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className={cn('text-sm font-semibold', active ? 'text-primary' : 'text-foreground')}>
                        {cat.name}
                      </span>
                      <span className="text-xs font-mono text-muted-foreground">{cat.articleCount}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{cat.description}</p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Popular Articles */}
        {!debouncedSearch.trim() && selectedCat === 'ALL' && popularArticles.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Popular Guides
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {popularArticles.map((art) => (
                <Link
                  key={art.slug}
                  to={`/support/articles/${art.slug}`}
                  className="neu-raised rounded-2xl p-4 flex items-center justify-between gap-3 hover:-translate-y-0.5 transition-transform"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {art.articleType === 'troubleshooting' ? (
                        <Wrench className="h-3.5 w-3.5 text-warning shrink-0" />
                      ) : (
                        <BookOpen className="h-3.5 w-3.5 text-primary shrink-0" />
                      )}
                      <span className="text-sm font-semibold text-foreground truncate">{art.title}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-1">{art.summary}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Matching / All Articles */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {debouncedSearch.trim()
                ? `Search results for "${debouncedSearch.trim()}"`
                : selectedCat === 'ALL'
                  ? 'Knowledge Base Articles'
                  : `${selectedCat.replace(/-/g, ' ')}`}
            </h2>
            {selectedCat !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedCat('ALL')}
                className="text-xs text-primary hover:underline"
              >
                Show all
              </button>
            )}
          </div>

          {articles.length === 0 ? (
            <EmptyState
              icon={FileQuestion}
              title="No matching articles"
              description="Try another search term or open a support ticket so we can help."
            />
          ) : (
            <div className="space-y-2.5">
              {articles.map((art) => (
                <Link
                  key={art.slug}
                  to={`/support/articles/${art.slug}`}
                  className="neu-raised rounded-2xl p-4 flex items-center justify-between gap-3 hover:-translate-y-0.5 transition-transform"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral">{art.categorySlug.replace(/-/g, ' ')}</Badge>
                      <Badge variant={art.articleType === 'troubleshooting' ? 'warning' : art.articleType === 'faq' ? 'info' : 'neutral'}>
                        {art.articleType}
                      </Badge>
                    </div>
                    <h3 className="text-sm font-semibold text-foreground">{art.title}</h3>
                    <p className="text-xs text-muted-foreground line-clamp-1">{art.summary}</p>
                  </div>
                  <div className="hidden sm:flex items-center gap-1 text-[11px] text-muted-foreground shrink-0">
                    <Clock className="h-3 w-3" />
                    {new Date(art.updatedAt).toLocaleDateString()}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* FAQs */}
        {faqs.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Frequently Asked Questions
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {faqs.map((faq) => (
                <Link
                  key={faq.slug}
                  to={`/support/articles/${faq.slug}`}
                  className="neu-raised rounded-2xl p-4 space-y-1.5 hover:-translate-y-0.5 transition-transform"
                >
                  <p className="text-sm font-semibold text-foreground">{faq.title}</p>
                  <p className="text-xs text-muted-foreground">{faq.summary}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </PageWrapper>
  );
};

export default SupportCenterPage;
