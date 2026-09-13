import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import ClientDashboard from './components/ClientDashboard';
import AdminDashboard from './components/admin/AdminDashboard';
import './App.css';

export default function App() {
  const { user, logout } = useAuth();
  if (!user) return <AuthPage />;
  if (user.role === 'Client') return <ClientDashboard user={user} logout={logout} />;
  if (user.role === 'Admin') return <AdminDashboard user={user} logout={logout} />;
  return <DashboardPage />;
}

