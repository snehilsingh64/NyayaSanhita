import { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import AdvisorCaseCommunication from './AdvisorCaseCommunication';

export default function AdvisorCaseDrawer({
  caseItem: initialCase,
  currentUser,
  onClose,
}) {
  const caseId = initialCase?.case_id;

  const [caseDetails, setCaseDetails] = useState(initialCase || null);
  const [history, setHistory] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Explicit retry or refetch invoked from user actions
  const loadFullCaseData = useCallback(async () => {
    if (!caseId) return;
    setLoading(true);
    setError('');

    try {
      const [caseRes, historyRes, contactsRes] = await Promise.allSettled([
        api.getCase(caseId),
        api.caseStatusHistory(caseId),
        api.whatsappContacts(caseId),
      ]);

      if (caseRes.status === 'fulfilled' && caseRes.value?.case) {
        setCaseDetails(caseRes.value.case);
      } else {
        setCaseDetails(null);
        setError(caseRes.reason?.message || "This case record isn't available");
      }

      if (historyRes.status === 'fulfilled') {
        setHistory(historyRes.value?.history || []);
      }

      if (contactsRes.status === 'fulfilled') {
        setContacts(contactsRes.value?.contacts || []);
      }
    } catch (err) {
      setCaseDetails(null);
      setError(err.message || 'Failed to load case data.');
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  // Initial load on mount or caseId change
  useEffect(() => {
    if (!caseId) return;
    let ignore = false;

    // Refresh case details from props when caseId changes
    setCaseDetails(initialCase || null);

    const init = async () => {
      setLoading(true);
      setError('');

      try {
        const [caseRes, historyRes, contactsRes] = await Promise.allSettled([
          api.getCase(caseId),
          api.caseStatusHistory(caseId),
          api.whatsappContacts(caseId),
        ]);

        if (ignore) return;

        if (caseRes.status === 'fulfilled' && caseRes.value?.case) {
          setCaseDetails(caseRes.value.case);
        } else {
          setCaseDetails(null);
          setError(caseRes.reason?.message || "This case record isn't available");
        }

        if (historyRes.status === 'fulfilled') {
          setHistory(historyRes.value?.history || []);
        }

        if (contactsRes.status === 'fulfilled') {
          setContacts(contactsRes.value?.contacts || []);
        }
      } catch (err) {
        if (!ignore) {
          setCaseDetails(null);
          setError(err.message || 'Failed to load case data.');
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
  }, [caseId]);

  // Handle ESC key to close drawer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!initialCase) return null;

  // Use dashboard-provided case data immediately if available; avoid blank/skeleton state on initial open
  const hasUsableCase = Boolean(
    caseDetails || (!error && initialCase && initialCase.case_title && initialCase.case_number)
  );
  const currentCase = error ? null : (caseDetails || (hasUsableCase ? initialCase : null));
  const isConfidential = Boolean(currentCase?.is_confidential);
  const isClosed = currentCase?.status === 'Closed';

  const showLoading = loading && !currentCase;
  const showUnavailable = Boolean(error || !currentCase);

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

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      const datePart = d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const timePart = d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      return `${datePart}, ${timePart}`;
    } catch {
      return dateStr;
    }
  };

  const locationText = currentCase
    ? [currentCase.district, currentCase.state].filter(Boolean).join(', ') || '—'
    : '—';

  // Status styling helpers
  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'In Progress':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Accepted':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Under Review':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Closed':
        return 'bg-surface-container text-secondary border-outline-variant/30';
      default:
        return 'bg-surface-container-high text-on-surface border-outline-variant/30';
    }
  };

  const getStatusDotClass = (status) => {
    switch (status) {
      case 'In Progress':
        return 'bg-blue-600 ring-blue-50';
      case 'Accepted':
        return 'bg-emerald-600 ring-emerald-50';
      case 'Under Review':
        return 'bg-amber-600 ring-amber-50';
      case 'Closed':
        return 'bg-secondary ring-surface-container';
      default:
        return 'bg-secondary ring-surface-container';
    }
  };

  const getPriorityTextColor = (priority) => {
    switch (priority) {
      case 'High':
        return 'text-rose-700';
      case 'Medium':
        return 'text-amber-700';
      default:
        return 'text-on-surface';
    }
  };

  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case 'High':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-surface-container text-secondary border-outline-variant/30';
    }
  };

  const getStatusTextColor = (status) => {
    switch (status) {
      case 'In Progress':
        return 'text-blue-700';
      case 'Accepted':
        return 'text-emerald-700';
      case 'Under Review':
        return 'text-amber-700';
      case 'Closed':
        return 'text-secondary';
      default:
        return 'text-secondary';
    }
  };

  // WhatsApp contacts helpers
  const clientContact = contacts.find((c) => c.role === 'Client') || null;
  const lawyerContact = contacts.find((c) => c.role === 'Lawyer') || null;

  const getContactPhoneDisplay = (contact) => {
    if (!contact) return '';
    if (contact.phone) {
      const p = String(contact.phone).replace(/\D/g, '');
      if (p.length === 10) return ` · +91 ${p.slice(0, 5)} ${p.slice(5)}`;
      return ` · +${p}`;
    }
    if (contact.whatsapp_url) {
      const match = contact.whatsapp_url.match(/wa\.me\/(\d+)/);
      if (match && match[1]) {
        const num = match[1];
        if (num.startsWith('91') && num.length === 12) {
          return ` · +91 ${num.slice(2, 7)} ${num.slice(7)}`;
        }
        return ` · +${num}`;
      }
    }
    return '';
  };

  const advisorDisplayName =
    currentUser?.full_name || currentCase?.advisor_name || 'Legal Advisor';

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      {/* Scrim / Backdrop */}
      <div
        className="fixed inset-0 bg-on-surface/45 backdrop-blur-[1.5px] transition-opacity cursor-pointer z-40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Inspection & Communication Drawer */}
      <section
        aria-label="Case inspection and communication"
        className="fixed inset-0 lg:inset-y-0 lg:left-auto lg:right-0 lg:w-[880px] xl:w-[960px] bg-surface z-50 flex flex-col shadow-2xl lg:border-l border-outline-variant/40 w-full max-w-full overflow-x-hidden"
      >
        {/* ======================= DRAWER HEADER ======================= */}
        <header className="bg-surface-container-lowest border-b border-outline-variant/30 shrink-0">
          {showLoading ? (
            /* STATE 1: Loading Header (5_desktop_loading_case.png) */
            <div className="px-4 sm:px-6 lg:px-7 pt-4 pb-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-bold uppercase tracking-wider">
                  <span className="material-symbols-outlined text-[14px]">visibility</span> Case Inspection · Advisory Access
                </span>
                <button
                  type="button"
                  aria-label="Close inspection"
                  onClick={onClose}
                  className="flex items-center gap-1 p-1.5 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container transition-colors ml-auto shrink-0"
                >
                  <span className="material-symbols-outlined text-[22px]">close</span>
                  <span className="text-xs font-semibold sm:hidden">Close</span>
                </button>
              </div>

              {/* Loading placeholder for case identity */}
              <div className="flex flex-col gap-2 case-skeleton" id="case-identity-skeleton">
                <div className="h-4 w-32 rounded skeleton" />
                <div className="h-6 w-2/3 rounded skeleton" />
                <div className="h-3 w-1/2 rounded skeleton" />
              </div>
            </div>
          ) : showUnavailable ? (
            /* STATE 2: Unavailable Header (6_desktop_case_unavailable.png) */
            <div className="px-4 sm:px-6 lg:px-7 pt-4 pb-4 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-bold uppercase tracking-wider">
                <span className="material-symbols-outlined text-[14px]">visibility</span> Case Inspection · Advisory Access
              </span>
              <button
                type="button"
                aria-label="Close inspection"
                onClick={onClose}
                className="flex items-center gap-1 p-1.5 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container transition-colors ml-auto shrink-0"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
                <span className="text-xs font-semibold sm:hidden">Close</span>
              </button>
            </div>
          ) : (
            /* Loaded Header (Screen 2 Part 1 & Part 3) */
            <>
              <div className="px-4 sm:px-6 lg:px-7 pt-4 pb-4 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-bold uppercase tracking-wider">
                      <span className="material-symbols-outlined text-[14px]">visibility</span> Case Inspection · Advisory Access
                    </span>
                    {isConfidential && (
                      <span
                        className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold"
                        id="confidential-badge"
                      >
                        <span className="material-symbols-outlined text-[14px]">lock</span> Confidential Case
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${getStatusBadgeClass(
                        currentCase.status
                      )}`}
                      id="header-status-badge"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          currentCase.status === 'Accepted'
                            ? 'bg-emerald-600'
                            : currentCase.status === 'In Progress'
                            ? 'bg-blue-600'
                            : currentCase.status === 'Under Review'
                            ? 'bg-amber-600'
                            : 'bg-secondary'
                        }`}
                      />
                      {currentCase.status}
                    </span>
                    <span
                      className={`hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${getPriorityBadgeClass(
                        currentCase.priority
                      )}`}
                      id="header-priority-badge"
                    >
                      {currentCase.priority ? `${currentCase.priority} Priority` : 'Priority'}
                    </span>
                    <button
                      type="button"
                      aria-label="Close case record"
                      onClick={onClose}
                      className="flex items-center gap-1 p-1.5 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container transition-colors"
                    >
                      <span className="material-symbols-outlined text-[20px]">close</span>
                      <span className="text-xs font-semibold sm:hidden">Close</span>
                    </button>
                  </div>
                </div>

                {/* Confidential badge on mobile */}
                {isConfidential && (
                  <div className="sm:hidden">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold"
                      id="confidential-badge-mobile"
                    >
                      <span className="material-symbols-outlined text-[14px]">lock</span> Confidential Case
                    </span>
                  </div>
                )}

                {/* Case identity */}
                <div className="flex flex-col gap-1 case-detail">
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-3">
                    <span className="font-bold text-[15px] sm:text-base tracking-[0.05em] text-blue-800 tabular-nums">
                      {currentCase.case_number}
                    </span>
                    <h2 className="text-xl sm:text-[22px] font-bold text-on-surface tracking-tight leading-snug mt-0.5 sm:mt-0">
                      {currentCase.case_title}
                    </h2>
                  </div>
                  <p className="text-xs text-secondary leading-relaxed">
                    Case record is restricted to authorised participants. Case status is maintained by the administrator
                    and the assigned lawyer and is read-only for advisors.
                  </p>
                </div>
              </div>

              {/* Case meta strip */}
              <div className="px-4 sm:px-6 lg:px-7 pb-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-3.5 border-t border-outline-variant/20 pt-4 case-detail">
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">Category</span>
                  <span className="text-[13px] font-bold sm:font-semibold text-on-surface mt-0.5">
                    {currentCase.case_category || '—'}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">Priority</span>
                  <span className={`text-[13px] font-bold sm:font-semibold mt-0.5 ${getPriorityTextColor(currentCase.priority)}`}>
                    {currentCase.priority || 'Medium'}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">Current Status</span>
                  <span className={`text-[13px] font-bold sm:font-semibold mt-0.5 ${getStatusTextColor(currentCase.status)}`}>
                    {currentCase.status || 'Submitted'}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">District &amp; State</span>
                  <span className="text-[13px] font-bold sm:font-semibold text-on-surface mt-0.5 truncate" title={locationText}>
                    {locationText}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">Submitted</span>
                  <span className="text-[13px] font-bold sm:font-semibold text-on-surface mt-0.5 tabular-nums">
                    {formatDisplayDate(currentCase.submission_date)}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">Last Updated</span>
                  <span className="text-[13px] font-bold sm:font-semibold text-on-surface mt-0.5 tabular-nums">
                    {formatDisplayDate(currentCase.last_updated)}
                  </span>
                </div>
                {isClosed && (
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">Closed Date</span>
                    <span className="text-[13px] font-bold sm:font-semibold text-on-surface mt-0.5 tabular-nums">
                      {formatDisplayDate(currentCase.closed_date)}
                    </span>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Loading placeholder for meta strip */}
          {showLoading && (
            <div className="grid px-4 sm:px-6 lg:px-7 pb-4 border-t border-outline-variant/20 pt-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 case-skeleton">
              <div className="h-9 rounded skeleton" />
              <div className="h-9 rounded skeleton" />
              <div className="h-9 rounded skeleton" />
              <div className="h-9 rounded skeleton" />
              <div className="h-9 rounded skeleton" />
              <div className="h-9 rounded skeleton" />
            </div>
          )}
        </header>

        {/* ======================= DRAWER BODY ======================= */}
        <div className="drawer-scroll flex-1 px-4 sm:px-6 lg:px-7 py-5 overflow-y-auto" id="drawer-body">
          {showLoading ? (
            /* STATE 1: Desktop Case Loading Skeleton (5_desktop_loading_case.png) */
            <div className="flex flex-col gap-5 case-skeleton" id="case-loading-state">
              <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-6 flex flex-col gap-3">
                <div className="h-4 w-44 rounded skeleton" />
                <div className="h-24 rounded-lg skeleton" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="h-28 rounded-xl skeleton" />
                <div className="h-28 rounded-xl skeleton" />
                <div className="h-28 rounded-xl skeleton" />
              </div>
              <div className="h-20 rounded-xl skeleton" />
              <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-6 flex flex-col gap-3">
                <div className="h-4 w-40 rounded skeleton" />
                <div className="h-14 rounded-lg skeleton" />
                <div className="h-14 rounded-lg skeleton" />
                <div className="h-14 rounded-xl skeleton" />
              </div>
            </div>
          ) : showUnavailable ? (
            /* STATE 2: Desktop Case Unavailable (6_desktop_case_unavailable.png) */
            <div
              className="flex flex-col items-center justify-center gap-3 py-24 px-6 text-center bg-surface-container-lowest rounded-xl border border-rose-200 shadow-sm"
              id="case-missing-state"
            >
              <span className="w-14 h-14 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-700">
                <span className="material-symbols-outlined text-[28px]">folder_off</span>
              </span>
              <h3 className="text-base font-bold text-on-surface">This case record isn't available</h3>
              <p className="text-sm text-secondary max-w-sm">
                The case may have been reassigned, or it is no longer part of your advisory list. Return to the dashboard and reopen it from Assigned Matters.
              </p>
              <div className="flex items-center gap-2 mt-2">
                <button
                  onClick={loadFullCaseData}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm transition-all flex items-center gap-1.5"
                  type="button"
                >
                  <span className="material-symbols-outlined text-[16px]">refresh</span> Try again
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-outline-variant/40 text-secondary text-xs font-semibold hover:bg-surface-container transition-all"
                  type="button"
                >
                  Back to dashboard
                </button>
              </div>
            </div>
          ) : (
            /* Loaded State */
            <div className="flex flex-col gap-5 case-detail" id="case-loaded-state">
              {/* 1. CASE DESCRIPTION */}
              <section className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-secondary">description</span>
                  <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">Case Description</h3>
                </div>
                <div className="rounded-lg bg-surface-container-low border border-outline-variant/25 p-4">
                  <p className="text-sm text-on-surface leading-relaxed whitespace-pre-wrap">
                    {currentCase.case_description || 'No detailed description provided for this matter.'}
                  </p>
                </div>
              </section>

              {/* 2. CASE PARTICIPANTS */}
              <section className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[20px] text-secondary">groups</span>
                    <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">
                      Authorised Case Participants
                    </h3>
                  </div>
                  <span className="text-[11px] text-secondary">
                    From the case record · visible to participants of this case only
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {/* Client */}
                  <div className="rounded-lg border border-outline-variant/30 bg-surface-container-low/60 p-4 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">Client</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold">
                        Petitioner
                      </span>
                    </div>
                    <span className="text-sm font-bold text-on-surface mt-1 truncate">
                      {currentCase.client_name || 'Pro bono applicant'}
                    </span>
                    <span className="text-[11px] text-secondary">Pro bono applicant</span>
                  </div>

                  {/* Assigned Lawyer */}
                  <div className="rounded-lg border border-outline-variant/30 bg-surface-container-low/60 p-4 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">Assigned Lawyer</span>
                      <span className="px-2 py-0.5 rounded-full bg-surface-container border border-outline-variant/30 text-secondary text-[10px] font-semibold">
                        Counsel
                      </span>
                    </div>
                    <span className="text-sm font-bold text-on-surface mt-1 truncate">
                      {currentCase.lawyer_name || 'Unassigned'}
                    </span>
                    <span className="text-[11px] text-secondary">
                      {currentCase.lawyer_name ? 'Pro bono appointed counsel' : 'Awaiting assignment'}
                    </span>
                  </div>

                  {/* Legal Advisor (current user) */}
                  <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-4 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">
                        Legal Advisor (You)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-blue-200 text-blue-700 text-[10px] font-semibold">
                        Advisory
                      </span>
                    </div>
                    <span className="text-sm font-bold text-on-surface mt-1 truncate">
                      {advisorDisplayName}
                    </span>
                    <span className="text-[11px] text-secondary">Assigned legal advisor</span>
                  </div>
                </div>
                <p className="text-[11px] text-secondary flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[14px]">lock</span>
                  Confidential case information. Participant details come from this case record and are not shared outside it.
                </p>
              </section>

              {/* 3. ADMINISTRATOR REMARKS */}
              <section className="rounded-xl border border-amber-200 bg-amber-50/70 shadow-sm p-5 sm:p-6 flex flex-col gap-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[20px] text-amber-700">info</span>
                    <h3 className="text-sm font-bold text-amber-900 uppercase tracking-wider">Administrator Remarks</h3>
                  </div>
                  <span className="text-[11px] font-semibold text-amber-800">Read-only</span>
                </div>
                {currentCase.admin_remarks ? (
                  <p className="text-sm text-amber-900 leading-relaxed whitespace-pre-wrap">
                    {currentCase.admin_remarks}
                  </p>
                ) : (
                  <p className="text-sm text-amber-900/80 italic">No administrator remarks available.</p>
                )}
              </section>

              {/* 4. CASE STATUS HISTORY */}
              <section className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[20px] text-secondary">history</span>
                    <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">Case Status History</h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container border border-outline-variant/30 text-secondary text-[11px] font-semibold">
                    <span className="material-symbols-outlined text-[13px]">lock</span> Read-only record
                  </span>
                </div>

                {loading && history.length === 0 ? (
                  <div className="py-6 flex items-center justify-center text-xs text-secondary gap-2">
                    <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
                    <span>Loading status history...</span>
                  </div>
                ) : history.length === 0 ? (
                  <p className="text-sm text-secondary italic py-4">No status history available for this matter.</p>
                ) : (
                  <ol className="flex flex-col">
                    {history.map((h, index) => {
                      const isLast = index === history.length - 1;
                      return (
                        <li
                          key={h.history_id || index}
                          className={`relative pl-7 pb-5 border-l ${
                            isLast ? 'border-transparent pb-0' : 'border-outline-variant/40'
                          }`}
                        >
                          <span
                            className={`absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full ${getStatusDotClass(
                              h.new_status
                            )}`}
                          />
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {h.old_status && (
                                <>
                                  <span className="px-2 py-0.5 rounded-full bg-surface-container text-secondary border border-outline-variant/30 text-[11px] font-semibold">
                                    {h.old_status}
                                  </span>
                                  <span className="material-symbols-outlined text-[15px] text-secondary">
                                    arrow_forward
                                  </span>
                                </>
                              )}
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadgeClass(
                                  h.new_status
                                )}`}
                              >
                                {h.new_status}
                              </span>
                            </div>
                            <span className="text-[11px] text-secondary tabular-nums sm:ml-auto self-end sm:self-auto">
                              {formatDateTime(h.updated_at)}
                            </span>
                          </div>
                          <p className="text-[12px] text-secondary mt-1.5">
                            Updated by{' '}
                            <span className="font-semibold text-on-surface">
                              {h.updated_by_name || 'System'}
                            </span>
                            {h.status_changed_by_role && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-surface-container border border-outline-variant/25 text-[10px] font-semibold uppercase tracking-wide text-secondary">
                                {h.status_changed_by_role}
                              </span>
                            )}
                          </p>
                          {h.remarks && (
                            <p className="text-[12px] text-on-surface mt-1.5 leading-relaxed whitespace-pre-wrap break-words">
                              {h.remarks}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              {/* 5. CASE COMMUNICATION */}
              <AdvisorCaseCommunication
                caseId={caseId}
                caseNumber={currentCase.case_number}
                currentUser={currentUser}
                participants={{
                  client_user_id: currentCase.client_id,
                  client_name: currentCase.client_name,
                  lawyer_user_id: currentCase.lawyer_id,
                  lawyer_name: currentCase.lawyer_name,
                }}
                contacts={contacts}
                isCaseClosed={isClosed}
              />

              {/* 6. WHATSAPP CONTACT */}
              <section className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-5 sm:p-6 flex flex-col gap-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-emerald-700">chat</span>
                  <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">WhatsApp Contact</h3>
                </div>
                <p className="text-xs text-secondary leading-relaxed max-w-2xl">
                  Use WhatsApp for document and evidence exchange and for any communication that needs to happen outside
                  NyayaSanhita. WhatsApp conversations take place outside this portal and are not stored in the case record.
                </p>

                {clientContact || lawyerContact ? (
                  <div className="flex flex-col sm:flex-row gap-3" id="whatsapp-available">
                    {clientContact && (
                      <a
                        className="flex-1 flex items-center gap-3.5 px-4 py-3.5 rounded-xl border border-emerald-300/80 bg-emerald-50/50 hover:bg-emerald-100/60 transition-colors shadow-xs"
                        href={clientContact.whatsapp_url}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        <span className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <span className="material-symbols-outlined text-[20px]">chat</span>
                        </span>
                        <span className="flex flex-col min-w-0">
                          <span className="text-[13px] font-bold text-on-surface leading-tight">WhatsApp Client</span>
                          <span className="text-[11px] text-secondary truncate mt-0.5">
                            {clientContact.full_name}{getContactPhoneDisplay(clientContact)}
                          </span>
                        </span>
                        <span className="material-symbols-outlined text-[18px] text-secondary ml-auto shrink-0">
                          open_in_new
                        </span>
                      </a>
                    )}
                    {lawyerContact && (
                      <a
                        className="flex-1 flex items-center gap-3.5 px-4 py-3.5 rounded-xl border border-emerald-300/80 bg-emerald-50/50 hover:bg-emerald-100/60 transition-colors shadow-xs"
                        href={lawyerContact.whatsapp_url}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        <span className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <span className="material-symbols-outlined text-[20px]">chat</span>
                        </span>
                        <span className="flex flex-col min-w-0">
                          <span className="text-[13px] font-bold text-on-surface leading-tight">WhatsApp Lawyer</span>
                          <span className="text-[11px] text-secondary truncate mt-0.5">
                            {lawyerContact.full_name}{getContactPhoneDisplay(lawyerContact)}
                          </span>
                        </span>
                        <span className="material-symbols-outlined text-[18px] text-secondary ml-auto shrink-0">
                          open_in_new
                        </span>
                      </a>
                    )}
                  </div>
                ) : (
                  <div
                    className="flex flex-col items-center justify-center gap-1.5 py-10 px-6 text-center rounded-xl bg-surface-container-low/50 border border-outline-variant/30"
                    id="whatsapp-unavailable"
                  >
                    <span className="material-symbols-outlined text-[28px] text-secondary mb-1">phone_disabled</span>
                    <h4 className="text-sm font-bold text-on-surface">No WhatsApp contact on record</h4>
                    <p className="text-xs text-secondary max-w-md">
                      No WhatsApp number has been recorded for the participants of this case. Continue in the case
                      conversation above.
                    </p>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>

        {/* ======================= DRAWER FOOTER ======================= */}
        <footer className="shrink-0 border-t border-outline-variant/30 bg-surface-container-lowest px-4 sm:px-6 lg:px-7 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-secondary text-[11px] sm:text-xs min-w-0">
            <span className="material-symbols-outlined text-[16px] shrink-0">lock</span>
            <span className="truncate">Confidential case information · advisory access only</span>
          </div>
          <button
            type="button"
            aria-label="Close case record"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm transition-all shrink-0"
          >
            Close case record
          </button>
        </footer>
      </section>
    </div>
  );
}
