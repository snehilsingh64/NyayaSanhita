import { useEffect, useState } from 'react';
import { api } from '../services/api';

export default function NotificationsPanel() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setError('');
      const [data, unreadData] = await Promise.all([api.notifications(), api.unreadNotifications()]);
      setNotifications(data.notifications);
      setUnreadCount(unreadData.notifications.length);
    } catch (err) { setError(err.message); }
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    try { await api.readNotification(id); await load(); } catch (err) { setError(err.message); }
  };

  const markAll = async () => {
    try { await api.readAllNotifications(); await load(); } catch (err) { setError(err.message); }
  };

  return <section className="panel notifications">
    <div className="section-heading"><div><h2>Notifications</h2><p>{unreadCount} unread</p></div><button className="secondary" onClick={markAll}>Mark all read</button></div>
    {error && <p className="error">{error}</p>}
    {!notifications.length && <p className="empty">You have no notifications yet.</p>}
    {notifications.map((item) => <article className={`notification ${item.is_read ? 'read' : 'unread'}`} key={item.notification_id}>
      <div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.created_at).toLocaleString()}</small></div>
      {!item.is_read && <button className="link-button" onClick={() => markRead(item.notification_id)}>Mark read</button>}
    </article>)}
  </section>;
}
