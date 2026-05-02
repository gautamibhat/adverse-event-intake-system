import { Route, Routes } from 'react-router-dom';
import ConsumerLayout from './layouts/ConsumerLayout.jsx';
import ReviewerLayout from './layouts/ReviewerLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import ConsumerWizardPage from './pages/ConsumerWizardPage.jsx';
import ReviewerHomePage from './pages/ReviewerHomePage.jsx';
import AdminHomePage from './pages/AdminHomePage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import UnauthorizedPage from './pages/UnauthorizedPage.jsx';
import ProtectedRoute from './auth/ProtectedRoute.jsx';
import TopBar from './components/TopBar.jsx';

const PERMISSIONS = {
  CASE_REVIEW: 'case:review',
  ADMIN_ACCESS: 'admin:access'
};

export default function App() {
  return (
    <div className="root-shell">
      <TopBar title="AE Assist" />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/consumer" element={<ConsumerLayout />}>
          <Route index element={<ConsumerWizardPage />} />
        </Route>
        <Route element={<ProtectedRoute permissions={[PERMISSIONS.CASE_REVIEW]} />}>
          <Route path="/reviewer" element={<ReviewerLayout />}>
            <Route index element={<ReviewerHomePage />} />
          </Route>
        </Route>
        <Route element={<ProtectedRoute permissions={[PERMISSIONS.ADMIN_ACCESS]} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminHomePage />} />
          </Route>
        </Route>
      </Routes>
    </div>
  );
}
