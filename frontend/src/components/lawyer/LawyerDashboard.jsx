import { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import LawyerCaseload from './LawyerCaseload';
import LawyerCaseDrawer from './LawyerCaseDrawer';
import LawyerVerification from './LawyerVerification';
import LawyerNotifications from './LawyerNotifications';

export default function LawyerDashboard({ user, logout }) {
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'cases' | 'verification' | 'notifications'
  const [cases, setCases] = useState([]);
  const [verification, setVerification] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedCase, setSelectedCase] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [casesRes, verifRes, unreadRes] = await Promise.allSettled([
        api.assignedCases(),
        api.myVerificationStatus(),
        api.unreadNotifications(),
      ]);

      if (casesRes.status === 'fulfilled') {
        setCases(casesRes.value.cases || []);
      } else {
        setError(casesRes.reason?.message || 'Failed to load assigned cases.');
      }

      if (verifRes.status === 'fulfilled') {
        setVerification(verifRes.value.verification || null);
      }

      if (unreadRes.status === 'fulfilled') {
        setUnreadCount(unreadRes.value.notifications?.length || 0);
      }
    } catch (err) {
      setError(err.message || 'Failed to load lawyer dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // When clicking "View Details" on a case row or notification, open Drawer (LawyerCaseDrawer fetches full details)
  const handleOpenDrawer = (caseItem) => {
    if (caseItem && typeof caseItem === 'object') {
      const match = cases.find((c) => c.case_id === caseItem.case_id);
      setSelectedCase(match || caseItem);
    } else if (typeof caseItem === 'number' || typeof caseItem === 'string') {
      const match = cases.find((c) => c.case_id === Number(caseItem));
      setSelectedCase(match || { case_id: Number(caseItem) });
    }
  };

  const getInitials = (name) => {
    if (!name) return 'LW';
    const parts = name.trim().split(' ');
    if (parts.length > 1) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const isVerified = verification?.status === 'Verified' || user?.is_verified === 1;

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

      {/* BEGIN: Dashboard Backdrop Wrapper */}
      <div
        id="dashboard-backdrop"
        className={`flex-1 flex min-h-screen w-full transition-all duration-200 ${
          selectedCase ? 'filter blur-[1.5px] opacity-70 pointer-events-none select-none' : ''
        }`}
        aria-hidden={selectedCase ? 'true' : undefined}
      >
        {/* BEGIN: Sidebar */}
      <aside
        className={`w-[260px] bg-[#09152b] text-white flex-shrink-0 flex flex-col justify-between border-r border-slate-800 select-none z-40 transition-transform duration-200 ease-in-out fixed inset-y-0 left-0 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Logo Header */}
          <div className="px-5 py-5 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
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

          {/* Advocate Navigation Links */}
          <div className="px-4 py-5">
            <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase px-3 mb-2.5">
              Advocate Navigation
            </div>
            <nav className="space-y-1">
              {/* Dashboard Nav Item */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('dashboard');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg font-medium text-xs transition-all duration-150 ${
                  activeTab === 'dashboard'
                    ? 'bg-[#2563eb] text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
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
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg font-medium text-xs transition-colors cursor-pointer border-none text-left ${
                  activeTab === 'cases'
                    ? 'bg-[#2563eb] text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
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

              {/* Verification Nav Item */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('verification');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg font-medium text-xs transition-colors ${
                  activeTab === 'verification'
                    ? 'bg-[#2563eb] text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"></path>
                    <path d="m9 12 2 2 4-4"></path>
                  </svg>
                  <span>Verification</span>
                </div>
                {verification?.status && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider ${
                    verification.status === 'Verified'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : verification.status === 'Pending'
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-rose-500/20 text-rose-400'
                  }`}>
                    {verification.status}
                  </span>
                )}
              </button>

              {/* Notifications Nav Item */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('notifications');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg font-medium text-xs transition-colors ${
                  activeTab === 'notifications'
                    ? 'bg-[#2563eb] text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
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
            </nav>
          </div>
        </div>

        {/* Sidebar Bottom Profile Section */}
        <div className="p-3.5 border-t border-slate-800 bg-[#071021]">
          <div className="bg-slate-900/90 rounded-lg p-3 border border-slate-800/80 mb-2">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                Advocate ID
              </span>
              <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono font-medium truncate max-w-[130px]">
                {verification?.bar_registration_no || '—'}
              </span>
            </div>
            <div className="font-semibold text-xs text-white leading-tight truncate">
              Adv. {user?.full_name || 'Lawyer'}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {verification?.court_of_practice || 'Panel Counsel'}
            </div>
          </div>

          <div className="flex items-center justify-between px-1 text-[11px] text-slate-400">
            <button
              type="button"
              onClick={() => {
                setActiveTab('verification');
                setMobileMenuOpen(false);
              }}
              className="hover:text-white flex items-center gap-1.5 transition-colors"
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
              className="hover:text-rose-400 flex items-center gap-1.5 transition-colors"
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
      {/* END: Sidebar */}

      {/* BEGIN: Main Dashboard Viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Secondary Header / Status Bar */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-7 py-2.5 flex items-center justify-between text-xs sticky top-0 z-10">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              aria-label="Open sidebar"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path>
              </svg>
            </button>
            <span className="font-bold text-slate-800 text-sm tracking-tight">NyayaSanhita Portal</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600 font-medium">
            {/* Mobile Notification Bell Icon */}
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className="relative p-1 text-slate-600 lg:hidden"
              title="Notifications"
            >
              <span className="material-symbols-outlined text-[20px]">notifications</span>
              {unreadCount > 0 && (
                <span id="mobile-unread-dot" className="absolute top-0.5 right-0.5 w-2 h-2 bg-rose-600 rounded-full" />
              )}
            </button>
            <svg className="w-4 h-4 text-blue-700 hidden sm:block" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"></path>
            </svg>
            <span className="text-[11px] tracking-wide text-slate-700 font-semibold uppercase hidden sm:inline">
              {isVerified ? 'Verified Lawyer' : verification?.status === 'Pending' ? 'Pending' : verification?.status === 'Rejected' ? 'Rejected' : 'Pending'}
            </span>
          </div>
        </header>

        {/* Main Header Bar with Identity */}
        {activeTab !== 'notifications' ? (
          <div className="bg-white border-b border-slate-200 px-4 sm:px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5 font-medium">
                <span className="uppercase tracking-wider font-semibold text-blue-700 text-[11px]">
                  Lawyer Workspace
                </span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                {activeTab === 'verification'
                  ? 'Professional Verification'
                  : activeTab === 'cases'
                  ? 'My Assigned Cases'
                  : 'Lawyer Dashboard'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeTab === 'verification'
                  ? 'View and manage your advocate credentials and practice status.'
                  : activeTab === 'cases'
                  ? 'View and manage all pro bono cases assigned to your roster.'
                  : 'Manage and review your assigned pro bono matters.'}
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              {/* Notification Bell Icon */}
              <button
                type="button"
                onClick={() => setActiveTab('notifications')}
                className="relative p-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition text-slate-600"
                title="Notifications"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
                </svg>
                {unreadCount > 0 && (
                  <span id="header-unread-badge" className="absolute -top-1 -right-1 bg-red-500 text-white font-bold text-[10px] w-4 h-4 rounded-full flex items-center justify-center border-2 border-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Identity Pill */}
              <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
                <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs tracking-wider">
                  {getInitials(user?.full_name)}
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-slate-900 leading-tight">
                    Adv. {user?.full_name || 'Lawyer'}
                  </div>
                  <div className="text-[11px] text-slate-500 leading-tight">
                    {verification?.court_of_practice || 'Panel Counsel'}
                  </div>
                </div>
                <span className={`ml-1 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border ${
                  isVerified
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    : verification?.status === 'Pending'
                    ? 'bg-amber-50 text-amber-700 border-amber-300'
                    : verification?.status === 'Rejected'
                    ? 'bg-rose-50 text-rose-700 border-rose-300'
                    : 'bg-slate-100 text-slate-600 border-slate-300'
                }`}>
                  {isVerified ? '[ Verified ]' : verification?.status === 'Pending' ? '[ Pending ]' : verification?.status === 'Rejected' ? '[ Rejected ]' : '[ Pending ]'}
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* Desktop top bar on Notifications tab matching reference desktop header */
          <div className="hidden lg:flex bg-white border-b border-slate-200 px-7 py-3 items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-xs uppercase tracking-wider text-slate-500">
                Lawyer Workspace
              </span>
              <span className="h-3.5 w-[1px] bg-slate-200"></span>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                <span className="font-semibold text-[11px] text-emerald-800 tracking-wide uppercase">
                  {isVerified ? 'Verified Lawyer' : 'Panel Counsel'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                className="relative p-2 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                title="Notifications"
                onClick={() => setActiveTab('notifications')}
              >
                <span className="material-symbols-outlined text-[20px]">notifications</span>
                {unreadCount > 0 && (
                  <span id="header-unread-badge" className="absolute top-0 right-0 w-4 h-4 bg-rose-600 rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow-2xs">
                    {unreadCount}
                  </span>
                )}
              </button>
              <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
                <div className="flex flex-col items-end text-right">
                  <span className="font-semibold text-[13px] text-slate-900 leading-tight">
                    Adv. {user?.full_name || 'Lawyer'}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 tracking-tight tabular-nums leading-tight">
                    {verification?.bar_registration_no ? `Bar ID: ${verification.bar_registration_no}` : verification?.court_of_practice || 'Panel Counsel'}
                  </span>
                </div>
                <div className="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center text-white shadow-xs shrink-0 font-bold text-xs">
                  {getInitials(user?.full_name)}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Content Area */}
        <main className="p-4 sm:p-7">
          {(activeTab === 'dashboard' || activeTab === 'cases') && (
            <LawyerCaseload
              cases={cases}
              loading={loading}
              error={error}
              user={user}
              verification={verification}
              unreadCount={unreadCount}
              onViewDetails={handleOpenDrawer}
              onRetry={loadData}
            />
          )}

          {activeTab === 'verification' && (
            <div className="w-full">
              <LawyerVerification
                user={user}
                initialVerification={verification}
                onStatusUpdated={loadData}
              />
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="w-full">
              <LawyerNotifications
                onViewCase={handleOpenDrawer}
                onUnreadCountChanged={(count) => setUnreadCount(count)}
              />
            </div>
          )}
        </main>
      </div>
      {/* END: Main Dashboard Viewport */}
      </div>
      {/* END: Dashboard Backdrop Wrapper */}

      {/* BEGIN: Case Detail Inspection Drawer Overlay */}
      {selectedCase && (
        <LawyerCaseDrawer
          caseItem={selectedCase}
          currentUser={user}
          verification={verification}
          onClose={() => setSelectedCase(null)}
          onCaseUpdated={loadData}
        />
      )}
      {/* END: Case Detail Inspection Drawer Overlay */}
    </div>
  );
}
