import { useEffect, useState } from 'react';
import { api } from '../services/api';
import CaseDetail from './CaseDetail';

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
  const [view, setView] = useState('dashboard'); // 'dashboard' | 'create' | 'detail' | 'notifications'
  const [cases, setCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [form, setForm] = useState(blankCase);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filterAll, setFilterAll] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [notifActionLoading, setNotifActionLoading] = useState(false);

  const getStatusBadgeStyle = (statusName) => {
    if (!statusName) return 'bg-surface-container text-secondary font-medium';
    switch (statusName) {
      case 'In Progress':
      case 'Accepted':
      case 'Lawyer Selected':
        return 'bg-primary-fixed text-on-primary-fixed font-semibold';
      case 'Under Review':
      case 'Submitted':
        return 'bg-[#fef7e0] text-[#b06000] font-semibold';
      case 'Closed':
        return 'bg-surface-container text-secondary font-medium';
      case 'Rejected':
        return 'bg-error-container text-on-error-container font-semibold';
      default:
        return 'bg-surface-container-high text-secondary';
    }
  };

  const normalizeWhatsAppPhone = (phone) => {
    if (!phone) return '';
    const clean = phone.replace(/[^0-9]/g, '');
    if (clean.length === 10) {
      return `91${clean}`;
    }
    return clean;
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await api.readNotification(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n.notification_id === notificationId ? { ...n, is_read: 1 } : n))
      );
    } catch (err) {
      setError(err.message || 'Failed to mark notification as read.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setNotifActionLoading(true);
      await api.readAllNotifications();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    } catch (err) {
      setError(err.message || 'Failed to mark all notifications as read.');
    } finally {
      setNotifActionLoading(false);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [casesRes, notifRes] = await Promise.allSettled([
        api.myCases(),
        api.notifications(),
      ]);

      if (casesRes.status === 'fulfilled') {
        setCases(casesRes.value.cases || []);
      } else {
        setError(casesRes.reason?.message || 'Failed to load cases');
      }

      if (notifRes.status === 'fulfilled') {
        setNotifications(notifRes.value.notifications || []);
      }
    } catch (err) {
      setError(err.message || 'An error occurred while loading dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCase = async (caseId) => {
    try {
      setError('');
      const res = await api.getCase(caseId);
      setSelectedCase(res.case);
      setView('detail');
    } catch (err) {
      setError(err.message || 'Failed to load case details.');
    }
  };

  const handleCreateCase = async (e) => {
    e.preventDefault();
    try {
      setError('');
      await api.createCase(form);
      setForm(blankCase);
      setView('dashboard');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to create case.');
    }
  };

  const setCaseField = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  // Case counts for Overview widget
  const totalCases = cases.length;
  const activeCasesList = cases.filter((c) =>
    ['In Progress', 'Lawyer Selected', 'Accepted'].includes(c.status)
  );
  const underReviewCases = cases.filter((c) =>
    ['Under Review', 'Submitted'].includes(c.status)
  );
  const closedCases = cases.filter((c) =>
    ['Closed', 'Rejected'].includes(c.status)
  );

  const displayedCases = filterAll ? cases : (activeCasesList.length > 0 ? activeCasesList : cases);

  // Extract unique assigned professionals from the client's cases
  const assignedProfessionals = [];
  const seenProf = new Set();

  cases.forEach((c) => {
    if (c.lawyer_name && !seenProf.has(`lawyer-${c.lawyer_name}`)) {
      seenProf.add(`lawyer-${c.lawyer_name}`);
      assignedProfessionals.push({
        id: `lawyer-${c.case_id}`,
        name: c.lawyer_name,
        role: 'Assigned Lawyer',
        phone: c.lawyer_phone,
        caseNumber: c.case_number,
      });
    }
    if (c.advisor_name && !seenProf.has(`advisor-${c.advisor_name}`)) {
      seenProf.add(`advisor-${c.advisor_name}`);
      assignedProfessionals.push({
        id: `advisor-${c.case_id}`,
        name: c.advisor_name,
        role: 'Legal Advisor',
        phone: c.advisor_phone,
        caseNumber: c.case_number,
      });
    }
  });

  const formatActivityTime = (dateStr) => {
    if (!dateStr) return 'Recently';
    const date = new Date(dateStr);
    const now = new Date();
    const diffHours = Math.floor((now - date) / (1000 * 60 * 60));
    if (diffHours < 24 && now.getDate() === date.getDate()) {
      return `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    if (diffHours < 48) {
      return `Yesterday, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' }) + `, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const handleWhatsAppContact = (phone, name, role) => {
    const cleanPhone = normalizeWhatsAppPhone(phone);
    if (cleanPhone) {
      const msg = encodeURIComponent(`Hello ${name}, I am contacting you regarding my case on NyayaSanhita.`);
      window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
    } else {
      window.alert(`Direct contact details for ${name} (${role}): Please check back once assignment verification details are updated.`);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="bg-background text-on-background min-h-screen flex flex-col font-body-md text-left">
      {/* Top Navigation Bar */}
      <header className="bg-primary text-on-primary font-body-md w-full top-0 sticky z-50 border-b border-on-primary/10 shadow-md">
        <div className="flex justify-between items-center w-full px-margin-mobile md:px-margin-desktop py-4 max-w-7xl mx-auto">
          <div className="flex items-center gap-4 cursor-pointer" onClick={() => { setView('dashboard'); setSelectedCase(null); }}>
            <span className="text-headline-md font-headline-md font-bold text-on-primary tracking-tight">
              NyayaSanhita
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6">
            <button
              onClick={() => { setView('dashboard'); setSelectedCase(null); }}
              className={`bg-transparent border-none cursor-pointer pb-1 transition-opacity ${
                view === 'dashboard'
                  ? 'text-on-primary font-bold border-b-2 border-on-primary opacity-90'
                  : 'text-on-primary/80 font-medium hover:text-on-primary'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => { setView('dashboard'); setSelectedCase(null); setFilterAll(true); }}
              className="bg-transparent border-none cursor-pointer text-on-primary/80 font-medium hover:text-on-primary transition-colors duration-200"
            >
              My Cases
            </button>
            <button
              onClick={() => setHelpOpen(true)}
              className="bg-transparent border-none cursor-pointer text-on-primary/80 font-medium hover:text-on-primary transition-colors duration-200"
            >
              Legal Aid
            </button>
            <button
              onClick={() => setHelpOpen(true)}
              className="bg-transparent border-none cursor-pointer text-on-primary/80 font-medium hover:text-on-primary transition-colors duration-200"
            >
              About Us
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-4 relative">
            {/* Notifications Button */}
            <button
              onClick={() => { setView(view === 'notifications' ? 'dashboard' : 'notifications'); setSelectedCase(null); }}
              className="text-on-primary hover:bg-on-primary/10 p-2 rounded-full transition-colors flex items-center justify-center relative cursor-pointer border-none bg-transparent"
              title="Notifications"
            >
              <span className="material-symbols-outlined">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-tertiary-fixed-dim rounded-full ring-2 ring-primary"></span>
              )}
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 cursor-pointer hover:bg-on-primary/10 px-3 py-1.5 rounded-DEFAULT transition-colors border-none bg-transparent text-left"
              >
                <span className="text-label-md font-label-md text-on-primary font-semibold">
                  {user.full_name}
                </span>
                <span className="material-symbols-outlined text-[16px] text-on-primary">
                  {profileDropdownOpen ? 'arrow_drop_up' : 'arrow_drop_down'}
                </span>
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-surface rounded-lg shadow-xl border border-outline-variant/30 py-2 z-50">
                  <div className="px-4 py-2 border-b border-outline-variant/20">
                    <p className="text-body-sm font-semibold text-on-surface">{user.full_name}</p>
                    <p className="text-xs text-secondary">{user.email}</p>
                    <span className="inline-block mt-1 bg-primary-fixed text-on-primary-fixed text-[10px] font-bold px-2 py-0.5 rounded-sm">
                      {user.role}
                    </span>
                  </div>
                  <button
                    onClick={() => { setProfileModalOpen(true); setProfileDropdownOpen(false); }}
                    className="w-full text-left px-4 py-2 text-body-sm text-on-surface hover:bg-surface-container flex items-center gap-2 bg-transparent border-none cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
                    Profile Details
                  </button>
                  <button
                    onClick={logout}
                    className="w-full text-left px-4 py-2 text-body-sm text-error hover:bg-error-container/30 flex items-center gap-2 bg-transparent border-none cursor-pointer border-t border-outline-variant/10"
                  >
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Right Controls: Notification Icon + Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => { setView(view === 'notifications' ? 'dashboard' : 'notifications'); setSelectedCase(null); }}
              className="text-on-primary hover:bg-on-primary/10 p-1.5 rounded-full transition-colors flex items-center justify-center relative cursor-pointer border-none bg-transparent"
              title="Notifications"
            >
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-tertiary-fixed-dim rounded-full ring-2 ring-primary"></span>
              )}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-on-primary bg-transparent border-none cursor-pointer p-1"
            >
              <span className="material-symbols-outlined">{mobileMenuOpen ? 'close' : 'menu'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-primary-container px-margin-mobile py-4 border-t border-on-primary/10 flex flex-col gap-3">
            <button
              onClick={() => { setView('dashboard'); setSelectedCase(null); setMobileMenuOpen(false); }}
              className="text-left text-on-primary font-medium py-1.5 bg-transparent border-none cursor-pointer"
            >
              Dashboard
            </button>
            <button
              onClick={() => { setView('dashboard'); setSelectedCase(null); setFilterAll(true); setMobileMenuOpen(false); }}
              className="text-left text-on-primary/80 font-medium py-1.5 bg-transparent border-none cursor-pointer"
            >
              My Cases
            </button>
            <button
              onClick={() => { setView('notifications'); setSelectedCase(null); setMobileMenuOpen(false); }}
              className="text-left text-on-primary/80 font-medium py-1.5 bg-transparent border-none cursor-pointer flex items-center justify-between"
            >
              <span>Notifications</span>
              {unreadCount > 0 && (
                <span className="bg-tertiary-fixed-dim text-on-tertiary-fixed text-[11px] font-bold px-2 py-0.5 rounded-full">
                  {unreadCount} unread
                </span>
              )}
            </button>
            <button
              onClick={() => { setView('create'); setMobileMenuOpen(false); }}
              className="text-left text-on-primary/80 font-medium py-1.5 bg-transparent border-none cursor-pointer"
            >
              Submit New Case
            </button>
            <button
              onClick={() => { setHelpOpen(true); setMobileMenuOpen(false); }}
              className="text-left text-on-primary/80 font-medium py-1.5 bg-transparent border-none cursor-pointer"
            >
              Contact Support
            </button>
            <div className="pt-2 border-t border-on-primary/10 flex justify-between items-center">
              <span className="text-xs text-on-primary/70">{user.full_name}</span>
              <button
                onClick={logout}
                className="text-xs text-error-container font-semibold bg-transparent border-none cursor-pointer"
              >
                Logout
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Canvas */}
      <main className="flex-grow w-full max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop py-xl">
        {/* Error Notification */}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-error-container border border-error/30 text-on-error-container text-body-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-error">error</span>
              <span>{error}</span>
            </div>
            <button
              onClick={() => setError('')}
              className="text-xs font-bold text-error bg-transparent border-none cursor-pointer hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* VIEW: CASE DETAIL */}
        {view === 'detail' && selectedCase && (
          <div>
            <div className="mb-6">
              <button
                onClick={() => { setView('dashboard'); setSelectedCase(null); }}
                className="text-primary hover:text-primary/80 font-medium flex items-center gap-1.5 bg-transparent border-none cursor-pointer p-0 text-body-sm"
              >
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                Back to Dashboard
              </button>
            </div>
            <CaseDetail
              caseItem={selectedCase}
              onBack={() => { setView('dashboard'); setSelectedCase(null); }}
              onChanged={async () => {
                await loadData();
                const updated = await api.getCase(selectedCase.case_id);
                setSelectedCase(updated.case);
              }}
            />
          </div>
        )}

        {/* VIEW: CREATE CASE */}
        {view === 'create' && (
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-xl">
              <div>
                <h1 className="text-headline-lg font-headline-lg text-primary">Submit New Case</h1>
                <p className="text-body-md font-body-md text-secondary mt-2">
                  Please provide the details of your legal matter. Documents will be shared securely via WhatsApp after advocate assignment.
                </p>
              </div>
              <button
                onClick={() => setView('dashboard')}
                className="text-primary hover:underline text-body-sm font-medium bg-transparent border-none cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="bg-surface rounded-lg p-lg shadow-[0px_2px_4px_rgba(0,40,85,0.05)] border border-outline-variant/30">
              <form onSubmit={handleCreateCase} className="flex flex-col gap-6">
                <div>
                  <label className="block text-body-sm font-medium text-on-surface mb-2" htmlFor="caseTitle">
                    Case Title *
                  </label>
                  <input
                    id="caseTitle"
                    name="caseTitle"
                    required
                    value={form.caseTitle}
                    onChange={setCaseField}
                    placeholder="e.g. Property Boundary Dispute in Nashik"
                    className="w-full border border-outline-variant/50 rounded-DEFAULT p-3 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-body-sm font-medium text-on-surface mb-2" htmlFor="caseCategory">
                      Category *
                    </label>
                    <input
                      id="caseCategory"
                      name="caseCategory"
                      required
                      value={form.caseCategory}
                      onChange={setCaseField}
                      placeholder="e.g. Property Dispute, Civil Contract, Family Law"
                      className="w-full border border-outline-variant/50 rounded-DEFAULT p-3 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-body-sm font-medium text-on-surface mb-2" htmlFor="priority">
                      Priority
                    </label>
                    <select
                      id="priority"
                      name="priority"
                      value={form.priority}
                      onChange={setCaseField}
                      className="w-full border border-outline-variant/50 rounded-DEFAULT p-3 text-body-sm text-on-surface focus:outline-none focus:border-primary bg-white cursor-pointer"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-body-sm font-medium text-on-surface mb-2" htmlFor="caseDescription">
                    Case Description *
                  </label>
                  <textarea
                    id="caseDescription"
                    name="caseDescription"
                    rows={4}
                    required
                    value={form.caseDescription}
                    onChange={setCaseField}
                    placeholder="Describe the facts, dates, parties involved, and the legal assistance needed..."
                    className="w-full border border-outline-variant/50 rounded-DEFAULT p-3 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-body-sm font-medium text-on-surface mb-2" htmlFor="district">
                      District *
                    </label>
                    <input
                      id="district"
                      name="district"
                      required
                      value={form.district}
                      onChange={setCaseField}
                      placeholder="e.g. Pune"
                      className="w-full border border-outline-variant/50 rounded-DEFAULT p-3 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-body-sm font-medium text-on-surface mb-2" htmlFor="state">
                      State *
                    </label>
                    <input
                      id="state"
                      name="state"
                      required
                      value={form.state}
                      onChange={setCaseField}
                      placeholder="e.g. Maharashtra"
                      className="w-full border border-outline-variant/50 rounded-DEFAULT p-3 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 py-2">
                  <input
                    type="checkbox"
                    id="isConfidential"
                    name="isConfidential"
                    checked={form.isConfidential}
                    onChange={setCaseField}
                    className="w-4 h-4 text-primary rounded border-outline-variant cursor-pointer"
                  />
                  <label htmlFor="isConfidential" className="text-body-sm text-on-surface cursor-pointer select-none">
                    Mark this case as confidential (restricted only to assigned legal professionals)
                  </label>
                </div>

                <div className="flex items-center gap-4 pt-4 border-t border-outline-variant/20">
                  <button
                    type="submit"
                    className="bg-primary text-on-primary text-label-md font-label-md px-6 py-3 rounded-DEFAULT hover:bg-primary/90 transition-colors flex items-center gap-2 cursor-pointer border-none shadow-[0px_2px_4px_rgba(0,40,85,0.05)]"
                  >
                    <span className="material-symbols-outlined text-[18px]">gavel</span>
                    Submit Case for Review
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('dashboard')}
                    className="border border-outline-variant text-secondary text-label-md font-label-md px-6 py-3 rounded-DEFAULT hover:bg-surface-container transition-colors cursor-pointer bg-transparent"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* VIEW: NOTIFICATIONS */}
        {view === 'notifications' && (
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-xl">
              <div>
                <h1 className="text-headline-lg font-headline-lg text-primary">Notifications</h1>
                <p className="text-body-md font-body-md text-secondary mt-2">
                  Stay updated with official updates on your legal cases and documents.
                </p>
              </div>
              <div className="flex items-center gap-3">
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    disabled={notifActionLoading}
                    className="border border-primary text-primary hover:bg-primary/5 text-label-md font-label-md px-4 py-2 rounded-DEFAULT transition-colors flex items-center gap-1.5 cursor-pointer bg-transparent disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]">done_all</span>
                    {notifActionLoading ? 'Marking...' : 'Mark all as read'}
                  </button>
                )}
                <button
                  onClick={() => setView('dashboard')}
                  className="text-primary hover:underline text-body-sm font-medium bg-transparent border-none cursor-pointer"
                >
                  ← Back to Dashboard
                </button>
              </div>
            </div>

            <div className="bg-surface rounded-lg shadow-[0px_2px_4px_rgba(0,40,85,0.05)] border border-outline-variant/30 overflow-hidden">
              {notifications.length === 0 ? (
                <div className="p-xl text-center text-secondary">
                  <span className="material-symbols-outlined text-[48px] text-outline mb-2">notifications_off</span>
                  <p className="text-body-md font-medium text-on-surface">No notifications at this time.</p>
                  <p className="text-body-sm mt-1">Updates regarding your case status and assignments will appear here.</p>
                </div>
              ) : (
                <div className="divide-y divide-outline-variant/20">
                  {notifications.map((n) => (
                    <div
                      key={n.notification_id}
                      className={`p-lg flex items-start justify-between gap-4 transition-colors ${
                        n.is_read ? 'bg-surface' : 'bg-surface-container-low'
                      }`}
                    >
                      <div className="flex items-start gap-4 flex-grow">
                        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0 text-on-primary mt-1">
                          <span className="material-symbols-outlined text-[16px]">
                            {n.notification_type === 'Assignment' ? 'balance' : 'info'}
                          </span>
                        </div>
                        <div className="flex-grow">
                          <div className="flex justify-between items-start">
                            <h4 className="text-body-md font-semibold text-on-surface flex items-center gap-2">
                              {n.title}
                              {!n.is_read && (
                                <span className="w-2 h-2 rounded-full bg-tertiary-fixed-dim inline-block"></span>
                              )}
                            </h4>
                            <span className="text-xs text-secondary">{formatActivityTime(n.created_at)}</span>
                          </div>
                          <p className="text-body-sm text-secondary mt-1">{n.message}</p>
                        </div>
                      </div>
                      {!n.is_read && (
                        <button
                          onClick={() => handleMarkAsRead(n.notification_id)}
                          className="text-xs text-primary hover:underline flex items-center gap-1 bg-transparent border-none cursor-pointer p-1 flex-shrink-0"
                          title="Mark as read"
                        >
                          <span className="material-symbols-outlined text-[14px]">check</span>
                          Mark read
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW: MAIN CLIENT DASHBOARD */}
        {view === 'dashboard' && (
          <>
            {/* Dashboard Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-xl gap-4">
              <div>
                <h1 className="text-headline-lg font-headline-lg text-primary">Client Dashboard</h1>
                <p className="text-body-md font-body-md text-secondary mt-2">
                  Manage your cases, documents, and legal activity securely.
                </p>
              </div>
              <button
                onClick={() => setView('create')}
                className="bg-primary text-on-primary text-label-md font-label-md px-6 py-3 rounded-DEFAULT hover:bg-primary/90 transition-colors flex items-center gap-2 shadow-[0px_2px_4px_rgba(0,40,85,0.05)] cursor-pointer border-none"
              >
                <span className="material-symbols-outlined">add</span>
                Submit New Case
              </button>
            </div>

            {/* Two Column Layout */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter items-start mb-xl">
              {/* Column 1: Profile & Overview (4 Cols) */}
              <aside className="md:col-span-4 flex flex-col gap-lg">
                {/* Profile Widget */}
                <div className="bg-surface rounded-lg p-lg shadow-[0px_2px_4px_rgba(0,40,85,0.05)] border border-outline-variant/30 flex flex-col items-center text-center">
                  <div className="w-24 h-24 rounded-full overflow-hidden mb-4 border-2 border-surface-container">
                    <img
                      className="w-full h-full object-cover"
                      alt={user.full_name}
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuAfXWuMBNCIlZ0k1WsDvBfsADziJvRHRJ4YTtaGbT1LHpWd-lqrk1l4LW0F80cgvvgwTXeSsGgfrFiN5IaMGM_AiUQbvfGN57Yq8T5i6b6LPRBsnJS5IT6J95REQcSoDnAKyANRRhXIbwjfaNG5bNJPvkMweFqubO3-sNLf19qQZ9cfDagh9vU8qgk9paXwqpF8v-8Y_1XOwSLS4v7HN4q0aZ75yGRWNfSAdgOJblTTmgn7qhvAiCUcCQ"
                    />
                  </div>
                  <h2 className="text-headline-sm font-headline-sm text-on-surface font-semibold">
                    {user.full_name}
                  </h2>
                  <p className="text-label-md font-label-md text-secondary mt-1 tracking-wider uppercase">
                    Client ID: NS-CL-{String(user.user_id).padStart(3, '0')}
                  </p>
                  <div className="w-full h-px bg-outline-variant/30 my-4"></div>
                  <button
                    onClick={() => setProfileModalOpen(true)}
                    className="text-body-sm font-body-sm text-primary font-medium hover:underline flex items-center gap-1 bg-transparent border-none cursor-pointer p-0"
                  >
                    <span className="material-symbols-outlined text-[16px]">manage_accounts</span>
                    Edit Profile
                  </button>
                </div>

                {/* Case Overview Stats */}
                <div className="bg-surface rounded-lg p-lg shadow-[0px_2px_4px_rgba(0,40,85,0.05)] border border-outline-variant/30">
                  <h3 className="text-headline-sm font-headline-sm text-on-surface mb-4 font-semibold">
                    Overview
                  </h3>
                  <div className="flex flex-col gap-4">
                    <div className="flex justify-between items-center pb-3 border-b border-outline-variant/20">
                      <span className="text-body-sm font-body-sm text-secondary">Total Cases</span>
                      <span className="text-headline-sm font-headline-sm text-primary font-bold">
                        {totalCases}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pb-3 border-b border-outline-variant/20">
                      <span className="text-body-sm font-body-sm text-secondary">Active Cases</span>
                      <span className="text-headline-sm font-headline-sm text-primary font-bold">
                        {activeCasesList.length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pb-3 border-b border-outline-variant/20">
                      <span className="text-body-sm font-body-sm text-secondary">Under Review</span>
                      <span className="text-headline-sm font-headline-sm text-on-surface font-bold">
                        {underReviewCases.length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-body-sm font-body-sm text-secondary">Closed Cases</span>
                      <span className="text-headline-sm font-headline-sm text-secondary font-bold">
                        {closedCases.length}
                      </span>
                    </div>
                  </div>
                </div>
              </aside>

              {/* Column 2: Center Content (8 Cols) */}
              <section className="md:col-span-8 flex flex-col gap-lg">
                {/* My Cases Widget */}
                <div className="bg-surface rounded-lg shadow-[0px_2px_4px_rgba(0,40,85,0.05)] border border-outline-variant/30 overflow-hidden">
                  <div className="bg-surface-container-low px-lg py-4 border-b border-outline-variant/30 flex justify-between items-center">
                    <h3 className="text-headline-sm font-headline-sm text-on-surface font-semibold">
                      {filterAll ? 'All My Cases' : 'My Active Cases'}
                    </h3>
                    <button
                      onClick={() => setFilterAll(!filterAll)}
                      className="text-label-md font-label-md text-primary hover:underline flex items-center gap-1 bg-transparent border-none cursor-pointer p-0"
                    >
                      {filterAll ? 'Show Active Cases' : 'View All Cases'}{' '}
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </button>
                  </div>

                  <div className="p-lg flex flex-col gap-md">
                    {loading ? (
                      <div className="p-8 text-center text-secondary text-body-sm">
                        Loading your cases...
                      </div>
                    ) : displayedCases.length === 0 ? (
                      <div className="border border-dashed border-outline-variant rounded-DEFAULT p-8 text-center text-secondary">
                        <span className="material-symbols-outlined text-[36px] text-outline mb-2">folder_open</span>
                        <p className="text-body-md font-medium text-on-surface">
                          {filterAll ? 'No cases submitted yet.' : 'No active cases in progress.'}
                        </p>
                        <p className="text-body-sm mt-1 text-secondary">
                          Submit a new legal aid case to connect with verified lawyers.
                        </p>
                        <button
                          onClick={() => setView('create')}
                          className="mt-4 bg-primary text-on-primary text-label-md font-label-md px-4 py-2 rounded-DEFAULT hover:bg-primary/90 transition-colors inline-flex items-center gap-1 cursor-pointer border-none"
                        >
                          <span className="material-symbols-outlined text-[16px]">add</span>
                          Submit Case
                        </button>
                      </div>
                    ) : (
                      displayedCases.map((item) => {
                        const isActive = ['In Progress', 'Lawyer Selected', 'Accepted'].includes(item.status);
                        const isUnderReview = ['Under Review', 'Submitted'].includes(item.status);
                        return (
                          <div
                            key={item.case_id}
                            onClick={() => openCase(item.case_id)}
                            className="border border-outline-variant/50 rounded-DEFAULT p-4 hover:border-primary transition-colors cursor-pointer group bg-surface"
                          >
                            <div className="flex justify-between items-start mb-2">
                              <span className="bg-surface-container-highest text-on-surface-variant text-xs font-semibold px-2 py-1 rounded-sm uppercase tracking-wider">
                                {item.case_category}
                              </span>
                              <span
                                className={`text-label-md font-label-md px-2.5 py-1 rounded-sm ${getStatusBadgeStyle(item.status)}`}
                              >
                                {item.status}
                              </span>
                            </div>
                            <h4 className="text-body-lg font-body-lg text-primary font-medium group-hover:text-surface-tint transition-colors">
                              {item.case_title}
                            </h4>
                            <p className="text-body-sm font-body-sm text-secondary mt-1">
                              Case ID: {item.case_number}
                            </p>
                            <div className="flex items-center gap-2 mt-4 text-body-sm font-body-sm text-secondary whitespace-nowrap w-full">
                              <span className="material-symbols-outlined text-[16px]">gavel</span>
                              <span>
                                {item.lawyer_name
                                  ? `Assigned Lawyer: ${item.lawyer_name}`
                                  : item.advisor_name
                                  ? `Legal Advisor: ${item.advisor_name}`
                                  : 'Assigned Lawyer: Pending Assignment'}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Contact Professionals Widget */}
                <div className="bg-surface rounded-lg shadow-[0px_2px_4px_rgba(0,40,85,0.05)] border border-outline-variant/30 overflow-hidden">
                  <div className="bg-surface-container-low px-lg py-4 border-b border-outline-variant/30 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary">contacts</span>
                      <h3 className="text-headline-sm font-headline-sm text-on-surface font-semibold">
                        Contact Your Legal Professional
                      </h3>
                    </div>
                  </div>
                  <div className="flex flex-col p-lg gap-4">
                    {assignedProfessionals.length === 0 ? (
                      <div className="border border-dashed border-outline-variant/60 rounded-DEFAULT p-6 text-center text-secondary">
                        <span className="material-symbols-outlined text-[32px] text-outline mb-1">support_agent</span>
                        <p className="text-body-sm font-medium text-on-surface">No legal professional assigned yet</p>
                        <p className="text-xs text-secondary mt-1 max-w-md mx-auto">
                          Once our administrative team reviews your case and connects you with a pro bono advocate or advisor, their contact card will appear right here.
                        </p>
                      </div>
                    ) : (
                      assignedProfessionals.map((prof) => (
                        <div
                          key={prof.id}
                          className="border border-outline-variant/50 rounded-DEFAULT p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3">
                            <span className="material-symbols-outlined text-primary text-[24px]">balance</span>
                            <div>
                              <h4 className="text-body-md font-body-md text-on-surface font-semibold">
                                {prof.name}
                              </h4>
                              <p className="text-body-sm font-body-sm text-secondary">{prof.role}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => handleWhatsAppContact(prof.phone, prof.name, prof.role)}
                            className="border border-primary text-primary hover:bg-primary/5 text-label-md font-label-md px-4 py-2 rounded-DEFAULT transition-colors flex items-center gap-2 cursor-pointer bg-transparent"
                          >
                            <svg className="w-4 h-4 text-[#25D366]" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M12.031 21c-1.566 0-3.069-.42-4.404-1.223l-4.912 1.288 1.312-4.789a9.96 9.96 0 0 1-1.325-4.972 9.99 9.99 0 0 1 9.99-9.988A9.99 9.99 0 0 1 22.02 11.316a9.99 9.99 0 0 1-9.989 9.684zm0-18.3A8.32 8.32 0 0 0 3.714 11.025a8.31 8.31 0 0 0 1.295 4.35l-1.026 3.743 3.829-1.004a8.31 8.31 0 0 0 4.219 1.144h.003a8.32 8.32 0 0 0 8.316-8.317 8.32 8.32 0 0 0-8.319-8.241zm4.568 11.385c-.25-.125-1.482-.731-1.712-.815-.231-.084-.4-.125-.569.125-.169.25-.646.815-.792.982-.146.167-.292.188-.542.063-.25-.125-1.057-.39-2.014-1.246-.745-.666-1.248-1.487-1.394-1.737-.146-.25-.015-.386.11-.511.113-.113.25-.292.375-.438.125-.146.167-.25.25-.417.083-.167.042-.313-.021-.438-.063-.125-.569-1.375-.779-1.884-.204-.496-.413-.429-.569-.438h-.486c-.167 0-.438.063-.667.313-.229.25-.875.854-.875 2.083 0 1.229.896 2.417 1.021 2.583.125.167 1.762 2.688 4.27 3.77.597.257 1.062.41 1.425.525.6.19 1.148.163 1.577.098.482-.072 1.482-.606 1.691-1.192.208-.586.208-1.088.146-1.192-.063-.104-.23-.167-.48-.292z"></path>
                            </svg>
                            Contact on WhatsApp <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* Lower Sections (Full Width) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
              {/* Notifications / Activity Feed */}
              <div className="bg-surface rounded-lg shadow-[0px_2px_4px_rgba(0,40,85,0.05)] border border-outline-variant/30 lg:col-span-2">
                <div className="px-lg py-4 border-b border-outline-variant/30">
                  <h3 className="text-headline-sm font-headline-sm text-on-surface font-semibold">
                    Activity Timeline
                  </h3>
                </div>
                <div className="p-lg relative">
                  {/* Timeline Line */}
                  <div className="absolute left-6 top-8 bottom-8 w-px bg-outline-variant/50"></div>
                  <div className="flex flex-col gap-6 relative z-10">
                    {notifications.length > 0 ? (
                      notifications.slice(0, 5).map((item, idx) => (
                        <div key={item.notification_id || idx} className="flex gap-4">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ring-4 ring-surface ${
                              idx === 0
                                ? 'bg-primary text-on-primary'
                                : 'bg-surface-container-high border border-outline-variant text-primary'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[14px]">
                              {item.notification_type === 'Assignment'
                                ? 'balance'
                                : item.notification_type === 'Status'
                                ? 'edit_note'
                                : 'description'}
                            </span>
                          </div>
                          <div className="flex flex-col flex-grow">
                            <p className="text-body-sm font-body-sm text-on-surface font-medium mb-[4px]">
                              {item.title}
                            </p>
                            <p className="text-body-sm font-body-sm text-secondary mb-[4px]">
                              {item.message}
                            </p>
                            <span className="text-xs text-secondary block">
                              {formatActivityTime(item.created_at)}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <>
                        {/* Fallback Timeline matching the uploaded design */}
                        <div className="flex gap-4 mb-[28px]">
                          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-1 ring-4 ring-surface">
                            <span className="material-symbols-outlined text-[14px] text-on-primary">
                              description
                            </span>
                          </div>
                          <div className="flex flex-col flex-grow">
                            <p className="text-body-sm font-body-sm text-on-surface font-medium mb-[8px]">
                              Portal Registered
                            </p>
                            <p className="text-body-sm font-body-sm text-secondary mb-[6px]">
                              Your account has been activated for legal aid requests.
                            </p>
                            <span className="text-xs text-secondary block">Today</span>
                          </div>
                        </div>
                        {cases.slice(0, 2).map((c, i) => (
                          <div key={c.case_id} className="flex gap-4 mb-[28px]">
                            <div className="w-6 h-6 rounded-full bg-surface-container-high border border-outline-variant flex items-center justify-center flex-shrink-0 mt-1 ring-4 ring-surface">
                              <span className="material-symbols-outlined text-[14px] text-primary">
                                {i === 0 ? 'edit_note' : 'balance'}
                              </span>
                            </div>
                            <div className="flex flex-col flex-grow">
                              <div className="flex items-center gap-2 mb-[6px]">
                                <span className="text-body-sm font-body-sm text-on-surface font-medium">Case {c.case_number}</span>
                                <span className={`text-[11px] px-2 py-0.5 rounded-sm ${getStatusBadgeStyle(c.status)}`}>
                                  {c.status}
                                </span>
                              </div>
                              <p className="text-body-sm font-body-sm text-secondary mb-[6px]">
                                {c.case_title} ({c.case_category})
                              </p>
                              <span className="text-xs text-secondary block">
                                {formatActivityTime(c.last_updated || c.submission_date)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Help / Legal Aid Prompt */}
              <div className="bg-surface-container-low rounded-lg p-lg border border-primary/20 text-center flex flex-col items-center gap-6 lg:col-span-1">
                <div className="flex flex-col items-center gap-4">
                  <span className="material-symbols-outlined text-primary text-[48px]">support_agent</span>
                  <div className="flex flex-col gap-2">
                    <h4 className="text-headline-sm font-headline-sm text-on-surface font-semibold">
                      Need Help?
                    </h4>
                    <p className="text-body-sm font-body-sm text-secondary">
                      Have a question about your case or documents?
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setHelpOpen(true)}
                  className="w-full border border-primary text-primary text-label-md font-label-md px-6 py-3 rounded-DEFAULT hover:bg-primary/5 transition-colors cursor-pointer bg-transparent"
                >
                  Contact Support
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-primary text-on-primary font-body-sm w-full mt-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-lg px-margin-mobile md:px-margin-desktop py-xl max-w-7xl mx-auto border-t border-on-primary/10">
          <div>
            <span className="text-headline-sm font-headline-sm font-bold text-on-primary block mb-4">
              NyayaSanhita
            </span>
            <p className="text-on-primary/70 mb-4">
              © 2026 NyayaSanhita Legal Aid Portal. All rights reserved.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <a className="text-on-primary/70 hover:text-on-primary transition-all text-body-sm" href="#privacy">
              Privacy Policy
            </a>
            <a className="text-on-primary/70 hover:text-on-primary transition-all text-body-sm" href="#terms">
              Terms of Service
            </a>
          </div>
          <div className="flex flex-col gap-2">
            <a
              className="text-on-primary/70 hover:text-on-primary transition-all text-body-sm"
              href="#contact"
              onClick={(e) => { e.preventDefault(); setHelpOpen(true); }}
            >
              Contact Us
            </a>
            <a className="text-on-primary/70 hover:text-on-primary transition-all text-body-sm" href="#resources">
              Resources
            </a>
          </div>
          <div className="flex flex-col gap-2">
            <a className="text-on-primary/70 hover:text-on-primary transition-all text-body-sm" href="#faq">
              FAQ
            </a>
          </div>
        </div>
      </footer>

      {/* Support / Help Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-lg max-w-md w-full p-6 shadow-2xl border border-outline-variant/30 text-left">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2 text-primary font-semibold text-headline-sm">
                <span className="material-symbols-outlined">support_agent</span>
                <h3>NyayaSanhita Support</h3>
              </div>
              <button
                onClick={() => setHelpOpen(false)}
                className="text-secondary hover:text-on-surface bg-transparent border-none cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-body-sm text-secondary mb-4">
              Our pro bono legal aid desk is available to answer procedural questions and assist with document sharing.
            </p>
            <div className="bg-surface-container-low p-4 rounded-DEFAULT flex flex-col gap-2 mb-6">
              <div className="flex items-center gap-2 text-body-sm text-on-surface">
                <span className="material-symbols-outlined text-primary text-[18px]">mail</span>
                <span>support@nyayasanhita.org</span>
              </div>
              <div className="flex items-center gap-2 text-body-sm text-on-surface">
                <span className="material-symbols-outlined text-primary text-[18px]">call</span>
                <span>1800-NYAYA-AID (Toll Free)</span>
              </div>
              <div className="flex items-center gap-2 text-body-sm text-on-surface">
                <span className="material-symbols-outlined text-primary text-[18px]">schedule</span>
                <span>Mon - Fri: 9:00 AM - 6:00 PM IST</span>
              </div>
            </div>
            <button
              onClick={() => setHelpOpen(false)}
              className="w-full bg-primary text-on-primary py-2.5 rounded-DEFAULT text-label-md font-label-md cursor-pointer border-none"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Profile Details Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-lg max-w-md w-full p-6 shadow-2xl border border-outline-variant/30 text-left">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2 text-primary font-semibold text-headline-sm">
                <span className="material-symbols-outlined">account_circle</span>
                <h3>Profile Details</h3>
              </div>
              <button
                onClick={() => setProfileModalOpen(false)}
                className="text-secondary hover:text-on-surface bg-transparent border-none cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="flex flex-col gap-3 mb-6">
              <div>
                <span className="text-xs text-secondary block">Full Name</span>
                <span className="text-body-md font-semibold text-on-surface">{user.full_name}</span>
              </div>
              <div>
                <span className="text-xs text-secondary block">Client ID</span>
                <span className="text-body-sm font-mono text-primary font-bold">NS-CL-{String(user.user_id).padStart(3, '0')}</span>
              </div>
              <div>
                <span className="text-xs text-secondary block">Email Address</span>
                <span className="text-body-sm text-on-surface">{user.email}</span>
              </div>
              <div>
                <span className="text-xs text-secondary block">Phone Number</span>
                <span className="text-body-sm text-on-surface">{user.phone}</span>
              </div>
              <div>
                <span className="text-xs text-secondary block">Account Role</span>
                <span className="text-body-sm text-on-surface">{user.role}</span>
              </div>
            </div>
            <button
              onClick={() => setProfileModalOpen(false)}
              className="w-full bg-primary text-on-primary py-2.5 rounded-DEFAULT text-label-md font-label-md cursor-pointer border-none"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
