import { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';

export default function LawyerVerification({ user, initialVerification, onStatusUpdated }) {
  const [verification, setVerification] = useState(initialVerification || null);
  const [loading, setLoading] = useState(!initialVerification);
  const [error, setError] = useState('');

  // Resubmission form state
  const [form, setForm] = useState({
    barRegistrationNo: '',
    specialization: '',
    yearsOfExperience: '',
    courtOfPractice: '',
    city: '',
    state: '',
    documentName: '',
    documentType: '',
  });

  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [submitError, setSubmitError] = useState('');

  // Fetch latest verification status
  const loadStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.myVerificationStatus();
      const currentVerif = data.verification || null;
      setVerification(currentVerif);

      // Pre-fill resubmission form with current values if rejected or empty
      if (currentVerif) {
        setForm({
          barRegistrationNo: currentVerif.bar_registration_no || '',
          specialization: currentVerif.specialization || '',
          yearsOfExperience: currentVerif.years_of_experience ?? '',
          courtOfPractice: currentVerif.courtOfPractice || currentVerif.court_of_practice || '',
          city: currentVerif.city || '',
          state: currentVerif.state || '',
          documentName: currentVerif.document_name || '',
          documentType: currentVerif.document_type || '',
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to retrieve verification status.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  // Sync initialVerification if provided
  useEffect(() => {
    if (initialVerification) {
      setVerification(initialVerification);
      setForm({
        barRegistrationNo: initialVerification.bar_registration_no || '',
        specialization: initialVerification.specialization || '',
        yearsOfExperience: initialVerification.years_of_experience ?? '',
        courtOfPractice: initialVerification.courtOfPractice || initialVerification.court_of_practice || '',
        city: initialVerification.city || '',
        state: initialVerification.state || '',
        documentName: initialVerification.document_name || '',
        documentType: initialVerification.document_type || '',
      });
    }
  }, [initialVerification]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear field-specific error on change
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const errs = {};
    if (!form.barRegistrationNo.trim()) {
      errs.barRegistrationNo = 'Bar Registration Number is required.';
    }
    if (!form.specialization.trim()) {
      errs.specialization = 'Legal specialization is required.';
    }
    if (!form.documentName.trim()) {
      errs.documentName = 'Credential document name is required.';
    }
    if (!form.documentType.trim()) {
      errs.documentType = 'Document type is required.';
    }
    if (form.yearsOfExperience !== '' && (isNaN(Number(form.yearsOfExperience)) || Number(form.yearsOfExperience) < 0)) {
      errs.yearsOfExperience = 'Years of experience must be a non-negative number.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');

    if (!validateForm()) return;

    try {
      setSubmitting(true);
      const payload = {
        barRegistrationNo: form.barRegistrationNo.trim(),
        specialization: form.specialization.trim(),
        yearsOfExperience: Number(form.yearsOfExperience) || 0,
        courtOfPractice: form.courtOfPractice.trim() || undefined,
        city: form.city.trim() || undefined,
        state: form.state.trim() || undefined,
        documentName: form.documentName.trim(),
        documentType: form.documentType.trim(),
      };

      const response = await api.submitVerification(payload);
      setSubmitSuccess(response.message || 'Verification request submitted successfully. Your credentials are now under review.');
      
      // Reload verification status
      await loadStatus();
      if (onStatusUpdated) {
        onStatusUpdated();
      }
    } catch (err) {
      setSubmitError(err.message || 'Failed to submit verification request.');
    } finally {
      setSubmitting(false);
    }
  };

  const status = verification?.status || 'NoRecord'; // 'Verified' | 'Pending' | 'Rejected' | 'NoRecord'

  // =========================================================================
  // LOADING STATE
  // =========================================================================
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Banner Skeleton */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-slate-200 shrink-0"></div>
          <div className="flex-1 space-y-2">
            <div className="h-5 w-48 bg-slate-200 rounded"></div>
            <div className="h-3.5 w-72 bg-slate-100 rounded"></div>
          </div>
          <div className="h-6 w-24 bg-slate-200 rounded-full"></div>
        </div>

        {/* Timeline Skeleton */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="h-4 w-40 bg-slate-200 rounded mb-4"></div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="h-16 bg-slate-100 rounded-lg"></div>
            <div className="h-16 bg-slate-100 rounded-lg"></div>
            <div className="h-16 bg-slate-100 rounded-lg"></div>
          </div>
        </div>

        {/* Cards Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="h-4 w-44 bg-slate-200 rounded"></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="h-12 bg-slate-100 rounded"></div>
              <div className="h-12 bg-slate-100 rounded"></div>
              <div className="h-12 bg-slate-100 rounded"></div>
              <div className="h-12 bg-slate-100 rounded"></div>
            </div>
          </div>
          <div className="h-64 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="h-4 w-44 bg-slate-200 rounded"></div>
            <div className="space-y-3">
              <div className="h-10 bg-slate-100 rounded"></div>
              <div className="h-10 bg-slate-100 rounded"></div>
              <div className="h-10 bg-slate-100 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ERROR STATE (API Failure)
  // =========================================================================
  if (error && !verification) {
    return (
      <div className="bg-white rounded-xl border border-rose-200 p-8 text-center max-w-2xl mx-auto shadow-sm">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-1">Failed to Load Verification Details</h3>
        <p className="text-xs text-slate-500 mb-4">{error}</p>
        <button
          type="button"
          onClick={loadStatus}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold text-xs hover:bg-blue-700 transition-colors shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h5M20 20v-5h-5M5.5 9a7 7 0 0112.6-2.6M18.5 15a7 7 0 01-12.6 2.6" />
          </svg>
          <span>Retry</span>
        </button>
      </div>
    );
  }

  // =========================================================================
  // MAIN VERIFICATION COMPONENT
  // =========================================================================
  return (
    <div className="space-y-3.5 sm:space-y-6 max-w-full">
      {/* Mobile Title & Advocate Identity (Matches Mobile Reference Designs) */}
      <div className="sm:hidden mb-1">
        <h3 className="text-xs font-semibold text-slate-900 leading-tight">Professional verification</h3>
        <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Adv. {user?.full_name || 'Rahul Sharma'}</p>
      </div>

      {/* -------------------------------------------------------------------
          1. STATUS BANNER
      ------------------------------------------------------------------- */}
      {status === 'Verified' && (
        <div className="bg-white rounded-xl border border-emerald-200/80 p-3.5 sm:p-6 shadow-2xs sm:shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-start sm:items-center gap-2.5 sm:gap-4">
              <div className="w-7 h-7 sm:w-12 sm:h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                <svg className="w-4 h-4 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-base font-bold text-slate-900 leading-tight">Verified Lawyer</h3>
                  <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-300 uppercase">
                    VERIFIED
                  </span>
                </div>
                <p className="sm:hidden text-[10px] text-slate-500 mt-0.5">
                  Reviewed and verified by the administrator
                </p>
                <p className="hidden sm:block text-xs text-slate-500 mt-1.5 leading-relaxed">
                  Your professional credentials have been reviewed and verified by the NyayaSanhita Administrator. You are authorized to accept and represent pro bono legal aid matters.
                </p>
                <div className="sm:hidden mt-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-300 uppercase">
                    VERIFIED
                  </span>
                </div>
              </div>
            </div>
            <div className="hidden sm:block sm:text-right shrink-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Verification Date</span>
              <span className="text-xs font-semibold text-slate-800 mt-0.5 block">{formatDate(verification?.verified_at)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Stacked Quick-Status Cards: Verified (Matches Mobile Reference Mockup 3) */}
      {status === 'Verified' && (
        <div className="sm:hidden space-y-2">
          <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-2xs">
            <p className="text-[9.5px] font-medium text-slate-400">Bar registration no.</p>
            <p className="text-xs font-semibold text-slate-800 mt-0.5 font-mono">{verification?.bar_registration_no || '—'}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-2xs">
            <p className="text-[9.5px] font-medium text-slate-400">Verified date</p>
            <p className="text-xs font-semibold text-slate-800 mt-0.5">{formatDate(verification?.verified_at)}</p>
          </div>
        </div>
      )}

      {status === 'Pending' && (
        <div className="bg-white rounded-xl border border-amber-200/80 p-3.5 sm:p-6 shadow-2xs sm:shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-start sm:items-center gap-2.5 sm:gap-4">
              <div className="w-7 h-7 sm:w-12 sm:h-12 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
                <svg className="w-4 h-4 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-base font-bold text-slate-900 leading-tight">Verification Pending</h3>
                  <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider bg-amber-50 text-amber-700 border border-amber-300 uppercase">
                    UNDER REVIEW
                  </span>
                </div>
                <p className="sm:hidden text-[10px] text-slate-500 mt-0.5">
                  Submitted and under administrative review
                </p>
                <p className="hidden sm:block text-xs text-slate-500 mt-1.5 leading-relaxed">
                  Your professional verification application is currently under administrative review. You will be notified once a decision has been recorded.
                </p>
                <div className="sm:hidden mt-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wider bg-amber-50 text-amber-700 border border-amber-300 uppercase">
                    UNDER REVIEW
                  </span>
                </div>
              </div>
            </div>
            <div className="hidden sm:block sm:text-right shrink-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Submitted Date</span>
              <span className="text-xs font-semibold text-slate-800 mt-0.5 block">{formatDate(verification?.submitted_at)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Stacked Quick-Status Cards: Pending (Matches Mobile Reference Mockup 2) */}
      {status === 'Pending' && (
        <div className="sm:hidden space-y-2">
          <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-2xs">
            <p className="text-[9.5px] font-medium text-slate-400">Submitted date</p>
            <p className="text-xs font-semibold text-slate-800 mt-0.5">{formatDate(verification?.submitted_at)}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-2xs">
            <p className="text-[9.5px] font-medium text-slate-400">Review status</p>
            <p className="text-xs font-semibold text-amber-700 mt-0.5">Under review</p>
          </div>
        </div>
      )}

      {status === 'Rejected' && (
        <div className="bg-white rounded-xl border border-rose-200/80 p-3.5 sm:p-6 shadow-2xs sm:shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-start sm:items-center gap-2.5 sm:gap-4">
              <div className="w-7 h-7 sm:w-12 sm:h-12 rounded-full bg-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                <svg className="w-4 h-4 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-base font-bold text-slate-900 leading-tight">Verification Rejected</h3>
                  <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider bg-rose-50 text-rose-700 border border-rose-300 uppercase">
                    REJECTED
                  </span>
                </div>
                <p className="sm:hidden text-[10px] text-slate-500 mt-0.5">
                  Requires correction before it can be verified
                </p>
                <p className="hidden sm:block text-xs text-slate-500 mt-1.5 leading-relaxed">
                  Your professional verification request was not approved. Please review the administrator feedback below, update your details, and resubmit.
                </p>
                <div className="sm:hidden mt-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wider bg-rose-50 text-rose-700 border border-rose-300 uppercase">
                    REJECTED
                  </span>
                </div>
              </div>
            </div>
            <div className="hidden sm:block sm:text-right shrink-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Decision Date</span>
              <span className="text-xs font-semibold text-slate-800 mt-0.5 block">{formatDate(verification?.verified_at)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Rejection Reason Card (Matches Mobile Reference Mockup 1) */}
      {status === 'Rejected' && (
        <div className="sm:hidden bg-rose-50/90 border border-rose-200 rounded-xl p-3 shadow-2xs">
          <p className="text-[9px] font-semibold text-rose-700 uppercase tracking-wide mb-1">Rejection reason</p>
          <p className="text-xs text-rose-900 font-medium leading-relaxed">
            {verification?.rejection_reason || 'Additional clarification is required for the submitted credentials.'}
          </p>
          {verification?.remarks && (
            <p className="text-[11px] text-slate-600 mt-1.5 pt-1.5 border-t border-rose-200/60 leading-relaxed">
              <span className="font-semibold text-slate-700">Note: </span>{verification.remarks}
            </p>
          )}
        </div>
      )}

      {status === 'NoRecord' && (
        <div className="bg-white rounded-xl border border-blue-200 p-3.5 sm:p-6 shadow-2xs sm:shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-start sm:items-center gap-2.5 sm:gap-4">
              <div className="w-7 h-7 sm:w-12 sm:h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                <svg className="w-4 h-4 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-base font-bold text-slate-900 leading-tight">Verification Required</h3>
                  <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider bg-blue-50 text-blue-700 border border-blue-300 uppercase">
                    INITIAL SUBMISSION
                  </span>
                </div>
                <p className="sm:hidden text-[10px] text-slate-500 mt-0.5">
                  Submit Bar Council credentials for review
                </p>
                <p className="hidden sm:block text-xs text-slate-500 mt-1.5 leading-relaxed">
                  Please submit your Bar Council credentials to receive administrative verification and start accepting pro bono legal aid cases.
                </p>
                <div className="sm:hidden mt-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wider bg-blue-50 text-blue-700 border border-blue-300 uppercase">
                    INITIAL SUBMISSION
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------
          2. VERIFICATION PROGRESS TIMELINE
      ------------------------------------------------------------------- */}
      {status !== 'NoRecord' && (
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-6 shadow-sm">
          <h4 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-700 mb-3.5 sm:mb-5">
            Verification Progress Timeline
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 relative">
            {/* Step 1: Application Submitted */}
            <div className="flex items-start gap-2.5 sm:gap-3 p-3 sm:p-3.5 rounded-lg border border-slate-200/80 bg-slate-50/60">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 leading-tight">1. Application Submitted</p>
                <p className="text-[11px] font-medium text-emerald-700 mt-0.5">Completed</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{formatDate(verification?.submitted_at)}</p>
              </div>
            </div>

            {/* Step 2: Administrator Review */}
            <div
              className={`flex items-start gap-2.5 sm:gap-3 p-3 sm:p-3.5 rounded-lg border ${
                status === 'Verified' || status === 'Rejected'
                  ? 'border-slate-200/80 bg-slate-50/60'
                  : 'border-amber-300 bg-amber-50/40 ring-1 ring-amber-200'
              }`}
            >
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 shadow-xs ${
                  status === 'Verified' || status === 'Rejected'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-500 text-white animate-pulse'
                }`}
              >
                {status === 'Verified' || status === 'Rejected' ? (
                  <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 leading-tight">2. Administrator Review</p>
                <p
                  className={`text-[11px] font-medium mt-0.5 ${
                    status === 'Verified' || status === 'Rejected' ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {status === 'Verified' || status === 'Rejected' ? 'Completed' : 'In Progress'}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {status === 'Pending' ? 'Assigned to Panel Admin' : 'Review Finished'}
                </p>
              </div>
            </div>

            {/* Step 3: Verification Decision */}
            <div
              className={`flex items-start gap-2.5 sm:gap-3 p-3 sm:p-3.5 rounded-lg border ${
                status === 'Verified'
                  ? 'border-emerald-300 bg-emerald-50/40'
                  : status === 'Rejected'
                  ? 'border-rose-300 bg-rose-50/40'
                  : 'border-slate-200 bg-slate-50/40'
              }`}
            >
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 shadow-xs ${
                  status === 'Verified'
                    ? 'bg-emerald-600 text-white'
                    : status === 'Rejected'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-300 text-slate-600'
                }`}
              >
                {status === 'Verified' ? (
                  <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                ) : status === 'Rejected' ? (
                  <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <span className="text-xs font-bold">3</span>
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 leading-tight">3. Verification Decision</p>
                <p
                  className={`text-[11px] font-medium mt-0.5 ${
                    status === 'Verified'
                      ? 'text-emerald-700'
                      : status === 'Rejected'
                      ? 'text-rose-700'
                      : 'text-slate-500'
                  }`}
                >
                  {status === 'Verified' ? 'Verified' : status === 'Rejected' ? 'Rejected' : 'Pending'}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {status === 'Verified'
                    ? formatDate(verification?.verified_at)
                    : status === 'Rejected'
                    ? 'Requires resubmission'
                    : 'Awaiting final record'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------
          REJECTION FEEDBACK CARD (Desktop view when Rejected)
      ------------------------------------------------------------------- */}
      {status === 'Rejected' && (
        <div className="hidden sm:block bg-rose-50/70 border border-rose-200 rounded-xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-3 text-rose-800">
            <svg className="w-5 h-5 text-rose-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h4 className="text-xs font-bold uppercase tracking-wider text-rose-900">
              Rejection &amp; Administrator Remarks
            </h4>
          </div>

          <div className="space-y-3">
            {verification?.rejection_reason && (
              <div className="bg-white/80 p-3.5 rounded-lg border border-rose-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 block mb-1">
                  Rejection Reason
                </span>
                <p className="text-xs font-semibold text-rose-900 leading-relaxed">
                  {verification.rejection_reason}
                </p>
              </div>
            )}

            {verification?.remarks && (
              <div className="bg-white/80 p-3.5 rounded-lg border border-rose-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block mb-1">
                  Administrator Guidance Notes
                </span>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {verification.remarks}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------
          3. INFORMATION CARDS (2 Columns on desktop, stacked on mobile)
      ------------------------------------------------------------------- */}
      {status !== 'NoRecord' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Card A: Professional Practice Information */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2.5 sm:pb-3 mb-3.5 sm:mb-4 border-b border-slate-100">
                <div className="flex items-center gap-2 text-slate-700">
                  <svg className="w-4 h-4 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                  </svg>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Professional Practice Information
                  </h4>
                </div>
                <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  Advocate Profile
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                    Bar Registration Number
                  </span>
                  <p className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                    {verification?.bar_registration_no || '—'}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                    Specialization
                  </span>
                  <p className="font-medium text-slate-800 mt-0.5">
                    {verification?.specialization || '—'}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                    Court of Practice
                  </span>
                  <p className="font-medium text-slate-800 mt-0.5">
                    {verification?.court_of_practice || verification?.courtOfPractice || '—'}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                    Years of Experience
                  </span>
                  <p className="font-medium text-slate-800 mt-0.5">
                    {verification?.years_of_experience != null
                      ? `${verification.years_of_experience} Years`
                      : '—'}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                    City
                  </span>
                  <p className="font-medium text-slate-800 mt-0.5">
                    {verification?.city || '—'}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                    State
                  </span>
                  <p className="font-medium text-slate-800 mt-0.5">
                    {verification?.state || '—'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
              <span>Practicing Advocate</span>
              <span className="font-medium text-slate-700">Adv. {user?.full_name || 'Counsel'}</span>
            </div>
          </div>

          {/* Card B: Credential Document Metadata & Admin Review */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2.5 sm:pb-3 mb-3.5 sm:mb-4 border-b border-slate-100">
                <div className="flex items-center gap-2 text-slate-700">
                  <svg className="w-4 h-4 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Credential Document Metadata
                  </h4>
                </div>
                <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  Information Only
                </span>
              </div>

              <div className="space-y-3 sm:space-y-3.5 text-xs">
                <div className="flex items-start sm:items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 shrink-0">Document Name:</span>
                  <span className="font-semibold text-slate-900 text-right break-words">
                    {verification?.document_name || '—'}
                  </span>
                </div>

                <div className="flex items-start sm:items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 shrink-0">Document Type:</span>
                  <span className="font-medium text-slate-800 text-right break-words">
                    {verification?.document_type || '—'}
                  </span>
                </div>

                <div className="flex items-start sm:items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 shrink-0">Submitted Date:</span>
                  <span className="font-medium text-slate-800 text-right">
                    {formatDate(verification?.submitted_at)}
                  </span>
                </div>

                <div className="flex items-start sm:items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 shrink-0">Verification Status:</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${
                      status === 'Verified'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                        : status === 'Pending'
                        ? 'bg-amber-50 text-amber-700 border-amber-300'
                        : 'bg-rose-50 text-rose-700 border-rose-300'
                    }`}
                  >
                    {status === 'Pending' ? 'Under Review' : status}
                  </span>
                </div>

                {status === 'Verified' && verification?.remarks && (
                  <div className="bg-emerald-50/60 p-3 rounded-lg border border-emerald-200/80 mt-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block mb-0.5">
                      Administrator Remarks
                    </span>
                    <p className="text-xs text-emerald-900 break-words">{verification.remarks}</p>
                  </div>
                )}

                {status === 'Pending' && (
                  <div className="bg-amber-50/60 p-3 rounded-lg border border-amber-200/80 mt-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block mb-0.5">
                      Administrative Review Status
                    </span>
                    <p className="text-xs text-amber-900 break-words">
                      {verification?.remarks || 'Your application has been received and is assigned for administrative review.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 sm:mt-5 pt-2.5 sm:pt-3 border-t border-slate-100 text-[10px] text-slate-400 leading-normal">
              Credential information submitted for administrative verification.
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------
          4. UPDATE & RESUBMIT SECTION (Only when Rejected or No Record)
      ------------------------------------------------------------------- */}
      {(status === 'Rejected' || status === 'NoRecord') && (
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-7 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <svg className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-900">
              {status === 'Rejected'
                ? 'Update and resubmit'
                : 'Submit Professional Credentials for Verification'}
            </h3>
          </div>
          <p className="text-xs text-slate-500 mb-5 leading-relaxed">
            {status === 'Rejected'
              ? 'Please update any incorrect details flagged by the administrator and resubmit your enrollment credentials for review.'
              : 'Enter your bar enrollment and professional details below to submit your credentials to the administrator.'}
          </p>

          {submitSuccess && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
              <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
              <span>{submitSuccess}</span>
            </div>
          )}

          {submitError && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center gap-2">
              <svg className="w-4 h-4 text-rose-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {/* Bar Registration Number */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="barRegistrationNo">
                  Bar Registration Number <span className="text-rose-600">*</span>
                </label>
                <input
                  id="barRegistrationNo"
                  name="barRegistrationNo"
                  type="text"
                  value={form.barRegistrationNo}
                  onChange={handleInputChange}
                  placeholder="e.g. MH/2018/12345"
                  className={`w-full text-xs font-mono px-3 py-2.5 rounded-lg border ${
                    formErrors.barRegistrationNo ? 'border-rose-400 bg-rose-50/20' : 'border-slate-300'
                  } focus:outline-none focus:ring-1 focus:ring-blue-500`}
                />
                {formErrors.barRegistrationNo && (
                  <p className="text-[11px] text-rose-600 mt-1">{formErrors.barRegistrationNo}</p>
                )}
              </div>

              {/* Specialization */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="specialization">
                  Primary Specialization <span className="text-rose-600">*</span>
                </label>
                <input
                  id="specialization"
                  name="specialization"
                  type="text"
                  value={form.specialization}
                  onChange={handleInputChange}
                  placeholder="e.g. Civil & Property Law, Criminal Defense"
                  className={`w-full text-xs px-3 py-2.5 rounded-lg border ${
                    formErrors.specialization ? 'border-rose-400 bg-rose-50/20' : 'border-slate-300'
                  } focus:outline-none focus:ring-1 focus:ring-blue-500`}
                />
                {formErrors.specialization && (
                  <p className="text-[11px] text-rose-600 mt-1">{formErrors.specialization}</p>
                )}
              </div>

              {/* Court of Practice */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="courtOfPractice">
                  Court of Practice
                </label>
                <input
                  id="courtOfPractice"
                  name="courtOfPractice"
                  type="text"
                  value={form.courtOfPractice}
                  onChange={handleInputChange}
                  placeholder="e.g. Bombay High Court, District Court Pune"
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Years of Experience */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="yearsOfExperience">
                  Years of Experience
                </label>
                <input
                  id="yearsOfExperience"
                  name="yearsOfExperience"
                  type="number"
                  min="0"
                  max="60"
                  value={form.yearsOfExperience}
                  onChange={handleInputChange}
                  placeholder="e.g. 8"
                  className={`w-full text-xs px-3 py-2.5 rounded-lg border ${
                    formErrors.yearsOfExperience ? 'border-rose-400 bg-rose-50/20' : 'border-slate-300'
                  } focus:outline-none focus:ring-1 focus:ring-blue-500`}
                />
                {formErrors.yearsOfExperience && (
                  <p className="text-[11px] text-rose-600 mt-1">{formErrors.yearsOfExperience}</p>
                )}
              </div>

              {/* City */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="city">
                  City
                </label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  value={form.city}
                  onChange={handleInputChange}
                  placeholder="e.g. Mumbai, Pune"
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* State */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="state">
                  State
                </label>
                <input
                  id="state"
                  name="state"
                  type="text"
                  value={form.state}
                  onChange={handleInputChange}
                  placeholder="e.g. Maharashtra"
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Credential Document Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="documentName">
                  Credential Document Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="documentName"
                  name="documentName"
                  type="text"
                  value={form.documentName}
                  onChange={handleInputChange}
                  placeholder="e.g. Bar Council Certificate of Enrollment"
                  className={`w-full text-xs px-3 py-2.5 rounded-lg border ${
                    formErrors.documentName ? 'border-rose-400 bg-rose-50/20' : 'border-slate-300'
                  } focus:outline-none focus:ring-1 focus:ring-blue-500`}
                />
                {formErrors.documentName && (
                  <p className="text-[11px] text-rose-600 mt-1">{formErrors.documentName}</p>
                )}
              </div>

              {/* Document Type */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="documentType">
                  Document Type <span className="text-rose-600">*</span>
                </label>
                <input
                  id="documentType"
                  name="documentType"
                  type="text"
                  value={form.documentType}
                  onChange={handleInputChange}
                  placeholder="e.g. Certificate, Bar License, Government Order"
                  className={`w-full text-xs px-3 py-2.5 rounded-lg border ${
                    formErrors.documentType ? 'border-rose-400 bg-rose-50/20' : 'border-slate-300'
                  } focus:outline-none focus:ring-1 focus:ring-blue-500`}
                />
                {formErrors.documentType && (
                  <p className="text-[11px] text-rose-600 mt-1">{formErrors.documentType}</p>
                )}
              </div>
            </div>

            <p className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded border border-slate-200/80 leading-relaxed">
              Credential information submitted for administrative verification.
            </p>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold text-xs transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
              >
                {submitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Submitting Application...</span>
                  </>
                ) : (
                  <>
                    <span>{status === 'Rejected' ? 'Resubmit for verification' : 'Submit credentials'}</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* -------------------------------------------------------------------
          5. CONFIDENTIALITY & LEGAL COMPLIANCE FOOTER
      ------------------------------------------------------------------- */}
      <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-3.5 sm:p-4 flex items-center gap-2.5 sm:gap-3 text-xs text-slate-500">
        <svg className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
        <span className="font-medium text-slate-600">Confidential Professional Information • Authorized Access Only</span>
      </div>
    </div>
  );
}
