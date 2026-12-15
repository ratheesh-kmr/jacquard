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
import { can, getWorkspaceHome } from '../../shared/permissions';

function ProtectedRoute({ children }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingState label="Checking session..." />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RoleWorkspaceGuard({ role }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingState label="Checking session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={getWorkspaceHome(user.role)} replace />;
  return <AppLayout />;
}

function PermissionRoute({ permission, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!can(user.role, permission)) return <Navigate to={getWorkspaceHome(user.role)} replace />;
  return children;
}

function RoleRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingState label="Checking session..." />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getWorkspaceHome(user.role)} replace />;
}

function renderWorkspaceRoutes() {
  return (
    <>
      <Route index element={<DashboardPage />} />
      <Route path="dashboard" element={<DashboardPage />} />
      <Route path="content" element={<ContentListPage />} />
      <Route path="studio" element={<StudioPage />} />
      <Route path="studio/:id" element={<StudioPage />} />
      <Route
        path="approvals"
        element={
          <PermissionRoute permission="approvals">
            <ApprovalsPage />
          </PermissionRoute>
        }
      />
      <Route path="calendar" element={<CalendarPage />} />
      <Route path="blog" element={<BlogManagerPage />} />
      <Route path="analytics" element={<AnalyticsPage />} />
      <Route
        path="integrations"
        element={
          <PermissionRoute permission="integrations">
            <IntegrationsPage />
          </PermissionRoute>
        }
      />
      <Route
        path="ai-usage"
        element={
          <PermissionRoute permission="ai-usage">
            <AiUsagePage />
          </PermissionRoute>
        }
      />
      <Route
        path="comments"
        element={
          <PermissionRoute permission="comments">
            <CommentsPage />
          </PermissionRoute>
        }
      />
      <Route
        path="ab-results"
        element={
          <PermissionRoute permission="ab-results">
            <AbResultsPage />
          </PermissionRoute>
        }
      />
      <Route path="brand" element={<BrandPage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route
        path="team"
        element={
          <PermissionRoute permission="team">
            <TeamPage />
          </PermissionRoute>
        }
      />
    </>
  );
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
            <Route path="/app" element={<ProtectedRoute><RoleRedirect /></ProtectedRoute>} />
            <Route path="/app/admin" element={<RoleWorkspaceGuard role="admin" />}>
              {renderWorkspaceRoutes()}
            </Route>
            <Route path="/app/manager" element={<RoleWorkspaceGuard role="manager" />}>
              {renderWorkspaceRoutes()}
            </Route>
            <Route path="/app/creator" element={<RoleWorkspaceGuard role="creator" />}>
              {renderWorkspaceRoutes()}
            </Route>
            <Route path="*" element={<RoleRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
