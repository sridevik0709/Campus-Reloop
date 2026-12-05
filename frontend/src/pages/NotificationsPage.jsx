import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const TYPE_FILTERS = [
  { value: 'ALL', label: 'All Alerts' },
  { value: 'UNREAD', label: 'Unread Only' },
  { value: 'OUTBID', label: 'Bidding & Outbid' },
  { value: 'EXCHANGE', label: 'Exchanges' },
  { value: 'INQUIRY', label: 'Seller Messages & Requests' },
  { value: 'RESOURCE_UPLOAD', label: 'Department Uploads' }
];

function formatTimestamp(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString();
}

export default function NotificationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [inbox, setInbox] = useState({ unreadCount: 0, notifications: [] });
  const [filterType, setFilterType] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await api.getNotifications();
      setInbox(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Notifications | Campus ReLoop';
    loadNotifications();
  }, [user?.id]);

  const handleMarkRead = async (id) => {
    try {
      const updated = await api.markNotificationRead(id);
      setInbox((prev) => {
        const nextList = prev.notifications.map((n) => (n.id === updated.id ? updated : n));
        return {
          unreadCount: nextList.filter((n) => !n.read).length,
          notifications: nextList
        };
      });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setInbox((prev) => ({
        unreadCount: 0,
        notifications: prev.notifications.map((n) => ({ ...n, read: true }))
      }));
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (!user) {
    return (
      <div className="glass-panel" style={{ padding: '2.25rem', textAlign: 'center', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
        <h1 className="page-title">Notifications</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Sign in to view outbid alerts, purchase requests, exchange updates, and department uploads.</p>
        <Link to="/auth" className="btn btn-primary">Student Login</Link>
      </div>
    );
  }

  const filtered = (inbox.notifications || []).filter((n) => {
    if (filterType === 'ALL') return true;
    if (filterType === 'UNREAD') return !n.read;
    if (filterType === 'OUTBID') return n.type === 'OUTBID' || n.type === 'BID_ACCEPTED';
    if (filterType === 'EXCHANGE') return n.type.startsWith('EXCHANGE');
    if (filterType === 'INQUIRY') return n.type === 'PURCHASE_REQUEST' || n.type === 'SELLER_MESSAGE';
    if (filterType === 'RESOURCE_UPLOAD') return n.type === 'RESOURCE_UPLOAD';
    return true;
  });

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <span className="badge badge-emerald" style={{ marginBlockEnd: '0.45rem' }}>
            <Bell size={13} aria-hidden="true" /> Activity Alerts ({inbox.unreadCount} unread)
          </span>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">Real-time alerts for outbid notices, seller messages, purchase requests, exchange updates, and department uploads.</p>
        </div>

        {inbox.unreadCount > 0 && (
          <button type="button" className="btn btn-primary" onClick={handleMarkAllRead}>
            <CheckCheck size={16} aria-hidden="true" />
            <span>Mark All Read</span>
          </button>
        )}
      </div>

      {/* Filter Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {TYPE_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            className={`btn ${filterType === f.value ? 'btn-primary' : 'btn-ghost'}`}
            style={{ minBlockSize: 36, padding: '0.35rem 0.75rem', fontSize: '0.84rem' }}
            onClick={() => setFilterType(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="alert-error">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>Loading notifications...</div>
      ) : filtered.length === 0 ? (
        <section className="glass-panel" style={{ padding: '2rem', textAlign: 'center', display: 'grid', gap: '0.6rem', justifyItems: 'center' }}>
          <Bell size={28} color="#047857" aria-hidden="true" />
          <h2 style={{ fontSize: '1.18rem' }}>No notifications in this view</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '48ch' }}>
            Notifications appear automatically when peers outbid you, respond to purchase requests, send exchanges, or upload materials to your department.
          </p>
        </section>
      ) : (
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          {filtered.map((n) => (
            <article
              key={n.id}
              className="glass-panel"
              style={{
                padding: '1.15rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.9rem',
                background: n.read ? 'var(--surface-card)' : 'var(--bg-subtle)',
                borderColor: n.read ? 'var(--border-subtle)' : 'var(--border-strong)'
              }}
            >
              <div style={{ display: 'grid', gap: '0.3rem', flex: '1 1 320px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span className={`badge ${n.read ? 'badge-navy' : 'badge-cyan'}`}>{n.type}</span>
                  {!n.read && <span className="badge badge-emerald">NEW</span>}
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{formatTimestamp(n.createdAt)}</span>
                </div>
                <h2 style={{ fontSize: '1.05rem' }}>{n.title}</h2>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{n.message}</p>
              </div>

              <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                {n.linkPath && (
                  <Link to={n.linkPath} className="btn btn-cyan" style={{ minBlockSize: 36, fontSize: '0.84rem' }}>
                    Open
                  </Link>
                )}
                {!n.read && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ minBlockSize: 36, fontSize: '0.84rem' }}
                    onClick={() => handleMarkRead(n.id)}
                  >
                    <Check size={14} aria-hidden="true" />
                    <span>Mark Read</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
