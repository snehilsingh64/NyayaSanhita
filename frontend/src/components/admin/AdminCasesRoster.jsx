import { useState, useMemo } from 'react';

export default function AdminCasesRoster({
  cases = [],
  verifications = [],
  onInspectCase,
  onRefresh,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Real KPI metric calculations
  const totalCases = cases.length;
  const activeCases = cases.filter((c) =>
    ['In Progress', 'Lawyer Selected', 'Accepted'].includes(c.status)
  ).length;
  const pendingReviewCases = cases.filter((c) =>
    ['Submitted', 'Under Review'].includes(c.status)
  ).length;
  const closedCases = cases.filter((c) => c.status === 'Closed').length;

  const pendingLawyers = verifications.filter((v) => v.verification_type === 'Lawyer').length;
  const pendingAdvisors = verifications.filter((v) => v.verification_type === 'Advisor').length;

  // Filtered cases
  const filteredCases = useMemo(() => {
    return cases.filter((item) => {
      const matchesSearch =
        !searchTerm.trim() ||
        (item.case_number && item.case_number.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.case_title && item.case_title.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.client_name && item.client_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.district && item.district.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.state && item.state.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus =
        statusFilter === 'all' ||
        (item.status && item.status.toLowerCase().replaceAll(' ', '_') === statusFilter.toLowerCase().replaceAll(' ', '_'));

      const matchesPriority =
        priorityFilter === 'all' ||
        (item.priority && item.priority.toLowerCase() === priorityFilter.toLowerCase());

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [cases, searchTerm, statusFilter, priorityFilter]);

  // Pagination slice
  const totalPages = Math.ceil(filteredCases.length / pageSize) || 1;
  const paginatedCases = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCases.slice(start, start + pageSize);
  }, [filteredCases, currentPage]);

  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case 'High':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'Medium':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Submitted':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'Under Review':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Lawyer Selected':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Accepted':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'In Progress':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Closed':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'Rejected':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* 6 Operational Metric Cards */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4" data-purpose="metrics-summary">
        {/* Card 1: Total Cases */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-colors">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Total Cases</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900">{totalCases}</span>
            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
              Live
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Total filed through portal</p>
        </div>

        {/* Card 2: Active Cases */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-colors">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Active Cases</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-blue-600">{activeCases}</span>
            <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
              In Progress
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Assigned &amp; representing</p>
        </div>

        {/* Card 3: Pending Review */}
        <div className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/20 shadow-sm flex flex-col justify-between hover:border-amber-300 transition-colors">
          <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wide">Pending Review</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-amber-700">{pendingReviewCases}</span>
            <span className="text-[10px] font-semibold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-200">
              Action Req.
            </span>
          </div>
          <p className="text-[10px] text-amber-700/80 mt-1">Awaiting admin triage</p>
        </div>

        {/* Card 4: Closed Cases */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-colors">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Closed Cases</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-800">{closedCases}</span>
            <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
              Concluded
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Resolved legal requests</p>
        </div>

        {/* Card 5: Lawyer Verifications */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-colors">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Lawyer Verifications</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-indigo-700">{pendingLawyers}</span>
            <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
              Pending
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Bar Council proof checks</p>
        </div>

        {/* Card 6: Advisor Verifications */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-colors">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Advisor Verifications</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-purple-700">{pendingAdvisors}</span>
            <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
              Pending
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Paralegals &amp; consultants</p>
        </div>
      </section>

      {/* Cases Table Section */}
      <section className="space-y-4">
        {/* Filters and Table Controls Toolbar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Search Input */}
            <div className="relative min-w-[240px]">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Filter by Case #, Client or Title..."
                className="w-full text-xs rounded-lg border-slate-200 pl-8 pr-3 py-2 bg-slate-50 focus:bg-white focus:border-[#002855] focus:ring-[#002855]"
              />
              <svg className="w-4 h-4 absolute left-2.5 top-2.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs rounded-lg border-slate-200 py-2 bg-slate-50 focus:bg-white focus:border-[#002855] focus:ring-[#002855] text-slate-700 font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="Submitted">Submitted</option>
              <option value="Under Review">Under Review</option>
              <option value="Lawyer Selected">Lawyer Selected</option>
              <option value="Accepted">Accepted</option>
              <option value="In Progress">In Progress</option>
              <option value="Closed">Closed</option>
              <option value="Rejected">Rejected</option>
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs rounded-lg border-slate-200 py-2 bg-slate-50 focus:bg-white focus:border-[#002855] focus:ring-[#002855] text-slate-700 font-medium"
            >
              <option value="all">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
            <span className="text-xs text-slate-500 font-medium">
              Showing <span className="text-slate-900 font-semibold">{filteredCases.length}</span> of {totalCases} cases
            </span>
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                title="Refresh case data"
                className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 transition"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
                Refresh
              </button>
            )}
          </div>
        </div>

        {/* Cases Table Container */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Case ID</th>
                  <th className="py-3 px-4">Case Title &amp; Category</th>
                  <th className="py-3 px-4">Client Details</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assigned Professional</th>
                  <th className="py-3 px-4">Filed Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium text-slate-700">
                {paginatedCases.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      No cases found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  paginatedCases.map((c) => {
                    const isUnassigned = !c.lawyer_name && !c.advisor_name;
                    return (
                      <tr key={c.case_id} className="hover:bg-slate-50/80 transition-colors">
                        {/* Case ID */}
                        <td className="py-3.5 px-4 font-mono font-bold text-[#002855]">
                          {c.case_number}
                        </td>

                        {/* Title & Category */}
                        <td className="py-3.5 px-4 max-w-[220px]">
                          <div className="font-bold text-slate-900 truncate" title={c.case_title}>
                            {c.case_title}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">{c.case_category}</div>
                        </td>

                        {/* Client Details */}
                        <td className="py-3.5 px-4">
                          <div className="text-slate-900 font-semibold">{c.client_name}</div>
                          <div className="text-[11px] text-slate-500">
                            {c.district}, {c.state}
                            {c.is_confidential ? (
                              <span className="ml-1 text-amber-700 font-bold">• Confidential</span>
                            ) : null}
                          </div>
                        </td>

                        {/* Priority */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${getPriorityBadgeClass(
                              c.priority
                            )}`}
                          >
                            {c.priority}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusBadgeClass(
                              c.status
                            )}`}
                          >
                            {c.status}
                          </span>
                        </td>

                        {/* Assigned Professional */}
                        <td className="py-3.5 px-4">
                          {isUnassigned ? (
                            <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                              <svg className="w-3.5 h-3.5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                              </svg>
                              Pending Assignment
                            </span>
                          ) : (
                            <div className="space-y-0.5">
                              {c.lawyer_name && (
                                <div>
                                  <span className="text-slate-900 font-semibold">{c.lawyer_name}</span>
                                  <span className="text-[10px] text-emerald-700 ml-1.5 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">Advocate</span>
                                </div>
                              )}
                              {c.advisor_name && (
                                <div>
                                  <span className="text-slate-800 font-medium">{c.advisor_name}</span>
                                  <span className="text-[10px] text-purple-700 ml-1.5 font-semibold bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">Advisor</span>
                                </div>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Filed Date */}
                        <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                          {new Date(c.submission_date).toLocaleDateString()}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {isUnassigned ? (
                            <button
                              type="button"
                              onClick={() => onInspectCase(c)}
                              className="px-3 py-1.5 rounded-lg bg-[#002855] text-white hover:bg-blue-900 font-semibold shadow-sm transition-colors text-xs inline-flex items-center gap-1"
                            >
                              <span>Inspect &amp; Assign</span>
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                              </svg>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onInspectCase(c)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold transition-colors text-xs inline-flex items-center gap-1"
                            >
                              <span>Inspect</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {filteredCases.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{' '}
              {Math.min(currentPage * pageSize, filteredCases.length)} of {filteredCases.length} filtered cases
            </span>
            <div className="flex items-center space-x-1">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-600 disabled:opacity-40 hover:bg-slate-50"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                <button
                  key={pg}
                  type="button"
                  onClick={() => setCurrentPage(pg)}
                  className={`px-2.5 py-1 rounded border ${
                    currentPage === pg
                      ? 'border-[#002855] bg-[#002855] text-white font-semibold'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {pg}
                </button>
              ))}
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-600 disabled:opacity-40 hover:bg-slate-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
