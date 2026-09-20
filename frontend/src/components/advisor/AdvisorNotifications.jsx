import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { api } from '../../services/api';

const typeMeta = {
  case_assignment: {
    icon: 'folder_shared',
    chip: 'bg-blue-50 text-blue-800 border border-blue-200/60',
    label: 'Case Assignment',
  },
  case_status_update: {
    icon: 'sync_alt',
    chip: 'bg-emerald-50 text-emerald-700 border border-emerald-200/60',
    label: 'Case Status Update',
  },
  new_message: {
    icon: 'chat',
    chip: 'bg-indigo-50 text-indigo-700 border border-indigo-200/60',
    label: 'New Message',
  },
  system_notification: {
    icon: 'campaign',
    chip: 'bg-slate-100 text-slate-700 border border-slate-200/60',
    label: 'System Notification',
  },
  verification: {
    icon: 'verified_user',
    chip: 'bg-purple-50 text-purple-700 border border-purple-200/60',
    label: 'Verification',
  },
};

function getNotificationMeta(notification) {
  const type = (notification.notification_type || '').toLowerCase();
  const title = (notification.title || '').toLowerCase();

  if (title.includes('assigned') || title.includes('assignment')) {
    return typeMeta.case_assignment;
  }
  if (title.includes('status') || title.includes('update')) {
    return typeMeta.case_status_update;
  }
  if (type === 'message' || title.includes('message')) {
    return typeMeta.new_message;
  }
  if (type === 'verification' || title.includes('verification') || notification.action_url === '/verification') {
    return typeMeta.verification;
  }
  return typeMeta.system_notification;
}

function formatTimestamp(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  if (diffMs < 0) return 'Just now';
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function extractCaseLabel(notification) {
  if (!notification.related_case_id) return null;
  const match = notification.message && notification.message.match(/NS-[A-Za-z0-9-]+/);
  if (match) return match[0];
  return `Case #${notification.related_case_id}`;
}

export default function AdvisorNotifications({ onViewCase, onOpenVerification, onUnreadCountChanged }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'unread' | 'read'
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const onUnreadCountChangedRef = useRef(onUnreadCountChanged);
  useEffect(() => {
    onUnreadCountChangedRef.current = onUnreadCountChanged;
  }, [onUnreadCountChanged]);

  useEffect(() => {
    let ignore = false;

    async function fetchNotifications() {
      try {
        const res = await api.notifications();
        if (!ignore) {
          const list = res.notifications || [];
          setNotifications(list);
          const unreadCount = list.filter((n) => !n.is_read).length;
          if (onUnreadCountChangedRef.current) {
            onUnreadCountChangedRef.current(unreadCount);
          }
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Failed to load notifications.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchNotifications();

    return () => {
      ignore = true;
    };
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.notifications();
      const list = res.notifications || [];
      setNotifications(list);
      const unreadCount = list.filter((n) => !n.is_read).length;
      if (onUnreadCountChangedRef.current) {
        onUnreadCountChangedRef.current(unreadCount);
      }
    } catch (err) {
      setError(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Statistics
  const { total, unread, read } = useMemo(() => {
    const totalCount = notifications.length;
    const unreadCount = notifications.filter((n) => !n.is_read).length;
    const readCount = totalCount - unreadCount;
    return { total: totalCount, unread: unreadCount, read: readCount };
  }, [notifications]);

  // Filtered and searched list
  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === 'unread' && n.is_read) return false;
      if (filter === 'read' && !n.is_read) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const titleMatch = (n.title || '').toLowerCase().includes(q);
        const msgMatch = (n.message || '').toLowerCase().includes(q);
        const caseMatch = String(n.related_case_id || '').toLowerCase().includes(q);
        if (!titleMatch && !msgMatch && !caseMatch) return false;
      }

      return true;
    });
  }, [notifications, filter, searchQuery]);

  // Mark all notifications as read
  const handleMarkAllRead = async () => {
    if (unread === 0 || actionLoading) return;

    try {
      setActionLoading(true);
      // Optimistic update
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      if (onUnreadCountChanged) onUnreadCountChanged(0);

      await api.readAllNotifications();
    } catch (err) {
      console.error('Failed to mark all as read:', err);
      loadNotifications();
    } finally {
      setActionLoading(false);
    }
  };

  // Mark single notification as read
  const handleMarkRead = async (notificationId) => {
    try {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) =>
          n.notification_id === notificationId ? { ...n, is_read: 1 } : n
        )
      );
      const newUnread = notifications.filter(
        (n) => n.notification_id !== notificationId && !n.is_read
      ).length;
      if (onUnreadCountChanged) onUnreadCountChanged(newUnread);

      await api.readNotification(notificationId);
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
      loadNotifications();
    }
  };

  // View case action (opens Advisor case drawer)
  const handleViewCase = async (caseId, notificationId, isRead) => {
    if (!isRead) {
      handleMarkRead(notificationId);
    }
    if (onViewCase) {
      onViewCase(Number(caseId));
    }
  };

  // Review verification action (navigates to AdvisorVerification tab)
  const handleOpenVerification = async (notificationId, isRead) => {
    if (!isRead) {
      handleMarkRead(notificationId);
    }
    if (onOpenVerification) {
      onOpenVerification();
    }
  };

  // Retry handler for Error State
  const handleRetry = useCallback(() => {
    loadNotifications();
  }, [loadNotifications]);

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-5 sm:gap-6">
      {/* -------------------------------------------------------------------
          1. TITLE BAR
      ------------------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-2 border-b border-slate-200">
        <div className="flex flex-col">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight leading-tight">
              Notifications
            </h1>
            {!loading && !error && unread > 0 && (
              <span
                id="advisor-unread-pill"
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 font-semibold text-xs text-rose-700 uppercase tracking-wide"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
                {unread} Unread
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Stay updated on your advisory consultations, empanelment status, client messages, and case updates.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            id="advisor-mark-all-btn"
            onClick={handleMarkAllRead}
            disabled={unread === 0 || loading || !!error || actionLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-800 font-semibold text-xs hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shadow-xs"
          >
            <span className="material-symbols-outlined text-[16px]">done_all</span>
            <span>Mark all as read</span>
          </button>
        </div>
      </div>

      {loading ? (
        /* -------------------------------------------------------------------
            2. LOADING STATE
        ------------------------------------------------------------------- */
        <>
          <div className="flex flex-col gap-3" id="loading-state">
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-slate-100/90 animate-pulse shrink-0" />
              <div className="flex flex-col gap-2 flex-1 min-w-0">
                <div className="h-3 w-1/3 rounded bg-slate-100/90 animate-pulse" />
                <div className="h-3 w-2/3 rounded bg-slate-100/90 animate-pulse" />
                <div className="h-2.5 w-1/4 rounded bg-slate-100/90 animate-pulse mt-1" />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-slate-100/90 animate-pulse shrink-0" />
              <div className="flex flex-col gap-2 flex-1 min-w-0">
                <div className="h-3 w-1/4 rounded bg-slate-100/90 animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-slate-100/90 animate-pulse" />
                <div className="h-2.5 w-1/5 rounded bg-slate-100/90 animate-pulse mt-1" />
              </div>
            </div>
          </div>
        </>
      ) : error ? (
        /* -------------------------------------------------------------------
            3. ERROR STATE
        ------------------------------------------------------------------- */
        <div
          id="error-state"
          className="flex flex-col items-center justify-center text-center bg-white rounded-xl border border-slate-200/80 shadow-2xs py-16 px-6"
        >
          <div className="w-14 h-14 rounded-full bg-rose-50 flex items-center justify-center text-rose-600 mb-4">
            <span className="material-symbols-outlined text-[28px]">error_outline</span>
          </div>
          <h3 className="text-base font-bold text-slate-900">Couldn't load notifications</h3>
          <p className="text-sm text-slate-500 mt-1.5 max-w-sm">
            Something went wrong while fetching your notifications. Check your connection and try again.
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold text-xs hover:bg-slate-800 transition-colors shadow-2xs"
          >
            <span className="material-symbols-outlined text-[16px]">refresh</span>
            <span>Retry</span>
          </button>
        </div>
      ) : notifications.length === 0 ? (
        /* -------------------------------------------------------------------
            4. EMPTY STATE
        ------------------------------------------------------------------- */
        <div
          id="empty-state"
          className="flex flex-col items-center justify-center text-center bg-white rounded-xl border border-slate-200/80 shadow-2xs py-16 px-6"
        >
          <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 mb-4">
            <span className="material-symbols-outlined text-[28px]">notifications_off</span>
          </div>
          <h3 className="text-base font-bold text-slate-900">No notifications yet</h3>
          <p className="text-sm text-slate-500 mt-1.5 max-w-sm">
            New consultation requests, case assignments, status updates, and accreditation alerts will appear here.
          </p>
        </div>
      ) : (
        /* -------------------------------------------------------------------
            5. LOADED STATE
        ------------------------------------------------------------------- */
        <>
          {/* Summary Row */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3" id="summary-row">
            {/* Total */}
            <div className="flex items-center gap-2.5 sm:gap-3 p-3 sm:p-3.5 rounded-lg bg-white border border-slate-200 shadow-xs">
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
                <span className="material-symbols-outlined text-[18px] sm:text-[19px]">notifications</span>
              </span>
              <div className="flex flex-col min-w-0">
                <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Total
                </span>
                <span className="text-base sm:text-lg font-bold text-slate-900 leading-tight" id="stat-total">
                  {total}
                </span>
              </div>
            </div>

            {/* Unread */}
            <div className="flex items-center gap-2.5 sm:gap-3 p-3 sm:p-3.5 rounded-lg bg-white border border-slate-200 shadow-xs">
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-rose-50 flex items-center justify-center text-rose-600 shrink-0">
                <span className="material-symbols-outlined text-[18px] sm:text-[19px]">mark_email_unread</span>
              </span>
              <div className="flex flex-col min-w-0">
                <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Unread
                </span>
                <span className="text-base sm:text-lg font-bold text-slate-900 leading-tight" id="stat-unread">
                  {unread}
                </span>
              </div>
            </div>

            {/* Read */}
            <div className="flex items-center gap-2.5 sm:gap-3 p-3 sm:p-3.5 rounded-lg bg-white border border-slate-200 shadow-xs">
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-700 shrink-0">
                <span className="material-symbols-outlined text-[18px] sm:text-[19px]">mark_email_read</span>
              </span>
              <div className="flex flex-col min-w-0">
                <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Read
                </span>
                <span className="text-base sm:text-lg font-bold text-slate-900 leading-tight" id="stat-read">
                  {read}
                </span>
              </div>
            </div>
          </div>

          {/* Toolbar: Filters + Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3" id="toolbar-row">
            {/* Filter Pills */}
            <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-lg border border-slate-200/80 gap-1 shadow-2xs self-start">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3.5 py-1.5 rounded text-xs transition-all whitespace-nowrap ${
                  filter === 'all'
                    ? 'font-semibold bg-slate-900 text-white shadow-xs'
                    : 'font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setFilter('unread')}
                className={`px-3.5 py-1.5 rounded text-xs transition-all whitespace-nowrap ${
                  filter === 'unread'
                    ? 'font-semibold bg-slate-900 text-white shadow-xs'
                    : 'font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                Unread
              </button>
              <button
                type="button"
                onClick={() => setFilter('read')}
                className={`px-3.5 py-1.5 rounded text-xs transition-all whitespace-nowrap ${
                  filter === 'read'
                    ? 'font-semibold bg-slate-900 text-white shadow-xs'
                    : 'font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                Read
              </button>
            </div>

            {/* Search input */}
            <div className="relative w-full sm:w-72">
              <span className="material-symbols-outlined text-[18px] text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notifications..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900/40 shadow-2xs"
              />
            </div>
          </div>

          {/* Notification List Panel */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden" id="list-panel">
            {filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-14 px-6">
                <span className="material-symbols-outlined text-[28px] text-slate-400 mb-2">
                  notifications_off
                </span>
                <h4 className="text-sm font-semibold text-slate-800">No notifications found</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  {searchQuery
                    ? 'No notifications match your search query. Try clearing the search.'
                    : filter === 'unread'
                    ? 'You have no unread notifications.'
                    : filter === 'read'
                    ? 'You have no read notifications.'
                    : 'New consultation requests, case assignments, status updates, and accreditation alerts will appear here.'}
                </p>
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-slate-100" id="notification-list">
                {filteredNotifications.map((n) => {
                  const meta = getNotificationMeta(n);
                  const isUnread = !n.is_read;
                  const caseLabel = extractCaseLabel(n);
                  const isVerification = meta.label === 'Verification' || n.action_url === '/verification';

                  return (
                    <div
                      key={n.notification_id}
                      className={`flex items-start gap-3 sm:gap-4 p-4 sm:p-5 transition-colors ${
                        isUnread ? 'bg-blue-50/20 hover:bg-blue-50/35' : 'bg-white hover:bg-slate-50/60'
                      }`}
                    >
                      {/* Category icon container */}
                      <span
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center shrink-0 ${meta.chip}`}
                      >
                        <span className="material-symbols-outlined text-[18px] sm:text-[20px]">
                          {meta.icon}
                        </span>
                      </span>

                      {/* Content body */}
                      <div className="flex flex-col min-w-0 flex-1 gap-1">
                        {/* Header line: Title + unread dot + Timestamp */}
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            {isUnread && (
                              <span
                                className="w-2 h-2 rounded-full bg-rose-600 shrink-0"
                                title="Unread notification"
                              />
                            )}
                            <h4
                              className={`text-xs sm:text-sm truncate leading-tight ${
                                isUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-600'
                              }`}
                            >
                              {n.title}
                            </h4>
                          </div>
                          <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                            {formatTimestamp(n.created_at)}
                          </span>
                        </div>

                        {/* Notification message */}
                        <p
                          className={`text-xs leading-relaxed break-words ${
                            isUnread ? 'text-slate-700' : 'text-slate-500'
                          }`}
                        >
                          {n.message}
                        </p>

                        {/* Footer: Category chip + Case ID + Action buttons */}
                        <div className="flex items-center flex-wrap gap-2 mt-1 pt-0.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${meta.chip}`}
                          >
                            {meta.label}
                          </span>

                          {caseLabel && (
                            <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                              {caseLabel}
                            </span>
                          )}

                          <div className="ml-auto flex items-center gap-2">
                            {isUnread && (
                              <button
                                type="button"
                                onClick={() => handleMarkRead(n.notification_id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap"
                              >
                                <span className="material-symbols-outlined text-[14px]">done</span>
                                <span>Mark as read</span>
                              </button>
                            )}

                            {isVerification && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenVerification(n.notification_id, n.is_read)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 transition-colors whitespace-nowrap shadow-2xs"
                              >
                                <span className="material-symbols-outlined text-[14px]">verified_user</span>
                                <span>Review Verification</span>
                              </button>
                            )}

                            {n.related_case_id && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleViewCase(n.related_case_id, n.notification_id, n.is_read)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border border-slate-300 text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shadow-2xs"
                              >
                                <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                                <span>View Case & Consult</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Confidentiality Notice */}
          <div
            id="advisor-confidentiality-notice"
            className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200/80 text-slate-500"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0 text-slate-400">lock</span>
            <p className="text-xs leading-relaxed">
              <strong className="text-slate-800 font-semibold">Confidential Advisory Communication:</strong>{' '}
              Notifications referencing advisory records and legal aid consultations reflect restricted advisor access.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
