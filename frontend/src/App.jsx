import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import ClientDashboard from './components/client/ClientDashboard';
import AdminDashboard from './components/admin/AdminDashboard';
import LawyerDashboard from './components/lawyer/LawyerDashboard';
import AdvisorDashboard from './components/advisor/AdvisorDashboard';
import './App.css';

export default function App() {
  const { user, logout } = useAuth();
  if (!user) return <AuthPage />;
  if (user.role === 'Client') return <ClientDashboard user={user} logout={logout} />;
  if (user.role === 'Admin') return <AdminDashboard user={user} logout={logout} />;
  if (user.role === 'Lawyer') return <LawyerDashboard user={user} logout={logout} />;
  if (user.role === 'Advisor') return <AdvisorDashboard user={user} logout={logout} />;
  return <DashboardPage />;
}

