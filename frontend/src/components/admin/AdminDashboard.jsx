import { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import AdminOverview from './AdminOverview';
import AdminCasesRoster from './AdminCasesRoster';
import AdminCaseDrawer from './AdminCaseDrawer';
import AdminVerificationsHub from './AdminVerificationsHub';
import AdminVerificationModal from './AdminVerificationModal';
import AdminNotificationCenter from './AdminNotificationCenter';

export default function AdminDashboard({ user, logout }) {
  const [activeTab, setActiveTab] = useState('cases'); // 'overview' | 'cases' | 'verifications' | 'notifications'
  const [cases, setCases] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [professionals, setProfessionals] = useState({ lawyers: [], advisors: [] });
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Overlay states
  const [selectedCaseForDrawer, setSelectedCaseForDrawer] = useState(null);
  const [selectedDossierForModal, setSelectedDossierForModal] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAllData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [casesRes, verifRes, profsRes, notifsRes, unreadRes] = await Promise.allSettled([
        api.allCases(),
        api.pendingVerifications(),
        api.availableProfessionals(),
        api.notifications(),
        api.unreadNotifications(),
      ]);

      if (casesRes.status === 'fulfilled') {
        setCases(casesRes.value.cases || []);
      } else {
        setError(casesRes.reason?.message || 'Failed to load cases.');
      }

      if (verifRes.status === 'fulfilled') {
        setVerifications(verifRes.value.verifications || []);
      }

      if (profsRes.status === 'fulfilled') {
        setProfessionals({
          lawyers: profsRes.value.lawyers || [],
          advisors: profsRes.value.advisors || [],
        });
      }

      if (notifsRes.status === 'fulfilled') {
        setNotifications(notifsRes.value.notifications || []);
      }

      if (unreadRes.status === 'fulfilled') {
        setUnreadCount(unreadRes.value.notifications?.length || 0);
      }
    } catch (err) {
      setError(err.message || 'An unexpected error occurred loading data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Helper when a notification points to a case
  const handleInspectCaseById = async (caseId) => {
    try {
      setError('');
      const data = await api.getCase(caseId);
      if (data.case) {
        setSelectedCaseForDrawer(data.case);
      }
    } catch (err) {
      setError(err.message || 'Failed to find case details.');
    }
  };

  const handleOpenCaseDrawer = async (c) => {
    setSelectedCaseForDrawer(c);
    if (c?.case_id) {
      try {
        const data = await api.getCase(c.case_id);
        if (data?.case) {
          setSelectedCaseForDrawer(data.case);
        }
      } catch {
        // Retain initial case object if network error occurs
      }
    }
  };

  const getInitials = (name) => {
    if (!name) return 'AD';
    const parts = name.split(' ');
    return parts.length > 1
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="h-screen w-screen flex bg-slate-50 text-slate-800 antialiased font-sans overflow-hidden">
      {/* ============================================================ */}
      {/* Persistent Left Sidebar matching Stitch NyayaSanhita Navy */}
      {/* ============================================================ */}
      <aside
        className="w-72 bg-[#002855] text-white flex-shrink-0 flex flex-col justify-between border-r border-[#001c3d] select-none z-20"
        data-purpose="admin-sidebar"
      >
        {/* Top Branding & Navigation */}
        <div>
          {/* Brand Logo Section */}
          <div className="px-6 py-6 border-b border-white/10 flex flex-col gap-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded bg-white/10 border border-white/20 flex items-center justify-center font-bold text-white tracking-wider">
                {/* Nyaya Scale Icon representation */}
                <svg className="w-4 h-4 fill-none stroke-currentColor stroke-2" viewBox="0 0 24 24">
                  <path
                    d="M12 3v18m-7-7 7-7 7 7M5 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm14 0a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="text-xl font-bold tracking-tight text-white">NyayaSanhita</span>
            </div>
            <div className="flex items-center justify-between mt-2">
              <p className="text-xs text-blue-200/70 font-medium uppercase tracking-wider">
                Legal Aid &amp; Pro Bono
              </p>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Admin Console
              </span>
            </div>
          </div>

          {/* Navigation Menu Items */}
          <nav aria-label="Sidebar Navigation" className="px-3 py-5 space-y-1">
            {/* Overview & Metrics */}
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`w-full text-left flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'overview'
                  ? 'bg-blue-600/30 text-white border border-blue-400/20 font-semibold'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-blue-300" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path
                    d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Overview &amp; Metrics</span>
              </div>
            </button>

            {/* Cases Roster */}
            <button
              type="button"
              onClick={() => setActiveTab('cases')}
              className={`w-full text-left flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'cases'
                  ? 'bg-blue-600/30 text-white border border-blue-400/20 font-semibold'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-blue-300" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path
                    d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Cases Roster</span>
              </div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-500/30 text-blue-200">
                {cases.length}
              </span>
            </button>

            {/* Verifications */}
            <button
              type="button"
              onClick={() => setActiveTab('verifications')}
              className={`w-full text-left flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'verifications'
                  ? 'bg-blue-600/30 text-white border border-blue-400/20 font-semibold'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-blue-300" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path
                    d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Verifications</span>
              </div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {verifications.length} Pending
              </span>
            </button>

            {/* Notification Feed */}
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className={`w-full text-left flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'notifications'
                  ? 'bg-blue-600/30 text-white border border-blue-400/20 font-semibold'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-blue-300" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path
                    d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Notification Feed</span>
              </div>
              {unreadCount > 0 && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  {unreadCount} New
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* Bottom Sidebar: Admin Profile & Session */}
        <div className="p-4 border-t border-white/10 bg-[#001f42]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-blue-700/80 text-white font-semibold flex items-center justify-center border border-blue-400/30 text-sm">
                {getInitials(user?.full_name)}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-white leading-tight truncate">
                  {user?.full_name || 'Admin User'}
                </p>
                <p className="text-xs text-blue-200/70 truncate">Sys Administrator</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="p-1.5 rounded text-blue-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Log out"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path
                  d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      {/* ============================================================ */}
      {/* Main Content Area */}
      {/* ============================================================ */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-slate-50">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 flex-shrink-0 z-10">
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">
              Admin Operations Console
            </h1>
            <p className="text-xs text-slate-500">
              Manage legal-aid cases, case assignments, and professional verifications across India
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Live Status indicator */}
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-600 border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>System Active • Portal v2.4</span>
            </div>

            {/* Notification Bell with Dot */}
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className="relative p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              title="View notifications"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path
                  d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Main Workspace */}
        <main className="flex-1 overflow-y-auto px-8 py-6">
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-medium flex items-center justify-between">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError('')}
                className="text-rose-600 hover:text-rose-900 font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400 text-xs">
              <svg className="w-8 h-8 animate-spin text-[#002855] mb-2" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Loading Admin Console Data…
            </div>
          ) : (
            <>
              {/* Screen 4: Operational Overview & Metrics */}
              {activeTab === 'overview' && (
                <AdminOverview
                  cases={cases}
                  verifications={verifications}
                  professionals={professionals}
                  onNavigateToCases={() => setActiveTab('cases')}
                  onNavigateToVerifications={() => setActiveTab('verifications')}
                />
              )}

              {/* Screen 1: Cases Roster Table */}
              {activeTab === 'cases' && (
                <AdminCasesRoster
                  cases={cases}
                  verifications={verifications}
                  onRefresh={loadAllData}
                  onInspectCase={handleOpenCaseDrawer}
                />
              )}

              {/* Screen 6: Professional Verification Hub */}
              {activeTab === 'verifications' && (
                <AdminVerificationsHub
                  verifications={verifications}
                  professionals={professionals}
                  onRefresh={loadAllData}
                  onInspectDossier={(d) => setSelectedDossierForModal(d)}
                />
              )}

              {/* Screen 2: System Notification Center */}
              {activeTab === 'notifications' && (
                <AdminNotificationCenter
                  notifications={notifications}
                  onRefresh={loadAllData}
                  onInspectCaseById={handleInspectCaseById}
                  onNavigateToVerifications={() => setActiveTab('verifications')}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* ============================================================ */}
      {/* Screen 3: Slide-over Case Inspection & Assignment Drawer */}
      {/* ============================================================ */}
      {selectedCaseForDrawer && (
        <AdminCaseDrawer
          caseItem={selectedCaseForDrawer}
          onClose={() => setSelectedCaseForDrawer(null)}
          onCaseUpdated={() => {
            loadAllData();
            if (selectedCaseForDrawer?.case_id) {
              api.getCase(selectedCaseForDrawer.case_id)
                .then((res) => {
                  if (res?.case) setSelectedCaseForDrawer(res.case);
                })
                .catch(() => {});
            }
          }}
        />
      )}

      {/* ============================================================ */}
      {/* Screen 5: Professional Verification Dossier Modal */}
      {/* ============================================================ */}
      {selectedDossierForModal && (
        <AdminVerificationModal
          dossier={selectedDossierForModal}
          onClose={() => setSelectedDossierForModal(null)}
          onVerificationProcessed={() => {
            loadAllData();
          }}
        />
      )}
    </div>
  );
}
