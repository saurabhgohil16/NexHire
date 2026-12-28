import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Plus, ShieldAlert } from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import { useAuth } from '@/context/AuthContext';
import PageWrapper from '@/components/layout/PageWrapper';
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  SectionHeader,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';

const AdminCompaniesPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    category: 'Product-based',
    difficulty: 'medium',
    industry: 'Software & Cloud',
    overview: '',
  });
  const [saving, setSaving] = useState(false);

  const [qForm, setQForm] = useState({
    companySlug: '',
    category: 'DSA',
    difficulty: 'medium',
    prompt: '',
    explanation: '',
  });

  const fetchAll = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get('/companies/admin/all');
      const list = res.data.companies || [];
      setCompanies(list);
      if (list.length > 0 && !qForm.companySlug) {
        setQForm((prev) => ({ ...prev, companySlug: list[0].slug }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Admin access required.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchAll();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role]);

  if (user?.role !== 'admin') {
    return (
      <PageWrapper>
        <Card className="p-10 text-center max-w-md mx-auto space-y-3 mt-12">
          <ShieldAlert size={32} className="text-destructive mx-auto" />
          <h1 className="font-display text-lg font-bold text-foreground">Admin Access Required</h1>
          <p className="text-sm text-muted">
            Company management is restricted to administrators.
          </p>
          <Link to="/companies">
            <Button variant="secondary" size="sm">Back to Company Hub</Button>
          </Link>
        </Card>
      </PageWrapper>
    );
  }

  const handleCreateCompany = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axiosInstance.post('/companies', form);
      showToast('Company profile created!', 'success');
      setForm({ name: '', category: 'Product-based', difficulty: 'medium', industry: 'Software & Cloud', overview: '' });
      fetchAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create company.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (comp) => {
    try {
      await axiosInstance.put(`/companies/${comp._id}`, { isPublished: !comp.isPublished });
      setCompanies((prev) =>
        prev.map((c) => (c._id === comp._id ? { ...c, isPublished: !c.isPublished } : c))
      );
      showToast(comp.isPublished ? 'Unpublished company.' : 'Published company.', 'info');
    } catch {
      showToast('Failed to update status.', 'error');
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!qForm.companySlug) return;
    try {
      await axiosInstance.post(`/companies/${qForm.companySlug}/questions`, {
        category: qForm.category,
        difficulty: qForm.difficulty,
        prompt: qForm.prompt,
        explanation: qForm.explanation,
      });
      showToast('Question added!', 'success');
      setQForm((prev) => ({ ...prev, prompt: '', explanation: '' }));
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add question.', 'error');
    }
  };

  if (loading) return <PageWrapper><LoadingState message="Loading admin panel…" /></PageWrapper>;
  if (error) return <PageWrapper><ErrorState message={error} onRetry={fetchAll} /></PageWrapper>;

  return (
    <PageWrapper>
      <div className="space-y-6">
        <PageHeader
          title="Manage Companies"
          description="Admin-only management for company profiles and preparation questions."
          action={
            <Link to="/companies">
              <Button variant="secondary" size="sm">
                <ChevronLeft size={14} />
                Company Hub
              </Button>
            </Link>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <SectionHeader title="Add Company Profile" />
            <form onSubmit={handleCreateCompany} className="space-y-3">
              <Input
                required
                placeholder="Company Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="Product-based">Product-based</option>
                  <option value="Service-based">Service-based</option>
                  <option value="MNC">MNC</option>
                  <option value="Startup">Startup</option>
                </Select>
                <Select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </Select>
              </div>
              <Input
                placeholder="Industry"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
              />
              <Textarea
                required
                rows={3}
                placeholder="Company overview…"
                value={form.overview}
                onChange={(e) => setForm({ ...form, overview: e.target.value })}
              />
              <Button type="submit" loading={saving} className="w-full">
                <Plus size={14} /> Create Company
              </Button>
            </form>
          </Card>

          <Card className="p-6 space-y-4">
            <SectionHeader title="Add Question to Company Bank" />
            <form onSubmit={handleAddQuestion} className="space-y-3">
              <Select
                value={qForm.companySlug}
                onChange={(e) => setQForm({ ...qForm, companySlug: e.target.value })}
              >
                {companies.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </Select>
              <div className="grid grid-cols-2 gap-3">
                <Select value={qForm.category} onChange={(e) => setQForm({ ...qForm, category: e.target.value })}>
                  {['Technical', 'Programming', 'DSA', 'DBMS & SQL', 'OOP', 'OS', 'CN', 'HR', 'Behavioral'].map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </Select>
                <Select value={qForm.difficulty} onChange={(e) => setQForm({ ...qForm, difficulty: e.target.value })}>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </Select>
              </div>
              <Textarea
                required
                rows={2}
                placeholder="Question prompt…"
                value={qForm.prompt}
                onChange={(e) => setQForm({ ...qForm, prompt: e.target.value })}
              />
              <Textarea
                required
                rows={2}
                placeholder="Explanation / model approach…"
                value={qForm.explanation}
                onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })}
              />
              <Button type="submit" className="w-full">
                <Plus size={14} /> Add Question
              </Button>
            </form>
          </Card>
        </div>

        <Card className="p-6 space-y-3">
          <SectionHeader title={`All Companies (${companies.length})`} />
          <div className="divide-y divide-border">
            {companies.map((c) => (
              <div key={c._id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">{c.name}</p>
                  <p className="text-xs text-subtle">{c.category} · {c.difficulty}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={c.isPublished ? 'success' : 'neutral'}>
                    {c.isPublished ? 'Published' : 'Draft'}
                  </Badge>
                  <Button variant="secondary" size="sm" onClick={() => togglePublish(c)}>
                    {c.isPublished ? 'Unpublish' : 'Publish'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </PageWrapper>
  );
};

export default AdminCompaniesPage;
