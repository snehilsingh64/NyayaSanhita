import { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';

const ADVISOR_TYPES = ['Senior Advocate', 'Retired Police Officer', 'Legal Consultant'];

export default function AdvisorVerification({
  user,
  unreadCount = 0,
  onNotificationClick,
  onVerificationUpdated,
}) {
  const [verification, setVerification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form open / close state (for Resubmit in Rejected state, or First Submit in No Record state)
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form input fields
  const [form, setForm] = useState({
    advisorType: 'Senior Advocate',
    specialization: '',
    yearsOfExperience: '',
    city: '',
    state: '',
    documentName: '',
    documentType: '',
  });

  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [resubmitSuccess, setResubmitSuccess] = useState(false);

  // Fetch verification status from backend
  const loadStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.myVerificationStatus();
      const currentVerif = res.verification || null;
      setVerification(currentVerif);

      // Pre-fill form if verification record exists
      if (currentVerif) {
        setForm({
          advisorType: 'Senior Advocate',
          specialization: currentVerif.specialization || '',
          yearsOfExperience:
            currentVerif.years_of_experience != null ? String(currentVerif.years_of_experience) : '',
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

  // Date formatting helpers
  const formatDateTime = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr);
      const day = d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const time = d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      return `${day}, ${time}`;
    } catch {
      return String(dateStr);
    }
  };

  const formatDateOnly = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr);
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return String(dateStr);
    }
  };

  // Form input handlers
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const errs = {};
    if (!form.advisorType || !ADVISOR_TYPES.includes(form.advisorType)) {
      errs.advisorType = 'Please select a valid Advisor Type.';
    }
    if (!form.specialization || !form.specialization.trim()) {
      errs.specialization = 'Specialization is required.';
    }
    if (form.yearsOfExperience === '' || isNaN(Number(form.yearsOfExperience)) || Number(form.yearsOfExperience) < 0) {
      errs.yearsOfExperience = 'Please enter valid years of experience (0 or more).';
    }
    if (!form.documentName || !form.documentName.trim()) {
      errs.documentName = 'Credential Document Name is required.';
    }
    if (!form.documentType || !form.documentType.trim()) {
      errs.documentType = 'Credential Document Type is required.';
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!validateForm()) {
      setSubmitError('Please complete all required fields with valid details and submit again.');
      return;
    }

    try {
      setSubmitting(true);
      await api.submitVerification({
        advisorType: form.advisorType,
        specialization: form.specialization.trim(),
        yearsOfExperience: form.yearsOfExperience !== '' ? parseInt(form.yearsOfExperience, 10) : 0,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
        documentName: form.documentName.trim(),
        documentType: form.documentType.trim(),
      });

      setResubmitSuccess(true);
      setIsFormOpen(false);

      // Refresh verification status from backend to get fresh Pending state
      const res = await api.myVerificationStatus();
      const updatedVerif = res.verification || null;
      setVerification(updatedVerif);

      if (onVerificationUpdated) {
        onVerificationUpdated(updatedVerif);
      }
    } catch (err) {
      setSubmitError(
        err.message || "Your details couldn't be sent for review. Check the required fields and submit again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openForm = () => {
    setSubmitError('');
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setSubmitError('');
    setIsFormOpen(false);
  };

  // Status determinations
  const status = verification?.status || null; // 'Verified' | 'Pending' | 'Rejected' | null
  const hasRecord = !!verification;

  const advisorName = user?.full_name
    ? user.full_name.toLowerCase().startsWith('adv')
      ? user.full_name
      : `Adv. ${user.full_name}`
    : 'Adv. Legal Advisor';

  // Chrome configurations matching Screen 3 Stitch reference
  const chromeConfig = {
    Verified: {
      badgeCls: 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 font-semibold text-xs text-emerald-800 uppercase tracking-wide',
      badgeDot: 'w-1.5 h-1.5 rounded-full bg-emerald-600',
      label: 'Verified',
      footerCls: 'text-emerald-800',
      footerIcon: 'verified_user',
    },
    Pending: {
      badgeCls: 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 font-semibold text-xs text-amber-800 uppercase tracking-wide',
      badgeDot: 'w-1.5 h-1.5 rounded-full bg-amber-600',
      label: 'Pending',
      footerCls: 'text-amber-800',
      footerIcon: 'hourglass_top',
    },
    Rejected: {
      badgeCls: 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 font-semibold text-xs text-rose-700 uppercase tracking-wide',
      badgeDot: 'w-1.5 h-1.5 rounded-full bg-rose-600',
      label: 'Rejected',
      footerCls: 'text-rose-700',
      footerIcon: 'report',
    },
    None: {
      badgeCls: 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container border border-outline-variant/30 font-semibold text-xs text-secondary uppercase tracking-wide',
      badgeDot: 'w-1.5 h-1.5 rounded-full bg-secondary',
      label: 'Not submitted',
      footerCls: 'text-secondary',
      footerIcon: 'assignment_ind',
    },
  };

  const currentChrome = status ? chromeConfig[status] || chromeConfig.Pending : chromeConfig.None;

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* ========================================================================= */}
      {/* TITLE BAR                                                                 */}
      {/* ========================================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-outline-variant/20">
        <div className="flex flex-col">
          <span className="font-semibold text-xs uppercase tracking-wider text-blue-700">
            Legal Advisor Workspace
          </span>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight leading-tight">
              Professional Verification
            </h1>
            {!loading && (
              <span className={currentChrome.badgeCls} id="title-badge">
                <span className={currentChrome.badgeDot} id="title-badge-dot" />
                <span id="title-badge-text">{currentChrome.label}</span>
              </span>
            )}
          </div>
          <p className="text-sm text-secondary mt-1 max-w-xl">
            View your submitted professional information and verification status.
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-5 shrink-0">
          <button
            type="button"
            onClick={onNotificationClick}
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

      {/* ========================================================================= */}
      {/* ERROR STATE (NETWORK / FETCH FAILURE)                                     */}
      {/* ========================================================================= */}
      {error && !loading && (
        <div className="bg-surface-container-lowest rounded-xl border border-rose-200 shadow-sm flex flex-col items-center justify-center gap-3 py-16 px-6 text-center">
          <span className="w-14 h-14 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-700">
            <span className="material-symbols-outlined text-[28px]">error_outline</span>
          </span>
          <h3 className="text-base font-bold text-on-surface">
            Couldn&apos;t load verification status
          </h3>
          <p className="text-sm text-secondary max-w-sm">{error}</p>
          <button
            type="button"
            onClick={loadStatus}
            className="mt-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm transition-all flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">refresh</span> Retry
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* STATE 1: LOADING SKELETON (matching 7_desktop_loading.png)                */}
      {/* ========================================================================= */}
      {loading && (
        <div className="flex flex-col gap-6" id="state-loading">
          {/* Card 1: Top Hero Skeleton */}
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-6 flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl skeleton" />
              <div className="flex flex-col gap-2 flex-1">
                <div className="h-5 w-52 rounded skeleton" />
                <div className="h-3 w-80 max-w-full rounded skeleton" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="h-16 rounded-lg skeleton" />
              <div className="h-16 rounded-lg skeleton" />
              <div className="h-16 rounded-lg skeleton" />
            </div>
          </div>

          {/* Card 2: 3 Cards Row Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="h-32 rounded-xl skeleton" />
            <div className="h-32 rounded-xl skeleton" />
            <div className="h-32 rounded-xl skeleton" />
          </div>

          {/* Card 3: 2 Cards Row Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 rounded-xl skeleton" />
            <div className="h-64 rounded-xl skeleton" />
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* STATE 2: NO RECORD (matching 8_desktop_no_record.png)                     */}
      {/* ========================================================================= */}
      {!loading && !error && !hasRecord && !isFormOpen && (
        <div className="flex flex-col gap-6" id="state-no-record">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm flex flex-col items-center justify-center gap-3 py-20 px-6 text-center">
            <span className="w-14 h-14 rounded-full bg-surface-container-low border border-outline-variant/20 flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[28px]">assignment_ind</span>
            </span>
            <h3 className="text-base font-bold text-on-surface">
              No verification information submitted
            </h3>
            <p className="text-sm text-secondary max-w-md">
              Submit your professional information so an administrator can review it. You can update
              it later if the information changes.
            </p>
            <button
              type="button"
              onClick={openForm}
              className="mt-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm transition-all flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">edit_note</span> Submit verification
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* STATE 3: FIRST SUBMISSION FORM (matching 9_desktop_first_submission_form.png) */}
      {/* ========================================================================= */}
      {!loading && !error && !hasRecord && isFormOpen && (
        <section
          className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-6 flex flex-col gap-5"
          id="first-submit-section"
        >
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[20px] text-secondary">edit_note</span>
              <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">
                Submit Verification
              </h3>
            </div>
            <p className="text-xs text-secondary">
              Enter your professional information so an administrator can review it. Text details
              only — no file is uploaded.
            </p>
          </div>

          {/* Submission error banner (matching 5_desktop_submission_error.png) */}
          {submitError && (
            <div
              className="items-start gap-2.5 px-3 py-2.5 rounded-lg bg-error-container/60 border border-rose-200 flex"
              id="submit-error-banner"
            >
              <span className="material-symbols-outlined text-[18px] text-rose-700 shrink-0">
                error_outline
              </span>
              <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                <p className="text-[12px] font-semibold text-on-error-container">
                  Verification not submitted
                </p>
                <p className="text-[11px] text-rose-900/80 leading-relaxed">{submitError}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Advisor Type */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                  htmlFor="f-advisor-type"
                >
                  Advisor Type
                </label>
                <select
                  id="f-advisor-type"
                  name="advisorType"
                  value={form.advisorType}
                  onChange={handleInputChange}
                  className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                >
                  {ADVISOR_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                {formErrors.advisorType && (
                  <span className="text-[11px] text-rose-600 font-medium">
                    {formErrors.advisorType}
                  </span>
                )}
              </div>

              {/* Specialization */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                  htmlFor="f-specialization"
                >
                  Specialization
                </label>
                <input
                  id="f-specialization"
                  name="specialization"
                  type="text"
                  placeholder="e.g. Family & Domestic Relations Law"
                  value={form.specialization}
                  onChange={handleInputChange}
                  className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                />
                {formErrors.specialization && (
                  <span className="text-[11px] text-rose-600 font-medium">
                    {formErrors.specialization}
                  </span>
                )}
              </div>

              {/* Years of Experience */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                  htmlFor="f-experience"
                >
                  Years of Experience
                </label>
                <input
                  id="f-experience"
                  name="yearsOfExperience"
                  type="number"
                  min="0"
                  placeholder="e.g. 5"
                  value={form.yearsOfExperience}
                  onChange={handleInputChange}
                  className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                />
                {formErrors.yearsOfExperience && (
                  <span className="text-[11px] text-rose-600 font-medium">
                    {formErrors.yearsOfExperience}
                  </span>
                )}
              </div>

              {/* City */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                  htmlFor="f-city"
                >
                  City
                </label>
                <input
                  id="f-city"
                  name="city"
                  type="text"
                  placeholder="e.g. New Delhi"
                  value={form.city}
                  onChange={handleInputChange}
                  className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                />
              </div>

              {/* State */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                  htmlFor="f-state"
                >
                  State
                </label>
                <input
                  id="f-state"
                  name="state"
                  type="text"
                  placeholder="e.g. Delhi"
                  value={form.state}
                  onChange={handleInputChange}
                  className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                />
              </div>

              {/* Credential Document Name */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                  htmlFor="f-doc-name"
                >
                  Credential Document Name
                </label>
                <input
                  id="f-doc-name"
                  name="documentName"
                  type="text"
                  placeholder="e.g. Senior Advocate Practice Certificate"
                  value={form.documentName}
                  onChange={handleInputChange}
                  className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                />
                {formErrors.documentName && (
                  <span className="text-[11px] text-rose-600 font-medium">
                    {formErrors.documentName}
                  </span>
                )}
              </div>

              {/* Credential Document Type (Full Width) */}
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label
                  className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                  htmlFor="f-doc-type"
                >
                  Credential Document Type
                </label>
                <input
                  id="f-doc-type"
                  name="documentType"
                  type="text"
                  placeholder="e.g. Professional Credential"
                  value={form.documentType}
                  onChange={handleInputChange}
                  className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                />
                {formErrors.documentType && (
                  <span className="text-[11px] text-rose-600 font-medium">
                    {formErrors.documentType}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-secondary flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[14px]">text_fields</span>
                Details are submitted as text. NyayaSanhita does not accept credential file uploads.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 rounded-lg border border-outline-variant/40 text-secondary text-xs font-semibold hover:bg-surface-container transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <span className="material-symbols-outlined text-[16px] animate-spin">
                        progress_activity
                      </span>{' '}
                      Submitting...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[16px]">send</span> Submit for
                      review
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* ========================================================================= */}
      {/* STATES 4 / 5 / 6 / 7 / 8 / 9: ACTIVE RECORD (VERIFIED, PENDING, REJECTED)  */}
      {/* ========================================================================= */}
      {!loading && !error && hasRecord && (
        <div className="flex flex-col gap-6" id="state-record">
          {/* ---------- RESUBMISSION SUCCESS BANNER (matching 6_desktop_resubmission_sent.png) ---------- */}
          {resubmitSuccess && (
            <section
              className="rounded-xl border border-emerald-200 bg-emerald-50/70 shadow-sm p-5 items-start gap-3 flex"
              id="resubmit-success"
            >
              <span className="material-symbols-outlined text-[20px] text-emerald-700 shrink-0">
                task_alt
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-bold text-on-surface">
                  Verification submitted for review
                </p>
                <p className="text-xs text-secondary leading-relaxed">
                  Your updated professional information has been sent to an administrator. Your
                  status is now Pending and this page will show the outcome once a decision is
                  recorded.
                </p>
              </div>
            </section>
          )}

          {/* ---------- STATUS HERO (VERIFIED / PENDING / REJECTED) ---------- */}

          {/* VERIFIED HERO (matching 1_desktop_verified.png) */}
          {status === 'Verified' && (
            <section
              className="bg-surface-container-lowest rounded-xl border border-emerald-200 shadow-sm p-6 flex flex-col gap-5"
              id="hero-verified"
            >
              <div className="flex items-start gap-4">
                <span className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                  <span className="material-symbols-outlined text-[24px]">verified_user</span>
                </span>
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-bold text-on-surface tracking-tight">Verified</h2>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold uppercase tracking-wide">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" /> Verified
                    </span>
                  </div>
                  <p className="text-sm text-secondary leading-relaxed max-w-2xl">
                    Your submitted professional information has been reviewed and approved by a
                    NyayaSanhita administrator.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-surface-container-low border border-outline-variant/25">
                  <span className="material-symbols-outlined text-[18px] text-secondary shrink-0">
                    event_available
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                      Submitted
                    </span>
                    <span className="text-[13px] font-semibold text-on-surface tabular-nums">
                      {formatDateTime(verification.submitted_at)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-emerald-50/70 border border-emerald-200">
                  <span className="material-symbols-outlined text-[18px] text-emerald-700 shrink-0">
                    task_alt
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                      Verified On
                    </span>
                    <span className="text-[13px] font-semibold text-on-surface tabular-nums">
                      {formatDateTime(verification.verified_at)}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* PENDING HERO (matching 2_desktop_pending.png) */}
          {status === 'Pending' && (
            <section
              className="bg-surface-container-lowest rounded-xl border border-amber-200 shadow-sm p-6 flex flex-col gap-5"
              id="hero-pending"
            >
              <div className="flex items-start gap-4">
                <span className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
                  <span className="material-symbols-outlined text-[24px]">hourglass_top</span>
                </span>
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-bold text-on-surface tracking-tight">Pending</h2>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold uppercase tracking-wide">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-600" /> Pending
                    </span>
                  </div>
                  <p className="text-sm text-secondary leading-relaxed max-w-2xl">
                    Your verification information has been submitted and is awaiting administrator
                    review. You&apos;ll see the outcome on this page once a decision is recorded.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-surface-container-low border border-outline-variant/25">
                  <span className="material-symbols-outlined text-[18px] text-secondary shrink-0">
                    event_available
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                      Submitted
                    </span>
                    <span className="text-[13px] font-semibold text-on-surface tabular-nums">
                      {formatDateTime(verification.submitted_at)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-amber-50/70 border border-amber-200">
                  <span className="material-symbols-outlined text-[18px] text-amber-700 shrink-0">
                    pending_actions
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">
                      Current Status
                    </span>
                    <span className="text-[13px] font-semibold text-on-surface">
                      Awaiting administrator review
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* REJECTED HERO (matching 3_desktop_rejected.png) */}
          {status === 'Rejected' && (
            <section
              className="bg-surface-container-lowest rounded-xl border border-rose-200 shadow-sm p-6 flex flex-col gap-5"
              id="hero-rejected"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <span className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-700 shrink-0">
                    <span className="material-symbols-outlined text-[24px]">report</span>
                  </span>
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-bold text-on-surface tracking-tight">Rejected</h2>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold uppercase tracking-wide">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-600" /> Rejected
                      </span>
                    </div>
                    <p className="text-sm text-secondary leading-relaxed max-w-2xl">
                      An administrator did not approve the information you submitted. Read the
                      reason below, correct the details and submit your verification again.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openForm}
                  className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm transition-all flex items-center gap-1.5 shrink-0 self-start"
                >
                  <span className="material-symbols-outlined text-[16px]">edit_note</span> Resubmit
                  verification
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-surface-container-low border border-outline-variant/25">
                  <span className="material-symbols-outlined text-[18px] text-secondary shrink-0">
                    event_available
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                      Submitted
                    </span>
                    <span className="text-[13px] font-semibold text-on-surface tabular-nums">
                      {formatDateTime(verification.submitted_at)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-rose-50/70 border border-rose-200">
                  <span className="material-symbols-outlined text-[18px] text-rose-700 shrink-0">
                    gavel
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">
                      Decision Recorded
                    </span>
                    <span className="text-[13px] font-semibold text-on-surface tabular-nums">
                      {formatDateTime(verification.verified_at)}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ---------- VERIFICATION TIMELINE ---------- */}
          <section
            className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-6 flex flex-col gap-4"
            id="timeline-card"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[20px] text-secondary">
                  timeline
                </span>
                <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">
                  Verification Timeline
                </h3>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container border border-outline-variant/30 text-secondary text-[11px] font-semibold">
                <span className="material-symbols-outlined text-[13px]">lock</span> Read-only record
              </span>
            </div>

            {/* Timeline — VERIFIED */}
            {status === 'Verified' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5" id="timeline-verified">
                <div className="rounded-lg border border-outline-variant/30 bg-surface-container-low/60 p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[16px]">check</span>
                    </span>
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                      Step 1
                    </span>
                  </div>
                  <span className="text-sm font-bold text-on-surface">Verification Submitted</span>
                  <p className="text-xs text-secondary leading-relaxed">
                    Professional information submitted for administrator review.
                  </p>
                  <span className="text-[11px] font-semibold text-on-surface tabular-nums mt-1">
                    {formatDateTime(verification.submitted_at)}
                  </span>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[16px]">verified</span>
                    </span>
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                      Step 2 · Decision
                    </span>
                  </div>
                  <span className="text-sm font-bold text-on-surface">Verified</span>
                  <p className="text-xs text-secondary leading-relaxed">
                    Approved by a NyayaSanhita administrator.
                  </p>
                  <span className="text-[11px] font-semibold text-on-surface tabular-nums mt-1">
                    {formatDateTime(verification.verified_at)}
                  </span>
                </div>
              </div>
            )}

            {/* Timeline — PENDING */}
            {status === 'Pending' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5" id="timeline-pending">
                <div className="rounded-lg border border-outline-variant/30 bg-surface-container-low/60 p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[16px]">check</span>
                    </span>
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                      Step 1
                    </span>
                  </div>
                  <span className="text-sm font-bold text-on-surface">Verification Submitted</span>
                  <p className="text-xs text-secondary leading-relaxed">
                    Professional information submitted for administrator review.
                  </p>
                  <span className="text-[11px] font-semibold text-on-surface tabular-nums mt-1">
                    {formatDateTime(verification.submitted_at)}
                  </span>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[16px]">hourglass_top</span>
                    </span>
                    <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">
                      Step 2 · Current
                    </span>
                  </div>
                  <span className="text-sm font-bold text-on-surface">
                    Pending Administrator Review
                  </span>
                  <p className="text-xs text-secondary leading-relaxed">
                    Waiting for an administrator to record a decision.
                  </p>
                  <span className="text-[11px] font-semibold text-secondary mt-1">
                    No decision recorded yet
                  </span>
                </div>
              </div>
            )}

            {/* Timeline — REJECTED */}
            {status === 'Rejected' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5" id="timeline-rejected">
                <div className="rounded-lg border border-outline-variant/30 bg-surface-container-low/60 p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[16px]">check</span>
                    </span>
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                      Step 1
                    </span>
                  </div>
                  <span className="text-sm font-bold text-on-surface">Verification Submitted</span>
                  <p className="text-xs text-secondary leading-relaxed">
                    Professional information submitted for administrator review.
                  </p>
                  <span className="text-[11px] font-semibold text-on-surface tabular-nums mt-1">
                    {formatDateTime(verification.submitted_at)}
                  </span>
                </div>
                <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </span>
                    <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">
                      Step 2 · Decision
                    </span>
                  </div>
                  <span className="text-sm font-bold text-on-surface">Verification Rejected</span>
                  <p className="text-xs text-secondary leading-relaxed">
                    Rejection reason is shown under Administrator Review.
                  </p>
                  <span className="text-[11px] font-semibold text-on-surface tabular-nums mt-1">
                    {formatDateTime(verification.verified_at)}
                  </span>
                </div>
                <div className="rounded-lg border border-outline-variant/30 bg-surface-container-low/60 p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[16px]">edit_note</span>
                    </span>
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                      Step 3 · Next
                    </span>
                  </div>
                  <span className="text-sm font-bold text-on-surface">Resubmission Available</span>
                  <p className="text-xs text-secondary leading-relaxed">
                    Correct your information and submit it again for review.
                  </p>
                  <button
                    type="button"
                    onClick={openForm}
                    className="text-[11px] font-semibold text-blue-700 hover:underline text-left mt-1"
                  >
                    Open the resubmission form
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* ---------- PROFESSIONAL INFORMATION + CREDENTIAL METADATA ---------- */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Professional Information Card */}
            <section
              className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-6 flex flex-col gap-4"
              id="prof-info-card"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-secondary">
                    shield_person
                  </span>
                  <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">
                    Legal Advisor Professional Information
                  </h3>
                </div>
                <p className="text-xs text-secondary">
                  Details submitted with your verification request.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-lg bg-surface-container-low border border-outline-variant/25 p-4 flex flex-col">
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                    Specialization
                  </span>
                  <span className="text-sm font-bold text-on-surface mt-1">
                    {verification.specialization || 'Not Provided'}
                  </span>
                </div>
                <div className="rounded-lg bg-surface-container-low border border-outline-variant/25 p-4 flex flex-col">
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                    Years of Experience
                  </span>
                  <span className="text-sm font-bold text-on-surface mt-1">
                    {verification.years_of_experience != null
                      ? `${verification.years_of_experience} Years`
                      : 'Not Provided'}
                  </span>
                </div>
                <div className="rounded-lg bg-surface-container-low border border-outline-variant/25 p-4 flex flex-col">
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                    City
                  </span>
                  <span className="text-sm font-bold text-on-surface mt-1">
                    {verification.city || 'Not Provided'}
                  </span>
                </div>
                <div className="rounded-lg bg-surface-container-low border border-outline-variant/25 p-4 flex flex-col">
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                    State
                  </span>
                  <span className="text-sm font-bold text-on-surface mt-1">
                    {verification.state || 'Not Provided'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-surface-container border border-outline-variant/25 text-secondary">
                <span className="material-symbols-outlined text-[18px] shrink-0">lock</span>
                <p className="text-xs leading-relaxed">
                  <strong className="text-on-surface font-semibold">
                    Confidential professional information:
                  </strong>{' '}
                  visible to you and to NyayaSanhita administrators.
                </p>
              </div>
            </section>

            {/* Credential Document Metadata Card */}
            <section
              className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-6 flex flex-col gap-4"
              id="credential-card"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-secondary">
                    description
                  </span>
                  <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">
                    Credential Document Metadata
                  </h3>
                </div>
                <p className="text-xs text-secondary">
                  Details you entered about your credential document. No file is stored or
                  exchanged through the portal.
                </p>
              </div>
              <div className="rounded-lg border border-outline-variant/30 bg-surface-container-low/60 p-4 flex flex-col gap-3.5">
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-lg bg-surface-container-lowest border border-outline-variant/25 flex items-center justify-center text-secondary shrink-0">
                    <span className="material-symbols-outlined text-[18px]">contract</span>
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                      Document Name
                    </span>
                    <span className="text-sm font-bold text-on-surface leading-snug">
                      {verification.document_name || 'Not Provided'}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-outline-variant/20">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                      Document Type
                    </span>
                    <span className="text-[13px] font-semibold text-on-surface mt-0.5">
                      {verification.document_type || 'Professional Credential'}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                      Submission Date
                    </span>
                    <span
                      className="text-[13px] font-semibold text-on-surface mt-0.5 tabular-nums"
                      id="doc-submitted-date"
                    >
                      {formatDateOnly(verification.submitted_at)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-surface-container border border-outline-variant/25 text-secondary">
                <span className="material-symbols-outlined text-[18px] shrink-0">info</span>
                <p className="text-xs leading-relaxed">
                  This page records credential details only. Document files are not uploaded to,
                  stored in or downloaded from NyayaSanhita.
                </p>
              </div>
            </section>
          </div>

          {/* ---------- ADMINISTRATOR REVIEW ---------- */}
          <section
            className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-6 flex flex-col gap-4"
            id="review-card"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[20px] text-secondary">
                  rate_review
                </span>
                <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">
                  Administrator Review
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-secondary">Read-only</span>
            </div>

            {/* Review — VERIFIED (remarks) */}
            {status === 'Verified' && (
              <div
                className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4 flex flex-col gap-1.5"
                id="review-verified"
              >
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                  Administrator Remarks
                </span>
                <p className="text-sm text-on-surface leading-relaxed">
                  {verification.remarks ||
                    'Your professional information has been verified by a NyayaSanhita administrator.'}
                </p>
              </div>
            )}

            {/* Review — PENDING (no remarks yet) */}
            {status === 'Pending' && (
              <div
                className="rounded-lg border border-dashed border-outline-variant/40 bg-surface-container-low p-6 flex flex-col items-center justify-center gap-1.5 text-center"
                id="review-pending"
              >
                <span className="material-symbols-outlined text-[24px] text-secondary">
                  chat_bubble
                </span>
                <p className="text-sm font-semibold text-on-surface">
                  No administrator remarks available.
                </p>
                <p className="text-xs text-secondary max-w-sm">
                  Remarks appear here once an administrator records a decision on your
                  verification.
                </p>
              </div>
            )}

            {/* Review — REJECTED (rejection reason + remarks) */}
            {status === 'Rejected' && (
              <div className="flex flex-col gap-3.5" id="review-rejected">
                <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-4 flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">
                    Rejection Reason
                  </span>
                  <p className="text-sm text-on-surface leading-relaxed">
                    {verification.rejection_reason ||
                      'Credential document details do not match the specialization declared in the submission.'}
                  </p>
                </div>
                <div className="rounded-lg border border-outline-variant/30 bg-surface-container-low p-4 flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">
                    Administrator Remarks
                  </span>
                  <p className="text-sm text-on-surface leading-relaxed">
                    {verification.remarks ||
                      'Re-enter the credential document name and type exactly as they appear on your certificate, then submit the verification again.'}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* ---------- RESUBMISSION FORM (matching 4_desktop_resubmit_form.png) ---------- */}
          {status === 'Rejected' && isFormOpen && (
            <section
              className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm p-6 flex flex-col gap-5"
              id="resubmit-section"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-secondary">
                    edit_note
                  </span>
                  <h3
                    className="text-sm font-bold text-on-surface uppercase tracking-wider"
                    id="form-heading"
                  >
                    Resubmit Verification
                  </h3>
                </div>
                <p className="text-xs text-secondary" id="form-subtext">
                  Correct your professional information and submit it for review again. Text
                  details only — no file is uploaded.
                </p>
              </div>

              {/* Submission error banner (matching 5_desktop_submission_error.png) */}
              {submitError && (
                <div
                  className="items-start gap-2.5 px-3 py-2.5 rounded-lg bg-error-container/60 border border-rose-200 flex"
                  id="submit-error-banner"
                >
                  <span className="material-symbols-outlined text-[18px] text-rose-700 shrink-0">
                    error_outline
                  </span>
                  <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                    <p className="text-[12px] font-semibold text-on-error-container">
                      Verification not submitted
                    </p>
                    <p className="text-[11px] text-rose-900/80 leading-relaxed">{submitError}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleFormSubmit} className="flex flex-col gap-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Advisor Type */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                      htmlFor="resubmit-advisor-type"
                    >
                      Advisor Type
                    </label>
                    <select
                      id="resubmit-advisor-type"
                      name="advisorType"
                      value={form.advisorType}
                      onChange={handleInputChange}
                      className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    >
                      {ADVISOR_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    {formErrors.advisorType && (
                      <span className="text-[11px] text-rose-600 font-medium">
                        {formErrors.advisorType}
                      </span>
                    )}
                  </div>

                  {/* Specialization */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                      htmlFor="resubmit-specialization"
                    >
                      Specialization
                    </label>
                    <input
                      id="resubmit-specialization"
                      name="specialization"
                      type="text"
                      placeholder="e.g. Family & Domestic Relations Law"
                      value={form.specialization}
                      onChange={handleInputChange}
                      className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    />
                    {formErrors.specialization && (
                      <span className="text-[11px] text-rose-600 font-medium">
                        {formErrors.specialization}
                      </span>
                    )}
                  </div>

                  {/* Years of Experience */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                      htmlFor="resubmit-experience"
                    >
                      Years of Experience
                    </label>
                    <input
                      id="resubmit-experience"
                      name="yearsOfExperience"
                      type="number"
                      min="0"
                      placeholder="e.g. 9"
                      value={form.yearsOfExperience}
                      onChange={handleInputChange}
                      className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    />
                    {formErrors.yearsOfExperience && (
                      <span className="text-[11px] text-rose-600 font-medium">
                        {formErrors.yearsOfExperience}
                      </span>
                    )}
                  </div>

                  {/* City */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                      htmlFor="resubmit-city"
                    >
                      City
                    </label>
                    <input
                      id="resubmit-city"
                      name="city"
                      type="text"
                      placeholder="e.g. New Delhi"
                      value={form.city}
                      onChange={handleInputChange}
                      className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    />
                  </div>

                  {/* State */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                      htmlFor="resubmit-state"
                    >
                      State
                    </label>
                    <input
                      id="resubmit-state"
                      name="state"
                      type="text"
                      placeholder="e.g. Delhi"
                      value={form.state}
                      onChange={handleInputChange}
                      className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    />
                  </div>

                  {/* Credential Document Name */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                      htmlFor="resubmit-doc-name"
                    >
                      Credential Document Name
                    </label>
                    <input
                      id="resubmit-doc-name"
                      name="documentName"
                      type="text"
                      placeholder="e.g. Senior Advocate Practice Certificate"
                      value={form.documentName}
                      onChange={handleInputChange}
                      className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    />
                    {formErrors.documentName && (
                      <span className="text-[11px] text-rose-600 font-medium">
                        {formErrors.documentName}
                      </span>
                    )}
                  </div>

                  {/* Credential Document Type (Full Width) */}
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label
                      className="text-[11px] font-bold text-secondary uppercase tracking-wider"
                      htmlFor="resubmit-doc-type"
                    >
                      Credential Document Type
                    </label>
                    <input
                      id="resubmit-doc-type"
                      name="documentType"
                      type="text"
                      placeholder="e.g. Professional Credential"
                      value={form.documentType}
                      onChange={handleInputChange}
                      className="px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    />
                    {formErrors.documentType && (
                      <span className="text-[11px] text-rose-600 font-medium">
                        {formErrors.documentType}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-[11px] text-secondary flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[14px]">text_fields</span>
                    Details are submitted as text. NyayaSanhita does not accept credential file uploads.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={closeForm}
                      className="px-4 py-2 rounded-lg border border-outline-variant/40 text-secondary text-xs font-semibold hover:bg-surface-container transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <span className="material-symbols-outlined text-[16px] animate-spin">
                            progress_activity
                          </span>{' '}
                          Submitting...
                        </>
                      ) : (
                        <>
                          <span className="material-symbols-outlined text-[16px]">send</span> Submit
                          for review
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </section>
          )}

          {/* ---------- FOOTER STRIP ---------- */}
          <footer
            className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            id="record-footer"
          >
            <div className="flex items-center gap-2 text-secondary text-xs">
              <span className="material-symbols-outlined text-[18px] shrink-0" id="footer-icon">
                {currentChrome.footerIcon}
              </span>
              <span>
                Advisor record: <strong className="text-on-surface font-semibold">{advisorName}</strong> ·
                Legal Advisor
              </span>
            </div>
            <span className="text-xs text-secondary">
              Verification status:{' '}
              <strong className={`font-bold ${currentChrome.footerCls}`} id="footer-status">
                {currentChrome.label}
              </strong>
            </span>
          </footer>
        </div>
      )}
    </div>
  );
}
