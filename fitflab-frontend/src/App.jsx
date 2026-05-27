import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import WorkoutsPage from './pages/WorkoutsPage';
import WorkoutDetailPage from './pages/WorkoutDetailPage';
import { SessionsPage, NutritionPage, AwarenessPage } from './pages/ContentPages';
import SessionDetailPage from './pages/SessionDetailPage';
import { ProfilePage, DashboardPage } from './pages/UserPages';
import { LoadingSpinner } from './components/UI';
import AwarenessDetailPage from './pages/AwarenessDetailPage';
import AthleteDashboard from './pages/AthleteDashboard';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  const { loading } = useAuth();
  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <LoadingSpinner />
    </div>
  );

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/"             element={<Landing />} />
        <Route path="/login"        element={<LoginPage />} />
        <Route path="/admin/login"  element={<LoginPage />} />
        <Route path="/register"     element={<RegisterPage />} />

        <Route path="/workouts"     element={<WorkoutsPage />} />
        <Route path="/workouts/:id" element={<WorkoutDetailPage />} />
        <Route path="/sessions"     element={<SessionsPage />} />
        <Route path="/sessions/:id" element={<SessionDetailPage />} />
        <Route path="/nutrition"    element={<NutritionPage />} />
        <Route path="/awareness"    element={<AwarenessPage />} />
        <Route path="/awareness"     element={<AwarenessPage />} />
        <Route path="/awareness/:id" element={<AwarenessDetailPage />} />
        <Route path="/profile"      element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/dashboard"    element={<ProtectedRoute roles={['coach','admin']}><DashboardPage /></ProtectedRoute>} />
        <Route path="/dashboard/athlete" element={
          <ProtectedRoute roles={['athlete']}>
            <AthleteDashboard />
          </ProtectedRoute>
        } />

        <Route path="*"             element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
