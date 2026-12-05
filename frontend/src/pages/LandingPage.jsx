import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Flame,
  GraduationCap,
  Leaf,
  Repeat,
  ShieldCheck,
  Users
} from 'lucide-react';
import ResourceCard from '../components/ResourceCard';
import AnimatedStat from '../components/AnimatedStat';
import CampusHeroShowcase from '../components/CampusHeroShowcase';
import { ScrollReveal, TiltCard } from '../components/Card3D';
import { api } from '../services/api';

const TEAM_MEMBERS = [
  { name: 'Sri Devi K', role: 'Team Leader & Backend OOP Architect', focus: 'StudyItem Hierarchy, FairPriceCalculator & Auth' },
  { name: 'Padmini', role: 'Marketplace & Shelf Matrix Lead', focus: '2D Listings[category][shelf], Negotiable & CRUD' },
  { name: 'Shripoorna', role: 'Concurrency & Database Engineer', focus: 'Multithreaded Bidding, Wait/Notify & MySQL Schema' },
  { name: 'T S Ritika', role: '3D Web & UI/UX Developer', focus: 'Three.js Virtual Campus, Framer Motion & REST Integration' }
];

export default function LandingPage() {
  const [allItems, setAllItems] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadLandingData = () => {
    setLoading(true);
    setLoadError('');
    return Promise.allSettled([api.listItems({ sort: 'newest' }), api.getImpact()])
      .then(([itemsRes, impactRes]) => {
        if (itemsRes.status === 'fulfilled') {
          setAllItems(itemsRes.value || []);
          setFeatured((itemsRes.value || []).slice(0, 4));
        }
        if (impactRes.status === 'fulfilled') setImpact(impactRes.value);
        if (itemsRes.status === 'rejected' && impactRes.status === 'rejected') {
          setLoadError(itemsRes.reason?.message || 'Unable to connect to the Campus ReLoop API.');
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    document.title = 'Campus ReLoop | 3D Academic Resource Marketplace';
    loadLandingData();
  }, []);

  return (
    <div style={{ display: 'grid', gap: '3.25rem' }}>
      <CampusHeroShowcase impact={impact} items={allItems} />

      {/* 3. How It Works */}
      <ScrollReveal>
        <section aria-labelledby="how-it-works-heading" style={{ display: 'grid', gap: '1.25rem' }}>
          <h2 id="how-it-works-heading" style={{ fontSize: '1.75rem' }}>
            How Campus ReLoop Works
          </h2>
          <div className="kpi-grid">
            {[
              {
                step: '01',
                title: 'Verify & List Resource',
                desc: 'Seniors log in with USN, complete an Academic Condition Passport, and let Java compute a fair resale value.',
                icon: ShieldCheck
              },
              {
                step: '02',
                title: 'Browse 2D Shelf or 3D Hub',
                desc: 'Juniors filter by department, semester, subject, or inspect the live Listings[category][shelf] matrix.',
                icon: BookOpen
              },
              {
                step: '03',
                title: 'Negotiate, Bid or Exchange',
                desc: 'Place concurrency-safe bids, negotiate with the Negotiable floor check, or swap items for Exchange Credits.',
                icon: Repeat
              },
              {
                step: '04',
                title: 'Track Real Reuse Impact',
                desc: 'Every transaction updates live database metrics for reused books, lab kits, donations, and student savings.',
                icon: Leaf
              }
            ].map((card) => {
              const Icon = card.icon;
              return (
                <TiltCard key={card.step} style={{ padding: '1.35rem', display: 'grid', gap: '0.65rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="mono" style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>{card.step}</span>
                    <Icon size={20} color="#047857" aria-hidden="true" />
                  </div>
                  <h3 style={{ fontSize: '1.08rem' }}>{card.title}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>{card.desc}</p>
                </TiltCard>
              );
            })}
          </div>
        </section>
      </ScrollReveal>

      {/* 4. Featured Academic Resources & Semester-End Rescue */}
      <section aria-labelledby="featured-heading" style={{ display: 'grid', gap: '1.25rem' }}>
        <div className="page-header" style={{ marginBlockEnd: 0 }}>
          <div>
            <h2 id="featured-heading" style={{ fontSize: '1.75rem' }}>
              Featured & Semester-End Rescue Resources
            </h2>
            <p className="page-subtitle">
              Live listings directly from the Spring Boot + MySQL inventory.
            </p>
          </div>
          <Link to="/marketplace" className="btn btn-ghost">
            <span>View Full Marketplace</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Loading live academic resources from Java backend...
          </div>
        ) : loadError ? (
          <div role="alert" className="alert-error">
            <span>Unable to load live marketplace listings: {loadError}</span>
            <button type="button" className="btn btn-ghost" style={{ minBlockSize: 36 }} onClick={loadLandingData}>
              Retry
            </button>
          </div>
        ) : featured.length === 0 ? (
          <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No active listings found yet. Be the first student to upload a textbook or lab kit!
          </div>
        ) : (
          <div className="cards-grid">
            {featured.map((item) => (
              <ResourceCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {impact?.semesterRescueItems?.length > 0 && (
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'grid', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Flame size={22} color="#F59E0B" aria-hidden="true" />
                <div>
                  <h3 style={{ fontSize: '1.2rem' }}>Semester-End Resource Rescue</h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    Resources seniors want to pass on or donate before exams wrap up!
                  </p>
                </div>
              </div>
              <Link to="/marketplace?rescueOnly=true" className="btn btn-primary" style={{ minBlockSize: 38 }}>
                Explore Rescue Shelf
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* 5. Environmental Impact Preview */}
      <ScrollReveal>
        <section className="glass-panel" style={{ padding: '2rem', display: 'grid', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span className="badge badge-emerald" style={{ marginBlockEnd: '0.4rem' }}>
                <Leaf size={13} aria-hidden="true" /> Real Database-Calculated Sustainability
              </span>
              <h2 style={{ fontSize: '1.65rem' }}>Campus Circular Economy Impact</h2>
            </div>
            <Link to="/impact" className="btn btn-cyan">
              Open Full Impact &amp; 3D Earth
            </Link>
          </div>
          <div className="kpi-grid">
            <TiltCard style={{ padding: '1.1rem' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Books Reused</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--accent-cyan)' }}><AnimatedStat value={impact?.booksReused ?? 0} /></div>
            </TiltCard>
            <TiltCard style={{ padding: '1.1rem' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Lab Kits Reused</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--accent-primary)' }}><AnimatedStat value={impact?.labKitsReused ?? 0} /></div>
            </TiltCard>
            <TiltCard style={{ padding: '1.1rem' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Students Benefited</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--text-primary)' }}><AnimatedStat value={impact?.studentsBenefited ?? 0} /></div>
            </TiltCard>
            <TiltCard style={{ padding: '1.1rem' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Items Donated</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--accent-emerald)' }}><AnimatedStat value={impact?.itemsDonated ?? 0} /></div>
            </TiltCard>
          </div>
        </section>
      </ScrollReveal>

      {/* 6. Team Information (Team No. 7) */}
      <section aria-labelledby="team-heading" style={{ display: 'grid', gap: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Users size={22} color="#047857" aria-hidden="true" />
          <h2 id="team-heading" style={{ fontSize: '1.75rem' }}>
            Built by Team 7 — OOP with Java
          </h2>
        </div>
        <div className="kpi-grid">
          {TEAM_MEMBERS.map((member, idx) => (
            <div key={member.name} className="glass-card" style={{ padding: '1.25rem', display: 'grid', gap: '0.45rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <GraduationCap size={18} color="#0F4C81" aria-hidden="true" />
                <span className="badge badge-navy">Member 0{idx + 1}</span>
              </div>
              <h3 style={{ fontSize: '1.1rem' }}>{member.name}</h3>
              <div style={{ color: 'var(--accent-cyan)', fontSize: '0.84rem', fontWeight: 600 }}>{member.role}</div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{member.focus}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
