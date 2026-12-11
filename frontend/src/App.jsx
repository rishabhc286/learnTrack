import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import { ConfirmProvider } from './components/Dialog';
import { DEMO } from './lib/demo';
import { useAuth } from './context/AuthContext';
import { StudyProvider } from './context/StudyContext';
import AuthPage from './pages/AuthPage';
import TodayPage from './pages/TodayPage';
import RoadmapsPage from './pages/RoadmapsPage';
import RoadmapPage from './pages/RoadmapPage';
import LogPage from './pages/LogPage';
import GoalsPage from './pages/GoalsPage';
import ProgressPage from './pages/ProgressPage';
import SkillsPage from './pages/SkillsPage';
import ProfilePage from './pages/ProfilePage';

function SignedIn() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return (
    <ConfirmProvider>
      <StudyProvider key={user.id}>
        <Layout>
          <Outlet />
        </Layout>
      </StudyProvider>
    </ConfirmProvider>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage key="login" mode="login" />} />
      <Route path="/register" element={<AuthPage key="register" mode="register" />} />
      <Route element={<SignedIn />}>
        <Route path="/" element={<TodayPage />} />
        <Route path="/roadmaps" element={<RoadmapsPage />} />
        <Route path="/roadmaps/:id" element={<RoadmapPage />} />
        <Route path="/log" element={<LogPage />} />
        <Route path="/goals" element={<GoalsPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/skills" element={<SkillsPage />} />
        {!DEMO && <Route path="/profile" element={<ProfilePage />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
