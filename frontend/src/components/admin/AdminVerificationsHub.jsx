import { useState, useMemo } from 'react';
import { api } from '../../services/api';

export default function AdminVerificationsHub({
  verifications = [],
  professionals = { lawyers: [], advisors: [] },
  onInspectDossier,
  onRefresh,
}) {
  const [activeTab, setActiveTab] = useState('lawyers'); // 'lawyers' | 'advisors' | 'directory'
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const lawyerVerifications = useMemo(
    () => verifications.filter((v) => v.verification_type === 'Lawyer'),
    [verifications]
  );

  const advisorVerifications = useMemo(
    () => verifications.filter((v) => v.verification_type === 'Advisor'),
    [verifications]
  );

  const empaneledList = useMemo(() => {
    const lawyers = (professionals.lawyers || []).map((l) => ({ ...l, roleType: 'Lawyer' }));
    const advisors = (professionals.advisors || []).map((a) => ({ ...a, roleType: 'Advisor' }));
    return [...lawyers, ...advisors];
  }, [professionals]);

  // Filter pending items based on search
  const filteredLawyers = useMemo(() => {
    return lawyerVerifications.filter(
      (v) =>
        !searchTerm.trim() ||
        (v.full_name && v.full_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.document_name && v.document_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.email && v.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.phone && v.phone.includes(searchTerm))
    );
  }, [lawyerVerifications, searchTerm]);

  const filteredAdvisors = useMemo(() => {
    return advisorVerifications.filter(
      (v) =>
        !searchTerm.trim() ||
        (v.full_name && v.full_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.document_name && v.document_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.email && v.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.phone && v.phone.includes(searchTerm))
    );
  }, [advisorVerifications, searchTerm]);

  const filteredDirectory = useMemo(() => {
    return empaneledList.filter(
      (p) =>
        !searchTerm.trim() ||
        (p.full_name && p.full_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.email && p.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.phone && p.phone.includes(searchTerm))
    );
  }, [empaneledList, searchTerm]);

  const handleQuickApprove = async (dossier) => {
    try {
      setActionLoading(true);
      setError('');
      setSuccess('');
      await api.approveVerification(dossier.verification_id, 'Quick approved from Verifications Hub');
      setSuccess(`Approved ${dossier.full_name} successfully.`);
      if (onRefresh) onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to approve verification.');
    } finally {
      setActionLoading(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'PR';
    const parts = name.split(' ');
    return parts.length > 1
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="max-w-[1280px] w-full mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-1">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold text-[11px] uppercase tracking-wider">
            <span>Portal Oversight</span>
            <span>/</span>
            <span>Professional Accreditation</span>
            <span>/</span>
            <span className="text-[#002855]">Active Verification Desk</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Verifications &amp; Credentials Hub
            </h1>
            <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 text-xs rounded-full font-bold flex items-center gap-1 border border-amber-300">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
              {verifications.length} Actionable
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Review authentications for legal practitioners and legal advisors against State Bar Councils and legal aid empanelment criteria.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-end">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors border border-slate-200"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
              Refresh Queue
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-medium">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-medium">
          {success}
        </div>
      )}

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Pending */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">Total Pending</span>
            <span className="p-1.5 bg-amber-50 text-amber-800 rounded-lg">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            </span>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-slate-900">{verifications.length}</span>
              <span className="text-xs text-slate-500">dossiers</span>
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
              <span className="font-semibold text-slate-900">{lawyerVerifications.length} Advocates</span>
              <span>•</span>
              <span>{advisorVerifications.length} Advisors</span>
            </p>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] text-amber-700 font-semibold flex items-center gap-1">
            <span>Requires Admin Triage</span>
          </div>
        </div>

        {/* Card 2: Verified Advocates */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">Verified Advocates</span>
            <span className="p-1.5 bg-blue-50 text-blue-700 rounded-lg">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            </span>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-slate-900">{professionals.lawyers?.length || 0}</span>
              <span className="text-xs text-emerald-700 font-semibold">Active</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Empaneled Bar practitioners</p>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] text-slate-500">
            Authorized for case litigation
          </div>
        </div>

        {/* Card 3: Verified Advisors */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">Verified Advisors</span>
            <span className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            </span>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-slate-900">{professionals.advisors?.length || 0}</span>
              <span className="text-xs text-emerald-700 font-semibold">Active</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Legal consultants &amp; advisors</p>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] text-slate-500">
            Available for citizen consultations
          </div>
        </div>

        {/* Card 4: SLA Target */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">Avg. Turnaround</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-700 rounded-lg">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            </span>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-slate-900">24h</span>
              <span className="text-xs text-emerald-700 font-bold">✓ Target SLA</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Institutional verification review</p>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] text-slate-500">
            Prompt review required under NALSA rules
          </div>
        </div>
      </div>

      {/* Sub-Tabs & Filter Strip */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('lawyers')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'lawyers'
                ? 'bg-[#002855] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>Lawyer Applications</span>
            <span
              className={`px-2 py-0.2 text-[10px] rounded-full font-bold ${
                activeTab === 'lawyers' ? 'bg-blue-800 text-blue-100' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {lawyerVerifications.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('advisors')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'advisors'
                ? 'bg-[#002855] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>Legal Advisor Applications</span>
            <span
              className={`px-2 py-0.2 text-[10px] rounded-full font-bold ${
                activeTab === 'advisors' ? 'bg-blue-800 text-blue-100' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {advisorVerifications.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'directory'
                ? 'bg-[#002855] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>Empaneled Directory</span>
            <span
              className={`px-2 py-0.2 text-[10px] rounded-full font-bold ${
                activeTab === 'directory' ? 'bg-blue-800 text-blue-100' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {empaneledList.length}
            </span>
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, email, phone..."
            className="w-full text-xs rounded-lg border-slate-200 pl-8 pr-3 py-1.5 bg-slate-50 focus:bg-white focus:border-[#002855] focus:ring-[#002855]"
          />
          <svg className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          </svg>
        </div>
      </div>

      {/* Tab 1: Lawyer Applications List */}
      {activeTab === 'lawyers' && (
        <div className="space-y-4">
          {filteredLawyers.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
              No pending advocate verification applications found.
            </div>
          ) : (
            filteredLawyers.map((dossier) => (
              <article
                key={dossier.verification_id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 hover:border-slate-300 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Profile Info */}
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-blue-50 text-[#002855] flex items-center justify-center font-bold text-base border border-blue-100 flex-shrink-0">
                      {getInitials(dossier.full_name)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-slate-900">{dossier.full_name}</h3>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-[#002855] border border-blue-200">
                          Role: Advocate / Lawyer
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          #VER-{String(dossier.verification_id).padStart(4, '0')}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-slate-500">
                        <span>
                          <strong className="text-slate-700">Document:</strong> {dossier.document_name}
                        </span>
                        <span>•</span>
                        <span>
                          <strong className="text-slate-700">Type:</strong> {dossier.document_type}
                        </span>
                        <span>•</span>
                        <span>
                          <strong className="text-slate-700">Contact:</strong> {dossier.phone} • {dossier.email}
                        </span>
                      </div>
                      <div className="mt-2 text-xs text-slate-400">
                        Submitted on: {new Date(dossier.submitted_at).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 self-end lg:self-center flex-wrap">
                    <button
                      type="button"
                      onClick={() => onInspectDossier(dossier)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-[#002855] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      Inspect &amp; Verify Dossier
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleQuickApprove(dossier)}
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                      </svg>
                      <span>Approve</span>
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Legal Advisor Applications List */}
      {activeTab === 'advisors' && (
        <div className="space-y-4">
          {filteredAdvisors.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
              No pending legal advisor applications found.
            </div>
          ) : (
            filteredAdvisors.map((dossier) => (
              <article
                key={dossier.verification_id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 hover:border-slate-300 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-indigo-50 text-indigo-800 flex items-center justify-center font-bold text-base border border-indigo-100 flex-shrink-0">
                      {getInitials(dossier.full_name)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-slate-900">{dossier.full_name}</h3>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200">
                          Role: Legal Advisor
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          #VER-{String(dossier.verification_id).padStart(4, '0')}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-slate-500">
                        <span>
                          <strong className="text-slate-700">Proof:</strong> {dossier.document_name} ({dossier.document_type})
                        </span>
                        <span>•</span>
                        <span>
                          <strong className="text-slate-700">Contact:</strong> {dossier.phone} • {dossier.email}
                        </span>
                      </div>
                      <div className="mt-2 text-xs text-slate-400">
                        Submitted on: {new Date(dossier.submitted_at).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end lg:self-center flex-wrap">
                    <button
                      type="button"
                      onClick={() => onInspectDossier(dossier)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-indigo-900 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors"
                    >
                      Inspect &amp; Verify Dossier
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleQuickApprove(dossier)}
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                      </svg>
                      <span>Approve</span>
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Empaneled Directory */}
      {activeTab === 'directory' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Professional</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Contact Phone</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Accreditation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium text-slate-700">
                {filteredDirectory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No active empaneled professionals found.
                    </td>
                  </tr>
                ) : (
                  filteredDirectory.map((prof) => (
                    <tr key={`${prof.roleType}:${prof.professional_id}`} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {prof.full_name}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                            prof.roleType === 'Lawyer'
                              ? 'bg-blue-50 text-[#002855] border-blue-200'
                              : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                          }`}
                        >
                          {prof.roleType === 'Lawyer' ? 'Bar Advocate' : 'Legal Advisor'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono">{prof.phone}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">{prof.email || 'N/A'}</td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Verified
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-500 font-mono">
                        ID: #{prof.professional_id}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
