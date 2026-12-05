import React from 'react';
import { Link } from 'react-router-dom';
import { Atom } from 'lucide-react';

export default function Footer() {
  return (
    <footer
      style={{
        borderBlockStart: '1px solid var(--border-subtle)',
        background: 'var(--surface-panel)',
        backdropFilter: 'blur(14px)',
        paddingBlock: '2rem',
        marginBlockStart: 'auto'
      }}
    >
      <div
        style={{
          width: 'min(1240px, 100% - 2rem)',
          marginInline: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.75rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBlockEnd: '0.6rem' }}>
            <span className="brand-mark" aria-hidden="true">
              <Atom size={18} />
            </span>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.08rem', color: 'var(--text-primary)' }}>
              CAMPUS RELOOP
            </strong>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            "Give Your Old Academic Resources a New Academic Life."
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBlockStart: '0.55rem' }}>
            Shri Madhwa Vadiraja Institute of Technology and Management, Bantakal
          </p>
        </div>

        <div>
          <h3 style={{ fontSize: '0.92rem', marginBlockEnd: '0.7rem', color: 'var(--accent-primary)' }}>
            Quick Access
          </h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.38rem', fontSize: '0.86rem' }}>
            <li><Link to="/marketplace">Marketplace</Link></li>
            <li><Link to="/academic-resources">Academic Resources</Link></li>
            <li><Link to="/lab-manuals">Lab Manuals</Link></li>
            <li><Link to="/calculator">Price Calculation</Link></li>
            <li><Link to="/impact">Impact Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h3 style={{ fontSize: '0.92rem', marginBlockEnd: '0.7rem', color: 'var(--accent-primary)' }}>
            Team 7 Contributors (AI&amp;DS)
          </h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.32rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            <li>1. Sri Devi K — Team Leader</li>
            <li>2. Padmini</li>
            <li>3. Shripoorna</li>
            <li>4. T S Ritika</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
