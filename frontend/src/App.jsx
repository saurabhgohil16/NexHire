import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import AdminRoute from './components/common/AdminRoute';
import { LoadingState } from './components/ui/StateViews';
import { SmoothScrollProvider } from './lib/animations/lenisEngine';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const TopicSelectPage = lazy(() => import('./pages/TopicSelectPage'));
const InterviewPage = lazy(() => import('./pages/InterviewPage'));
const FeedbackPage = lazy(() => import('./pages/FeedbackPage'));
const ProgressPage = lazy(() => import('./pages/ProgressPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const CodingArenaPage = lazy(() => import('./pages/CodingArenaPage'));
const CodingWorkspacePage = lazy(() => import('./pages/CodingWorkspacePage'));
const CodingSubmissionsPage = lazy(() => import('./pages/CodingSubmissionsPage'));
const AptitudePage = lazy(() => import('./pages/AptitudePage'));
const AptitudeTestPage = lazy(() => import('./pages/AptitudeTestPage'));
const AptitudeResultPage = lazy(() => import('./pages/AptitudeResultPage'));
const AptitudeHistoryPage = lazy(() => import('./pages/AptitudeHistoryPage'));
const KnowledgeHubPage = lazy(() => import('./pages/KnowledgeHubPage'));
const KnowledgeTopicPage = lazy(() => import('./pages/KnowledgeTopicPage'));
const AIEngineeringHubPage = lazy(() => import('./pages/AIEngineeringHubPage'));
const AIEngineeringQuestionPage = lazy(() => import('./pages/AIEngineeringQuestionPage'));
const AIEngineeringPracticePage = lazy(() => import('./pages/AIEngineeringPracticePage'));
const PrepHubPage = lazy(() => import('./pages/PrepHubPage'));
const PrepContentDetailPage = lazy(() => import('./pages/PrepContentDetailPage'));
const ResumeAnalyzerPage = lazy(() => import('./pages/ResumeAnalyzerPage'));
const ResumeResultPage = lazy(() => import('./pages/ResumeResultPage'));
const ResumeHistoryPage = lazy(() => import('./pages/ResumeHistoryPage'));
const CompanyHubPage = lazy(() => import('./pages/CompanyHubPage'));
const CompanyDetailPage = lazy(() => import('./pages/CompanyDetailPage'));
const AdminCompaniesPage = lazy(() => import('./pages/AdminCompaniesPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const PlacementTrackerPage = lazy(() => import('./pages/PlacementTrackerPage'));
const ApplicationDetailPage = lazy(() => import('./pages/ApplicationDetailPage'));
const SupportCenterPage = lazy(() => import('./pages/SupportCenterPage'));
const SupportArticlePage = lazy(() => import('./pages/SupportArticlePage'));
const SupportTicketsPage = lazy(() => import('./pages/SupportTicketsPage'));
const SupportTicketDetailPage = lazy(() => import('./pages/SupportTicketDetailPage'));

const Protect = ({ children }) => <ProtectedRoute>{children}</ProtectedRoute>;

const RouteFallback = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <LoadingState message="Loading NexHire…" />
  </div>
);

function App() {
  return (
    <SmoothScrollProvider>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route path="/onboarding" element={<Protect><OnboardingPage /></Protect>} />
        <Route path="/dashboard" element={<Protect><DashboardPage /></Protect>} />
        <Route path="/topics" element={<Protect><TopicSelectPage /></Protect>} />
        <Route path="/interview" element={<Protect><InterviewPage /></Protect>} />
        <Route path="/feedback" element={<Protect><FeedbackPage /></Protect>} />
        <Route path="/feedback/:sessionId" element={<Protect><FeedbackPage /></Protect>} />
        <Route path="/history" element={<Protect><HistoryPage /></Protect>} />
        <Route path="/progress" element={<Protect><ProgressPage /></Protect>} />
        <Route path="/settings" element={<Protect><SettingsPage /></Protect>} />

        <Route path="/coding" element={<Protect><CodingArenaPage /></Protect>} />
        <Route path="/coding/submissions" element={<Protect><CodingSubmissionsPage /></Protect>} />
        <Route path="/coding/:slug" element={<Protect><CodingWorkspacePage /></Protect>} />

        <Route path="/aptitude" element={<Protect><AptitudePage /></Protect>} />
        <Route path="/aptitude/history" element={<Protect><AptitudeHistoryPage /></Protect>} />
        <Route path="/aptitude/test/:attemptId" element={<Protect><AptitudeTestPage /></Protect>} />
        <Route path="/aptitude/result/:attemptId" element={<Protect><AptitudeResultPage /></Protect>} />

        <Route path="/learn" element={<Protect><KnowledgeHubPage /></Protect>} />
        <Route path="/learn/:slug" element={<Protect><KnowledgeTopicPage /></Protect>} />

        <Route path="/ai-engineering" element={<Protect><AIEngineeringHubPage /></Protect>} />
        <Route path="/ai-engineering/practice" element={<Protect><AIEngineeringPracticePage /></Protect>} />
        <Route path="/ai-engineering/:questionId" element={<Protect><AIEngineeringQuestionPage /></Protect>} />

        <Route path="/prep-hub" element={<Protect><PrepHubPage /></Protect>} />
        <Route path="/prep-hub/:contentId" element={<Protect><PrepContentDetailPage /></Protect>} />

        {/* Future Modules — clearly marked Coming Soon */}
        <Route path="/companies" element={<Protect><CompanyHubPage /></Protect>} />
        <Route path="/companies/admin" element={<AdminRoute><AdminCompaniesPage /></AdminRoute>} />
        <Route path="/admin" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
        <Route path="/companies/:slug" element={<Protect><CompanyDetailPage /></Protect>} />
        <Route path="/resume" element={<Protect><ResumeAnalyzerPage /></Protect>} />
        <Route path="/resume/history" element={<Protect><ResumeHistoryPage /></Protect>} />
        <Route path="/resume/:id" element={<Protect><ResumeResultPage /></Protect>} />

        <Route path="/tracker" element={<Protect><PlacementTrackerPage /></Protect>} />
        <Route path="/tracker/:id" element={<Protect><ApplicationDetailPage /></Protect>} />
        <Route path="/support" element={<Protect><SupportCenterPage /></Protect>} />
        <Route path="/support/articles/:slug" element={<Protect><SupportArticlePage /></Protect>} />
        <Route path="/support/tickets" element={<Protect><SupportTicketsPage /></Protect>} />
        <Route path="/support/tickets/:id" element={<Protect><SupportTicketDetailPage /></Protect>} />

        <Route path="/" element={<LandingPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      </Suspense>
    </SmoothScrollProvider>
  );
}

export default App;
