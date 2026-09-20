import { useState, useMemo } from 'react';

const AVAILABLE_STATUSES = [
  'Submitted',
  'Under Review',
  'Lawyer Selected',
  'Accepted',
  'In Progress',
  'Closed',
  'Rejected',
];

const getStatusBadgeStyle = (status) => {
  switch (status) {
    case 'In Progress':
    case 'Accepted':
    case 'Lawyer Selected':
      return 'bg-blue-50 text-blue-700 border border-blue-200/80 font-medium';
    case 'Under Review':
    case 'Submitted':
      return 'bg-amber-50 text-amber-700 border border-amber-200/80 font-medium';
    case 'Closed':
      return 'bg-slate-100 text-slate-600 border border-slate-200 font-medium';
    case 'Rejected':
      return 'bg-rose-50 text-rose-700 border border-rose-200/80 font-medium';
    default:
      return 'bg-slate-50 text-slate-600 border border-slate-200';
  }
};

const getPriorityBadgeStyle = (priority) => {
  switch (priority) {
    case 'High':
      return 'bg-rose-50 text-rose-700 border border-rose-200/80';
    case 'Medium':
      return 'bg-amber-50 text-amber-700 border border-amber-200/80';
    case 'Low':
      return 'bg-slate-100 text-slate-600 border border-slate-200';
    default:
      return 'bg-slate-50 text-slate-600 border border-slate-200';
  }
};

export default function ClientCasesList({
  cases = [],
  loading = false,
  onOpenCase,
  onOpenNewCase,
}) {
  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('recently_updated'); // 'recently_updated' | 'newest' | 'oldest' | 'title_asc'

  // Extract distinct categories dynamically from loaded case data
  const availableCategories = useMemo(() => {
    const cats = new Set();
    cases.forEach((c) => {
      if (c.case_category && typeof c.case_category === 'string') {
        const trimmed = c.case_category.trim();
        if (trimmed) cats.add(trimmed);
      }
    });
    return Array.from(cats).sort((a, b) => a.localeCompare(b));
  }, [cases]);

  // Combined search, filtering, and sorting
  const filteredCases = useMemo(() => {
    let result = [...cases];

    // Search query filtering
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((item) => {
        const caseNumber = (item.case_number || '').toLowerCase();
        const title = (item.case_title || '').toLowerCase();
        const category = (item.case_category || '').toLowerCase();
        const description = (item.case_description || '').toLowerCase();
        const lawyer = (item.lawyer_name || '').toLowerCase();
        const advisor = (item.advisor_name || '').toLowerCase();

        return (
          caseNumber.includes(q) ||
          title.includes(q) ||
          category.includes(q) ||
          description.includes(q) ||
          lawyer.includes(q) ||
          advisor.includes(q)
        );
      });
    }

    // Status filter
    if (statusFilter !== 'ALL') {
      result = result.filter((item) => item.status === statusFilter);
    }

    // Category filter
    if (categoryFilter !== 'ALL') {
      result = result.filter((item) => item.case_category === categoryFilter);
    }

    // Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case 'newest': {
          const timeA = a.submission_date ? new Date(a.submission_date).getTime() : 0;
          const timeB = b.submission_date ? new Date(b.submission_date).getTime() : 0;
          return timeB - timeA;
        }
        case 'oldest': {
          const timeA = a.submission_date ? new Date(a.submission_date).getTime() : 0;
          const timeB = b.submission_date ? new Date(b.submission_date).getTime() : 0;
          return timeA - timeB;
        }
        case 'title_asc': {
          const titleA = a.case_title || '';
          const titleB = b.case_title || '';
          return titleA.localeCompare(titleB);
        }
        case 'recently_updated':
        default: {
          const dateA = a.last_updated || a.submission_date;
          const dateB = b.last_updated || b.submission_date;
          const timeA = dateA ? new Date(dateA).getTime() : 0;
          const timeB = dateB ? new Date(dateB).getTime() : 0;
          return timeB - timeA;
        }
      }
    });

    return result;
  }, [cases, searchQuery, statusFilter, categoryFilter, sortBy]);

  const isFilterActive =
    searchQuery.trim() !== '' ||
    statusFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    sortBy !== 'recently_updated';

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
    setSortBy('recently_updated');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-800 tracking-tight">
            My Legal Aid Cases
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Total {cases.length} legal matter{cases.length === 1 ? '' : 's'} registered in your portal.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewCase}
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-sm transition-colors flex items-center gap-2 cursor-pointer border-none flex-shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Submit New Case
        </button>
      </div>

      {/* Search, Filter, and Sort Controls Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px]">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by case #, title, category, description, advocate..."
              className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer p-0"
                title="Clear search"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            )}
          </div>

          {/* Filter Dropdowns Grid / Row */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-2 px-3 text-xs border border-slate-200 rounded-lg text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              {AVAILABLE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="py-2 px-3 text-xs border border-slate-200 rounded-lg text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer max-w-[170px] truncate"
            >
              <option value="ALL">All Categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="py-2 px-3 text-xs border border-slate-200 rounded-lg text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
            >
              <option value="recently_updated">Sort: Recently Updated</option>
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="title_asc">Sort: Case Title A–Z</option>
            </select>

            {/* Clear Filters Button */}
            {isFilterActive && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200 transition-colors flex items-center gap-1 cursor-pointer bg-white"
              >
                <span className="material-symbols-outlined text-[15px]">filter_alt_off</span>
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Filter Summary & Active Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-slate-800">{filteredCases.length}</strong> of{' '}
              <strong className="text-slate-800">{cases.length}</strong> cases
            </span>

            {/* Active Filters Badges */}
            {searchQuery && (
              <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-[11px] px-2 py-0.5 rounded">
                Search: "{searchQuery}"
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="hover:text-rose-600 border-none bg-transparent cursor-pointer p-0 text-[13px] leading-none"
                >
                  ×
                </button>
              </span>
            )}
            {statusFilter !== 'ALL' && (
              <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-[11px] px-2 py-0.5 rounded">
                Status: {statusFilter}
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  className="hover:text-rose-600 border-none bg-transparent cursor-pointer p-0 text-[13px] leading-none"
                >
                  ×
                </button>
              </span>
            )}
            {categoryFilter !== 'ALL' && (
              <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-[11px] px-2 py-0.5 rounded">
                Category: {categoryFilter}
                <button
                  type="button"
                  onClick={() => setCategoryFilter('ALL')}
                  className="hover:text-rose-600 border-none bg-transparent cursor-pointer p-0 text-[13px] leading-none"
                >
                  ×
                </button>
              </span>
            )}
          </div>

          {cases.length > 0 && filteredCases.length > 0 && (
            <span className="text-[11px] text-slate-400">
              Click any case to inspect details &amp; communications
            </span>
          )}
        </div>
      </div>

      {/* Cases List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-500 text-xs">
            Loading your cases...
          </div>
        ) : cases.length === 0 ? (
          /* Entirely Empty State (User has no cases at all) */
          <div className="py-16 text-center px-4">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-[28px]">folder_open</span>
            </div>
            <h3 className="text-sm font-semibold text-slate-800">No cases on file</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              You haven't submitted any legal aid applications yet. Click below to submit your case details.
            </p>
            <button
              type="button"
              onClick={onOpenNewCase}
              className="mt-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer border-none shadow-xs"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              Submit New Case
            </button>
          </div>
        ) : filteredCases.length === 0 ? (
          /* Filtered Empty State (Cases exist, but none match criteria) */
          <div className="py-16 text-center px-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-[28px]">search_off</span>
            </div>
            <h3 className="text-sm font-semibold text-slate-800">No cases found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              No legal matters match your current search and filter criteria.
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold px-4 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <span className="material-symbols-outlined text-[16px]">filter_alt_off</span>
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredCases.map((item) => (
              <div
                key={item.case_id}
                onClick={() => onOpenCase(item.case_id)}
                className="p-5 hover:bg-slate-50/70 transition-colors cursor-pointer group flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      {item.case_number}
                    </span>
                    <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                      {item.case_category}
                    </span>
                    {item.priority && (
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded ${getPriorityBadgeStyle(item.priority)}`}>
                        {item.priority} Priority
                      </span>
                    )}
                    <span className={`text-[11px] px-2.5 py-0.5 rounded-full ${getStatusBadgeStyle(item.status)}`}>
                      {item.status}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-slate-800 group-hover:text-blue-600 transition-colors truncate">
                    {item.case_title}
                  </h3>

                  <p className="text-xs text-slate-500 line-clamp-2">
                    {item.case_description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[15px] text-slate-400">location_on</span>
                      {item.district}, {item.state}
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[15px] text-slate-400">calendar_today</span>
                      Submitted {new Date(item.submission_date).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Professional Assignment & Action */}
                <div className="flex items-center justify-between md:flex-col md:items-end gap-2 flex-shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                  <div className="text-left md:text-right">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block">
                      Representation
                    </span>
                    <span className="text-xs font-semibold text-slate-700 flex items-center gap-1 mt-0.5">
                      <span className="material-symbols-outlined text-[15px] text-slate-400">gavel</span>
                      {item.lawyer_name
                        ? `Adv. ${item.lawyer_name}`
                        : item.advisor_name
                        ? `Advisor: ${item.advisor_name}`
                        : 'Pending Assignment'}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-blue-600 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                    View Details
                    <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
