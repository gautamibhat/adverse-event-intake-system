import { Navigate, Route, Routes } from 'react-router-dom';
import ConsumerLayout from './layouts/ConsumerLayout.jsx';
import ReviewerLayout from './layouts/ReviewerLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import ConsumerWizardPage from './pages/ConsumerWizardPage.jsx';
import ReviewerHomePage from './pages/ReviewerHomePage.jsx';
import AdminHomePage from './pages/AdminHomePage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/consumer" replace />} />
      <Route path="/consumer" element={<ConsumerLayout />}>
        <Route index element={<ConsumerWizardPage />} />
      </Route>
      <Route path="/reviewer" element={<ReviewerLayout />}>
        <Route index element={<ReviewerHomePage />} />
      </Route>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminHomePage />} />
      </Route>
    </Routes>
  );
}
