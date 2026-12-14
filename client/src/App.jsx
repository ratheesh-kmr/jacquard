import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { LoadingState } from './components/ui/States';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { TeamPage } from './pages/TeamPage';
import { BrandPage } from './pages/BrandPage';
import { ContentListPage } from './pages/ContentListPage';
import { StudioPage } from './pages/StudioPage';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { LandingPage } from './pages/LandingPage';
import { CalendarPage } from './pages/CalendarPage';
import { BlogManagerPage } from './pages/BlogManagerPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { AiUsagePage, CommentsPage, AbResultsPage } from './pages/ExtraScreens';

function ProtectedRoute({ children, roles }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingState label="Checking session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/app/dashboard" replace />;
  return children;
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/landing" element={<LandingPage />} />
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/app/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="content" element={<ContentListPage />} />
              <Route path="studio" element={<StudioPage />} />
              <Route path="studio/:id" element={<StudioPage />} />
              <Route path="approvals" element={<ApprovalsPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="blog" element={<BlogManagerPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="integrations" element={<IntegrationsPage />} />
              <Route path="ai-usage" element={<AiUsagePage />} />
              <Route path="comments" element={<CommentsPage />} />
              <Route path="ab-results" element={<AbResultsPage />} />
              <Route path="brand" element={<BrandPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route
                path="team"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <TeamPage />
                  </ProtectedRoute>
                }
              />
            </Route>
            <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
