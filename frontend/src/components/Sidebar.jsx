import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  Atom,
  Bell,
  BookOpenCheck,
  Calculator,
  FlaskConical,
  Gavel,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Package,
  PackagePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Repeat,
  Settings,
  ShoppingBag,
  Sun,
  UserCircle,
  X
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { getUserInitials } from './TopUtilityBar';

const SIDEBAR_GROUPS = [
  {
    label: 'Core',
    items: [
      { to: '/', matchPaths: ['/', '/dashboard'], label: 'Dashboard / Home', icon: LayoutDashboard },
      { to: '/marketplace', label: 'Marketplace', icon: ShoppingBag },
      { to: '/add-resource', label: 'Sell an Item', icon: PackagePlus },
      { to: '/calculator', label: 'Price Calculation', icon: Calculator },
      { to: '/bidding', label: 'Live Bidding', icon: Gavel },
      { to: '/exchange', label: 'Exchange', icon: Repeat }
    ]
  },
  {
    label: 'Academics',
    items: [
      { to: '/academic-resources', label: 'Academic Resources', icon: BookOpenCheck },
      { to: '/lab-manuals', label: 'Lab Manuals', icon: FlaskConical }
    ]
  },
  {
    label: 'Activity & Impact',
    items: [
      { to: '/my-listings', label: 'My Listings', icon: Package },
      { to: '/my-purchases', label: 'My Purchases', icon: Receipt },
      { to: '/my-exchanges', label: 'My Exchanges', icon: ArrowLeftRight },
      { to: '/impact', label: 'Impact Dashboard', icon: Leaf }
    ]
  },
  {
    label: 'Account',
    items: [
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/profile', label: 'User profile', icon: UserCircle },
      { to: '/settings', label: 'Settings & Admin', icon: Settings }
    ]
  }
];

export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onToggleMobile, onCloseMobile }) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const { resolvedTheme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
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

  // Close mobile drawer on route change or Escape key
  useEffect(() => {
    onCloseMobile();
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleLogout = () => {
    logout();
    onCloseMobile();
    showToast('Signed out of Campus ReLoop.', 'info');
    navigate('/auth');
  };

  return (
    <>
      {/* Mobile-only compact header (no duplicate top navigation menus) */}
      <div className="mobile-topbar">
        <button
          type="button"
          className="btn btn-ghost"
          aria-controls="campus-left-sidebar"
          aria-expanded={mobileOpen}
          aria-label="Open navigation sidebar"
          onClick={onToggleMobile}
          style={{ minBlockSize: 40, padding: '0.4rem 0.7rem' }}
        >
          <Menu size={18} aria-hidden="true" />
          <span>Menu</span>
        </button>

        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)', fontWeight: 700 }}>
          <span className="brand-mark" style={{ inlineSize: 32, blockSize: 32 }} aria-hidden="true">
            <Atom size={17} />
          </span>
          <span>Campus ReLoop</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <button
            type="button"
            className="utility-pill-btn"
            style={{ inlineSize: 36, blockSize: 36, minInlineSize: 36, paddingInline: 0 }}
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {resolvedTheme === 'dark' ? <Sun size={16} color="#FBBF24" aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>

          {user ? (
            <Link to="/profile" className="avatar-circle" style={{ inlineSize: 34, blockSize: 34 }} aria-label={`Profile for ${user.name}`}>
              {getUserInitials(user.name)}
            </Link>
          ) : (
            <Link to="/auth" className="btn btn-primary" style={{ minBlockSize: 36, padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}>
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Mobile backdrop */}
      <div className="sidebar-backdrop" onClick={onCloseMobile} aria-hidden="true" />

      {/* Permanent Left Sidebar */}
      <aside id="campus-left-sidebar" className="left-sidebar" aria-label="Campus ReLoop Sidebar">
        <div className="sidebar-header">
          <Link to="/" className="sidebar-brand" title="Campus ReLoop — SMVITM Bantakal">
            <span className="brand-mark" aria-hidden="true">
              <Atom size={20} />
            </span>
            <span className="sidebar-brand-text">
              <span style={{ display: 'block', lineHeight: 1.1 }}>Campus ReLoop</span>
              <span style={{ display: 'block', fontSize: '0.68rem', color: '#94A3B8', fontWeight: 500 }}>
                SMVITM • Bantakal
              </span>
            </span>
          </Link>

          <button
            type="button"
            className="sidebar-collapse-btn"
            aria-label={mobileOpen ? 'Close navigation sidebar' : (collapsed ? 'Expand sidebar' : 'Collapse sidebar')}
            title={mobileOpen ? 'Close navigation sidebar' : (collapsed ? 'Expand sidebar' : 'Collapse sidebar')}
            onClick={mobileOpen ? onCloseMobile : onToggleCollapse}
          >
            {mobileOpen ? (
              <X size={17} aria-hidden="true" />
            ) : collapsed ? (
              <PanelLeftOpen size={17} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={17} aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="sidebar-group-label">{group.label}</div>
              <ul className="sidebar-list">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const target = item.to === '/' && user ? '/dashboard' : item.to;
                  const isCurrent = item.matchPaths
                    ? item.matchPaths.includes(location.pathname)
                    : location.pathname === item.to;
                  return (
                    <li key={item.label}>
                      <Link
                        to={target}
                        className="sidebar-link"
                        title={collapsed ? item.label : undefined}
                        aria-current={isCurrent ? 'page' : undefined}
                      >
                        <motion.span
                          style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}
                          whileHover={{ scale: 1.14, rotate: isCurrent ? 0 : 4 }}
                          animate={isCurrent ? { scale: 1.08 } : { scale: 1 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                        >
                          <Icon size={18} aria-hidden="true" />
                        </motion.span>
                        <span className="sidebar-link-text">{item.label}</span>
                        {item.to === '/notifications' && unreadCount > 0 && !collapsed && (
                          <span
                            style={{
                              marginInlineStart: 'auto',
                              minInlineSize: 20,
                              blockSize: 20,
                              paddingInline: '0.35rem',
                              borderRadius: '999px',
                              background: 'linear-gradient(135deg, #EC4899, #F43F5E)',
                              color: '#FFFFFF',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              display: 'grid',
                              placeItems: 'center'
                            }}
                          >
                            {unreadCount}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          {user && (
            <div className="sidebar-user-chip" title={`${user.name} (${user.usn})`}>
              <span className="avatar-circle">{getUserInitials(user.name)}</span>
              <div className="sidebar-user-meta" style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user.name}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#9FC1E3' }}>
                  {user.department} Sem {user.semester} • {user.exchangeCredits ?? 0} Cr
                </div>
              </div>
            </div>
          )}

          {user ? (
            <button
              type="button"
              className="sidebar-link"
              onClick={handleLogout}
              title={collapsed ? 'Logout' : undefined}
              style={{ color: '#FCA5A5' }}
            >
              <LogOut size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span className="sidebar-link-text">Logout</span>
            </button>
          ) : (
            <Link
              to="/auth"
              className="sidebar-link"
              title={collapsed ? 'Sign In / Register' : undefined}
              aria-current={location.pathname === '/auth' ? 'page' : undefined}
              style={{ background: 'linear-gradient(90deg, #5B5FE8, #2563EB)', color: '#FFFFFF' }}
            >
              <LogIn size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span className="sidebar-link-text">Student Login</span>
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}
