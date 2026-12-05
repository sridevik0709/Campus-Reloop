import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Cpu, Gift, Flame, Gavel, ShieldCheck } from 'lucide-react';
import { TiltCard } from './Card3D';

export default function ResourceCard({ item }) {
  const isAvailable = item.availabilityStatus === 'AVAILABLE';

  return (
    <TiltCard
      maxTilt={3}
      style={{
        display: 'grid',
        gridTemplateRows: '170px auto 1fr auto',
        overflow: 'hidden'
      }}
    >
      <div className="card-3d-media" style={{ position: 'relative', background: '#0B1F3A', overflow: 'hidden' }}>
        <img
          src={item.imageUrl || '/assets/textbook-card.svg'}
          alt={`${item.name} academic resource`}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
        <div
          style={{
            position: 'absolute',
            insetBlockStart: '0.65rem',
            insetInlineStart: '0.65rem',
            display: 'flex',
            gap: '0.4rem',
            flexWrap: 'wrap'
          }}
        >
          <span className="badge badge-navy">{item.category}</span>
          {item.donation && (
            <span className="badge badge-emerald">
              <Gift size={12} aria-hidden="true" /> Free Donation
            </span>
          )}
          {item.semesterRescue && (
            <span className="badge badge-amber">
              <Flame size={12} aria-hidden="true" /> Sem Rescue
            </span>
          )}
        </div>
        <span
          className={`badge ${isAvailable ? 'badge-emerald' : 'badge-slate'}`}
          style={{ position: 'absolute', insetBlockEnd: '0.65rem', insetInlineEnd: '0.65rem' }}
        >
          {item.availabilityStatus}
        </span>
      </div>

      <div style={{ padding: '1rem 1.1rem 0.4rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBlockEnd: '0.4rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--accent-indigo)', fontWeight: 600 }}>
            {item.department} • Sem {item.semester}
          </span>
          <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            Shelf [{item.shelfRow}][{item.shelfCol}]
          </span>
        </div>
        <h3 style={{ fontSize: '1.05rem', lineHeight: 1.35, marginBlockEnd: '0.3rem' }}>
          <Link to={`/items/${item.id}`} style={{ color: 'var(--text-primary)' }}>
            {item.name}
          </Link>
        </h3>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          {item.subject} • Seller: {item.seller?.name}
        </p>
      </div>

      <div style={{ padding: '0.6rem 1.1rem', display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignContent: 'start' }}>
        <span className="badge">
          {item.itemType === 'LAB_KIT' ? <Cpu size={12} aria-hidden="true" /> : <BookOpen size={12} aria-hidden="true" />}
          {item.conditionLabel || item.condition}
        </span>
        {item.conditionReport && (
          <span className="badge">
            <ShieldCheck size={12} aria-hidden="true" />
            {item.conditionReport.workingStatus}
          </span>
        )}
        {item.bidCount > 0 && (
          <span className="badge badge-cyan">
            <Gavel size={12} aria-hidden="true" />
            Top Bid: ₹{item.highestBid.toFixed(0)} ({item.bidCount})
          </span>
        )}
      </div>

      <div
        style={{
          padding: '0.85rem 1.1rem 1.1rem',
          borderBlockStart: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem'
        }}
      >
        <div>
          <div style={{ fontSize: '1.22rem', fontWeight: 700, color: item.donation ? 'var(--accent-emerald)' : 'var(--text-primary)' }}>
            {item.donation ? 'FREE' : `₹${Number(item.expectedPrice).toFixed(0)}`}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            <span style={{ textDecoration: 'line-through' }}>₹{Number(item.originalPrice).toFixed(0)}</span>
            {' · '}Java Fair: ₹{Number(item.resalePrice).toFixed(0)}
          </div>
        </div>

        <Link to={`/items/${item.id}`} className="btn btn-primary" style={{ minBlockSize: 38, padding: '0.4rem 0.9rem', fontSize: '0.84rem' }}>
          <span>Inspect</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </TiltCard>
  );
}
