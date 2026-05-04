import { Route, Routes } from 'react-router-dom';
import ConsumerLayout from './layouts/ConsumerLayout.jsx';
import ReviewerLayout from './layouts/ReviewerLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import ConsumerWizardPage from './pages/ConsumerWizardPage.jsx';
import ReviewerHomePage from './pages/ReviewerHomePage.jsx';
import ReviewerAssignedCasesPage from './pages/ReviewerAssignedCasesPage.jsx';
import ReviewerCaseDetailPage from './pages/ReviewerCaseDetailPage.jsx';
import ReviewerCasesPage from './pages/ReviewerCasesPage.jsx';
import ReviewerFollowUpsPage from './pages/ReviewerFollowUpsPage.jsx';
import ReviewerReadyMappingPage from './pages/ReviewerReadyMappingPage.jsx';
import ReviewerReportsPage from './pages/ReviewerReportsPage.jsx';
import AdminHomePage from './pages/AdminHomePage.jsx';
import AdminAuditLogsPage from './pages/AdminAuditLogsPage.jsx';
import AdminCasesPage from './pages/AdminCasesPage.jsx';
import AdminFormConfigPage from './pages/AdminFormConfigPage.jsx';
import AdminSettingsPage from './pages/AdminSettingsPage.jsx';
import AdminUsersPage from './pages/AdminUsersPage.jsx';
import ChangePasswordPage from './pages/ChangePasswordPage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import UnauthorizedPage from './pages/UnauthorizedPage.jsx';
import ProtectedRoute from './auth/ProtectedRoute.jsx';
import TopBar from './components/TopBar.jsx';
import Footer from './components/Footer.jsx';

const PERMISSIONS = {
  CASE_REVIEW: 'case:review',
  ADMIN_ACCESS: 'admin:access'
};

export default function App() {
  return (
    <div className="h-screen overflow-hidden bg-background text-foreground">
      <TopBar />
      <div className="h-screen overflow-hidden">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route element={<ProtectedRoute allowPasswordChangeRequired />}>
            <Route path="/change-password" element={<ChangePasswordPage />} />
          </Route>
          <Route path="/consumer" element={<ConsumerLayout />}>
            <Route index element={<ConsumerWizardPage />} />
          </Route>
          <Route element={<ProtectedRoute permissions={[PERMISSIONS.CASE_REVIEW]} />}>
            <Route path="/reviewer" element={<ReviewerLayout />}>
              <Route index element={<ReviewerHomePage />} />
              <Route path="cases" element={<ReviewerCasesPage />} />
              <Route path="cases/:id" element={<ReviewerCaseDetailPage />} />
              <Route path="assigned" element={<ReviewerAssignedCasesPage />} />
              <Route path="follow-ups" element={<ReviewerFollowUpsPage />} />
              <Route path="ready-for-mapping" element={<ReviewerReadyMappingPage />} />
              <Route path="reports" element={<ReviewerReportsPage />} />
            </Route>
          </Route>
          <Route element={<ProtectedRoute permissions={[PERMISSIONS.ADMIN_ACCESS]} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminHomePage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="cases" element={<AdminCasesPage />} />
              <Route path="form-config" element={<AdminFormConfigPage />} />
              <Route path="audit-logs" element={<AdminAuditLogsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
}
