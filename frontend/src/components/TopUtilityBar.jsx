import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, LogIn, Moon, Settings, Sparkles, Sun } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function getUserInitials(name) {
  if (!name) return 'SK';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function TopUtilityBar() {
  const { user } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    api.getNotifications()
      .then((res) => setUnreadCount(res?.unreadCount || 0))
      .catch(() => {});
  }, [user?.id, location.pathname]);

  const isDark = resolvedTheme === 'dark';

  return (
    <div className="top-utility-strip" role="region" aria-label="Workspace controls">
      <button
        type="button"
        className="utility-pill-btn"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        style={{ gap: '0.2rem', paddingInline: '0.68rem' }}
      >
        {isDark ? (
          <Sun size={16} color="#FBBF24" aria-hidden="true" />
        ) : (
          <>
            <Moon size={16} color="#1E293B" aria-hidden="true" />
            <Sparkles size={10} color="#6366F1" aria-hidden="true" />
          </>
        )}
      </button>

      <Link
        to="/notifications"
        className="utility-pill-btn"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        title="Notifications"
      >
        <Bell size={17} aria-hidden="true" />
        {unreadCount > 0 && <span className="utility-badge-dot">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </Link>

      <Link
        to="/settings"
        className="utility-pill-btn"
        aria-label="Settings and Admin Controls"
        title="Settings & Admin Controls"
      >
        <Settings size={17} aria-hidden="true" />
      </Link>

      {user ? (
        <Link
          to="/profile"
          className="utility-pill-btn"
          style={{ paddingInline: '0.26rem', minInlineSize: 40 }}
          aria-label={`Profile for ${user.name}`}
          title={`${user.name} (${user.usn})`}
        >
          <span className="avatar-circle" style={{ inlineSize: 33, blockSize: 33, fontSize: '0.75rem' }}>
            {getUserInitials(user.name)}
          </span>
        </Link>
      ) : (
        <Link
          to="/auth"
          className="utility-pill-btn"
          style={{ paddingInline: '0.26rem', minInlineSize: 40 }}
          aria-label="Sign in to student profile"
          title="Student Login / Profile"
        >
          <span className="avatar-circle" style={{ inlineSize: 33, blockSize: 33, fontSize: '0.74rem' }}>
            <LogIn size={15} aria-hidden="true" />
          </span>
        </Link>
      )}
    </div>
  );
}
