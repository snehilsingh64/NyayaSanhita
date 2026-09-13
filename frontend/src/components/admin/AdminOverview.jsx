import { useMemo } from 'react';

export default function AdminOverview({
  cases = [],
  verifications = [],
  professionals = { lawyers: [], advisors: [] },
  onNavigateToCases,
  onNavigateToVerifications,
}) {
  // Calculations based on real case data
  const totalCases = cases.length;
  const activeCases = cases.filter((c) =>
    ['In Progress', 'Lawyer Selected', 'Accepted'].includes(c.status)
  ).length;
  const pendingReviewCases = cases.filter((c) =>
    ['Submitted', 'Under Review'].includes(c.status)
  ).length;
  const closedCases = cases.filter((c) => c.status === 'Closed').length;
  const highPriorityCases = cases.filter((c) => c.priority === 'High').length;

  const totalEmpaneled = (professionals.lawyers?.length || 0) + (professionals.advisors?.length || 0);
  const clearanceRate = totalCases > 0 ? ((closedCases / totalCases) * 100).toFixed(1) : '0.0';
  const inProgressRate = totalCases > 0 ? ((activeCases / totalCases) * 100).toFixed(1) : '0.0';

  // Category distribution
  const categoryCounts = useMemo(() => {
    const counts = {};
    cases.forEach((c) => {
      const cat = c.case_category || 'General Legal Aid';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [cases]);

  // State distribution
  const stateCounts = useMemo(() => {
    const counts = {};
    cases.forEach((c) => {
      const st = c.state || 'Other';
      counts[st] = (counts[st] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [cases]);

  // Status breakdown
  const statusCounts = useMemo(() => {
    const counts = {};
    cases.forEach((c) => {
      counts[c.status] = (counts[c.status] || 0) + 1;
    });
    return counts;
  }, [cases]);

  const handleDownloadReport = () => {
    const reportData = [
      'NyayaSanhita — Legal Aid Operational Audit Report',
      `Generated At: ${new Date().toLocaleString()}`,
      '--------------------------------------------------',
      `Total Cases Filed: ${totalCases}`,
      `Active Cases (In Progress / Accepted): ${activeCases}`,
      `Pending Review: ${pendingReviewCases}`,
      `Closed Cases: ${closedCases}`,
      `High Priority Emergency Cases: ${highPriorityCases}`,
      `Empaneled Lawyers: ${professionals.lawyers?.length || 0}`,
      `Empaneled Legal Advisors: ${professionals.advisors?.length || 0}`,
      `Pending Verifications: ${verifications.length}`,
      '--------------------------------------------------',
      'CASE ROSTER DETAILS:',
      ...cases.map(
        (c) =>
          `[${c.case_number}] ${c.case_title} | Client: ${c.client_name} | State: ${c.state} | Priority: ${c.priority} | Status: ${c.status} | Assigned: ${c.lawyer_name || c.advisor_name || 'Unassigned'}`
      ),
    ].join('\n');

    const blob = new Blob([reportData], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NyayaSanhita_Audit_Report_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-[1280px] mx-auto py-6 space-y-8">
      {/* Top Directorate Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              National Legal Aid Directorate
            </span>
            <span className="text-slate-400 text-xs">•</span>
            <span className="text-xs text-slate-600 font-medium">Article 39A Monitoring Cell</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Operational Overview &amp; Legal Aid Metrics
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            High-level telemetry on case intake velocity, triage performance, professional allocation, and legal aid resolution rates across India.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            <span className="font-semibold">Live Sync Active</span>
          </div>

          <button
            onClick={handleDownloadReport}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#002855] text-white rounded-lg text-xs font-semibold hover:bg-blue-900 transition-colors shadow-sm"
            type="button"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
            <span>Download Audit Report</span>
          </button>
        </div>
      </div>

      {/* 4 Primary Telemetry KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Intake */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#002855]" />
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Total Intake &amp; Registry
              </span>
              <span className="p-1.5 rounded-lg bg-blue-50 text-[#002855]">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-slate-900 tracking-tight">{totalCases}</span>
              <span className="text-xs text-slate-500">Cases Filed</span>
            </div>
          </div>

          <div className="mt-4 pt-2 border-t border-slate-100 flex flex-col gap-1 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span>High Priority:</span>
              <span className="font-bold text-rose-700">{highPriorityCases}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Pending Triage:</span>
              <span className="font-bold text-amber-700">{pendingReviewCases}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Active Representation */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-blue-600" />
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Active Representation
              </span>
              <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-blue-700 tracking-tight">{activeCases}</span>
              <span className="text-xs text-slate-500">In Progress</span>
            </div>
          </div>

          <div className="mt-4 pt-2 border-t border-slate-100 space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span>Active Case Share</span>
              <span className="font-bold text-blue-800">{inProgressRate}%</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <div className="bg-blue-600 h-full rounded-full" style={{ width: `${Math.min(Number(inProgressRate), 100)}%` }} />
            </div>
            <span className="text-[10px] text-slate-400">Assigned &amp; Active Legal Aid</span>
          </div>
        </div>

        {/* Card 3: Empaneled Legal Force */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-indigo-600" />
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Empaneled Legal Force
              </span>
              <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
                </svg>
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-indigo-900 tracking-tight">{totalEmpaneled}</span>
              <span className="text-xs text-slate-500">Verified Active</span>
            </div>
          </div>

          <div className="mt-4 pt-2 border-t border-slate-100 flex flex-col gap-1 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span>Bar Advocates:</span>
              <span className="font-semibold text-slate-900">{professionals.lawyers?.length || 0}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Legal Advisors:</span>
              <span className="font-semibold text-slate-900">{professionals.advisors?.length || 0}</span>
            </div>
          </div>
        </div>

        {/* Card 4: Pro Bono Resolution Rate */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-600" />
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Pro Bono Clearance Rate
              </span>
              <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-emerald-700 tracking-tight">{clearanceRate}%</span>
              <span className="text-xs text-slate-500">Resolved</span>
            </div>
          </div>

          <div className="mt-4 pt-2 border-t border-slate-100 space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span>Concluded Cases</span>
              <span className="font-bold text-emerald-800">{closedCases} of {totalCases}</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${Math.min(Number(clearanceRate), 100)}%` }} />
            </div>
            <span className="text-[10px] text-slate-400">Formalized legal resolutions</span>
          </div>
        </div>
      </div>

      {/* Grid: Case Status Velocity & Regional Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Status Workflow Velocity */}
        <div className="lg:col-span-7 bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Case Workflow Stage Distribution
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live breakdown of active pro bono requests across all operational stages
            </p>
          </div>

          <div className="space-y-3">
            {[
              { label: 'Submitted (Awaiting Triage)', count: statusCounts['Submitted'] || 0, color: 'bg-indigo-600' },
              { label: 'Under Review (Admin Triage)', count: statusCounts['Under Review'] || 0, color: 'bg-amber-500' },
              { label: 'Lawyer Selected / Assigned', count: statusCounts['Lawyer Selected'] || 0, color: 'bg-purple-600' },
              { label: 'Accepted by Professional', count: statusCounts['Accepted'] || 0, color: 'bg-teal-600' },
              { label: 'In Progress (Litigation / Advisory)', count: statusCounts['In Progress'] || 0, color: 'bg-blue-600' },
              { label: 'Closed (Resolved)', count: statusCounts['Closed'] || 0, color: 'bg-emerald-600' },
              { label: 'Rejected (Ineligible)', count: statusCounts['Rejected'] || 0, color: 'bg-rose-600' },
            ].map((st) => {
              const pct = totalCases > 0 ? ((st.count / totalCases) * 100).toFixed(1) : 0;
              return (
                <div key={st.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{st.label}</span>
                    <span className="font-mono text-slate-600">
                      {st.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className={`${st.color} h-full rounded-full transition-all duration-300`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Need to triage incoming cases?</span>
            <button
              onClick={onNavigateToCases}
              className="text-blue-700 hover:text-blue-900 font-semibold inline-flex items-center gap-1"
            >
              Open Cases Roster →
            </button>
          </div>
        </div>

        {/* Right Column: Case Category & Jurisdiction Distribution */}
        <div className="lg:col-span-5 space-y-6">
          {/* Categories Card */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Legal Categories</h3>
              <span className="text-[11px] text-slate-400 font-mono">{categoryCounts.length} Categories</span>
            </div>
            <div className="space-y-2">
              {categoryCounts.slice(0, 5).map(([category, count]) => {
                const pct = totalCases > 0 ? ((count / totalCases) * 100).toFixed(0) : 0;
                return (
                  <div key={category} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="font-semibold text-slate-800 truncate pr-2">{category}</span>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold text-[10px]">
                        {count} cases
                      </span>
                      <span className="text-slate-400 font-mono text-[10px]">{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Regional Jurisdictions Card */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Top State Jurisdictions</h3>
              <span className="text-[11px] text-slate-400 font-mono">{stateCounts.length} States</span>
            </div>
            <div className="space-y-2">
              {stateCounts.slice(0, 4).map(([stateName, count]) => {
                return (
                  <div key={stateName} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="font-semibold text-slate-800">{stateName}</span>
                    <span className="font-mono text-slate-700 font-semibold">{count} active cases</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
