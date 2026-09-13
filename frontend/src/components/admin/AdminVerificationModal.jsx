import { useState } from 'react';
import { api } from '../../services/api';

export default function AdminVerificationModal({
  dossier,
  onClose,
  onVerificationProcessed,
}) {
  const [remarks, setRemarks] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!dossier) return null;

  const handleApprove = async () => {
    try {
      setSubmitting(true);
      setError('');
      await api.approveVerification(dossier.verification_id, remarks || 'Approved by Admin');
      if (onVerificationProcessed) onVerificationProcessed();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to approve verification.');
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      setError('A rejection reason is required to reject an application.');
      return;
    }
    try {
      setSubmitting(true);
      setError('');
      await api.rejectVerification(
        dossier.verification_id,
        rejectionReason.trim(),
        remarks.trim() || undefined
      );
      if (onVerificationProcessed) onVerificationProcessed();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to reject verification.');
      setSubmitting(false);
    }
  };

  const isLawyer = dossier.verification_type === 'Lawyer';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-xs overflow-y-auto"
      data-purpose="verification-modal-wrapper"
    >
      <section
        aria-labelledby="modal-title"
        aria-modal="true"
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150"
        role="dialog"
      >
        {/* Modal Header */}
        <header className="bg-[#002855] text-white px-6 py-5 flex items-start justify-between border-b border-blue-900/50 flex-shrink-0">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider rounded bg-blue-400/20 text-blue-200 border border-blue-300/30">
                Role: {isLawyer ? 'Bar Advocate' : 'Legal Advisor'}
              </span>
              <span className="text-xs text-slate-300 font-mono">
                App #VER-{String(dossier.verification_id).padStart(4, '0')}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-400/40">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                Pending Verification
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white" id="modal-title">
              Professional Verification Dossier — {dossier.full_name}
            </h3>
            <p className="text-xs sm:text-sm text-blue-100/80">
              Applicant for empanelment under NyayaSanhita Pro Bono Legal Aid Scheme.
            </p>
          </div>
          {/* Close Button */}
          <button
            aria-label="Close modal"
            onClick={onClose}
            className="text-slate-300 hover:text-white hover:bg-white/10 p-2 rounded-lg transition-colors"
            type="button"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
          </button>
        </header>

        {/* Scrollable Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50 text-slate-800 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-medium">
              {error}
            </div>
          )}

          {/* SECTION 1: Professional Credential Verification */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-sm">
                  1
                </div>
                <h4 className="font-bold text-slate-900 text-sm sm:text-base tracking-tight">
                  Professional Identity &amp; Profile Summary
                </h4>
              </div>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                ✓ Identity Verified Account
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-4 gap-x-6 text-xs">
              <div>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Full Legal Name</p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{dossier.full_name}</p>
                <p className="text-slate-500 mt-0.5">User ID: #{dossier.user_id}</p>
              </div>

              <div>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  {isLawyer ? 'Bar Credential / Proof' : 'Advisor Credential Proof'}
                </p>
                <p className="font-bold text-blue-900 text-sm mt-0.5 font-mono">
                  {dossier.document_name}
                </p>
                <p className="text-slate-600 font-medium mt-0.5">{dossier.document_type}</p>
              </div>

              <div>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Submission Date</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {new Date(dossier.submitted_at).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
                <span className="inline-block mt-0.5 text-[10px] font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                  Legal Aid Empanelment Queue
                </span>
              </div>

              <div className="md:col-span-3 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-medium">Email:</span>
                  <span className="font-mono text-slate-800 font-semibold bg-slate-100 px-2 py-1 rounded select-all">
                    {dossier.email || 'Not provided'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-medium">Phone:</span>
                  <span className="font-mono text-slate-800 font-semibold bg-slate-100 px-2 py-1 rounded select-all">
                    {dossier.phone}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: Submitted Legal Credentials & Proof Checklist */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-sm">
                  2
                </div>
                <h4 className="font-bold text-slate-900 text-sm sm:text-base tracking-tight">
                  Proof Checklist &amp; Document Evidence
                </h4>
              </div>
              <span className="text-xs font-medium text-slate-500">Submitted via Platform</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Document Card 1: Proof of Registration */}
              <div className="border border-emerald-200 bg-emerald-50/30 rounded-xl p-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
                      <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          clipRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          fillRule="evenodd"
                        />
                      </svg>
                      {isLawyer ? 'Bar Council Credential' : 'Advisor Credential'}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                      Document
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900 mt-2">{dossier.document_name}</p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Category: {dossier.document_type}
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-emerald-200/60 flex items-center justify-between">
                  <span className="text-[10px] text-emerald-700 font-semibold">Uploaded Record</span>
                  <span className="text-[10px] text-slate-500 font-mono">Format Verified</span>
                </div>
              </div>

              {/* Document Card 2: Legal Aid Commitment */}
              <div className="border border-blue-200 bg-blue-50/40 rounded-xl p-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1">
                      <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          clipRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          fillRule="evenodd"
                        />
                      </svg>
                      Pro Bono Accord
                    </span>
                    <span className="text-[10px] font-mono text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">
                      e-Undertaking
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900 mt-2">Legal Aid Charter Undertaking</p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Agreed to take pro bono legal aid cases under the NyayaSanhita charter.
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-blue-200/60 flex items-center justify-between">
                  <span className="text-[10px] text-blue-800 font-semibold">Platform Verified</span>
                  <span className="text-[10px] text-emerald-600 font-bold">✓ Active</span>
                </div>
              </div>

              {/* Document Card 3: Status Summary */}
              <div className="border border-purple-200 bg-purple-50/30 rounded-xl p-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1">
                      <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          clipRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          fillRule="evenodd"
                        />
                      </svg>
                      Review Status
                    </span>
                    <span className="text-[10px] font-mono text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded font-bold">
                      Pending
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900 mt-2">Admin Approval Required</p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Approving authorizes this professional to be assigned to pro bono cases.
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-purple-200/60 flex items-center justify-between">
                  <span className="text-[10px] text-purple-800 font-semibold">Admin Desk</span>
                  <span className="text-[10px] text-slate-500">Action Needed</span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: Administrative Decision & Remarks */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <div className="w-7 h-7 rounded-md bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-sm">
                3
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm sm:text-base tracking-tight">
                  Administrative Decision &amp; Remarks
                </h4>
                <p className="text-xs text-slate-500">
                  Provide auditor remarks. A rejection reason is required if rejecting the application.
                </p>
              </div>
            </div>

            {/* Reject Form Drawer / Toggle */}
            {showRejectBox ? (
              <div className="space-y-3 p-4 bg-rose-50/50 border border-rose-200 rounded-xl">
                <div>
                  <label className="block text-xs font-bold text-rose-900 uppercase tracking-wider mb-1" htmlFor="rejection-reason">
                    Rejection Reason <span className="text-rose-600">* (Required)</span>
                  </label>
                  <input
                    id="rejection-reason"
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Bar Registration number does not match Bar Council records, Incomplete documentation..."
                    className="w-full text-xs rounded-lg border-rose-300 focus:border-rose-500 focus:ring-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1" htmlFor="admin-remarks-reject">
                    Additional Auditor Remarks (Optional)
                  </label>
                  <textarea
                    id="admin-remarks-reject"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Provide additional context or corrective instructions for the applicant..."
                    rows={2}
                    className="w-full text-xs rounded-lg border-slate-300 focus:border-rose-500 focus:ring-rose-500"
                  />
                </div>
                <div className="flex items-center gap-2 justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setShowRejectBox(false)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800 bg-white border border-slate-200 rounded-lg"
                  >
                    Cancel Rejection
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleReject}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm disabled:opacity-50"
                  >
                    {submitting ? 'Rejecting…' : 'Confirm Rejection Notice'}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5" htmlFor="admin-remarks">
                  Auditor Remarks (Optional for Approval)
                </label>
                <textarea
                  id="admin-remarks"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Verified against state bar registry records. Authorized for pro bono assignments..."
                  rows={2}
                  className="w-full rounded-lg border-slate-300 shadow-sm text-xs focus:border-blue-600 focus:ring-blue-600 placeholder:text-slate-400"
                />
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer / Actions */}
        <footer className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition shadow-xs"
          >
            Cancel &amp; Close
          </button>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end flex-wrap">
            {!showRejectBox && (
              <button
                type="button"
                onClick={() => setShowRejectBox(true)}
                className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition inline-flex items-center justify-center gap-1.5"
              >
                <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
                Reject Application
              </button>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={handleApprove}
              className="w-full sm:w-auto px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 rounded-lg transition shadow-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
              {submitting ? 'Approving…' : `Approve & Activate ${isLawyer ? 'Advocate' : 'Advisor'}`}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
