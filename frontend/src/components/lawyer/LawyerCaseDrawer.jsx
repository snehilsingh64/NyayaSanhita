import { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '../../services/api';
import LawyerCaseCommunication from './LawyerCaseCommunication';

export default function LawyerCaseDrawer({
  caseItem: initialCase,
  caseId: propCaseId,
  currentUser,
  verification,
  onClose,
  onCaseUpdated,
}) {
  const caseId = propCaseId || initialCase?.case_id;

  const [caseDetails, setCaseDetails] = useState(initialCase || null);
  const [loading, setLoading] = useState(!initialCase);
  const [error, setError] = useState('');

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const [contacts, setContacts] = useState([]);

  // Case action state
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  const [declineError, setDeclineError] = useState('');
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [closeRemarks, setCloseRemarks] = useState('');

  // Load all case data
  const loadCaseData = useCallback(async () => {
    if (!caseId) return;

    try {
      setLoading(true);
      setError('');
      setHistoryLoading(true);
      setHistoryError('');

      const [caseRes, historyRes, contactsRes] = await Promise.allSettled([
        api.getCase(caseId),
        api.caseStatusHistory(caseId),
        api.whatsappContacts(caseId),
      ]);

      if (caseRes.status === 'fulfilled' && caseRes.value.case) {
        setCaseDetails(caseRes.value.case);
      } else if (caseRes.status === 'rejected') {
        setError(caseRes.reason?.message || 'Failed to load case details.');
      } else if (!caseRes.value?.case && !initialCase) {
        setCaseDetails(null);
      }

      if (historyRes.status === 'fulfilled') {
        setHistory(historyRes.value.history || []);
      } else {
        setHistoryError(historyRes.reason?.message || 'Failed to load case history.');
      }

      if (contactsRes.status === 'fulfilled') {
        setContacts(contactsRes.value.contacts || []);
      }
    } catch (err) {
      setError(err.message || 'An unexpected error occurred while loading case data.');
    } finally {
      setLoading(false);
      setHistoryLoading(false);
    }
  }, [caseId, initialCase]);

  useEffect(() => {
    loadCaseData();
  }, [loadCaseData]);

  // Handle ESC key to close drawer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Handle case status transitions
  const handleStatusUpdate = async (newStatus, remarksText) => {
    try {
      setActionLoading(true);
      setActionError('');
      setActionSuccess('');

      const res = await api.updateCaseStatus(caseId, {
        status: newStatus,
        remarks: remarksText,
      });

      setActionSuccess(`Case status updated to "${newStatus}".`);

      if (res.case) {
        setCaseDetails(res.case);
      } else {
        const refreshed = await api.getCase(caseId);
        if (refreshed.case) setCaseDetails(refreshed.case);
      }

      // Refresh case status history audit trail
      try {
        const histRes = await api.caseStatusHistory(caseId);
        if (histRes.history) {
          setHistory(histRes.history);
        }
      } catch (histErr) {
        console.error('Failed to reload history after status update:', histErr);
      }

      setShowDeclineModal(false);
      setDeclineReason('');
      setShowCloseConfirm(false);
      setCloseRemarks('');

      // Refresh parent caseload / KPIs
      if (onCaseUpdated) {
        onCaseUpdated();
      }
    } catch (err) {
      setActionError(err.message || 'Failed to update case status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeclineSubmit = (e) => {
    e.preventDefault();
    if (!declineReason.trim()) {
      setDeclineError('Please provide a reason for declining this assignment.');
      return;
    }
    setDeclineError('');
    handleStatusUpdate('Rejected', declineReason.trim());
  };

  const handleCloseSubmit = (e) => {
    e.preventDefault();
    handleStatusUpdate('Closed', closeRemarks.trim() || 'Matter concluded.');
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const clientContact = useMemo(() => {
    return contacts.find((c) => c.role === 'Client') || null;
  }, [contacts]);

  const advisorContact = useMemo(() => {
    return contacts.find((c) => c.role === 'Advisor' || c.role === 'Legal Advisor') || null;
  }, [contacts]);

  const hasAdvisor = Boolean(
    caseDetails?.advisor_name && caseDetails.advisor_name !== 'Unassigned'
  );

  const isClosed = caseDetails?.status === 'Closed';

  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case 'High':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Low':
        return 'bg-slate-100 text-slate-600 border-slate-300';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  const getStatusBadgeClass = (status) => {
    if (status === 'Closed') {
      return 'bg-slate-100 text-slate-600 border-slate-300';
    }
    return 'bg-blue-50 text-blue-700 border-blue-200';
  };

  return (
    <div
      className="fixed inset-0 z-40 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-inspection-heading"
    >
      {/* Modal Backdrop Layer */}
      <div
        id="modal-backdrop"
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2.5px] transition-opacity cursor-pointer z-40"
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Right-Side Inspection Drawer */}
      <section
        id="drawer"
        data-purpose="lawyer-inspection-drawer"
        className="fixed inset-y-0 right-0 z-50 bg-white shadow-2xl flex flex-col border-l border-slate-200 overflow-hidden w-full md:w-[70%] max-w-5xl transition-[width] duration-200"
      >
        {/* =====================================================================
            DRAWER HEADER
        ===================================================================== */}
        {loading ? (
          <header id="drawer-header" className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex-shrink-0 animate-pulse">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-2">
                <div className="h-4 w-56 bg-slate-200 rounded"></div>
                <div className="h-5 w-72 bg-slate-200 rounded"></div>
                <div className="h-3 w-80 bg-slate-100 rounded"></div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="p-1.5 rounded-lg text-slate-300"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 mt-4 pt-3 border-t border-slate-100">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="h-2.5 w-14 bg-slate-100 rounded"></div>
                  <div className="h-3.5 w-20 bg-slate-200 rounded"></div>
                </div>
              ))}
            </div>
          </header>
        ) : error ? (
          <header id="drawer-header" className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex-shrink-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center text-[10px] font-bold tracking-wider uppercase text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  CASE INSPECTION • RESTRICTED ADVOCATE ACCESS
                </span>
                <h1 className="text-lg font-semibold text-slate-900 mt-2" id="case-inspection-heading">
                  Case Inspection
                </h1>
              </div>
              <button
                id="close-drawer-x"
                type="button"
                onClick={onClose}
                aria-label="Close Inspection Drawer"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </header>
        ) : !caseDetails ? (
          <header id="drawer-header" className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex-shrink-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center text-[10px] font-bold tracking-wider uppercase text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  CASE INSPECTION • RESTRICTED ADVOCATE ACCESS
                </span>
                <h1 className="text-lg font-semibold text-slate-900 mt-2" id="case-inspection-heading">
                  Case Unavailable
                </h1>
              </div>
              <button
                id="close-drawer-x"
                type="button"
                onClick={onClose}
                aria-label="Close Inspection Drawer"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </header>
        ) : (
          <header id="drawer-header" className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex-shrink-0">
            <div className="flex items-start justify-between gap-3 sm:gap-4 flex-wrap">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="inline-flex items-center text-[10px] font-bold tracking-wider uppercase text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                    CASE INSPECTION • RESTRICTED ADVOCATE ACCESS
                  </span>
                  {caseDetails.is_confidential === 1 || caseDetails.is_confidential === true ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      <svg className="w-3 h-3 text-amber-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" clipRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" />
                      </svg>
                      <span>Confidential Case</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      Standard Case
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-lg sm:text-xl font-mono font-bold text-slate-900 tracking-tight">
                    {caseDetails.case_number}
                  </span>
                  <h1 className="text-base sm:text-lg font-semibold text-slate-900" id="case-inspection-heading">
                    {caseDetails.case_title}
                  </h1>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Case information is restricted to authorized participants.
                </p>
              </div>

              {/* Status and Priority Badges & Close Button */}
              <div className="flex items-center gap-2 shrink-0">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusBadgeClass(caseDetails.status)}`}>
                  ● {caseDetails.status}
                </span>
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getPriorityBadgeClass(caseDetails.priority)}`}>
                  {caseDetails.priority} Priority
                </span>
                <button
                  id="close-drawer-x"
                  type="button"
                  onClick={onClose}
                  className="p-1.5 ml-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  title="Close Inspection (Esc)"
                  aria-label="Close Inspection Drawer"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Horizontal Compact Information Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-x-4 gap-y-3 mt-4 pt-3 border-t border-slate-100 text-xs">
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Category</p>
                <p className="font-medium text-slate-800 mt-0.5 truncate">{caseDetails.case_category || '—'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Priority</p>
                <p className={`font-medium mt-0.5 ${caseDetails.priority === 'High' ? 'text-rose-600' : caseDetails.priority === 'Medium' ? 'text-amber-700' : 'text-slate-700'}`}>
                  {caseDetails.priority || '—'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Status</p>
                <p className={`font-medium mt-0.5 ${isClosed ? 'text-slate-600' : 'text-blue-700'}`}>
                  {caseDetails.status || '—'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">District &amp; State</p>
                <p className="font-medium text-slate-800 mt-0.5 truncate">
                  {caseDetails.district ? `${caseDetails.district}, ${caseDetails.state}` : caseDetails.state || '—'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  {isClosed ? 'Closed Date' : 'Last Updated'}
                </p>
                <p className="font-medium text-slate-800 mt-0.5">
                  {formatDate(isClosed && caseDetails.closed_date ? caseDetails.closed_date : caseDetails.last_updated || caseDetails.submission_date)}
                </p>
              </div>
            </div>
          </header>
        )}

        {/* =====================================================================
            DRAWER BODY
        ===================================================================== */}
        <div id="drawer-body" data-drawer-body className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6 bg-slate-50/70">
          {loading ? (
            /* LOADING STATE SKELETONS */
            <>
              <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm animate-pulse space-y-3">
                <div className="h-3 w-1/3 bg-slate-200 rounded"></div>
                <div className="space-y-2">
                  <div className="h-3 w-full bg-slate-200 rounded"></div>
                  <div className="h-3 w-full bg-slate-200 rounded"></div>
                  <div className="h-3 w-2/3 bg-slate-200 rounded"></div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm animate-pulse">
                <div className="h-3 w-1/4 bg-slate-200 rounded mb-3"></div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="h-24 bg-slate-100 rounded-lg"></div>
                  <div className="h-24 bg-slate-100 rounded-lg"></div>
                  <div className="h-24 bg-slate-100 rounded-lg"></div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm animate-pulse h-40"></div>
              <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm animate-pulse h-56"></div>
            </>
          ) : error ? (
            /* ERROR STATE */
            <div className="h-full min-h-[50vh] flex flex-col items-center justify-center text-center gap-3 px-6">
              <svg className="w-9 h-9 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="text-sm font-semibold text-slate-700">Couldn't load this case</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                {error || 'Something went wrong while fetching case details from the server. Your session and permissions are unaffected.'}
              </p>
              <button
                id="retry-btn"
                type="button"
                onClick={loadCaseData}
                className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h5M20 20v-5h-5M5.5 9a7 7 0 0112.6-2.6M18.5 15a7 7 0 01-12.6 2.6" />
                </svg>
                <span>Retry</span>
              </button>
            </div>
          ) : !caseDetails ? (
            /* EMPTY STATE */
            <div className="h-full min-h-[50vh] flex flex-col items-center justify-center text-center gap-3 px-6">
              <svg className="w-9 h-9 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
              </svg>
              <h3 className="text-sm font-semibold text-slate-700">No case data available</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                This case record could not be found, or you may not have authorized access to inspect it. Return to your dashboard and select an assigned case.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition-colors"
              >
                Close Drawer
              </button>
            </div>
          ) : (
            /* FULL LOADED CASE CONTENT */
            <>
              {/* STATUS ACTION FEEDBACK ALERTS */}
              {actionError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5 text-xs text-rose-800">
                  <svg className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="flex-1">
                    <p className="font-semibold">Action Failed</p>
                    <p className="text-rose-700 mt-0.5">{actionError}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActionError('')}
                    className="text-rose-500 hover:text-rose-700 p-0.5"
                    aria-label="Dismiss error"
                  >
                    ✕
                  </button>
                </div>
              )}

              {actionSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-2.5 text-xs text-emerald-800">
                  <svg className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                  <div className="flex-1">
                    <p className="font-semibold">Status Updated</p>
                    <p className="text-emerald-700 mt-0.5">{actionSuccess}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActionSuccess('')}
                    className="text-emerald-500 hover:text-emerald-700 p-0.5"
                    aria-label="Dismiss success"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* LAWYER WORKFLOW ACTION SECTION */}
              {caseDetails.status === 'Lawyer Selected' && (
                <section aria-label="Action Required" className="bg-amber-50/70 border border-amber-200 rounded-lg p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-white text-xs font-bold">!</span>
                        <h2 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                          Pro Bono Assignment — Action Required
                        </h2>
                      </div>
                      <p className="text-xs text-amber-800 mt-1">
                        You have been selected for this pro bono case. Review the details below and choose whether to accept representation or decline.
                      </p>
                    </div>
                  </div>

                  {!showDeclineModal ? (
                    <div className="flex items-center gap-2.5 mt-3 pt-3 border-t border-amber-200/80">
                      <button
                        type="button"
                        id="accept-case-btn"
                        disabled={actionLoading}
                        onClick={() => handleStatusUpdate('Accepted', 'Representation accepted by assigned Lawyer.')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {actionLoading ? (
                          <>
                            <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                            </svg>
                            <span>Updating...</span>
                          </>
                        ) : (
                          <>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                            </svg>
                            <span>Accept Case</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        id="decline-case-btn"
                        disabled={actionLoading}
                        onClick={() => {
                          setShowDeclineModal(true);
                          setDeclineError('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        <span>Decline Case</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleDeclineSubmit} className="mt-3 pt-3 border-t border-amber-200/80 space-y-2.5">
                      <label htmlFor="decline-reason-input" className="block text-xs font-semibold text-rose-900">
                        Reason for declining representation <span className="text-rose-600">*</span>
                      </label>
                      <textarea
                        id="decline-reason-input"
                        rows={2}
                        value={declineReason}
                        onChange={(e) => {
                          setDeclineReason(e.target.value);
                          if (declineError) setDeclineError('');
                        }}
                        placeholder="Please state why you cannot take this case (e.g. conflict of interest, jurisdictional mismatch, capacity limits)..."
                        className="w-full text-xs p-2.5 rounded border border-rose-300 focus:outline-none focus:ring-1 focus:ring-rose-500 bg-white"
                        disabled={actionLoading}
                      />
                      {declineError && (
                        <p className="text-[11px] text-rose-600 font-medium">{declineError}</p>
                      )}
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          id="confirm-decline-btn"
                          disabled={actionLoading}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {actionLoading ? 'Declining...' : 'Confirm Decline'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowDeclineModal(false);
                            setDeclineReason('');
                            setDeclineError('');
                          }}
                          disabled={actionLoading}
                          className="px-3 py-1.5 rounded-md bg-white border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </section>
              )}

              {caseDetails.status === 'Accepted' && (
                <section aria-label="Start Legal Work" className="bg-blue-50/70 border border-blue-200 rounded-lg p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-600 text-white text-xs font-bold">✓</span>
                        <h2 className="text-xs font-bold uppercase tracking-wider text-blue-900">
                          Representation Accepted — Ready to Begin
                        </h2>
                      </div>
                      <p className="text-xs text-blue-800 mt-1">
                        You have accepted representation for this pro bono matter. Click below to transition this case to active status when legal drafting and engagement begins.
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-blue-200/80">
                    <button
                      type="button"
                      id="start-work-btn"
                      disabled={actionLoading}
                      onClick={() => handleStatusUpdate('In Progress', 'Active legal representation started by assigned Lawyer.')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {actionLoading ? (
                        <>
                          <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                          </svg>
                          <span>Updating...</span>
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span>Start Work</span>
                        </>
                      )}
                    </button>
                  </div>
                </section>
              )}

              {caseDetails.status === 'In Progress' && (
                <section aria-label="Conclude Case" className="bg-slate-50 border border-slate-200 rounded-lg p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block animate-pulse"></span>
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                          Active Representation In Progress
                        </h2>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        This matter is currently active. When all proceedings, hearings, or legal documentation are finished, you may conclude and close the case.
                      </p>
                    </div>
                  </div>

                  {!showCloseConfirm ? (
                    <div className="mt-3 pt-3 border-t border-slate-200">
                      <button
                        type="button"
                        id="conclude-close-btn"
                        disabled={actionLoading}
                        onClick={() => setShowCloseConfirm(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                        </svg>
                        <span>Conclude &amp; Close</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleCloseSubmit} className="mt-3 pt-3 border-t border-slate-200 space-y-2.5">
                      <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900">
                        <p className="font-semibold">Confirm Case Conclusion</p>
                        <p className="text-amber-800 mt-0.5">
                          Closing this case marks the legal work as completed and archives the case status to Closed.
                        </p>
                      </div>
                      <label htmlFor="close-remarks-input" className="block text-xs font-semibold text-slate-700">
                        Final Remarks / Outcome Summary (Optional)
                      </label>
                      <input
                        id="close-remarks-input"
                        type="text"
                        value={closeRemarks}
                        onChange={(e) => setCloseRemarks(e.target.value)}
                        placeholder="e.g., Matter resolved in court / Bail granted / Settlement reached."
                        className="w-full text-xs p-2.5 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-500 bg-white"
                        disabled={actionLoading}
                      />
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          id="confirm-close-btn"
                          disabled={actionLoading}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-slate-900 hover:bg-black text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {actionLoading ? 'Closing...' : 'Confirm & Close Case'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowCloseConfirm(false);
                            setCloseRemarks('');
                          }}
                          disabled={actionLoading}
                          className="px-3 py-1.5 rounded-md bg-white border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </section>
              )}

              {caseDetails.status === 'Closed' && (
                <div className="bg-slate-100 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-slate-500"></span>
                    <span className="font-semibold">Case Concluded &amp; Closed</span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {caseDetails.closed_date ? `Closed on ${formatDate(caseDetails.closed_date)}` : 'Read-only archived'}
                  </span>
                </div>
              )}

              {caseDetails.status === 'Rejected' && (
                <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-xs text-rose-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    <span className="font-semibold">Case Declined</span>
                  </div>
                  <span className="text-[11px] text-rose-600">
                    Representation was declined.
                  </span>
                </div>
              )}

              {/* SECTION 1: Case Description */}
              <section aria-labelledby="desc-heading" className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2.5 pb-2 border-b border-slate-100 text-slate-500">
                  <svg className="w-4 h-4 text-slate-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700" id="desc-heading">
                    Case Description
                  </h2>
                </div>
                <div className="text-sm text-slate-700 leading-relaxed font-normal bg-slate-50 p-3.5 rounded border border-slate-200/80 space-y-3 whitespace-pre-wrap break-words">
                  {caseDetails.case_description || 'No case description provided.'}
                </div>
              </section>

              {/* SECTION 2: Authorized Case Participants */}
              <section aria-labelledby="participants-heading" className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-100 text-slate-500">
                  <svg className="w-4 h-4 text-slate-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700" id="participants-heading">
                    Authorized Case Participants
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Participant 1: Client */}
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1.5 gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-600">Client</span>
                        <span className="text-[10px] font-medium bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded shrink-0">
                          Direct Client
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{caseDetails.client_name || 'Client'}</p>
                      <p className="text-xs text-slate-500 mt-0.5">Pro Bono Petitioner / Applicant</p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/80 text-[11px] text-slate-600 flex items-center">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-1.5"></span>
                      <span>Identity Verified</span>
                    </div>
                  </div>

                  {/* Participant 2: Legal Advisor */}
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1.5 gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-600">Legal Advisor</span>
                        <span
                          className={`text-[10px] font-medium px-1.5 py-0.5 rounded shrink-0 ${
                            hasAdvisor
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {hasAdvisor ? 'Active Advisory' : 'Unassigned'}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">
                        {hasAdvisor ? caseDetails.advisor_name : 'Unassigned'}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {hasAdvisor ? 'Assigned Legal Advisor' : 'No advisor is available for this case.'}
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/80 text-[11px] text-slate-600">
                      {hasAdvisor ? 'Advisory Role' : '—'}
                    </div>
                  </div>

                  {/* Participant 3: Assigned Advocate (You) */}
                  <div className="p-3 rounded-lg border border-blue-200 bg-blue-50/40 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1.5 gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-blue-700">
                          Assigned Advocate (You)
                        </span>
                        <span className="text-[10px] font-medium bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded shrink-0">
                          Counsel of Record
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">
                        {caseDetails.lawyer_name || (currentUser?.full_name ? `Adv. ${currentUser.full_name}` : 'Advocate')}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">Pro Bono Appointed Counsel</p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-blue-100 text-[11px] text-slate-600">
                      <span className="font-mono">
                        {verification?.bar_registration_no ? `Bar: ${verification.bar_registration_no}` : 'Verified Advocate'}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* SECTION 3: Admin Remarks (Read-Only) */}
              <section aria-labelledby="admin-remarks-heading" className="bg-amber-50/60 border border-amber-200/80 rounded-lg p-3.5 shadow-sm">
                <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-amber-900 font-bold text-xs uppercase tracking-wider">
                    <svg className="w-3.5 h-3.5 text-amber-700 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" clipRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" />
                    </svg>
                    <span id="admin-remarks-heading">Admin Remarks</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] text-amber-800 font-medium">
                    <svg className="w-3 h-3 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>Read-Only Administrative Note</span>
                  </span>
                </div>
                <p className={`text-xs ${caseDetails.admin_remarks ? 'text-amber-900/90' : 'text-amber-800/70 italic'} leading-normal`}>
                  {caseDetails.admin_remarks || 'No administrative remarks provided.'}
                </p>
              </section>

              {/* SECTION 4: Document & Evidence Exchange */}
              <section aria-labelledby="doc-exchange-heading" className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-1.5 text-emerald-700">
                  <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2zM12.05 20.2c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.204 8.204 0 01-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 012.41 5.83c.02 4.54-3.68 8.23-8.23 8.23z" />
                  </svg>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-900" id="doc-exchange-heading">
                    Document &amp; Evidence Exchange
                  </h2>
                </div>
                <p className="text-xs text-emerald-900/90 leading-relaxed mb-3.5">
                  Document and evidence exchange is handled through WhatsApp. The web portal supports text-only case communication.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  {/* Client WhatsApp Button */}
                  {clientContact?.whatsapp_url ? (
                    <a
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
                      href={clientContact.whatsapp_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                        <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2zM12.05 20.2c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.204 8.204 0 01-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 012.41 5.83c.02 4.54-3.68 8.23-8.23 8.23z" />
                      </svg>
                      <span>WhatsApp {caseDetails.client_name}</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white border border-dashed border-emerald-300 text-emerald-800/60 text-xs font-medium">
                      No WhatsApp contact on file for {caseDetails.client_name}
                    </span>
                  )}

                  {/* Legal Advisor WhatsApp Button - Only when advisor exists */}
                  {hasAdvisor && (
                    advisorContact?.whatsapp_url ? (
                      <a
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white border border-emerald-300 hover:bg-emerald-100/50 text-emerald-900 text-xs font-semibold transition-colors"
                        href={advisorContact.whatsapp_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                          <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2zM12.05 20.2c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.204 8.204 0 01-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 012.41 5.83c.02 4.54-3.68 8.23-8.23 8.23z" />
                        </svg>
                        <span>WhatsApp {caseDetails.advisor_name}</span>
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white border border-dashed border-emerald-300 text-emerald-800/60 text-xs font-medium">
                        No WhatsApp contact on file for the advisor
                      </span>
                    )
                  )}
                </div>
              </section>

              {/* SECTION 5: Case Communication (In-App Text Only) */}
              <LawyerCaseCommunication
                caseId={caseId}
                currentUser={currentUser}
                caseItem={caseDetails}
                contacts={contacts}
              />

              {/* SECTION 6: Case Status History (Read-Only) */}
              <section aria-labelledby="status-history-heading" className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100 gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-slate-500">
                    <svg className="w-4 h-4 text-slate-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700" id="status-history-heading">
                      Case Status History
                    </h2>
                  </div>
                  <span className="text-[10px] text-slate-500">Audit Trail (Read-Only)</span>
                </div>

                {historyLoading ? (
                  <div className="py-6 text-center text-slate-400 text-xs">
                    Loading status audit trail...
                  </div>
                ) : historyError ? (
                  <div className="p-3 bg-red-50 text-red-700 text-xs rounded">
                    {historyError}
                  </div>
                ) : history.length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-2">No status changes recorded yet.</p>
                ) : (
                  <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {history.map((entry, index) => {
                      const isCurrent = index === 0;
                      return (
                        <div key={entry.history_id || index} className="relative">
                          <span
                            className={`absolute -left-6 top-1 w-3 h-3 rounded-full ${
                              isCurrent ? 'bg-blue-600 ring-4 ring-blue-100' : 'bg-slate-400'
                            }`}
                          ></span>
                          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-xs">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`font-bold ${isCurrent ? 'text-blue-700' : 'text-slate-900'}`}>
                                {entry.old_status ? `${entry.old_status} → ` : ''}{entry.new_status}
                              </span>
                              <span className="text-[10px] text-slate-500">
                                Updated by: {entry.updated_by_name || 'System'} · {entry.status_changed_by_role || 'System'}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-500 font-medium">
                              {formatDateTime(entry.updated_at)}
                            </span>
                          </div>
                          {entry.remarks && (
                            <p className={`text-xs text-slate-700 mt-1 ${isCurrent ? 'bg-slate-50 p-2 rounded border border-slate-200/60' : ''}`}>
                              {entry.remarks}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        {/* =====================================================================
            DRAWER FOOTER
        ===================================================================== */}
        <footer
          id="drawer-footer"
          className="bg-white border-t border-slate-200 px-4 sm:px-6 py-3 flex-shrink-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-500"
        >
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Restricted record access: All inquiries &amp; chat updates are logged to the case audit stream.</span>
          </div>
          <button
            id="close-drawer-footer-btn"
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-slate-700 hover:text-slate-900 px-3 py-1.5 rounded border border-slate-300 hover:bg-slate-50 transition-colors shrink-0"
          >
            Close Drawer
          </button>
        </footer>
      </section>
    </div>
  );
}
