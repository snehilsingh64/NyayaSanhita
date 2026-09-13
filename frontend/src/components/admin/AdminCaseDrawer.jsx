import { useState, useEffect } from 'react';
import { api } from '../../services/api';

const ALL_STATUSES = [
  'Submitted',
  'Under Review',
  'Lawyer Selected',
  'Accepted',
  'In Progress',
  'Closed',
  'Rejected',
];

export default function AdminCaseDrawer({
  caseItem,
  onClose,
  onCaseUpdated,
}) {
  const [profType, setProfType] = useState('Lawyer'); // 'Lawyer' | 'Advisor'
  const [professionals, setProfessionals] = useState({ lawyers: [], advisors: [] });
  const [selectedProfId, setSelectedProfId] = useState('');
  const [status, setStatus] = useState(caseItem?.status || 'Submitted');
  const [adminRemarks, setAdminRemarks] = useState(caseItem?.admin_remarks || '');
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load available verified professionals & case status history
  useEffect(() => {
    if (!caseItem?.case_id) return;
    setStatus(caseItem.status || 'Submitted');
    setAdminRemarks(caseItem.admin_remarks || '');

    const loadData = async () => {
      try {
        setError('');
        setLoadingHistory(true);
        const [profsData, historyData] = await Promise.all([
          api.availableProfessionals(),
          api.caseStatusHistory(caseItem.case_id),
        ]);
        setProfessionals({
          lawyers: profsData.lawyers || [],
          advisors: profsData.advisors || [],
        });
        setHistory(historyData.history || []);
      } catch (err) {
        setError(err.message || 'Failed to load case data.');
      } finally {
        setLoadingHistory(false);
      }
    };

    loadData();
  }, [caseItem?.case_id]);

  // Set default selected professional when list or type changes
  useEffect(() => {
    const list = profType === 'Lawyer' ? professionals.lawyers : professionals.advisors;
    if (list.length > 0) {
      // If current selectedProfId not in list, select the first
      const exists = list.some((p) => String(p.professional_id) === String(selectedProfId));
      if (!exists) {
        setSelectedProfId(String(list[0].professional_id));
      }
    } else {
      setSelectedProfId('');
    }
  }, [profType, professionals]);

  const handleUpdateStatusOnly = async () => {
    try {
      setSubmitting(true);
      setError('');
      setSuccess('');
      await api.updateCaseStatus(caseItem.case_id, {
        status,
        adminRemarks,
      });
      setSuccess('Case status updated successfully.');
      const histData = await api.caseStatusHistory(caseItem.case_id);
      setHistory(histData.history || []);
      if (onCaseUpdated) onCaseUpdated();
    } catch (err) {
      setError(err.message || 'Failed to update case status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmAssignment = async () => {
    if (!selectedProfId) {
      setError('Please select a verified professional to assign.');
      return;
    }
    try {
      setSubmitting(true);
      setError('');
      setSuccess('');

      // First assign the professional
      await api.assignCase(caseItem.case_id, {
        professionalType: profType,
        professionalId: Number(selectedProfId),
      });

      // Then update the status and remarks if specified
      await api.updateCaseStatus(caseItem.case_id, {
        status: status === 'Submitted' ? 'Lawyer Selected' : status,
        adminRemarks,
      });

      setSuccess('Professional assigned and status updated successfully.');
      const histData = await api.caseStatusHistory(caseItem.case_id);
      setHistory(histData.history || []);
      if (onCaseUpdated) onCaseUpdated();
    } catch (err) {
      setError(err.message || 'Failed to complete assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!caseItem) return null;

  const currentProfList = profType === 'Lawyer' ? professionals.lawyers : professionals.advisors;
  const currentSelectedProf = currentProfList.find(
    (p) => String(p.professional_id) === String(selectedProfId)
  );

  const isAssigned = Boolean(caseItem.lawyer_name || caseItem.advisor_name);
  const assignedName = caseItem.lawyer_name || caseItem.advisor_name;
  const assignedRole = caseItem.lawyer_name ? 'Advocate / Lawyer' : 'Legal Advisor';

  return (
    <div
      aria-labelledby="slide-over-title"
      aria-modal="true"
      className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px] transition-opacity z-50 flex justify-end"
      role="dialog"
    >
      {/* Slide-over Drawer Panel */}
      <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 z-50 animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <header className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-xs font-bold tracking-wider text-blue-300 font-mono bg-blue-950/80 px-2 py-0.5 rounded border border-blue-800">
                CASE #{caseItem.case_number}
              </span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
                  caseItem.priority === 'High'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                    : caseItem.priority === 'Medium'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    : 'bg-slate-500/20 text-slate-300 border-slate-500/30'
                }`}
              >
                {caseItem.priority} Priority
              </span>
              <span className="text-[11px] font-medium bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded">
                {caseItem.status}
              </span>
            </div>
            <h2 className="text-lg font-bold text-white leading-snug" id="slide-over-title">
              {caseItem.case_title}
            </h2>
            <p className="text-xs text-slate-300 flex items-center gap-2 mt-0.5">
              <span>{caseItem.case_category}</span>
              <span className="text-slate-500">•</span>
              <span>Filed: {new Date(caseItem.submission_date).toLocaleDateString()}</span>
            </p>
          </div>
          {/* Close Dismiss Button */}
          <button
            aria-label="Close panel"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition"
            type="button"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
          </button>
        </header>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50 text-slate-800 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg">
              {success}
            </div>
          )}

          {/* Confidentiality Notice Banner */}
          {caseItem.is_confidential ? (
            <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-lg flex items-start gap-2.5">
              <svg className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
              <div>
                <span className="font-bold text-amber-900">Strictly Confidential • Pro Bono Legal Aid Dossier</span>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Applicant is certified eligible for state legal aid representation under the Legal Services Authorities Act. Keep case communications confidential.
                </p>
              </div>
            </div>
          ) : null}

          {/* Section 1: Client Information Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="p-1 rounded bg-blue-50 text-blue-700">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                  </svg>
                </span>
                <h3 className="font-bold text-slate-900 text-sm">Client Information</h3>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Citizen Client
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">Full Legal Name</p>
                <p className="font-semibold text-slate-900 mt-0.5">{caseItem.client_name}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">Location / Domicile</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {caseItem.district}, {caseItem.state}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">Phone Contact</p>
                <p className="font-mono text-slate-800 mt-0.5">{caseItem.client_phone || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">Email Address</p>
                <p className="font-mono text-slate-800 mt-0.5 truncate">{caseItem.client_email || 'N/A'}</p>
              </div>
            </div>

            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Applicant Grievance Summary</p>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 leading-relaxed text-[11px] whitespace-pre-wrap">
                {caseItem.case_description}
              </div>
            </div>
          </div>

          {/* Section 2: Current Assignment State Banner */}
          {isAssigned ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-bold text-emerald-900">Current Assigned Representative</p>
                  <p className="text-[11px] text-emerald-800 font-semibold">
                    {assignedName} <span className="font-normal text-emerald-700">({assignedRole})</span>
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold uppercase bg-emerald-200/80 text-emerald-800 px-2 py-0.5 rounded">
                Assigned
              </span>
            </div>
          ) : (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-bold text-rose-900">Current Assignment State</p>
                  <p className="text-[11px] text-rose-700">Unassigned / Pending Professional Assignment</p>
                </div>
              </div>
              <span className="text-[10px] font-bold uppercase bg-rose-200/80 text-rose-800 px-2 py-0.5 rounded">
                Action Needed
              </span>
            </div>
          )}

          {/* Section 3: Professional Assignment UI Form */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="p-1 rounded bg-blue-50 text-blue-700">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                  </svg>
                </span>
                <h3 className="font-bold text-slate-900 text-sm">Assign Legal Representative</h3>
              </div>
              <span className="text-[11px] text-slate-400">Verified Roster</span>
            </div>

            {/* Professional Type Selector (Segmented Radio) */}
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                Select Professional Track
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label
                  onClick={() => {
                    setProfType('Lawyer');
                  }}
                  className={`relative flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-all ${
                    profType === 'Lawyer'
                      ? 'border-blue-600 bg-blue-50/50 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="professional_track"
                    value="Lawyer"
                    checked={profType === 'Lawyer'}
                    onChange={() => {}}
                    className="text-blue-700 focus:ring-blue-600"
                  />
                  <div>
                    <span className="font-bold text-slate-900 text-xs block">Lawyer (Advocate)</span>
                    <span className="text-[10px] text-slate-500 block">
                      {professionals.lawyers.length} Verified Available
                    </span>
                  </div>
                </label>

                <label
                  onClick={() => {
                    setProfType('Advisor');
                  }}
                  className={`relative flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-all ${
                    profType === 'Advisor'
                      ? 'border-blue-600 bg-blue-50/50 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="professional_track"
                    value="Advisor"
                    checked={profType === 'Advisor'}
                    onChange={() => {}}
                    className="text-blue-700 focus:ring-blue-600"
                  />
                  <div>
                    <span className="font-bold text-slate-900 text-xs block">Legal Advisor</span>
                    <span className="text-[10px] text-slate-500 block">
                      {professionals.advisors.length} Verified Available
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* Select Professional Dropdown */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500" htmlFor="prof_select">
                  Select {profType === 'Lawyer' ? 'Verified Bar Advocate' : 'Verified Legal Advisor'}
                </label>
                <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Active &amp; Empaneled
                </span>
              </div>

              {currentProfList.length === 0 ? (
                <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded border border-amber-200">
                  No verified {profType === 'Lawyer' ? 'lawyers' : 'legal advisors'} are currently available for assignment.
                </p>
              ) : (
                <select
                  id="prof_select"
                  value={selectedProfId}
                  onChange={(e) => setSelectedProfId(e.target.value)}
                  className="w-full text-xs rounded-lg border-slate-300 py-2.5 focus:border-[#002855] focus:ring-[#002855] text-slate-800 font-medium"
                >
                  {currentProfList.map((p) => (
                    <option key={p.professional_id} value={p.professional_id}>
                      {p.full_name} • {p.email || p.phone}
                    </option>
                  ))}
                </select>
              )}

              {/* Selected Professional Card Preview */}
              {currentSelectedProf && (
                <div className="mt-3 border-2 border-blue-600/70 rounded-lg p-3 bg-blue-50/20">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900 text-xs">{currentSelectedProf.full_name}</p>
                        <span className="bg-blue-100 text-blue-800 text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold">
                          ID: #{currentSelectedProf.professional_id}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">
                        Contact: <strong className="text-slate-800">{currentSelectedProf.phone}</strong> • {currentSelectedProf.email}
                      </p>
                      <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                        ✓ Empaneled &amp; Verified by NyayaSanhita Admin
                      </p>
                    </div>
                    <span className="text-blue-700">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          clipRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          fillRule="evenodd"
                        />
                      </svg>
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Admin Assignment Briefing Notes */}
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1" htmlFor="admin_notes">
                Admin Assignment Briefing Notes / Instructions
              </label>
              <textarea
                id="admin_notes"
                value={adminRemarks}
                onChange={(e) => setAdminRemarks(e.target.value)}
                placeholder="Enter briefing notes or instructions for the assigned legal professional..."
                rows={2}
                className="w-full text-xs border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
          </div>

          {/* Section 4: Advance Case Status */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500" htmlFor="case_status">
                Advance Workflow Status
              </label>
              <p className="text-[11px] text-slate-500">Update case lifecycle stage after assignment or review</p>
            </div>
            <div className="w-full sm:w-56">
              <select
                id="case_status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full text-xs font-semibold bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:ring-1 focus:ring-blue-600"
              >
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Section 5: Status History / Timeline */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <h4 className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
              Audit Trail &amp; Case Timeline
            </h4>
            {loadingHistory ? (
              <p className="text-slate-400 text-xs">Loading audit trail…</p>
            ) : history.length === 0 ? (
              <p className="text-slate-400 text-xs">No status changes recorded yet.</p>
            ) : (
              <div className="relative pl-5 space-y-3.5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {history.map((entry) => (
                  <div key={entry.history_id} className="relative">
                    <span className="absolute -left-5 top-1 w-2.5 h-2.5 rounded-full bg-blue-600 ring-4 ring-white" />
                    <p className="text-[11px] font-semibold text-slate-800">
                      {entry.old_status ? `${entry.old_status} → ` : ''}
                      <span className="text-[#002855]">{entry.new_status}</span>
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(entry.updated_at).toLocaleString()} • Updated by {entry.updated_by_name || 'Admin'} ({entry.status_changed_by_role})
                    </p>
                    {entry.remarks && (
                      <p className="text-[10px] text-slate-600 mt-0.5 bg-slate-50 p-1.5 rounded border border-slate-100">
                        {entry.remarks}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Drawer Action Footer */}
        <footer className="p-4 bg-white border-t border-slate-200 shrink-0 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg hover:bg-slate-50 transition"
          >
            Close Drawer
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleUpdateStatusOnly}
              className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition disabled:opacity-50"
            >
              Update Status Only
            </button>
            <button
              type="button"
              disabled={submitting || currentProfList.length === 0}
              onClick={handleConfirmAssignment}
              className="px-5 py-2 text-xs font-bold text-white bg-[#002855] hover:bg-blue-900 rounded-lg shadow-sm transition flex items-center gap-2 disabled:opacity-50"
            >
              <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
              </svg>
              <span>{submitting ? 'Processing…' : 'Confirm Professional Assignment'}</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
