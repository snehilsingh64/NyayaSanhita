import { useState, useMemo } from 'react';

export default function LawyerCaseload({
  cases = [],
  loading = false,
  error = '',
  user,
  verification,
  onViewDetails,
  onRetry,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTION REQUIRED' | 'ACTIVE' | 'UNDER REVIEW' | 'CLOSED'
  const [priorityFilter, setPriorityFilter] = useState('ALL'); // 'ALL' | 'High' | 'Medium' | 'Low'
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Real KPI calculations from cases array
  // 1. Total Assigned Cases = total assigned cases
  // 2. Active Cases = cases whose status is NOT Closed and NOT Rejected
  // 3. High Priority = cases whose priority is High
  // 4. Closed Matters = cases whose status is Closed
  const kpiCounts = useMemo(() => {
    const total = cases.length;
    const active = cases.filter((c) => c.status !== 'Closed' && c.status !== 'Rejected').length;
    const highPriority = cases.filter((c) => c.priority === 'High').length;
    const closed = cases.filter((c) => c.status === 'Closed').length;
    const underReview = cases.filter((c) => c.status === 'Under Review').length;
    const actionRequired = cases.filter((c) => c.status === 'Lawyer Selected').length;

    return { total, active, highPriority, closed, underReview, actionRequired };
  }, [cases]);

  // Filtered cases based on search and filters
  const filteredCases = useMemo(() => {
    return cases.filter((item) => {
      // Status filter
      if (statusFilter === 'ACTION REQUIRED') {
        if (item.status !== 'Lawyer Selected') return false;
      } else if (statusFilter === 'ACTIVE') {
        if (item.status === 'Closed' || item.status === 'Rejected') return false;
      } else if (statusFilter === 'UNDER REVIEW') {
        if (item.status !== 'Under Review') return false;
      } else if (statusFilter === 'CLOSED') {
        if (item.status !== 'Closed') return false;
      }

      // Priority filter
      if (priorityFilter !== 'ALL') {
        if (item.priority !== priorityFilter) return false;
      }

      // Search query filter (case_number, case_title, case_category, district, state)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const numberMatch = (item.case_number || '').toLowerCase().includes(query);
        const titleMatch = (item.case_title || '').toLowerCase().includes(query);
        const categoryMatch = (item.case_category || '').toLowerCase().includes(query);
        const districtMatch = (item.district || '').toLowerCase().includes(query);
        const stateMatch = (item.state || '').toLowerCase().includes(query);

        if (!numberMatch && !titleMatch && !categoryMatch && !districtMatch && !stateMatch) {
          return false;
        }
      }

      return true;
    });
  }, [cases, statusFilter, priorityFilter, searchQuery]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredCases.length / pageSize));
  const paginatedCases = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCases.slice(start, start + pageSize);
  }, [filteredCases, currentPage, pageSize]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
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

  const cityStateText = [verification?.city, verification?.state].filter(Boolean).join(', ') || '—';

  return (
    <div className="space-y-6">
      {/* SECTION: Lawyer Dossier Card */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden" data-purpose="advocate-dossier">
        <div className="px-6 py-3.5 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-blue-700" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"></path>
              <path d="m9 12 2 2 4-4"></path>
            </svg>
            <span className="text-xs font-bold tracking-wider text-slate-800 uppercase">
              Advocate Dossier &amp; Practice Credential
            </span>
          </div>

          {/* Verification Status Indicator */}
          {verification?.status === 'Verified' || user?.is_verified === 1 ? (
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
              [ Verified Lawyer ]
            </span>
          ) : verification?.status === 'Pending' ? (
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
              [ Pending ]
            </span>
          ) : verification?.status === 'Rejected' ? (
            <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
              [ Rejected ]
            </span>
          ) : (
            <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-300 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
              [ Pending ]
            </span>
          )}
        </div>

        {/* Rejection notice if provided by backend */}
        {verification?.status === 'Rejected' && verification?.rejection_reason && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <svg className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <div>
              <span className="font-bold">Verification Remarks:</span> {verification.rejection_reason}
            </div>
          </div>
        )}

        {/* Credential Meta Grid (Real data only) */}
        <div className="p-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 text-left">
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Advocate Name</div>
            <div className="text-xs font-bold text-slate-900 truncate">Adv. {user?.full_name || 'Lawyer'}</div>
            <div className="text-[11px] text-slate-500">(Lawyer)</div>
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Bar Registration No.</div>
            <div className="text-xs font-bold text-blue-700 font-mono truncate">
              {verification?.bar_registration_no || '—'}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Specialization</div>
            <div className="text-xs font-bold text-slate-900 truncate">
              {verification?.specialization || '—'}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Court of Practice</div>
            <div className="text-xs font-bold text-slate-900 truncate">
              {verification?.court_of_practice || '—'}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Years of Experience</div>
            <div className="text-xs font-bold text-slate-900 truncate">
              {verification?.years_of_experience ? `${verification.years_of_experience} Years` : '—'}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">City &amp; State</div>
            <div className="text-xs font-bold text-slate-900 truncate">
              {cityStateText}
            </div>
          </div>
        </div>

        {/* Confidentiality Disclaimer Strip */}
        <div className="mx-6 mb-5 px-4 py-2.5 rounded-lg bg-blue-50/70 border border-blue-100 flex items-center gap-2.5 text-xs text-blue-900">
          <svg className="w-4 h-4 text-blue-600 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <rect height="11" rx="2" ry="2" width="18" x="3" y="11"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          <span>
            <strong className="font-semibold">Confidential Lawyer Workspace:</strong> Access restricted to assigned case records.
          </span>
        </div>
      </section>

      {/* SECTION: Caseload Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" data-purpose="metrics-summary">
        {/* KPI Card 1: Total Assigned Cases */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm relative overflow-hidden transition hover:shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">Total Assigned Cases</span>
            <span className="p-1.5 rounded-md bg-blue-50 text-blue-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <rect height="7" rx="1" width="7" x="3" y="3"></rect>
                <rect height="7" rx="1" width="7" x="14" y="3"></rect>
                <rect height="7" rx="1" width="7" x="14" y="14"></rect>
                <rect height="7" rx="1" width="7" x="3" y="14"></rect>
              </svg>
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{kpiCounts.total}</span>
            <span className="text-xs font-bold text-slate-600 tracking-wider">CASES</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-tight">
            Total pro bono matters assigned to your roster
          </p>
        </div>

        {/* KPI Card 2: Active Cases */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm relative overflow-hidden transition hover:shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">Active Cases</span>
            <span className="p-1.5 rounded-md bg-indigo-50 text-indigo-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"></path>
              </svg>
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-extrabold text-blue-600 tracking-tight">{kpiCounts.active}</span>
            <span className="text-xs font-bold text-blue-600 tracking-wider">ACTIVE</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-tight">
            Assigned &amp; ongoing cases (excluding closed or rejected)
          </p>
        </div>

        {/* KPI Card 3: High Priority */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm relative overflow-hidden transition hover:shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">High Priority</span>
            <span className="p-1.5 rounded-md bg-rose-50 text-rose-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-extrabold text-rose-600 tracking-tight">{kpiCounts.highPriority}</span>
            <span className="text-xs font-bold text-rose-600 tracking-wider">URGENT</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-tight">
            Requires prompt intervention or hearing preparation
          </p>
        </div>

        {/* KPI Card 4: Closed Matters */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm relative overflow-hidden transition hover:shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">Closed Matters</span>
            <span className="p-1.5 rounded-md bg-emerald-50 text-emerald-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{kpiCounts.closed}</span>
            <span className="text-xs font-bold text-slate-600 tracking-wider">CLOSED</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-tight">
            Successfully concluded or disposed matters
          </p>
        </div>
      </section>

      {/* SECTION: My Assigned Cases Workspace & Table */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden" data-purpose="cases-table-section">
        {/* Section Header */}
        <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">My Assigned Cases</h3>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                {cases.length} assigned {cases.length === 1 ? 'case' : 'cases'}
              </span>
            </div>
            <p className="text-xs text-slate-500">Cases assigned to you for pro bono legal assistance.</p>
          </div>
        </div>

        {/* Search and Filter Bar */}
        <div className="px-6 py-3.5 bg-slate-50/50 border-b border-slate-200 flex flex-col lg:flex-row items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative w-full lg:w-96">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by case number, title, category or district..."
              className="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg border border-slate-300 bg-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
            />
          </div>

          {/* Status Filters and Priority Select */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end">
            {/* Filter Pills */}
            <div className="flex items-center bg-slate-200/70 p-1 rounded-lg text-xs font-semibold text-slate-600">
              <button
                type="button"
                onClick={() => { setStatusFilter('ALL'); setCurrentPage(1); }}
                className={`px-3 py-1 rounded-md transition ${
                  statusFilter === 'ALL'
                    ? 'bg-[#0f1d38] text-white shadow-sm'
                    : 'hover:text-slate-900'
                }`}
              >
                ALL ({kpiCounts.total})
              </button>
              <button
                type="button"
                id="filter-action-required"
                onClick={() => { setStatusFilter('ACTION REQUIRED'); setCurrentPage(1); }}
                className={`px-3 py-1 rounded-md transition ${
                  statusFilter === 'ACTION REQUIRED'
                    ? 'bg-amber-700 text-white shadow-sm font-bold'
                    : kpiCounts.actionRequired > 0
                    ? 'text-amber-700 font-bold hover:text-amber-900'
                    : 'hover:text-slate-900'
                }`}
              >
                ACTION REQUIRED ({kpiCounts.actionRequired})
              </button>
              <button
                type="button"
                onClick={() => { setStatusFilter('ACTIVE'); setCurrentPage(1); }}
                className={`px-3 py-1 rounded-md transition ${
                  statusFilter === 'ACTIVE'
                    ? 'bg-[#0f1d38] text-white shadow-sm'
                    : 'hover:text-slate-900'
                }`}
              >
                ACTIVE ({kpiCounts.active})
              </button>
              <button
                type="button"
                onClick={() => { setStatusFilter('UNDER REVIEW'); setCurrentPage(1); }}
                className={`px-3 py-1 rounded-md transition ${
                  statusFilter === 'UNDER REVIEW'
                    ? 'bg-[#0f1d38] text-white shadow-sm'
                    : 'hover:text-slate-900'
                }`}
              >
                UNDER REVIEW ({kpiCounts.underReview})
              </button>
              <button
                type="button"
                onClick={() => { setStatusFilter('CLOSED'); setCurrentPage(1); }}
                className={`px-3 py-1 rounded-md transition ${
                  statusFilter === 'CLOSED'
                    ? 'bg-[#0f1d38] text-white shadow-sm'
                    : 'hover:text-slate-900'
                }`}
              >
                CLOSED ({kpiCounts.closed})
              </button>
            </div>

            {/* Priority Dropdown */}
            <div className="relative">
              <select
                value={priorityFilter}
                onChange={(e) => {
                  setPriorityFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="appearance-none bg-white text-xs font-medium border border-slate-300 rounded-lg pl-3 pr-8 py-1.5 text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm cursor-pointer"
              >
                <option value="ALL">Priority: All Priorities</option>
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
              <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-slate-400">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="m6 9 6 6 6-6"></path>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* ERROR STATE with Retry Action */}
        {error && (
          <div className="p-4 bg-red-50 border-b border-red-200 text-xs text-red-700 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-red-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              <span>{error}</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="px-3 py-1 bg-red-700 hover:bg-red-800 text-white rounded font-medium text-xs shadow-sm transition"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {/* Table Container */}
        <div className="overflow-x-auto min-w-full">
          {loading ? (
            /* LOADING STATE: Design-consistent Skeleton Rows */
            <div className="p-6 space-y-4">
              <div className="animate-pulse flex space-x-4">
                <div className="flex-1 space-y-3 py-1">
                  <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                  <div className="space-y-2">
                    <div className="h-8 bg-slate-100 rounded"></div>
                    <div className="h-8 bg-slate-100 rounded"></div>
                    <div className="h-8 bg-slate-100 rounded"></div>
                    <div className="h-8 bg-slate-100 rounded"></div>
                  </div>
                </div>
              </div>
              <p className="text-center text-xs text-slate-400 font-medium">Loading assigned caseload matters...</p>
            </div>
          ) : filteredCases.length === 0 ? (
            /* EMPTY & NO SEARCH RESULTS STATES */
            <div className="py-16 px-6 text-center text-slate-500 text-xs">
              <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-3 text-slate-400">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                  <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                </svg>
              </div>
              <p className="font-semibold text-slate-800 text-sm mb-1">
                {cases.length === 0 ? 'No cases are currently assigned to you.' : 'No cases match your filters.'}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {cases.length === 0
                  ? 'Once pro bono legal aid cases are assigned by the administrator, they will appear directly in this caseload dashboard.'
                  : 'Try adjusting your search terms or priority/status filters to locate the required case record.'}
              </p>
              {(searchQuery || statusFilter !== 'ALL' || priorityFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('ALL');
                    setPriorityFilter('ALL');
                    setCurrentPage(1);
                  }}
                  className="mt-4 px-3.5 py-1.5 rounded-lg bg-[#0f1d38] text-white hover:bg-blue-900 font-semibold text-xs transition shadow-sm"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <th className="py-3.5 px-6">Case Number</th>
                  <th className="py-3.5 px-6">Case Title &amp; Confidentiality</th>
                  <th className="py-3.5 px-6">Category</th>
                  <th className="py-3.5 px-6">Priority</th>
                  <th className="py-3.5 px-6">Location</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Submission Date</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {paginatedCases.map((item) => (
                  <tr key={item.case_id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Case Number */}
                    <td className="py-4 px-6 font-mono font-bold text-slate-900 text-[11px] whitespace-nowrap">
                      {item.case_number}
                    </td>

                    {/* Case Title & Confidentiality */}
                    <td className="py-4 px-6 max-w-xs">
                      <div className="font-bold text-slate-900 text-xs leading-tight mb-1">
                        {item.case_title}
                      </div>
                      {item.is_confidential === 1 ? (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <svg className="w-3.5 h-3.5 text-amber-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <rect height="11" rx="2" ry="2" width="18" x="3" y="11"></rect>
                            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                          </svg>
                          <span className="font-medium text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 text-[10px]">
                            Confidential Case
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400">Standard Case</span>
                      )}
                    </td>

                    {/* Category */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-medium text-[11px] border border-slate-200">
                        {item.case_category || 'General'}
                      </span>
                    </td>

                    {/* Priority */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full font-semibold text-[10px] border ${getPriorityBadgeClass(item.priority)}`}>
                        {item.priority} Priority
                      </span>
                    </td>

                    {/* Location */}
                    <td className="py-4 px-6 text-slate-600 whitespace-nowrap text-[11px]">
                      {item.district ? `${item.district}, ${item.state}` : item.state || '—'}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full font-semibold text-[11px] border ${getStatusBadgeClass(item.status)}`}>
                        {item.status === 'Closed' ? '✓ ' : ''}{item.status}
                      </span>
                    </td>

                    {/* Submission Date */}
                    <td className="py-4 px-6 text-slate-500 whitespace-nowrap text-[11px]">
                      <div>{formatDate(item.submission_date)}</div>
                      {item.last_updated && item.last_updated !== item.submission_date && (
                        <div className="text-[10px] text-slate-400">Updated: {formatDate(item.last_updated)}</div>
                      )}
                    </td>

                    {/* Action: View Details */}
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewDetails(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0f1d38] text-white text-[11px] font-semibold hover:bg-blue-900 transition shadow-sm"
                      >
                        <span>View Details</span>
                        <span>→</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination & Footer Strip */}
        <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-slate-500 text-[11px]">
            Showing <span className="font-bold text-slate-800">
              {filteredCases.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, filteredCases.length)}
            </span> of <span className="font-bold text-slate-800">{filteredCases.length}</span> assigned matters
          </div>
          <div className="flex items-center gap-1 font-semibold">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 border border-slate-300 rounded bg-white text-slate-600 disabled:text-slate-300 hover:text-slate-800 disabled:hover:text-slate-300 transition text-[11px] uppercase tracking-wider"
            >
              Previous
            </button>
            <span className="px-2.5 py-1 bg-[#0f1d38] text-white rounded font-bold text-[11px] shadow-sm">
              {currentPage}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 border border-slate-300 rounded bg-white text-slate-600 disabled:text-slate-300 hover:text-slate-800 disabled:hover:text-slate-300 transition text-[11px] uppercase tracking-wider"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* SECTION: Bottom Notice */}
      <aside className="bg-blue-50/60 rounded-xl p-4 border border-blue-100/90 flex flex-col md:flex-row md:items-center justify-between gap-4" data-purpose="security-encryption-banner">
        <div className="flex items-start md:items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#0b172a] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
            <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <rect height="20" rx="2" ry="2" width="14" x="5" y="2"></rect>
              <path d="M12 18h.01"></path>
            </svg>
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 leading-tight">
              Assigned Case Records &amp; Communication
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
              In-app secure communication available inside individual case records via &apos;<span className="font-semibold text-slate-700">View Details</span>&apos;.
            </p>
          </div>
        </div>
        <div className="flex-shrink-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-white border border-emerald-300 px-3 py-1 rounded-full shadow-xs">
            <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"></path>
              <path d="m9 12 2 2 4-4"></path>
            </svg>
            Confidential Case Communication
          </span>
        </div>
      </aside>
    </div>
  );
}
