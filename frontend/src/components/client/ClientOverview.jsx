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

const normalizeWhatsAppPhone = (phone) => {
  if (!phone) return '';
  const clean = phone.replace(/[^0-9]/g, '');
  if (clean.length === 10) {
    return `91${clean}`;
  }
  return clean;
};

const formatActivityTime = (dateStr) => {
  if (!dateStr) return 'Recently';
  const date = new Date(dateStr);
  const now = new Date();
  const diffHours = Math.floor((now - date) / (1000 * 60 * 60));
  if (diffHours < 24 && now.getDate() === date.getDate()) {
    return `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
  if (diffHours < 48) {
    return `Yesterday, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
  return (
    date.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
    `, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  );
};

export default function ClientOverview({
  user,
  cases,
  notifications,
  loading,
  onNavigate,
  onOpenCase,
  onOpenHelp,
  onOpenNewCase,
}) {
  // Case counts for statistics
  const totalCases = cases.length;
  const activeCasesList = cases.filter((c) =>
    ['In Progress', 'Lawyer Selected', 'Accepted'].includes(c.status)
  );
  const underReviewCases = cases.filter((c) =>
    ['Under Review', 'Submitted'].includes(c.status)
  );
  const closedCases = cases.filter((c) =>
    ['Closed', 'Rejected'].includes(c.status)
  );

  // Extract unique assigned professionals from the client's cases
  const assignedProfessionals = [];
  const seenProf = new Set();

  cases.forEach((c) => {
    if (c.lawyer_name && !seenProf.has(`lawyer-${c.lawyer_name}`)) {
      seenProf.add(`lawyer-${c.lawyer_name}`);
      assignedProfessionals.push({
        id: `lawyer-${c.case_id}`,
        name: c.lawyer_name,
        role: 'Assigned Lawyer',
        phone: c.lawyer_phone,
        caseNumber: c.case_number,
      });
    }
    if (c.advisor_name && !seenProf.has(`advisor-${c.advisor_name}`)) {
      seenProf.add(`advisor-${c.advisor_name}`);
      assignedProfessionals.push({
        id: `advisor-${c.case_id}`,
        name: c.advisor_name,
        role: 'Legal Advisor',
        phone: c.advisor_phone,
        caseNumber: c.case_number,
      });
    }
  });

  const handleWhatsAppContact = (phone, name, role) => {
    const cleanPhone = normalizeWhatsAppPhone(phone);
    if (cleanPhone) {
      const msg = encodeURIComponent(
        `Hello ${name}, I am contacting you regarding my legal aid case on NyayaSanhita.`
      );
      window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
    } else {
      window.alert(
        `Direct contact details for ${name} (${role}): Please check back once assignment verification details are updated.`
      );
    }
  };

  const displayedRecentCases = activeCasesList.length > 0 ? activeCasesList.slice(0, 4) : cases.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#09152b] to-[#162a4d] rounded-xl p-6 text-white shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-blue-400 font-semibold text-xs tracking-wider uppercase">
              Legal Aid Portal
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-300 text-xs">
              Client ID: NS-CL-{String(user.user_id).padStart(3, '0')}
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">
            Welcome back, {user.full_name}
          </h1>
          <p className="text-slate-300 text-xs md:text-sm mt-1 max-w-2xl leading-relaxed">
            Manage your legal aid applications, communicate securely with assigned advocates, and monitor case progression.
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

      {/* Case Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Matters</span>
            <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">folder</span>
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-800">{totalCases}</div>
          <p className="text-[11px] text-slate-500 mt-1">Submitted applications</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Active Matters</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">gavel</span>
            </span>
          </div>
          <div className="text-2xl font-bold text-emerald-600">{activeCasesList.length}</div>
          <p className="text-[11px] text-slate-500 mt-1">Under legal representation</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Under Review</span>
            <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">pending_actions</span>
            </span>
          </div>
          <div className="text-2xl font-bold text-amber-600">{underReviewCases.length}</div>
          <p className="text-[11px] text-slate-500 mt-1">Pending admin assignment</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Closed Cases</span>
            <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">task_alt</span>
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-600">{closedCases.length}</div>
          <p className="text-[11px] text-slate-500 mt-1">Completed proceedings</p>
        </div>
      </div>

      {/* Main Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Recent / Active Cases (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">cases</span>
                <h3 className="font-semibold text-sm text-slate-800">
                  {activeCasesList.length > 0 ? 'Active Legal Matters' : 'My Recent Cases'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('cases')}
                className="text-xs font-medium text-blue-600 hover:text-blue-800 flex items-center gap-1 bg-transparent border-none cursor-pointer"
              >
                View all cases
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            </div>

            <div className="p-5">
              {loading ? (
                <div className="py-12 text-center text-slate-500 text-xs">
                  Loading your cases...
                </div>
              ) : displayedRecentCases.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-slate-300 rounded-lg p-6">
                  <span className="material-symbols-outlined text-slate-400 text-[40px] mb-2">folder_open</span>
                  <p className="text-sm font-semibold text-slate-700">No legal cases submitted yet</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    Submit a legal aid request to connect with pro bono advocates and legal advisors.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenNewCase}
                    className="mt-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer border-none"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                    Submit Case
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedRecentCases.map((item) => (
                    <div
                      key={item.case_id}
                      onClick={() => onOpenCase(item.case_id)}
                      className="p-4 rounded-lg border border-slate-200 hover:border-blue-500 hover:shadow-xs transition-all cursor-pointer bg-white group"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                            {item.case_number}
                          </span>
                          <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                            {item.case_category}
                          </span>
                        </div>
                        <span className={`text-[11px] px-2.5 py-0.5 rounded-full ${getStatusBadgeStyle(item.status)}`}>
                          {item.status}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">
                        {item.case_title}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {item.case_description}
                      </p>
                      <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px] text-slate-400">gavel</span>
                          <span>
                            {item.lawyer_name
                              ? `Adv. ${item.lawyer_name}`
                              : item.advisor_name
                              ? `Advisor: ${item.advisor_name}`
                              : 'Pending Assignment'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-400">
                          <span className="material-symbols-outlined text-[14px]">location_on</span>
                          <span>{item.district}, {item.state}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Assigned Legal Professionals Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">contacts</span>
                <h3 className="font-semibold text-sm text-slate-800">
                  Assigned Legal Representatives
                </h3>
              </div>
            </div>
            <div className="p-5">
              {assignedProfessionals.length === 0 ? (
                <div className="py-6 text-center border border-dashed border-slate-200 rounded-lg p-4">
                  <span className="material-symbols-outlined text-slate-400 text-[32px] mb-1">support_agent</span>
                  <p className="text-xs font-semibold text-slate-700">No legal representative assigned yet</p>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                    Once administrators review your case and assign a verified advocate or advisor, their contact information will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {assignedProfessionals.map((prof) => (
                    <div
                      key={prof.id}
                      className="p-3.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                          <span className="material-symbols-outlined text-[18px]">balance</span>
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-slate-800">{prof.name}</h4>
                          <p className="text-[11px] text-slate-500">{prof.role} • Case {prof.caseNumber}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleWhatsAppContact(prof.phone, prof.name, prof.role)}
                        className="border border-[#25D366] text-[#128C7E] hover:bg-[#25D366]/10 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer bg-transparent"
                      >
                        <svg className="w-3.5 h-3.5 text-[#25D366]" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12.031 21c-1.566 0-3.069-.42-4.404-1.223l-4.912 1.288 1.312-4.789a9.96 9.96 0 0 1-1.325-4.972 9.99 9.99 0 0 1 9.99-9.988A9.99 9.99 0 0 1 22.02 11.316a9.99 9.99 0 0 1-9.989 9.684zm0-18.3A8.32 8.32 0 0 0 3.714 11.025a8.31 8.31 0 0 0 1.295 4.35l-1.026 3.743 3.829-1.004a8.31 8.31 0 0 0 4.219 1.144h.003a8.32 8.32 0 0 0 8.316-8.317 8.32 8.32 0 0 0-8.319-8.241zm4.568 11.385c-.25-.125-1.482-.731-1.712-.815-.231-.084-.4-.125-.569.125-.169.25-.646.815-.792.982-.146.167-.292.188-.542.063-.25-.125-1.057-.39-2.014-1.246-.745-.666-1.248-1.487-1.394-1.737-.146-.25-.015-.386.11-.511.113-.113.25-.292.375-.438.125-.146.167-.25.25-.417.083-.167.042-.313-.021-.438-.063-.125-.569-1.375-.779-1.884-.204-.496-.413-.429-.569-.438h-.486c-.167 0-.438.063-.667.313-.229.25-.875.854-.875 2.083 0 1.229.896 2.417 1.021 2.583.125.167 1.762 2.688 4.27 3.77.597.257 1.062.41 1.425.525.6.19 1.148.163 1.577.098.482-.072 1.482-.606 1.691-1.192.208-.586.208-1.088.146-1.192-.063-.104-.23-.167-.48-.292z"></path>
                        </svg>
                        WhatsApp Contact
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Activity Timeline & Quick Help (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Activity Timeline Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-600 text-[18px]">history</span>
                <h3 className="font-semibold text-sm text-slate-800">Recent Activity</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-[11px] text-blue-600 hover:underline bg-transparent border-none cursor-pointer"
              >
                View all
              </button>
            </div>
            <div className="p-5">
              <div className="relative pl-6 border-l-2 border-slate-100 space-y-5">
                {notifications && notifications.length > 0 ? (
                  notifications.slice(0, 4).map((item) => (
                    <div key={item.notification_id} className="relative">
                      <div className="absolute -left-[31px] top-1 w-2.5 h-2.5 rounded-full bg-blue-600 ring-4 ring-white" />
                      <p className="text-xs font-semibold text-slate-800">{item.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-normal">{item.message}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        {formatActivityTime(item.created_at)}
                      </span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="relative">
                      <div className="absolute -left-[31px] top-1 w-2.5 h-2.5 rounded-full bg-blue-600 ring-4 ring-white" />
                      <p className="text-xs font-semibold text-slate-800">Account Activated</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Your account is ready for legal aid submissions.
                      </p>
                      <span className="text-[10px] text-slate-400 mt-1 block">Recently</span>
                    </div>
                    {cases.slice(0, 2).map((c) => (
                      <div key={c.case_id} className="relative">
                        <div className="absolute -left-[31px] top-1 w-2.5 h-2.5 rounded-full bg-slate-300 ring-4 ring-white" />
                        <p className="text-xs font-semibold text-slate-800">Case {c.case_number}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Status: {c.status}
                        </p>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          {formatActivityTime(c.last_updated || c.submission_date)}
                        </span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Quick Legal Aid Support Card */}
          <div className="bg-gradient-to-br from-slate-50 to-blue-50/40 rounded-xl border border-blue-100 p-5 shadow-xs text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-blue-600/10 text-blue-600 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[24px]">support_agent</span>
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Need Help With Your Case?
              </h4>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                Contact our pro bono assistance desk for procedural guidance and document sharing help.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenHelp}
              className="w-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold py-2 rounded-lg shadow-2xs transition-colors cursor-pointer"
            >
              Contact Support Desk
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
