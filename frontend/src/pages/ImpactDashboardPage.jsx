import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Award, BookOpen, BookOpenCheck, Cpu, FlaskConical, Leaf, Recycle, Repeat, Trophy, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { api } from '../services/api';
import ResourceCard from '../components/ResourceCard';
import AnimatedStat from '../components/AnimatedStat';
import { Scene3DFallback, ScrollReveal, TiltCard } from '../components/Card3D';

const EarthImpact3D = lazy(() => import('../3d/EarthImpact3D'));

export default function ImpactDashboardPage() {
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadImpact = () => {
    setLoading(true);
    setError('');
    api.getImpact()
      .then(setImpact)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    document.title = 'Impact Dashboard | Campus ReLoop';
    loadImpact();
  }, []);

  if (loading) {
    return <div className="glass-card" style={{ padding: '2.5rem', textAlign: 'center' }}>Calculating live impact metrics from MySQL...</div>;
  }

  if (error || !impact) {
    return (
      <div role="alert" className="alert-error">
        <span>Failed to load impact dashboard: {error || 'Unknown error'}</span>
        <button type="button" className="btn btn-ghost" style={{ minBlockSize: 36 }} onClick={loadImpact}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '2.25rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <span className="badge badge-emerald" style={{ marginBlockEnd: '0.45rem' }}>
            <Leaf size={13} aria-hidden="true" /> Live Database Aggregation (SMVITM Bantakal)
          </span>
          <h1 className="page-title">Impact Dashboard &amp; Contributor Leaderboard</h1>
          <p className="page-subtitle">
            Every metric below is dynamically computed from actual MySQL <code className="mono">transactions</code>,{' '}
            <code className="mono">exchange_requests</code>, <code className="mono">academic_resources</code>, and{' '}
            <code className="mono">lab_manuals</code> records.
          </p>
        </div>
      </div>

      {/* 3D Earth Sustainability & Reuse Progress Showcase */}
      <ScrollReveal>
        <section
          className="glass-panel"
          style={{
            padding: '1.5rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(295px, 100%), 1fr))',
            gap: '1.5rem',
            alignItems: 'center'
          }}
        >
          <Suspense fallback={<Scene3DFallback height={330} label="Loading 3D Circular Economy Earth..." />}>
            <EarthImpact3D
              booksReused={impact.booksReused}
              labKitsReused={impact.labKitsReused}
            />
          </Suspense>

          <div style={{ display: 'grid', gap: '1rem' }}>
            <span className="badge badge-emerald" style={{ width: 'fit-content' }}>
              <Recycle size={13} aria-hidden="true" /> Live Circular Reuse Telemetry
            </span>
            <h2 style={{ fontSize: '1.45rem' }}>Reused Resources &amp; Campus Waste Reduction</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              The 3D Earth hub visualizes active physical items diverted from disposal through SMVITM peer resale, donation, and lab sharing.
            </p>

            {[
              {
                label: 'Books Kept in Circulation',
                count: Number(impact.booksReused || 0),
                color: '#047857',
                pct: Number(impact.booksReused || 0) > 0
                  ? Math.min(100, Math.max(8, (Number(impact.booksReused) / Math.max(Number(impact.totalItemsReused || 1), 1)) * 100))
                  : 0
              },
              {
                label: 'Laboratory Kits & Gear Reused',
                count: Number(impact.labKitsReused || 0),
                color: '#0284C7',
                pct: Number(impact.labKitsReused || 0) > 0
                  ? Math.min(100, Math.max(8, (Number(impact.labKitsReused) / Math.max(Number(impact.totalItemsReused || 1), 1)) * 100))
                  : 0
              },
              {
                label: 'Free Senior Donations & Peer Swaps',
                count: Number(impact.itemsDonated || 0) + Number(impact.totalSuccessfulExchanges || 0),
                color: '#0F4C81',
                pct: Number(impact.itemsDonated || 0) + Number(impact.totalSuccessfulExchanges || 0) > 0
                  ? Math.min(100, Math.max(8, ((Number(impact.itemsDonated || 0) + Number(impact.totalSuccessfulExchanges || 0)) / Math.max(Number(impact.totalItemsReused || 1) + Number(impact.totalSuccessfulExchanges || 0), 1)) * 100))
                  : 0
              }
            ].map((bar) => (
              <div key={bar.label} style={{ display: 'grid', gap: '0.35rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 600 }}>
                  <span>{bar.label}</span>
                  <span style={{ color: bar.color }}><AnimatedStat value={bar.count} /> items</span>
                </div>
                <div style={{ height: '10px', borderRadius: '999px', background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                    style={{
                      transformOrigin: 'left center',
                      width: `${bar.pct}%`,
                      height: '100%',
                      borderRadius: '999px',
                      backgroundColor: bar.color
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Real KPI Metrics */}
      <div className="kpi-grid">
        <TiltCard style={{ padding: '1.35rem', display: 'grid', gap: '0.4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Total Items Reused</span>
            <Leaf size={18} color="#047857" aria-hidden="true" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 700, color: 'var(--accent-emerald)' }}><AnimatedStat value={impact.totalItemsReused} /></div>
        </TiltCard>

        <TiltCard style={{ padding: '1.35rem', display: 'grid', gap: '0.4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Successful Exchanges</span>
            <Repeat size={18} color="#0F4C81" aria-hidden="true" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 700, color: 'var(--accent-primary)' }}><AnimatedStat value={impact.totalSuccessfulExchanges} /></div>
        </TiltCard>

        <TiltCard style={{ padding: '1.35rem', display: 'grid', gap: '0.4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Books Recirculated</span>
            <BookOpen size={18} color="#0284C7" aria-hidden="true" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 700, color: 'var(--accent-cyan)' }}><AnimatedStat value={impact.booksReused} /></div>
        </TiltCard>

        <TiltCard style={{ padding: '1.35rem', display: 'grid', gap: '0.4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Estimated Money Saved</span>
            <Award size={18} color="#B45309" aria-hidden="true" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent-amber)' }}>
            <AnimatedStat value={impact.estimatedMoneySaved} prefix="₹" />
          </div>
        </TiltCard>

        <TiltCard style={{ padding: '1.35rem', display: 'grid', gap: '0.4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Academic Resources Shared</span>
            <BookOpenCheck size={18} color="#047857" aria-hidden="true" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 700, color: 'var(--accent-emerald)' }}><AnimatedStat value={impact.academicResourcesShared} /></div>
        </TiltCard>

        <TiltCard style={{ padding: '1.35rem', display: 'grid', gap: '0.4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Lab Manuals Uploaded</span>
            <FlaskConical size={18} color="#0284C7" aria-hidden="true" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 700, color: 'var(--accent-cyan)' }}><AnimatedStat value={impact.labManualsShared} /></div>
        </TiltCard>

        <TiltCard style={{ padding: '1.35rem', display: 'grid', gap: '0.4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Lab Kits Reused</span>
            <Cpu size={18} color="#0F4C81" aria-hidden="true" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 700, color: 'var(--accent-primary)' }}><AnimatedStat value={impact.labKitsReused} /></div>
        </TiltCard>

        <TiltCard style={{ padding: '1.35rem', display: 'grid', gap: '0.4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Students Benefited / Donations</span>
            <Users size={18} color="#0B1F3A" aria-hidden="true" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            <AnimatedStat value={impact.studentsBenefited} /> <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 500 }}>({impact.itemsDonated} free)</span>
          </div>
        </TiltCard>
      </div>

      {/* Top Student Contributors Leaderboard */}
      <section style={{ display: 'grid', gap: '0.9rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Trophy size={22} color="#F59E0B" aria-hidden="true" />
          <h2 style={{ fontSize: '1.45rem' }}>Top Student Contributors Leaderboard</h2>
        </div>
        <div className="table-wrapper" tabIndex={0} role="region" aria-label="Student contributors leaderboard">
          <table className="cr-table">
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Student</th>
                <th scope="col">USN &amp; Dept</th>
                <th scope="col">Listed</th>
                <th scope="col">Donated</th>
                <th scope="col">Completed Deals</th>
                <th scope="col">Exchange Credits</th>
                <th scope="col">Impact Score</th>
              </tr>
            </thead>
            <tbody>
              {impact.leaderboard?.map((entry, idx) => (
                <tr key={entry.userId}>
                  <td style={{ fontWeight: 700, color: idx === 0 ? 'var(--accent-amber)' : 'var(--accent-cyan)' }}>#{idx + 1}</td>
                  <td style={{ fontWeight: 600 }}>{entry.name}</td>
                  <td className="mono">{entry.usn} • {entry.department} S{entry.semester}</td>
                  <td>{entry.resourcesListed}</td>
                  <td>{entry.resourcesDonated}</td>
                  <td>{entry.completedDeals}</td>
                  <td style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>{entry.exchangeCredits} Cr</td>
                  <td style={{ fontWeight: 700 }}>{entry.impactScore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Semester-End Resource Rescue Spotlight */}
      {impact.semesterRescueItems?.length > 0 && (
        <section style={{ display: 'grid', gap: '1rem' }}>
          <h2 style={{ fontSize: '1.45rem' }}>Semester-End Resource Rescue</h2>
          <div className="cards-grid">
            {impact.semesterRescueItems.map((item) => (
              <ResourceCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
