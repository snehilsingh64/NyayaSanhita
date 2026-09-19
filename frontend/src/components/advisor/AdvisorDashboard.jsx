import { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '../../services/api';
import AdvisorCaseDrawer from './AdvisorCaseDrawer';
import AdvisorVerification from './AdvisorVerification';
import AdvisorCasesScreen from './AdvisorCasesScreen';

export default function AdvisorDashboard({ user, logout }) {
  const [activeNav, setActiveNav] = useState('dashboard'); // 'dashboard' | 'cases' | 'verification' | 'notifications'
  const [cases, setCases] = useState([]);
  const [verification, setVerification] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedCase, setSelectedCase] = useState(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // States for Loading, Error, and Empty
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter and pagination state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [casesRes, verifRes, unreadRes] = await Promise.allSettled([
        api.assignedCases(),
        api.myVerificationStatus(),
        api.unreadNotifications(),
      ]);

      if (casesRes.status === 'fulfilled') {
        setCases(casesRes.value.cases || []);
      } else {
        if (casesRes.reason?.status === 404 || casesRes.reason?.message?.includes('not found')) {
          setCases([]);
        } else {
          setError(casesRes.reason?.message || "Couldn't load your assigned matters");
        }
      }

      if (verifRes.status === 'fulfilled') {
        setVerification(verifRes.value.verification || null);
      }

      if (unreadRes.status === 'fulfilled') {
        setUnreadCount(unreadRes.value.notifications?.length || 0);
      }
    } catch (err) {
      setError(err.message || "Couldn't load your assigned matters");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    const init = async () => {
      try {
        const [casesRes, verifRes, unreadRes] = await Promise.allSettled([
          api.assignedCases(),
          api.myVerificationStatus(),
          api.unreadNotifications(),
        ]);

        if (ignore) return;

        if (casesRes.status === 'fulfilled') {
          setCases(casesRes.value.cases || []);
        } else {
          if (casesRes.reason?.status === 404 || casesRes.reason?.message?.includes('not found')) {
            setCases([]);
          } else {
            setError(casesRes.reason?.message || "Couldn't load your assigned matters");
          }
        }

        if (verifRes.status === 'fulfilled') {
          setVerification(verifRes.value.verification || null);
        }

        if (unreadRes.status === 'fulfilled') {
          setUnreadCount(unreadRes.value.notifications?.length || 0);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Couldn't load your assigned matters");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    init();

    return () => {
      ignore = true;
    };
  }, []);

  const handleRetry = () => {
    fetchDashboardData();
  };

  const effectiveState = useMemo(() => {
    if (loading) return 'loading';
    if (error) return 'error';
    if (cases.length === 0) return 'empty';
    return 'loaded';
  }, [loading, error, cases.length]);

  // Verification calculations
  const isVerified = verification?.status === 'Verified' || user?.is_verified === 1;
  const verificationStatusText = verification?.status || (user?.is_verified ? 'Verified' : 'Pending');

  // Filtered matters logic
  const filteredCases = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return cases.filter((c) => {
      // Status filter
      if (statusFilter === 'active') {
        if (c.status !== 'Accepted' && c.status !== 'In Progress') return false;
      } else if (statusFilter === 'under-review') {
        if (c.status !== 'Under Review') return false;
      } else if (statusFilter === 'closed') {
        if (c.status !== 'Closed') return false;
      }

      // Priority filter
      if (priorityFilter !== 'all' && c.priority !== priorityFilter) {
        return false;
      }

      // Search query against case number, title, category, district, state
      if (query) {
        const text = [
          c.case_number,
          c.case_title,
          c.case_category,
          c.district,
          c.state,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!text.includes(query)) return false;
      }

      return true;
    });
  }, [cases, searchQuery, statusFilter, priorityFilter]);

  // Pagination calculation
  const totalCases = filteredCases.length;
  const totalPages = Math.max(1, Math.ceil(totalCases / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedCases = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * pageSize;
    return filteredCases.slice(startIndex, startIndex + pageSize);
  }, [filteredCases, safeCurrentPage, pageSize]);

  const startRecord = totalCases === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;
  const endRecord = Math.min(safeCurrentPage * pageSize, totalCases);

  // Date formatter
  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // Profile data display values
  const advisorName = user?.full_name || 'Legal Advisor';
  const specialization = verification?.specialization || 'Not Provided';
  const yearsOfExperience =
    verification?.years_of_experience != null
      ? `${verification.years_of_experience} Years`
      : 'Not Provided';
  const cityState =
    [verification?.city, verification?.state].filter(Boolean).join(', ') || 'Not Provided';

  // KPI Calculations
  const totalAssignedCount = cases.length;
  const activeAdvisoryCount = cases.filter(
    (c) => c.status === 'Accepted' || c.status === 'In Progress'
  ).length;
  const highPriorityCount = cases.filter((c) => c.priority === 'High').length;
  const underReviewCount = cases.filter((c) => c.status === 'Under Review').length;

  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface antialiased min-h-screen">
      {/* MOBILE TOP BAR */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-surface-container-lowest border-b border-outline-variant/30 z-50 flex items-center justify-between px-4">
        <button
          className="p-2 -ml-2 text-on-surface"
          onClick={() => setMobileSidebarOpen(true)}
          type="button"
          aria-label="Open navigation menu"
        >
          <span className="material-symbols-outlined text-[24px]">menu</span>
        </button>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-slate-900 flex items-center justify-center text-white shrink-0">
            <span className="material-symbols-outlined text-[16px]">balance</span>
          </div>
          <span className="font-bold text-[14px] tracking-tight text-on-surface">NyayaSanhita</span>
        </div>
        <button
          type="button"
          className="relative p-2 text-secondary"
          onClick={() => setActiveNav('notifications')}
          title="Notifications"
        >
          <span className="material-symbols-outlined text-[22px]">notifications</span>
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-error rounded-full flex items-center justify-center text-[9px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* MOBILE SIDEBAR BACKDROP */}
      {mobileSidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-on-surface/40 z-40"
          id="sidebar-overlay"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed left-0 top-0 h-full w-64 min-w-[256px] bg-surface-container-lowest border-r border-outline-variant/30 z-50 flex flex-col justify-between select-none transition-transform duration-200 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        id="sidebar"
      >
        <div className="flex flex-col">
          {/* Logo Header */}
          <div className="h-16 px-5 flex items-center gap-3 border-b border-outline-variant/20 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-slate-900 flex items-center justify-center text-white shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-[20px]">balance</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-[15px] tracking-tight text-on-surface leading-tight truncate">
                NyayaSanhita
              </span>
              <span className="font-semibold text-[10px] text-secondary tracking-wider uppercase leading-none mt-0.5 truncate">
                LEGAL AID &amp; PRO BONO
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col px-3 py-4 gap-1.5">
            <button
              type="button"
              id="nav-dashboard"
              aria-current={activeNav === 'dashboard' ? 'page' : undefined}
              onClick={() => {
                setActiveNav('dashboard');
                setMobileSidebarOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-left font-semibold text-[13px] shadow-sm whitespace-nowrap transition-colors ${
                activeNav === 'dashboard'
                  ? 'bg-slate-900 text-white'
                  : 'text-secondary hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] shrink-0 ${
                  activeNav === 'dashboard' ? 'text-emerald-400' : 'text-secondary'
                }`}
              >
                grid_view
              </span>
              <span className="whitespace-nowrap">Dashboard</span>
            </button>

            <button
              type="button"
              id="nav-my-cases"
              aria-current={activeNav === 'cases' ? 'page' : undefined}
              onClick={() => {
                setActiveNav('cases');
                setMobileSidebarOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-left font-semibold text-[13px] shadow-sm whitespace-nowrap transition-colors ${
                activeNav === 'cases'
                  ? 'bg-slate-900 text-white'
                  : 'text-secondary hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] shrink-0 ${
                  activeNav === 'cases' ? 'text-emerald-400' : 'text-secondary'
                }`}
              >
                folder_shared
              </span>
              <span className="whitespace-nowrap">My Cases</span>
            </button>

            <button
              type="button"
              id="nav-verification"
              aria-current={activeNav === 'verification' ? 'page' : undefined}
              onClick={() => {
                setActiveNav('verification');
                setMobileSidebarOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-left font-semibold text-[13px] shadow-sm whitespace-nowrap transition-colors ${
                activeNav === 'verification'
                  ? 'bg-slate-900 text-white'
                  : 'text-secondary hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] shrink-0 ${
                  activeNav === 'verification' ? 'text-emerald-400' : 'text-secondary'
                }`}
              >
                verified_user
              </span>
              <span className="whitespace-nowrap">Verification</span>
            </button>

            <button
              type="button"
              id="nav-notifications"
              onClick={() => {
                setActiveNav('notifications');
                setMobileSidebarOpen(false);
              }}
              className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left text-secondary hover:bg-surface-container hover:text-on-surface transition-colors font-medium text-[13px] whitespace-nowrap ${
                activeNav === 'notifications' ? 'bg-surface-container text-on-surface' : ''
              }`}
            >
              <span className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[20px] shrink-0 text-secondary">
                  notifications
                </span>
                <span className="whitespace-nowrap">Notifications</span>
              </span>
              {unreadCount > 0 && (
                <span className="w-4.5 h-4.5 px-1 min-w-[18px] rounded-full bg-error text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* Profile and Logout Section */}
        <div className="p-3 border-t border-outline-variant/20 flex flex-col gap-2 shrink-0">
          <div className="flex items-center gap-3 p-2.5 rounded-lg bg-surface-container-low border border-outline-variant/20">
            <div className="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center text-white shrink-0">
              <span className="material-symbols-outlined text-[18px]">person</span>
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="font-semibold text-[13px] text-on-surface leading-tight truncate">
                {advisorName}
              </span>
              <span className="text-[11px] text-secondary leading-tight truncate">
                Legal Advisor
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-error hover:bg-error-container/30 transition-colors font-medium text-[12px] whitespace-nowrap w-full text-left"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN WRAPPER */}
      <div className="pt-14 lg:pt-0 lg:pl-64 min-h-screen flex flex-col">
        {/* DESKTOP TOP APP BAR */}
        <header className="hidden lg:flex fixed top-0 left-64 right-0 h-16 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/30 z-40 items-center justify-between px-8">
          <div className="flex items-center gap-3">
            <span className="text-xs text-secondary">NyayaSanhita Portal</span>
          </div>
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border ${
              isVerified
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : verification?.status === 'Rejected'
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : verification?.status === 'Pending'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-surface-container border-outline-variant/30 text-secondary'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isVerified
                  ? 'bg-emerald-600'
                  : verification?.status === 'Rejected'
                  ? 'bg-rose-600'
                  : verification?.status === 'Pending'
                  ? 'bg-amber-600'
                  : 'bg-secondary'
              }`}
            />
            <span className="font-semibold text-[11px] tracking-wide uppercase">
              {isVerified
                ? 'Verified Advisor'
                : verification?.status === 'Rejected'
                ? 'Verification Rejected'
                : verification?.status === 'Pending'
                ? 'Verification Pending'
                : 'Not Submitted'}
            </span>
          </div>
        </header>

        {/* CONTENT */}
        <main className="w-full pt-6 lg:pt-20 px-4 sm:px-6 lg:px-8 pb-12 bg-surface flex-1">
          <div className="max-w-7xl mx-auto flex flex-col gap-6">
            {/* TAB: VERIFICATION */}
            {activeNav === 'verification' && (
              <AdvisorVerification
                user={user}
                unreadCount={unreadCount}
                onNotificationClick={() => setActiveNav('notifications')}
                onVerificationUpdated={(updatedVerif) => {
                  setVerification(updatedVerif);
                  fetchDashboardData();
                }}
              />
            )}

            {/* TAB: NOTIFICATIONS */}
            {activeNav === 'notifications' && (
              <div className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-blue-600">notifications</span>
                  <span className="text-sm text-on-surface font-medium">
                    Advisor Notification center integration point. Unread:{' '}
                    <strong>{unreadCount}</strong>.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNav('dashboard')}
                  className="text-xs text-blue-600 font-semibold hover:underline"
                >
                  Return to Dashboard
                </button>
              </div>
            )}

            {/* TAB: CASES (Screen 4) */}
            {activeNav === 'cases' && (
              <AdvisorCasesScreen
                user={user}
                unreadCount={unreadCount}
                onNavigate={setActiveNav}
              />
            )}

            {/* TAB: DASHBOARD */}
            {activeNav !== 'verification' && activeNav !== 'notifications' && activeNav !== 'cases' && (
              <>
                {/* TITLE BAR */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-outline-variant/20">
                  <div className="flex flex-col">
                    <span className="font-semibold text-xs uppercase tracking-wider text-blue-700">
                      Legal Advisor Workspace
                    </span>
                    <h1 className="text-2xl font-bold text-on-surface tracking-tight leading-tight mt-1">
                      Legal Advisor Dashboard
                    </h1>
                    <p className="text-sm text-secondary mt-1 max-w-xl">
                      Review your assigned matters and provide case-specific legal guidance.
                    </p>
                  </div>
                  <div className="flex items-center gap-5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveNav('notifications')}
                      className="relative p-2 text-secondary hover:text-on-surface transition-colors flex items-center justify-center rounded-full hover:bg-surface-container"
                      title="Notifications"
                    >
                      <span className="material-symbols-outlined text-[22px]">notifications</span>
                      {unreadCount > 0 && (
                        <span className="absolute top-1 right-1 w-4 h-4 bg-error rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow-xs">
                          {unreadCount}
                        </span>
                      )}
                    </button>
                    <div className="flex items-center gap-3 pl-4 border-l border-outline-variant/30">
                      <div className="flex flex-col items-end text-right">
                        <span className="font-semibold text-[13px] text-on-surface leading-tight">
                          {advisorName}
                        </span>
                        <span className="text-[11px] font-medium text-secondary tracking-tight leading-tight">
                          Legal Advisor
                        </span>
                      </div>
                      <div className="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center text-white shadow-sm shrink-0">
                        <span className="material-symbols-outlined text-[18px]">person</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ============================= LOADING STATE ============================= */}
            {effectiveState === 'loading' && (
              <div className="flex flex-col gap-6" id="view-loading">
                {/* Profile Skeleton */}
                <div className="w-full bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-6 flex flex-col gap-5">
                  <div className="h-4 w-56 rounded bg-[#dde9ff] animate-pulse" />
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                    <div className="h-12 rounded-lg bg-[#dde9ff] animate-pulse" />
                    <div className="h-12 rounded-lg bg-[#dde9ff] animate-pulse" />
                    <div className="h-12 rounded-lg bg-[#dde9ff] animate-pulse" />
                    <div className="h-12 rounded-lg bg-[#dde9ff] animate-pulse" />
                    <div className="h-12 rounded-lg bg-[#dde9ff] animate-pulse" />
                  </div>
                </div>
                {/* 4 KPI Cards Skeleton */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="h-28 rounded-xl bg-[#dde9ff] animate-pulse" />
                  <div className="h-28 rounded-xl bg-[#dde9ff] animate-pulse" />
                  <div className="h-28 rounded-xl bg-[#dde9ff] animate-pulse" />
                  <div className="h-28 rounded-xl bg-[#dde9ff] animate-pulse" />
                </div>
                {/* Assigned Matters Skeleton */}
                <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-6 flex flex-col gap-3">
                  <div className="h-5 w-40 rounded bg-[#dde9ff] animate-pulse mb-2" />
                  <div className="h-14 rounded-lg bg-[#dde9ff] animate-pulse" />
                  <div className="h-14 rounded-lg bg-[#dde9ff] animate-pulse" />
                  <div className="h-14 rounded-lg bg-[#dde9ff] animate-pulse" />
                  <div className="h-14 rounded-lg bg-[#dde9ff] animate-pulse" />
                </div>
              </div>
            )}

            {/* ============================= EMPTY STATE ============================= */}
            {effectiveState === 'empty' && (
              <div className="flex flex-col gap-6" id="view-empty">
                <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm flex flex-col items-center justify-center gap-3 py-20 px-6 text-center">
                  <span className="w-14 h-14 rounded-full bg-surface-container-low border border-outline-variant/20 flex items-center justify-center text-secondary">
                    <span className="material-symbols-outlined text-[28px]">folder_off</span>
                  </span>
                  <h3 className="text-base font-bold text-on-surface">No Assigned Matters</h3>
                  <p className="text-sm text-secondary max-w-sm">
                    Cases assigned to you for legal guidance will appear here.
                  </p>
                </div>
              </div>
            )}

            {/* ============================= ERROR STATE ============================= */}
            {effectiveState === 'error' && (
              <div className="flex flex-col gap-6" id="view-error">
                <div className="bg-surface-container-lowest rounded-xl border border-rose-200 shadow-sm flex flex-col items-center justify-center gap-3 py-20 px-6 text-center">
                  <span className="w-14 h-14 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-700">
                    <span className="material-symbols-outlined text-[28px]">error_outline</span>
                  </span>
                  <h3 className="text-base font-bold text-on-surface">
                    Couldn&apos;t load your assigned matters
                  </h3>
                  <p className="text-sm text-secondary max-w-sm">
                    Something went wrong while fetching your cases. Please try again.
                  </p>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="mt-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm transition-all flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">refresh</span> Retry
                  </button>
                </div>
              </div>
            )}

            {/* ============================= LOADED STATE ============================= */}
            {effectiveState === 'loaded' && (
              <div className="flex flex-col gap-6" id="view-loaded">
                {/* IDENTITY STRIP */}
                <div className="w-full bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm overflow-hidden p-6 flex flex-col gap-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[20px] text-secondary">
                      shield_person
                    </span>
                    <h2 className="text-sm font-bold text-on-surface uppercase tracking-wider">
                      Legal Advisor Profile &amp; Practice Details
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-semibold text-xs uppercase tracking-wide self-start sm:self-auto ${
                      isVerified
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isVerified ? 'bg-emerald-600' : 'bg-amber-600'
                      }`}
                    />{' '}
                    {isVerified ? 'Verified' : verificationStatusText}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                      Advisor Name
                    </span>
                    <span className="text-sm font-bold text-on-surface mt-1">{advisorName}</span>
                    <span className="text-[11px] text-secondary">(Legal Advisor)</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                      Specialization
                    </span>
                    <span className="text-sm font-bold text-on-surface mt-1">{specialization}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                      Years of Experience
                    </span>
                    <span className="text-sm font-bold text-on-surface mt-1">
                      {yearsOfExperience}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                      City &amp; State
                    </span>
                    <span className="text-sm font-bold text-on-surface mt-1">{cityState}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                      Verification Status
                    </span>
                    <span
                      className={`text-sm font-bold mt-1 ${
                        isVerified
                          ? 'text-emerald-700'
                          : verificationStatusText === 'Rejected'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {verificationStatusText}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-surface-container border border-outline-variant/25 text-secondary">
                  <span className="material-symbols-outlined text-[18px] shrink-0 text-secondary">
                    lock
                  </span>
                  <p className="text-xs leading-relaxed">
                    <strong className="text-on-surface font-semibold">
                      Confidential Advisor Workspace:
                    </strong>{' '}
                    Access restricted to assigned case records.
                  </p>
                </div>
              </div>

              {/* KPI ROW */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Total Assigned */}
                <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                      Total Assigned Cases
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-surface-container-low border border-outline-variant/20 flex items-center justify-center text-secondary">
                      <span className="material-symbols-outlined text-[18px]">folder_shared</span>
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-on-surface tabular-nums">
                      {totalAssignedCount}
                    </span>
                    <span className="text-xs text-secondary">matters</span>
                  </div>
                  <p className="text-[11px] text-secondary leading-snug">
                    All cases currently assigned to you
                  </p>
                </div>

                {/* Active Advisory */}
                <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                      Active Advisory Cases
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700">
                      <span className="material-symbols-outlined text-[18px]">gavel</span>
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-on-surface tabular-nums">
                      {activeAdvisoryCount}
                    </span>
                    <span className="text-xs text-secondary">ongoing</span>
                  </div>
                  <p className="text-[11px] text-secondary leading-snug">
                    Accepted or In Progress advisory matters
                  </p>
                </div>

                {/* High Priority */}
                <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                      High Priority Cases
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-700">
                      <span className="material-symbols-outlined text-[18px]">priority_high</span>
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-on-surface tabular-nums">
                      {highPriorityCount}
                    </span>
                    <span className="text-xs text-secondary">urgent files</span>
                  </div>
                  <p className="text-[11px] text-secondary leading-snug">
                    Requires prompt guidance or review
                  </p>
                </div>

                {/* Under Review */}
                <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                      Under Review Cases
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
                      <span className="material-symbols-outlined text-[18px]">
                        hourglass_empty
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-on-surface tabular-nums">
                      {underReviewCount}
                    </span>
                    <span className="text-xs text-secondary">pending</span>
                  </div>
                  <p className="text-[11px] text-secondary leading-snug">
                    Awaiting administrator review
                  </p>
                </div>
              </div>

              {/* ASSIGNED MATTERS */}
              <div
                className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm"
                id="assigned-matters-section"
              >
                <div className="p-6 pb-4 flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-base font-bold text-on-surface">Assigned Matters</h3>
                      <span
                        className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-semibold"
                        id="count-badge"
                      >
                        {totalCases} assigned case{totalCases === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-secondary -mt-2">
                    Cases assigned to you for legal guidance.
                  </p>

                  {/* Search and Filters */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <span className="material-symbols-outlined text-[18px] text-secondary absolute left-3 top-1/2 -translate-y-1/2">
                        search
                      </span>
                      <input
                        type="text"
                        id="search-input"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setCurrentPage(1);
                        }}
                        placeholder="Search by case number, title, category or district..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                      />
                    </div>
                    <select
                      id="status-filter"
                      value={statusFilter}
                      onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    >
                      <option value="all">Status: All</option>
                      <option value="active">Active</option>
                      <option value="under-review">Under Review</option>
                      <option value="closed">Closed</option>
                    </select>
                    <select
                      id="priority-filter"
                      value={priorityFilter}
                      onChange={(e) => {
                        setPriorityFilter(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    >
                      <option value="all">Priority: All Priorities</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>

                {/* DESKTOP TABLE */}
                <div className="overflow-x-auto hidden md:block">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-t border-b border-outline-variant/20 bg-surface-container-low/50">
                        <th className="text-left font-bold text-[11px] uppercase tracking-wider text-secondary px-6 py-3">
                          Case Number
                        </th>
                        <th className="text-left font-bold text-[11px] uppercase tracking-wider text-secondary px-3 py-3">
                          Case Title / Category
                        </th>
                        <th className="text-left font-bold text-[11px] uppercase tracking-wider text-secondary px-3 py-3">
                          Location
                        </th>
                        <th className="text-left font-bold text-[11px] uppercase tracking-wider text-secondary px-3 py-3">
                          Priority
                        </th>
                        <th className="text-left font-bold text-[11px] uppercase tracking-wider text-secondary px-3 py-3">
                          Status
                        </th>
                        <th className="text-left font-bold text-[11px] uppercase tracking-wider text-secondary px-3 py-3">
                          Submitted
                        </th>
                        <th className="text-right font-bold text-[11px] uppercase tracking-wider text-secondary px-6 py-3">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody id="case-table-body">
                      {paginatedCases.map((c) => {
                        const isConfidential = Boolean(c.is_confidential);
                        const isClosed = c.status === 'Closed';
                        const locationStr =
                          [c.district, c.state].filter(Boolean).join(', ') || '—';

                        return (
                          <tr
                            key={c.case_id}
                            className="case-row border-b border-outline-variant/15 hover:bg-surface-container-low/40 last:border-b-0"
                          >
                            <td className="px-6 py-4 font-semibold text-on-surface whitespace-nowrap">
                              {c.case_number}
                            </td>
                            <td className="px-3 py-4">
                              <div className="font-semibold text-on-surface leading-snug">
                                {c.case_title}
                              </div>
                              {isConfidential && (
                                <div className="flex items-center gap-1 mt-1 text-[11px] text-secondary">
                                  <span className="material-symbols-outlined text-[13px]">
                                    lock
                                  </span>{' '}
                                  Confidential Case
                                </div>
                              )}
                              {c.case_category && (
                                <span className="inline-block mt-1.5 px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant/20 text-[11px] text-secondary">
                                  {c.case_category}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-4 text-secondary whitespace-nowrap">
                              {locationStr}
                            </td>
                            <td className="px-3 py-4">
                              <span
                                className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${
                                  c.priority === 'High'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : c.priority === 'Medium'
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-surface-container text-secondary border-outline-variant/30'
                                }`}
                              >
                                {c.priority ? `${c.priority} Priority` : 'Priority'}
                              </span>
                            </td>
                            <td className="px-3 py-4">
                              <span
                                className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${
                                  isClosed
                                    ? 'bg-surface-container text-secondary border-outline-variant/30'
                                    : c.status === 'In Progress'
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : c.status === 'Accepted'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                              >
                                {isClosed ? '✓ Closed' : c.status}
                              </span>
                            </td>
                            <td className="px-3 py-4 text-secondary whitespace-nowrap">
                              {formatDisplayDate(c.submission_date)}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedCase(c)}
                                className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm transition-all whitespace-nowrap"
                              >
                                {isClosed ? 'View Case' : 'View Case & Consult'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* MOBILE / TABLET CARD LIST */}
                <div
                  className="md:hidden flex flex-col divide-y divide-outline-variant/15 border-t border-outline-variant/20"
                  id="case-card-list"
                >
                  {paginatedCases.map((c) => {
                    const isConfidential = Boolean(c.is_confidential);
                    const isClosed = c.status === 'Closed';
                    const locationStr =
                      [c.district, c.state].filter(Boolean).join(', ') || '—';

                    return (
                      <div key={c.case_id} className="case-card p-4 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-secondary">
                            {c.case_number}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${
                              isClosed
                                ? 'bg-surface-container text-secondary border-outline-variant/30'
                                : c.status === 'In Progress'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : c.status === 'Accepted'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {isClosed ? '✓ Closed' : c.status}
                          </span>
                        </div>
                        <div className="font-semibold text-on-surface text-sm leading-snug">
                          {c.case_title}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-secondary">
                          {isConfidential && (
                            <span className="material-symbols-outlined text-[13px]">
                              lock
                            </span>
                          )}
                          <span>
                            {isConfidential ? 'Confidential · ' : ''}
                            {c.case_category || 'General Matter'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-secondary">
                          <span>{locationStr}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full border font-semibold ${
                              c.priority === 'High'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : c.priority === 'Medium'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-surface-container text-secondary border-outline-variant/30'
                            }`}
                          >
                            {c.priority ? `${c.priority} Priority` : 'Priority'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedCase(c)}
                          className="mt-1 w-full px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors shadow-sm"
                        >
                          {isClosed ? 'View Case' : 'View Case & Consult'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* PAGINATION ROW */}
                {totalCases > 0 ? (
                  <div
                    className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-outline-variant/20 text-xs text-secondary"
                    id="pagination-row"
                  >
                    <span id="showing-text">
                      Showing {startRecord} to {endRecord} of {totalCases} assigned matters
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={safeCurrentPage === 1}
                        className="px-3 py-1.5 rounded-lg border border-outline-variant/40 text-secondary text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-container transition-colors"
                      >
                        Previous
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-7 h-7 rounded-lg text-xs font-semibold transition-colors ${
                            safeCurrentPage === pageNum
                              ? 'bg-slate-900 text-white'
                              : 'border border-outline-variant/40 text-secondary hover:bg-surface-container'
                          }`}
                        >
                          {pageNum}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={safeCurrentPage >= totalPages}
                        className="px-3 py-1.5 rounded-lg border border-outline-variant/40 text-secondary text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-container transition-colors"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                ) : (
                  /* No-results state */
                  <div
                    className="flex flex-col items-center justify-center gap-2 py-16 px-6 text-center"
                    id="no-results-state"
                  >
                    <span className="material-symbols-outlined text-[36px] text-secondary">
                      search_off
                    </span>
                    <h4 className="text-sm font-bold text-on-surface">No matching matters</h4>
                    <p className="text-xs text-secondary max-w-xs">
                      Try a different search term or reset the filters.
                    </p>
                  </div>
                )}
              </div>

              {/* FOOTER NOTE */}
              <footer className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-secondary text-xs">
                  <span className="material-symbols-outlined text-[18px] text-secondary shrink-0">
                    forum
                  </span>
                  <span>
                    Case communication is available inside each case record via{' '}
                    <strong className="text-on-surface font-semibold">
                      &quot;View Case &amp; Consult&quot;
                    </strong>
                    , scoped to that case&apos;s Client and assigned Lawyer.
                  </span>
                </div>
              </footer>
            </div>
          )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* READ-ONLY CASE INSPECTION DRAWER (Screen 2 integration point) */}
      {selectedCase && (
        <AdvisorCaseDrawer
          caseItem={selectedCase}
          currentUser={user}
          onClose={() => setSelectedCase(null)}
        />
      )}
    </div>
  );
}
