import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Atom,
  BookOpen,
  Calculator,
  Gavel,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  PackagePlus,
  Repeat,
  ShoppingBag
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Atom },
  { to: '/marketplace', label: 'Marketplace', icon: ShoppingBag },
  { to: '/calculator', label: 'Price Calc', icon: Calculator },
  { to: '/bidding', label: 'Live Bidding', icon: Gavel },
  { to: '/exchange', label: 'Exchange', icon: Repeat },
  { to: '/impact', label: 'Impact', icon: Leaf },
  { to: '/add-resource', label: 'Sell / Donate', icon: PackagePlus },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/my-listings', label: 'My Listings', icon: BookOpen }
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const mobilePopoverRef = useRef(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const el = mobilePopoverRef.current;
    if (!el) return;
    if (!el.hasAttribute('popover')) {
      el.setAttribute('popover', 'auto');
    }
    const onToggle = (event) => {
      setMobileOpen(event.newState === 'open');
    };
    el.addEventListener('toggle', onToggle);
    return () => el.removeEventListener('toggle', onToggle);
  }, []);

  const toggleMobileMenu = () => {
    const el = mobilePopoverRef.current;
    if (el && typeof el.togglePopover === 'function') {
      el.togglePopover();
    } else {
      setMobileOpen((prev) => !prev);
    }
  };

  const closeMobileMenu = () => {
    const el = mobilePopoverRef.current;
    if (el && typeof el.hidePopover === 'function' && el.matches(':popover-open')) {
      el.hidePopover();
    }
    setMobileOpen(false);
  };

  const handleLogout = () => {
    logout();
    closeMobileMenu();
    navigate('/auth');
  };

  return (
    <header className="site-header">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>
      <div className="header-inner">
        <Link to="/" className="brand-link">
          <span className="brand-mark" aria-hidden="true">
            <Atom size={20} />
          </span>
          <span>
            CAMPUS <span style={{ color: 'var(--accent-cyan)' }}>RELOOP</span>
          </span>
        </Link>

        <nav aria-label="Primary">
          <ul className="nav-links nav-links-desktop">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isCurrent = location.pathname === item.to;
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="nav-link"
                    aria-current={isCurrent ? 'page' : undefined}
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexShrink: 0 }}>
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="badge badge-cyan"
                title="Active Student & Exchange Credits"
              >
                <span>{user.name.split(' ')[0]}</span>
                <span aria-hidden="true">•</span>
                <span>{user.exchangeCredits ?? 0} Cr</span>
              </Link>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ minBlockSize: 38, padding: '0.4rem 0.75rem', fontSize: '0.84rem' }}
                onClick={handleLogout}
              >
                <LogOut size={15} aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="btn btn-primary"
              style={{ minBlockSize: 38, padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}
            >
              <LogIn size={15} aria-hidden="true" />
              <span>Student Login</span>
            </Link>
          )}

          <button
            type="button"
            className="btn btn-ghost mobile-menu-btn"
            aria-controls="mobile-site-menu"
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            onClick={toggleMobileMenu}
            style={{ minBlockSize: 40, padding: '0.45rem 0.7rem' }}
          >
            <Menu size={18} aria-hidden="true" />
            <span>Menu</span>
          </button>

          <ul
            id="mobile-site-menu"
            ref={mobilePopoverRef}
            className="mobile-nav-popover"
            style={{
              listStyle: 'none',
              margin: 0,
              display: mobileOpen ? 'block' : undefined
            }}
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isCurrent = location.pathname === item.to;
              return (
                <li key={item.to} style={{ marginBlockEnd: '0.35rem' }}>
                  <Link
                    to={item.to}
                    className="nav-link"
                    style={{ width: '100%' }}
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={closeMobileMenu}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </header>
  );
}
