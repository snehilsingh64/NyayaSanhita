const formatNotificationTime = (dateStr) => {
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

export default function ClientNotifications({
  notifications = [],
  unreadCount = 0,
  actionLoading = false,
  onMarkAsRead,
  onMarkAllRead,
  onBack,
}) {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-800 tracking-tight">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Stay updated with official updates on your legal cases and documents.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              disabled={actionLoading}
              className="border border-blue-600 text-blue-600 hover:bg-blue-50 text-xs font-semibold px-3.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer bg-transparent disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]">done_all</span>
              {actionLoading ? 'Marking...' : 'Mark all as read'}
            </button>
          )}
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="text-slate-500 hover:text-slate-800 text-xs font-medium bg-transparent border-none cursor-pointer"
            >
              Back
            </button>
          )}
        </div>
      </div>

      {/* Notifications List Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {notifications.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <span className="material-symbols-outlined text-[44px] text-slate-300 mb-2">notifications_off</span>
            <p className="text-sm font-semibold text-slate-700">No notifications at this time</p>
            <p className="text-xs text-slate-400 mt-1">
              Updates regarding your case status and assignments will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div
                key={n.notification_id}
                className={`p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors ${
                  n.is_read ? 'bg-white' : 'bg-blue-50/30'
                }`}
              >
                <div className="flex items-start gap-3.5 flex-grow min-w-0">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      n.notification_type === 'Assignment'
                        ? 'bg-blue-100 text-blue-700'
                        : n.notification_type === 'Message'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {n.notification_type === 'Assignment'
                        ? 'balance'
                        : n.notification_type === 'Message'
                        ? 'chat'
                        : 'notifications'}
                    </span>
                  </div>

                  <div className="flex-grow min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <h4 className="text-xs font-semibold text-slate-800 flex items-center gap-2 truncate">
                        {n.title}
                        {!n.is_read && (
                          <span className="w-2 h-2 rounded-full bg-blue-600 inline-block flex-shrink-0" />
                        )}
                      </h4>
                      <span className="text-[10px] text-slate-400 flex-shrink-0">
                        {formatNotificationTime(n.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed break-words">
                      {n.message}
                    </p>
                  </div>
                </div>

                {!n.is_read && (
                  <button
                    type="button"
                    onClick={() => onMarkAsRead(n.notification_id)}
                    className="text-xs text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 bg-transparent border-none cursor-pointer p-1 flex-shrink-0"
                    title="Mark as read"
                  >
                    <span className="material-symbols-outlined text-[14px]">check</span>
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
