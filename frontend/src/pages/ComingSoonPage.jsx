import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import PageWrapper from '@/components/layout/PageWrapper';
import { Badge, Button, Card } from '@/components/ui/primitives';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';

const ComingSoonPage = ({ title, description, phase = 'Upcoming Phase', icon: Icon = Sparkles }) => (
  <PageWrapper>
    <div className="flex items-center justify-center min-h-[60vh]">
      <SlitRiseCard trigger="mount" className="w-full max-w-lg">
        <Card className="p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto mb-4 border border-primary/15">
            <Icon size={22} />
          </div>
          <Badge variant="primary" className="mb-3">{phase}</Badge>
          <SlitRiseText
            as="h1"
            text={title}
            trigger="mount"
            className="font-display text-2xl font-bold text-foreground tracking-tight"
          />
          <p className="text-sm text-muted mt-3 leading-relaxed">
            {description}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to="/topics">
              <Button>Practice AI Interviews</Button>
            </Link>
            <Link to="/dashboard">
              <Button variant="secondary">
                <ArrowLeft size={15} />
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </Card>
      </SlitRiseCard>
    </div>
  </PageWrapper>
);

export default ComingSoonPage;
