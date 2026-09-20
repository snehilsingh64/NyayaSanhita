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
  cases,
  loading,
  onOpenCase,
  onOpenNewCase,
}) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-800 tracking-tight">
            My Legal Aid Cases
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Total {cases.length} legal matter{cases.length === 1 ? '' : 's'} submitted through the portal.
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

      {/* Cases List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-500 text-xs">
            Loading your cases...
          </div>
        ) : cases.length === 0 ? (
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
        ) : (
          <div className="divide-y divide-slate-100">
            {cases.map((item) => (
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
