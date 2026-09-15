import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import LawyerCaseCommunication from './LawyerCaseCommunication';

export default function LawyerCaseDrawer({
  caseItem,
  currentUser,
  verification,
  onClose,
}) {
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [contacts, setContacts] = useState([]);

  // Fetch status history and WhatsApp contacts
  useEffect(() => {
    if (!caseItem?.case_id) return;

    let isMounted = true;
    const loadDetails = async () => {
      try {
        setHistoryLoading(true);
        setHistoryError('');
        const [historyRes, contactsRes] = await Promise.all([
          api.caseStatusHistory(caseItem.case_id),
          api.whatsappContacts(caseItem.case_id),
        ]);

        if (isMounted) {
          setHistory(historyRes.history || []);
          setContacts(contactsRes.contacts || []);
        }
      } catch (err) {
        if (isMounted) {
          setHistoryError(err.message || 'Failed to load case status history.');
        }
      } finally {
        if (isMounted) {
          setHistoryLoading(false);
        }
      }
    };

    loadDetails();
    return () => {
      isMounted = false;
    };
  }, [caseItem?.case_id]);

  // Handle ESC key to close drawer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!caseItem) return null;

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

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'In Progress':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Accepted':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Lawyer Selected':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'Under Review':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Closed':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'Rejected':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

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

  return (
    <div className="fixed inset-0 z-40 overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="case-inspection-heading">
      {/* Modal Backdrop Layer */}
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2.5px] transition-opacity cursor-pointer"
        aria-hidden="true"
        onClick={onClose}
      ></div>

      {/* Right Side Inspection Drawer */}
      <section
        className="w-full max-w-4xl fixed inset-y-0 right-0 z-50 bg-white shadow-2xl flex flex-col border-l border-slate-200 overflow-hidden transition-transform duration-300 ease-in-out"
        data-purpose="lawyer-inspection-drawer"
      >
        {/* Drawer Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="inline-flex items-center text-[10px] font-bold tracking-wider uppercase text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  CASE INSPECTION • RESTRICTED ADVOCATE ACCESS
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  <svg className="w-3 h-3 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd"></path>
                  </svg>
                  {caseItem.is_confidential ? 'Confidential Case' : 'Standard Case'}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-xl font-mono font-bold text-slate-900">{caseItem.case_number}</span>
                <h1 className="text-lg font-semibold text-slate-900" id="case-inspection-heading">
                  {caseItem.case_title}
                </h1>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Case information is restricted to authorized participants. Status information is read-only.
              </p>
            </div>

            {/* Badges and Close Action */}
            <div className="flex items-center gap-2 shrink-0">
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusBadgeClass(caseItem.status)}`}>
                ● {caseItem.status}
              </span>
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getPriorityBadgeClass(caseItem.priority)}`}>
                {caseItem.priority} Priority
              </span>
              <button
                type="button"
                className="p-1.5 ml-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600"
                title="Close Inspection (Esc)"
                aria-label="Close Inspection Drawer"
                onClick={onClose}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                </svg>
              </button>
            </div>
          </div>

          {/* Case Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mt-4 pt-3 border-t border-slate-100 text-xs">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Category</p>
              <p className="font-medium text-slate-800 mt-0.5 truncate">{caseItem.case_category || '—'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Priority</p>
              <p className={`font-semibold mt-0.5 ${caseItem.priority === 'High' ? 'text-rose-600' : caseItem.priority === 'Medium' ? 'text-amber-700' : 'text-slate-700'}`}>
                {caseItem.priority || '—'}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Status</p>
              <p className="font-medium text-blue-700 mt-0.5 truncate">{caseItem.status || '—'}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">District &amp; State</p>
              <p className="font-medium text-slate-800 mt-0.5 truncate">
                {caseItem.district ? `${caseItem.district}, ${caseItem.state}` : caseItem.state || '—'}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Submitted</p>
              <p className="font-medium text-slate-800 mt-0.5">{formatDate(caseItem.submission_date)}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                {caseItem.status === 'Closed' && caseItem.closed_date ? 'Closed Date' : 'Last Updated'}
              </p>
              <p className="font-medium text-slate-800 mt-0.5">
                {formatDate(caseItem.status === 'Closed' && caseItem.closed_date ? caseItem.closed_date : caseItem.last_updated)}
              </p>
            </div>
          </div>
        </header>

        {/* Scrollable Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 bg-slate-50/70">
          {/* Section: Case Description */}
          <section aria-labelledby="desc-heading" className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2.5 pb-2 border-b border-slate-100">
              <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
              </svg>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700" id="desc-heading">
                Case Description
              </h2>
            </div>
            <div className="text-sm text-slate-700 leading-relaxed font-normal bg-slate-50 p-3.5 rounded border border-slate-200/80 whitespace-pre-wrap">
              {caseItem.case_description || 'No description provided.'}
            </div>
          </section>

          {/* Section: Authorized Case Participants */}
          <section aria-labelledby="participants-heading" className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-100">
              <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
              </svg>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700" id="participants-heading">
                Authorized Case Participants
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Client Card */}
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-slate-600">Client</span>
                    <span className="text-[10px] font-medium bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">Direct Client</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{caseItem.client_name || 'Client'}</p>
                  <p className="text-xs text-slate-500 mt-0.5">Pro Bono Petitioner / Applicant</p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-200/80 text-[11px] text-slate-600 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
                  Identity Verified
                </div>
              </div>

              {/* Legal Advisor Card */}
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-slate-600">Legal Advisor</span>
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${
                      caseItem.advisor_name
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-100'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}>
                      {caseItem.advisor_name ? 'Active Advisory' : 'Unassigned'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {caseItem.advisor_name || '—'}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {caseItem.advisor_name ? 'Assigned Legal Advisor' : 'No advisor assigned to this matter'}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-200/80 text-[11px] text-slate-600">
                  {caseItem.advisor_name ? 'Advisory Role' : '—'}
                </div>
              </div>

              {/* Assigned Advocate (Current User) Card */}
              <div className="p-3 rounded-lg border border-blue-200 bg-blue-50/40 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-blue-700">Assigned Advocate (You)</span>
                    <span className="text-[10px] font-medium bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded">Counsel of Record</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {caseItem.lawyer_name || `Adv. ${currentUser.full_name}`}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">Pro Bono Appointed Counsel</p>
                </div>
                <div className="mt-3 pt-2 border-t border-blue-100 text-[11px] text-slate-600 font-mono">
                  {verification?.bar_registration_no ? `Bar: ${verification.bar_registration_no}` : 'Verified Advocate'}
                </div>
              </div>
            </div>
          </section>

          {/* Section: Admin Remarks (Read-Only) */}
          {caseItem.admin_remarks ? (
            <section aria-labelledby="admin-remarks-heading" className="bg-amber-50/60 border border-amber-200/80 rounded-lg p-3.5 shadow-sm">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5 text-amber-900 font-bold text-xs uppercase tracking-wider">
                  <svg className="w-3.5 h-3.5 text-amber-700" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"></path>
                  </svg>
                  <span id="admin-remarks-heading">Admin Remarks</span>
                </div>
                <span className="text-[10px] text-amber-800 font-medium">Read-Only Administrative Note</span>
              </div>
              <p className="text-xs text-amber-900/90 leading-normal">
                {caseItem.admin_remarks}
              </p>
            </section>
          ) : (
            <section className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-500">
              <span className="font-semibold text-slate-600">Admin Remarks:</span> —
            </section>
          )}

          {/* Section: Case Communication (In-App Text Only) */}
          <LawyerCaseCommunication caseId={caseItem.case_id} currentUser={currentUser} />

          {/* Section: Document & Evidence Exchange (WhatsApp External) */}
          <section aria-labelledby="doc-exchange-heading" className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-1.5">
              <svg className="w-4 h-4 text-emerald-700" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2zM12.05 20.2c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.204 8.204 0 01-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 012.41 5.83c.02 4.54-3.68 8.23-8.23 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43s-.56-1.34-.76-1.84c-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.44.06-.66.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.12.17 1.77 2.71 4.3 3.79.6.26 1.07.41 1.44.53.61.2 1.16.17 1.6.1.49-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.07-.1-.23-.16-.48-.28z"></path>
              </svg>
              <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-900" id="doc-exchange-heading">
                Document &amp; Evidence Exchange
              </h2>
            </div>
            <p className="text-xs text-emerald-900/90 leading-relaxed mb-3.5">
              The NyayaSanhita web portal does not support in-app document upload or file storage. Use WhatsApp direct communication with verified participants to exchange case documents, notices, and evidentiary photos.
            </p>

            {/* WhatsApp Action Buttons */}
            {contacts.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No external WhatsApp contacts available for this case.</p>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                {contacts.map((contact) => (
                  <a
                    key={contact.user_id}
                    href={contact.whatsapp_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2z"></path>
                    </svg>
                    <span>
                      WhatsApp {contact.role === 'Client' ? 'Client' : 'Legal Advisor'} ({contact.full_name})
                    </span>
                  </a>
                ))}
              </div>
            )}
          </section>

          {/* Section: Case Status History (Read-Only Timeline) */}
          <section aria-labelledby="status-history-heading" className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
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
                  const isLatest = index === 0;
                  return (
                    <div key={entry.history_id} className="relative group">
                      <span
                        className={`absolute -left-6 top-1 w-3 h-3 rounded-full ring-4 ${
                          isLatest
                            ? 'bg-blue-600 ring-blue-100'
                            : 'bg-slate-400 ring-slate-100'
                        }`}
                      ></span>
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between text-xs gap-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`font-bold uppercase tracking-wider text-[11px] ${isLatest ? 'text-blue-700' : 'text-slate-800'}`}>
                            {entry.old_status ? `${entry.old_status} → ` : ''}{entry.new_status}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            Updated by: {entry.updated_by_name || 'System'} ({entry.status_changed_by_role || 'System'})
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 font-medium">
                          {formatDateTime(entry.updated_at)}
                        </span>
                      </div>
                      {entry.remarks && (
                        <p className="text-xs text-slate-700 mt-1 bg-slate-50 p-2 rounded border border-slate-200/60 leading-relaxed">
                          {entry.remarks}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Drawer Footer */}
        <footer className="bg-white border-t border-slate-200 px-6 py-3 flex-shrink-0 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
            </svg>
            <span className="hidden sm:inline">Restricted record access: All inquiries &amp; chat updates are logged to the case audit stream.</span>
            <span className="sm:hidden">Restricted record access.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-slate-700 hover:text-slate-900 px-3 py-1.5 rounded border border-slate-300 hover:bg-slate-50 transition-colors"
          >
            Close Drawer
          </button>
        </footer>
      </section>
    </div>
  );
}
