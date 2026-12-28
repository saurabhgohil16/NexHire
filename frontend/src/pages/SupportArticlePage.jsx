import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Eye,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import PageWrapper from '@/components/layout/PageWrapper';
import MarkdownReader from '@/components/prep-hub/MarkdownReader';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';

const SupportArticlePage = () => {
  const { slug } = useParams();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadArticle = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get(`/support/articles/${slug}`);
      setData(res.data);
    } catch {
      setError('Could not load this help article.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadArticle();
  }, [loadArticle]);

  const sendFeedback = async (helpful) => {
    if (!data?.article?._id) return;
    const prev = data;
    setData((curr) => ({
      ...curr,
      userFeedback: helpful ? 'helpful' : 'not_helpful',
    }));
    try {
      const res = await axiosInstance.post(`/support/articles/${data.article._id}/feedback`, { helpful });
      setData((curr) => ({
        ...curr,
        article: {
          ...curr.article,
          helpfulCount: res.data.helpfulCount,
          notHelpfulCount: res.data.notHelpfulCount,
        },
        userFeedback: res.data.userFeedback,
      }));
      showToast('Thanks for your feedback!', 'success');
    } catch {
      setData(prev);
      showToast('Could not save feedback', 'error');
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <LoadingState message="Loading article…" />
      </PageWrapper>
    );
  }

  if (error || !data?.article) {
    return (
      <PageWrapper>
        <ErrorState message={error || 'Article not found'} onRetry={loadArticle} />
      </PageWrapper>
    );
  }

  const { article, category, relatedArticles, userFeedback } = data;

  return (
    <PageWrapper>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/support" className="hover:text-foreground inline-flex items-center gap-1">
            <ArrowLeft className="h-3.5 w-3.5" />
            Help Center
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span>{category?.name || article.categorySlug}</span>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground truncate max-w-[260px]">{article.title}</span>
        </nav>

        <Card className="p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{category?.name || article.categorySlug}</Badge>
            <Badge variant="info" className="capitalize">{article.articleType}</Badge>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground ml-auto">
              <Eye className="h-3.5 w-3.5" />
              {article.views} views
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              Updated {new Date(article.updatedAt).toLocaleDateString()}
            </span>
          </div>

          <h1 className="text-2xl font-bold text-foreground tracking-tight">{article.title}</h1>
          <p className="text-sm text-muted-foreground">{article.summary}</p>

          <div className="pt-4 border-t border-border/60">
            <MarkdownReader content={article.content} />
          </div>

          {/* Feedback */}
          <div className="pt-5 border-t border-border/60 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-foreground">Was this article helpful?</span>
            <div className="flex items-center gap-2">
              <Button
                variant={userFeedback === 'helpful' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => sendFeedback(true)}
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                Yes ({article.helpfulCount})
              </Button>
              <Button
                variant={userFeedback === 'not_helpful' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => sendFeedback(false)}
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                No ({article.notHelpfulCount})
              </Button>
            </div>
          </div>
        </Card>

        {relatedArticles?.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Related Articles
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {relatedArticles.map((rel) => (
                <Link
                  key={rel.slug}
                  to={`/support/articles/${rel.slug}`}
                  className="neu-raised rounded-2xl p-4 hover:-translate-y-0.5 transition-transform"
                >
                  <p className="text-sm font-semibold text-foreground">{rel.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-1">{rel.summary}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </PageWrapper>
  );
};

export default SupportArticlePage;
