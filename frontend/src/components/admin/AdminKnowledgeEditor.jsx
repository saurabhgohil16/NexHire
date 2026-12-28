import { useEffect, useState } from 'react';
import { Eye, Pencil, Plus, Trash2, X } from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import { Badge, Button, Card, Input, Select, Switch, Textarea } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';

const CATEGORIES = [
  'Programming Languages',
  'Core Computer Science',
  'Web Development',
  'Data Science & AI',
  'System Design',
  'Interview & Placement Prep',
];

const EMPTY_FORM = {
  title: '',
  slug: '',
  category: 'Core Computer Science',
  subject: 'DSA',
  level: 'beginner',
  readMinutes: 8,
  summary: '',
  isPublished: false,
  keyTakeawaysText: '',
  relatedSlugsText: '',
  sections: [{ heading: '', body: '', codeExample: '', language: 'javascript' }],
};

const toSlug = (val) =>
  String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export default function AdminKnowledgeEditor({ open, topicId, onClose, onSaved }) {
  const { showToast } = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPreviewMode(false);
    if (!topicId) {
      setForm(EMPTY_FORM);
      return;
    }

    setLoading(true);
    axiosInstance
      .get(`/admin/knowledge/${topicId}`)
      .then((res) => {
        const t = res.data.topic;
        setForm({
          title: t.title || '',
          slug: t.slug || '',
          category: t.category || 'Core Computer Science',
          subject: t.subject || '',
          level: t.level || 'beginner',
          readMinutes: t.readMinutes || 6,
          summary: t.summary || '',
          isPublished: Boolean(t.isPublished),
          keyTakeawaysText: (t.keyTakeaways || []).join('\n'),
          relatedSlugsText: (t.relatedSlugs || []).join(', '),
          sections:
            Array.isArray(t.sections) && t.sections.length > 0
              ? t.sections
              : [{ heading: '', body: '', codeExample: '', language: 'javascript' }],
        });
      })
      .catch(() => {
        showToast('Failed to load topic for editing.', 'error');
        onClose?.();
      })
      .finally(() => setLoading(false));
  }, [open, topicId, onClose, showToast]);

  if (!open) return null;

  const updateSection = (idx, patch) => {
    setForm((prev) => ({
      ...prev,
      sections: prev.sections.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const handleSave = async (forcePublished = null) => {
    const payload = {
      title: form.title.trim(),
      slug: (form.slug || toSlug(form.title)).trim(),
      category: form.category,
      subject: form.subject.trim(),
      level: form.level,
      readMinutes: Number(form.readMinutes) || 6,
      summary: form.summary.trim(),
      isPublished: forcePublished !== null ? forcePublished : Boolean(form.isPublished),
      keyTakeaways: form.keyTakeawaysText
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean),
      relatedSlugs: form.relatedSlugsText
        .split(',')
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean),
      sections: form.sections.filter((s) => s.heading.trim() && s.body.trim()),
    };

    if (!payload.title || !payload.slug || !payload.subject || !payload.summary) {
      showToast('Title, slug, subject, and summary are required.', 'warning');
      return;
    }

    setSaving(true);
    try {
      if (topicId) {
        await axiosInstance.put(`/admin/knowledge/${topicId}`, payload);
        showToast('Knowledge topic updated.', 'success');
      } else {
        await axiosInstance.post('/admin/knowledge', payload);
        showToast(
          payload.isPublished ? 'Topic published!' : 'Draft saved.',
          'success'
        );
      }
      onSaved?.();
      onClose?.();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save topic.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <Card
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
          <div>
            <h2 className="font-display text-lg font-bold text-foreground">
              {topicId ? 'Edit Knowledge Topic' : 'New Knowledge Topic'}
            </h2>
            <p className="text-xs text-subtle">
              Create, preview, save drafts, or publish directly to the Knowledge Hub.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setPreviewMode((p) => !p)}
            >
              {previewMode ? <Pencil size={13} /> : <Eye size={13} />}
              {previewMode ? 'Edit' : 'Preview'}
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close editor"
              className="grid size-9 place-items-center rounded-lg text-subtle hover:bg-surface-muted hover:text-foreground"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-muted py-8 text-center">Loading topic…</p>
        ) : previewMode ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="primary">{form.category}</Badge>
              <Badge variant="neutral">{form.subject || 'Subject'}</Badge>
              <Badge variant="info">{form.level}</Badge>
              <Badge variant={form.isPublished ? 'success' : 'warning'}>
                {form.isPublished ? 'Published' : 'Draft'}
              </Badge>
            </div>
            <h3 className="font-display text-2xl font-bold text-foreground">
              {form.title || 'Untitled Topic'}
            </h3>
            <p className="text-sm text-muted">{form.summary}</p>
            {form.sections.map((s, i) => (
              <div key={i} className="rounded-xl border border-border bg-surface-muted/40 p-4 space-y-2">
                <h4 className="font-semibold text-sm text-foreground">{s.heading}</h4>
                <p className="text-xs text-muted whitespace-pre-line">{s.body}</p>
                {s.codeExample && (
                  <pre className="rounded-lg bg-background p-3 text-xs overflow-x-auto font-mono">
                    {s.codeExample}
                  </pre>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Title *</label>
                <Input
                  value={form.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug: topicId ? prev.slug : toSlug(nextTitle),
                    }));
                  }}
                  placeholder="e.g. Graph Shortest Paths"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Slug *</label>
                <Input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: toSlug(e.target.value) })}
                  placeholder="graph-shortest-paths"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Category</label>
                <Select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Subject *</label>
                <Input
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="DSA / DBMS / System Design"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Level</label>
                <Select
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: e.target.value })}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Summary *</label>
              <Textarea
                rows={2}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="Concise introduction shown on cards and topic header…"
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-subtle">
                  Content Sections
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      sections: [
                        ...prev.sections,
                        { heading: '', body: '', codeExample: '', language: 'javascript' },
                      ],
                    }))
                  }
                >
                  <Plus size={13} /> Add Section
                </Button>
              </div>
              {form.sections.map((sec, idx) => (
                <div key={idx} className="rounded-xl border border-border p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Input
                      value={sec.heading}
                      onChange={(e) => updateSection(idx, { heading: e.target.value })}
                      placeholder={`Section ${idx + 1} heading`}
                    />
                    {form.sections.length > 1 && (
                      <button
                        type="button"
                        aria-label="Remove section"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            sections: prev.sections.filter((_, i) => i !== idx),
                          }))
                        }
                        className="p-2 text-subtle hover:text-destructive"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <Textarea
                    rows={3}
                    value={sec.body}
                    onChange={(e) => updateSection(idx, { body: e.target.value })}
                    placeholder="Clear explanation and examples…"
                  />
                  <Textarea
                    rows={2}
                    value={sec.codeExample}
                    onChange={(e) => updateSection(idx, { codeExample: e.target.value })}
                    placeholder="Optional code example…"
                    className="font-mono text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">
                  Key Takeaways (one per line)
                </label>
                <Textarea
                  rows={3}
                  value={form.keyTakeawaysText}
                  onChange={(e) => setForm({ ...form, keyTakeawaysText: e.target.value })}
                  placeholder="First takeaway&#10;Second takeaway"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">
                  Related Topic Slugs (comma-separated)
                </label>
                <Textarea
                  rows={3}
                  value={form.relatedSlugsText}
                  onChange={(e) => setForm({ ...form, relatedSlugsText: e.target.value })}
                  placeholder="dsa-complexity-patterns, trees-bst-graph-traversals"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border">
              <div className="flex items-center gap-2.5">
                <Switch
                  checked={form.isPublished}
                  onChange={(val) => setForm({ ...form, isPublished: val })}
                  label="Publish immediately"
                />
                <span className="text-xs text-muted">
                  {form.isPublished ? 'Published (visible to students)' : 'Draft (admin-only)'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={saving}
                  onClick={() => handleSave(false)}
                >
                  Save Draft
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  loading={saving}
                  onClick={() => handleSave(true)}
                >
                  Save &amp; Publish
                </Button>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
