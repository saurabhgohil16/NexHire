import { Navigate, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import PageWrapper from '@/components/layout/PageWrapper';
import { Button, Card } from '@/components/ui/primitives';

const AdminRoute = ({ children }) => {
  const { token, user, loading } = useAuth();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (loading) {
    return null;
  }

  if (user?.role !== 'admin') {
    return (
      <PageWrapper>
        <Card className="p-10 max-w-lg mx-auto text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-destructive-soft text-destructive flex items-center justify-center mx-auto">
            <ShieldAlert size={22} />
          </div>
          <h1 className="font-display text-xl font-bold text-foreground">
            Administrator Access Required
          </h1>
          <p className="text-sm text-muted">
            Your account does not have permission to view this page. All admin actions are also enforced server-side.
          </p>
          <Link to="/dashboard">
            <Button variant="secondary" size="sm">Return to Dashboard</Button>
          </Link>
        </Card>
      </PageWrapper>
    );
  }

  return children;
};

export default AdminRoute;
