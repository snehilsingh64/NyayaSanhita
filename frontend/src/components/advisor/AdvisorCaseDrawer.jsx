import { useState, useEffect } from 'react';
import { api } from '../../services/api';

export default function AdvisorCaseDrawer({ caseItem, onClose }) {
  const [details, setDetails] = useState(caseItem);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!caseItem?.case_id) return;

    let isMounted = true;
    const fetchFullDetails = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await api.getCase(caseItem.case_id);
        if (isMounted && res?.case) {
          setDetails(res.case);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unable to fetch extended case details.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchFullDetails();

    return () => {
      isMounted = false;
    };
  }, [caseItem?.case_id]);

  if (!caseItem) return null;

  const currentCase = details || caseItem;
  const isConfidential = Boolean(currentCase.is_confidential);
  const isClosed = currentCase.status === 'Closed';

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

  const locationText = [currentCase.district, currentCase.state].filter(Boolean).join(', ') || '—';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <div className="relative w-full max-w-xl bg-white h-full shadow-2xl z-10 flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-5 border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-low/50">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs text-secondary tracking-wider uppercase">
                {currentCase.case_number}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  isClosed
                    ? 'bg-surface-container text-secondary border border-outline-variant/30'
                    : currentCase.status === 'In Progress'
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : currentCase.status === 'Accepted'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {currentCase.status}
              </span>
            </div>
            <h2 className="text-lg font-bold text-on-surface mt-1 leading-snug">
              {currentCase.case_title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container transition-colors"
            title="Close Drawer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 flex-1 flex flex-col gap-6">
          {/* Advisory Notice Banner */}
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-surface-container border border-outline-variant/25 text-secondary">
            <span className="material-symbols-outlined text-[18px] shrink-0 text-secondary">lock</span>
            <p className="text-xs leading-relaxed">
              <strong className="text-on-surface font-semibold">Confidential Case Record:</strong>{' '}
              You are reviewing this matter as an assigned Legal Advisor in read-only consultation mode.
            </p>
          </div>

          {loading && (
            <div className="text-xs text-secondary flex items-center gap-2 py-2">
              <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span>
              Updating case details from server...
            </div>
          )}

          {error && (
            <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
              {error}
            </div>
          )}

          {/* Key Attributes */}
          <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-surface-container-low/40 border border-outline-variant/20">
            <div>
              <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">Category</span>
              <p className="text-sm font-semibold text-on-surface mt-0.5">{currentCase.case_category || '—'}</p>
            </div>
            <div>
              <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">Priority</span>
              <p className="text-sm font-semibold text-on-surface mt-0.5">
                <span
                  className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    currentCase.priority === 'High'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : currentCase.priority === 'Medium'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-surface-container text-secondary border border-outline-variant/30'
                  }`}
                >
                  {currentCase.priority || 'Medium'} Priority
                </span>
              </p>
            </div>
            <div>
              <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">Location</span>
              <p className="text-sm font-semibold text-on-surface mt-0.5">{locationText}</p>
            </div>
            <div>
              <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">Submitted Date</span>
              <p className="text-sm font-semibold text-on-surface mt-0.5">
                {formatDisplayDate(currentCase.submission_date)}
              </p>
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">Case Description</span>
            <div className="p-4 rounded-xl bg-white border border-outline-variant/30 text-sm text-on-surface leading-relaxed whitespace-pre-wrap min-h-[100px]">
              {currentCase.case_description || 'No detailed description provided for this matter.'}
            </div>
          </div>

          {/* Client & Confidentiality Info */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">Access &amp; Confidentiality</span>
            <div className="p-3 rounded-lg border border-outline-variant/20 bg-surface-container-low/30 text-xs text-secondary flex items-center justify-between">
              <span>Confidentiality Status:</span>
              <span className="font-semibold text-on-surface">
                {isConfidential ? 'Confidential Case Record' : 'Standard Pro Bono Record'}
              </span>
            </div>
            {currentCase.admin_remarks && (
              <div className="p-3 rounded-lg border border-outline-variant/20 bg-surface-container-low/30 text-xs text-secondary flex flex-col gap-1 mt-1">
                <span className="font-semibold text-on-surface">Admin Remarks:</span>
                <p className="text-secondary">{currentCase.admin_remarks}</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-outline-variant/30 bg-surface-container-low/30 flex items-center justify-between">
          <span className="text-[11px] text-secondary">
            Screen 1 Inspection View · Read-only
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors shadow-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
