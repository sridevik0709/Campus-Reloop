import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, Search } from 'lucide-react';

export default function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page Not Found | Campus ReLoop';
  }, []);

  return (
    <section
      className="glass-panel"
      style={{
        padding: '3rem 1.75rem',
        textAlign: 'center',
        display: 'grid',
        gap: '1.1rem',
        justifyItems: 'center',
        maxInlineSize: '640px',
        margin: '1.5rem auto'
      }}
    >
      <span className="badge badge-navy">404 • Route Not Found</span>
      <h1 className="page-title">We could not find that campus page</h1>
      <p style={{ color: 'var(--text-secondary)', maxInlineSize: '48ch' }}>
        The link you opened may have moved or is not part of the Campus ReLoop SMVITM directory. Use one of the quick shortcuts below.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'center', marginBlockStart: '0.35rem' }}>
        <Link to="/dashboard" className="btn btn-primary">
          <Home size={16} aria-hidden="true" />
          <span>SMVITM Dashboard</span>
        </Link>
        <Link to="/marketplace" className="btn btn-cyan">
          <Search size={16} aria-hidden="true" />
          <span>Explore Marketplace</span>
        </Link>
        <Link to="/academic-resources" className="btn btn-ghost">
          <Compass size={16} aria-hidden="true" />
          <span>Academic Resources</span>
        </Link>
      </div>
    </section>
  );
}
