// no React import needed for JSX runtime
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import SurveyBuilder from './pages/SurveyBuilder';
import ResponsesPage from './pages/ResponsesPage';
import SidebarLayout from './components/SidebarLayout';
import SurveysPage from './pages/SurveysPage.tsx';
import UsersPage from './pages/UsersPage.tsx';
import AuditLogsPage from './pages/AuditLogsPage.tsx';
import PrivateRoute from './components/PrivateRoute';
import './App.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
  {/* register route removed */}
        
        <Route element={<PrivateRoute />}>
          <Route element={<SidebarLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/surveys" element={<SurveysPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/audit-logs" element={<AuditLogsPage />} />
            <Route path="/survey/new" element={<SurveyBuilder />} />
            <Route path="/survey/:surveyId" element={<SurveyBuilder />} />
            <Route path="/survey/:surveyId/responses" element={<ResponsesPage />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
