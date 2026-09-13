import { useState, useMemo } from 'react';
import { api } from '../../services/api';

export default function AdminNotificationCenter({
  notifications = [],
  onRefresh,
  onInspectCaseById,
  onNavigateToVerifications,
}) {
  const [filterCategory, setFilterCategory] = useState('all');
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const caseNotifications = useMemo(
    () => notifications.filter((n) => n.notification_type === 'Case'),
    [notifications]
  );

  const verifNotifications = useMemo(
    () => notifications.filter((n) => n.notification_type === 'Verification'),
    [notifications]
  );

  const systemNotifications = useMemo(
    () => notifications.filter((n) => !['Case', 'Verification'].includes(n.notification_type)),
    [notifications]
  );

  const filteredList = useMemo(() => {
    if (filterCategory === 'case') return caseNotifications;
    if (filterCategory === 'verification') return verifNotifications;
    if (filterCategory === 'system') return systemNotifications;
    return notifications;
  }, [filterCategory, caseNotifications, verifNotifications, systemNotifications, notifications]);

  const handleMarkAllRead = async () => {
    try {
      setActionLoading(true);
      setError('');
      setSuccess('');
      await api.readAllNotifications();
      setSuccess('All notifications marked as read.');
      if (onRefresh) onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to mark all notifications as read.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      setError('');
      await api.readNotification(id);
      if (onRefresh) onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to mark notification as read.');
    }
  };

  const getCardTheme = (n) => {
    if (n.notification_type === 'Verification') {
      return {
        strip: 'bg-amber-500',
        iconBg: 'bg-amber-100 text-amber-800',
        badge: 'bg-amber-100 text-amber-800',
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          </svg>
        ),
      };
    }
    if (n.notification_type === 'Case') {
      return {
        strip: 'bg-rose-500',
        iconBg: 'bg-rose-100 text-rose-800',
        badge: 'bg-rose-100 text-rose-800',
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          </svg>
        ),
      };
    }
    return {
      strip: 'bg-blue-600',
      iconBg: 'bg-blue-100 text-[#002855]',
      badge: 'bg-blue-100 text-[#002855]',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      ),
    };
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Top Action & Context Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-bold rounded uppercase tracking-wider">
              Live Dispatch
            </span>
            <span className="text-xs text-slate-500 font-medium">Compliance Node #IND-BR-01</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Notification Center</h1>
          <p className="text-xs text-slate-500">
            Audit log of emergency case intakes, professional dossier submissions, and assignment alerts.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            disabled={actionLoading}
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#002855] text-white hover:bg-blue-900 transition-colors rounded-lg text-xs font-semibold shadow-sm disabled:opacity-50"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
            <span>Mark All as Read</span>
          </button>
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

      {/* Category Filter Bar and Live Statistics Bento Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Filter Buttons */}
        <div className="lg:col-span-8 flex flex-wrap items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-xs">
          <button
            type="button"
            onClick={() => setFilterCategory('all')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filterCategory === 'all'
                ? 'bg-[#002855] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>All Alerts</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                filterCategory === 'all' ? 'bg-blue-800 text-blue-100' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {notifications.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilterCategory('case')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filterCategory === 'case'
                ? 'bg-[#002855] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>Case Intakes</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                filterCategory === 'case' ? 'bg-blue-800 text-blue-100' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {caseNotifications.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilterCategory('verification')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filterCategory === 'verification'
                ? 'bg-[#002855] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>Verifications</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                filterCategory === 'verification' ? 'bg-blue-800 text-blue-100' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {verifNotifications.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilterCategory('system')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filterCategory === 'system'
                ? 'bg-[#002855] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>System &amp; Other</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                filterCategory === 'system' ? 'bg-blue-800 text-blue-100' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {systemNotifications.length}
            </span>
          </button>
        </div>

        {/* Quick Triage Metric Pill */}
        <div className="lg:col-span-4 bg-white p-3 rounded-xl flex items-center justify-between border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-[#002855]">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M13 10V3L4 14h7v7l9-11h-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">Legal Aid Triage Speed</p>
              <p className="text-xs font-bold text-slate-900">Live Active SLA</p>
            </div>
          </div>
          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            Optimal SLA
          </span>
        </div>
      </div>

      {/* Notification Cards Feed */}
      <div className="space-y-3">
        {filteredList.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
            No notifications found in this view.
          </div>
        ) : (
          filteredList.map((n) => {
            const theme = getCardTheme(n);
            return (
              <div
                key={n.notification_id}
                className={`relative bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row gap-4 items-start overflow-hidden ${
                  !n.is_read ? 'bg-blue-50/20' : 'opacity-85'
                }`}
              >
                {/* Status Indicator Strip on left edge */}
                <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${theme.strip}`} />

                {/* Icon Box */}
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${theme.iconBg}`}>
                  {theme.icon}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`px-2 py-0.5 rounded font-bold uppercase tracking-wider text-[10px] ${theme.badge}`}>
                      {n.notification_type || 'Alert'}
                    </span>
                    {n.related_case_id && (
                      <span className="text-[11px] text-slate-500 font-mono">
                        • Case Ref: #{n.related_case_id}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">
                      • {new Date(n.created_at).toLocaleString()}
                    </span>
                  </div>

                  <h2 className="text-sm font-bold text-slate-900 tracking-tight mt-0.5">
                    {n.title}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {n.message}
                  </p>

                  {/* Actions */}
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    {n.related_case_id && onInspectCaseById && (
                      <button
                        type="button"
                        onClick={() => onInspectCaseById(n.related_case_id)}
                        className="px-3 py-1.5 bg-[#002855] text-white hover:bg-blue-900 transition-colors rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                          <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                        </svg>
                        <span>Inspect Case</span>
                      </button>
                    )}

                    {n.notification_type === 'Verification' && onNavigateToVerifications && (
                      <button
                        type="button"
                        onClick={onNavigateToVerifications}
                        className="px-3 py-1.5 bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200 transition-colors rounded-lg text-xs font-semibold"
                      >
                        <span>Review Verifications</span>
                      </button>
                    )}

                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.notification_id)}
                        className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors rounded-lg text-xs font-medium"
                      >
                        Mark as Read
                      </button>
                    )}
                  </div>
                </div>

                {/* Unread dot */}
                {!n.is_read && (
                  <div className="shrink-0 flex items-center self-start">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" title="Unread notification" />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
