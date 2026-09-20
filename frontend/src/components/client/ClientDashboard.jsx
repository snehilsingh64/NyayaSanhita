import { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import CaseDetail from '../CaseDetail';
import ClientOverview from './ClientOverview';
import ClientCasesList from './ClientCasesList';
import ClientCaseForm from './ClientCaseForm';
import ClientNotifications from './ClientNotifications';

const blankCase = {
  caseTitle: '',
  caseDescription: '',
  caseCategory: '',
  priority: 'Medium',
  district: '',
  state: '',
  isConfidential: true,
};

export default function ClientDashboard({ user, logout }) {
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'cases' | 'notifications' | 'create'
  const [cases, setCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [form, setForm] = useState(blankCase);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notifActionLoading, setNotifActionLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [casesRes, notifRes, unreadRes] = await Promise.allSettled([
        api.myCases(),
        api.notifications(),
        api.unreadNotifications(),
      ]);

      if (casesRes.status === 'fulfilled') {
        setCases(casesRes.value.cases || []);
      } else {
        setError(casesRes.reason?.message || 'Failed to load cases.');
      }

      if (notifRes.status === 'fulfilled') {
        setNotifications(notifRes.value.notifications || []);
      }

      if (unreadRes.status === 'fulfilled') {
        setUnreadCount(unreadRes.value.notifications?.length || 0);
      } else if (notifRes.status === 'fulfilled') {
        setUnreadCount(notifRes.value.notifications?.filter((n) => !n.is_read).length || 0);
      }
    } catch (err) {
      setError(err.message || 'An error occurred while loading dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCase = async (caseId) => {
    try {
      setError('');
      const res = await api.getCase(caseId);
      setSelectedCase(res.case);
    } catch (err) {
      setError(err.message || 'Failed to load case details.');
    }
  };

  const handleCreateCase = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      await api.createCase(form);
      setForm(blankCase);
      setActiveTab('dashboard');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to create case.');
    } finally {
      setSubmitting(false);
    }
  };

  const setCaseField = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await api.readNotification(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n.notification_id === notificationId ? { ...n, is_read: 1 } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(err.message || 'Failed to mark notification as read.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setNotifActionLoading(true);
      await api.readAllNotifications();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      setUnreadCount(0);
    } catch (err) {
      setError(err.message || 'Failed to mark all notifications as read.');
    } finally {
      setNotifActionLoading(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'CL';
    const parts = name.trim().split(' ');
    if (parts.length > 1) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="bg-[#f8fafc] text-slate-800 antialiased font-sans flex min-h-screen relative">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 z-30 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main Container Wrapper */}
      <div className="flex-1 flex min-h-screen w-full transition-all duration-200">
        {/* BEGIN: Deep Navy Sidebar */}
        <aside
          className={`w-[260px] bg-[#09152b] text-white flex-shrink-0 flex flex-col justify-between border-r border-slate-800 select-none z-40 transition-transform duration-200 ease-in-out fixed inset-y-0 left-0 lg:static lg:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
          }`}
        >
          <div>
            {/* Brand Logo Header */}
            <div className="px-5 py-5 border-b border-slate-800/80 flex items-center justify-between">
              <div
                className="flex items-center gap-3 cursor-pointer"
                onClick={() => {
                  setActiveTab('dashboard');
                  setSelectedCase(null);
                }}
              >
                <div className="w-9 h-9 rounded-lg bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 font-bold text-lg shadow-sm">
                  <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
                    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                    <polyline points="9 22 9 12 15 12 15 22"></polyline>
                  </svg>
                </div>
                <div>
                  <h1 className="font-extrabold text-sm tracking-wider leading-none text-white uppercase font-sans">
                    Nyayasanhita
                  </h1>
                  <span className="text-[10px] tracking-widest text-slate-400 uppercase font-medium">
                    Legal Aid &amp; Pro Bono
                  </span>
                </div>
              </div>

              {/* Mobile Close Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden text-slate-400 hover:text-white p-1"
                aria-label="Close menu"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>

            {/* Client Navigation Links */}
            <div className="px-4 py-5">
              <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase px-3 mb-2.5">
                Client Navigation
              </div>
              <nav className="space-y-1">
                {/* Dashboard Nav Item */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('dashboard');
                    setSelectedCase(null);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg font-medium text-xs transition-all duration-150 cursor-pointer border-none text-left ${
                    activeTab === 'dashboard' && !selectedCase
                      ? 'bg-[#2563eb] text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60 bg-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
                      <rect height="7" rx="1" width="7" x="3" y="3"></rect>
                      <rect height="7" rx="1" width="7" x="14" y="3"></rect>
                      <rect height="7" rx="1" width="7" x="14" y="14"></rect>
                      <rect height="7" rx="1" width="7" x="3" y="14"></rect>
                    </svg>
                    <span>Dashboard</span>
                  </div>
                </button>

                {/* My Cases Nav Item */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('cases');
                    setSelectedCase(null);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg font-medium text-xs transition-colors cursor-pointer border-none text-left ${
                    activeTab === 'cases' && !selectedCase
                      ? 'bg-[#2563eb] text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60 bg-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"></path>
                    </svg>
                    <span>My Cases</span>
                  </div>
                  <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono font-medium">
                    {cases.length}
                  </span>
                </button>

                {/* Notifications Nav Item */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('notifications');
                    setSelectedCase(null);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg font-medium text-xs transition-colors cursor-pointer border-none text-left ${
                    activeTab === 'notifications' && !selectedCase
                      ? 'bg-[#2563eb] text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60 bg-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
                      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
                    </svg>
                    <span>Notifications</span>
                  </div>
                  {unreadCount > 0 && (
                    <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Submit New Case Nav Item */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('create');
                    setSelectedCase(null);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg font-medium text-xs transition-colors cursor-pointer border-none text-left ${
                    activeTab === 'create' && !selectedCase
                      ? 'bg-[#2563eb] text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60 bg-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
                      <line x1="12" y1="5" x2="12" y2="19"></line>
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                    </svg>
                    <span>Submit New Case</span>
                  </div>
                </button>

                {/* Support Desk Trigger */}
                <button
                  type="button"
                  onClick={() => {
                    setHelpOpen(true);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg font-medium text-xs text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer border-none bg-transparent text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[16px] text-slate-400">support_agent</span>
                    <span>Help &amp; Support</span>
                  </div>
                </button>
              </nav>
            </div>
          </div>

          {/* Sidebar Bottom Profile Section */}
          <div className="p-3.5 border-t border-slate-800 bg-[#071021]">
            <div className="bg-slate-900/90 rounded-lg p-3 border border-slate-800/80 mb-2">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                  Client ID
                </span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono font-medium truncate max-w-[130px]">
                  NS-CL-{String(user?.user_id || '0').padStart(3, '0')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-blue-600/30 text-blue-300 font-bold text-xs flex items-center justify-center flex-shrink-0 border border-blue-500/30">
                  {getInitials(user?.full_name)}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-xs text-white leading-tight truncate">
                    {user?.full_name || 'Client'}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    Legal Aid Applicant
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between px-1 text-[11px] text-slate-400">
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className="hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer bg-transparent border-none p-0 text-slate-400"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <span>Profile</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="hover:text-rose-400 flex items-center gap-1.5 transition-colors cursor-pointer bg-transparent border-none p-0 text-slate-400"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                  <polyline points="16 17 21 12 16 7"></polyline>
                  <line x1="21" x2="9" y1="12" y2="12"></line>
                </svg>
                <span>Logout</span>
              </button>
            </div>
          </div>
        </aside>
        {/* END: Deep Navy Sidebar */}

        {/* BEGIN: Main Dashboard Viewport */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {/* Top Secondary Header / Status Bar */}
          <header className="bg-white border-b border-slate-200 px-4 sm:px-7 py-3 flex items-center justify-between text-xs sticky top-0 z-10 shadow-2xs">
            <div className="flex items-center gap-3">
              {/* Mobile Hamburger Menu Toggle */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-transparent border-none cursor-pointer"
                aria-label="Open sidebar"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path>
                </svg>
              </button>
              <span className="font-bold text-slate-800 text-sm tracking-tight">
                NyayaSanhita Client Portal
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Submit Case Quick Action */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('create');
                  setSelectedCase(null);
                }}
                className="bg-[#09152b] hover:bg-[#112344] text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer border-none shadow-2xs hidden sm:flex"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                Submit Case
              </button>

              {/* Notification Icon */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('notifications');
                  setSelectedCase(null);
                }}
                className="relative p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors bg-transparent border-none cursor-pointer"
                title="Notifications"
              >
                <span className="material-symbols-outlined text-[20px]">notifications</span>
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-600 rounded-full" />
                )}
              </button>

              {/* User Profile Info */}
              <div
                onClick={() => setProfileModalOpen(true)}
                className="flex items-center gap-2 cursor-pointer hover:bg-slate-100 p-1.5 rounded-lg transition-colors"
                title="View Profile Details"
              >
                <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
                  {getInitials(user?.full_name)}
                </div>
                <span className="text-xs font-semibold text-slate-700 hidden md:inline">
                  {user?.full_name}
                </span>
              </div>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-grow p-4 sm:p-7 max-w-7xl w-full mx-auto">
            {/* Error Notification */}
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-rose-600 text-[18px]">error</span>
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setError('')}
                  className="text-xs font-bold text-rose-700 hover:underline bg-transparent border-none cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* VIEW: CASE DETAIL (Preserves legacy CaseDetail and ChatPanel) */}
            {selectedCase ? (
              <CaseDetail
                caseItem={selectedCase}
                onBack={() => setSelectedCase(null)}
                onChanged={async () => {
                  await loadData();
                  const updated = await api.getCase(selectedCase.case_id);
                  setSelectedCase(updated.case);
                }}
              />
            ) : activeTab === 'create' ? (
              /* VIEW: SUBMIT NEW CASE */
              <ClientCaseForm
                form={form}
                onChange={setCaseField}
                onSubmit={handleCreateCase}
                onCancel={() => setActiveTab('dashboard')}
                submitting={submitting}
              />
            ) : activeTab === 'cases' ? (
              /* VIEW: MY CASES */
              <ClientCasesList
                cases={cases}
                loading={loading}
                onOpenCase={openCase}
                onOpenNewCase={() => setActiveTab('create')}
              />
            ) : activeTab === 'notifications' ? (
              /* VIEW: NOTIFICATIONS */
              <ClientNotifications
                notifications={notifications}
                unreadCount={unreadCount}
                actionLoading={notifActionLoading}
                onMarkAsRead={handleMarkAsRead}
                onMarkAllRead={handleMarkAllRead}
                onBack={() => setActiveTab('dashboard')}
              />
            ) : (
              /* VIEW: DASHBOARD OVERVIEW */
              <ClientOverview
                user={user}
                cases={cases}
                notifications={notifications}
                loading={loading}
                onNavigate={(tab) => setActiveTab(tab)}
                onOpenCase={openCase}
                onOpenHelp={() => setHelpOpen(true)}
                onOpenNewCase={() => setActiveTab('create')}
              />
            )}
          </main>
        </div>
        {/* END: Main Dashboard Viewport */}
      </div>

      {/* Support / Help Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-left">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <span className="material-symbols-outlined text-blue-600">support_agent</span>
                <h3>NyayaSanhita Legal Aid Desk</h3>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Our pro bono legal aid desk is available to assist applicants with procedural questions and document sharing guidelines.
            </p>
            <div className="bg-slate-50 p-4 rounded-lg flex flex-col gap-2.5 mb-6 border border-slate-100">
              <div className="flex items-center gap-2.5 text-xs text-slate-700">
                <span className="material-symbols-outlined text-blue-600 text-[18px]">mail</span>
                <span>support@nyayasanhita.org</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-700">
                <span className="material-symbols-outlined text-blue-600 text-[18px]">call</span>
                <span>1800-NYAYA-AID (Toll Free)</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-700">
                <span className="material-symbols-outlined text-blue-600 text-[18px]">schedule</span>
                <span>Mon - Fri: 9:00 AM - 6:00 PM IST</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="w-full bg-[#09152b] hover:bg-[#112344] text-white py-2.5 rounded-lg text-xs font-semibold cursor-pointer border-none transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Profile Details Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-left">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <span className="material-symbols-outlined text-blue-600">account_circle</span>
                <h3>Client Profile Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-3 mb-6">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Full Name</span>
                <span className="text-xs font-bold text-slate-800">{user.full_name}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Client ID</span>
                <span className="text-xs font-mono font-bold text-blue-600">
                  NS-CL-{String(user.user_id).padStart(3, '0')}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Email Address</span>
                <span className="text-xs text-slate-700">{user.email || 'Not provided'}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Phone Number</span>
                <span className="text-xs text-slate-700">{user.phone}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Portal Role</span>
                <span className="text-xs font-semibold text-slate-800">{user.role}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="w-full bg-[#09152b] hover:bg-[#112344] text-white py-2.5 rounded-lg text-xs font-semibold cursor-pointer border-none transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
