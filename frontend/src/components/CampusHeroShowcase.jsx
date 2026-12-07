import React, { Suspense, lazy } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Code2,
  FlaskConical,
  Gift,
  Landmark,
  Rocket,
  Sparkles,
  Users,
  Zap
} from 'lucide-react';
import AnimatedStat from './AnimatedStat';
import { Scene3DFallback, ScrollReveal } from './Card3D';

const HeroScene3D = lazy(() => import('../3d/HeroScene3D'));
const VirtualMarketplace3D = lazy(() => import('../3d/VirtualMarketplace3D'));

/**
 * Shared Image 1 Hero, 3D Campus Showcase, 4-Metric Bar & Five Academic Zones Hub
 * rendered cleanly at both `/` and `/dashboard`.
 */
export default function CampusHeroShowcase({ impact = null, items = [] }) {
  const navigate = useNavigate();

  const countForDepts = (codes) =>
    items.filter((item) => codes.includes(String(item.department || '').toUpperCase())).length;

  const zoneCounts = items.length > 0 || impact
    ? {
        cse: countForDepts(['CSE', 'AIDS', 'ISE']),
        ece: countForDepts(['ECE', 'EEE']),
        me: countForDepts(['ME']),
        ce: countForDepts(['CE']),
        general: Number(impact?.academicResourcesShared || 0) + Number(impact?.labManualsShared || 0)
      }
    : {};

  return (
    <div style={{ display: 'grid', gap: '2.75rem' }}>
      {/* 1. Image 1 Hero Section + 3D Campus Showcase */}
      <section className="hero-showcase-grid">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          style={{ display: 'grid', gap: '1.1rem' }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
            <span className="badge badge-purple">
              <Sparkles size={13} aria-hidden="true" /> Team No. 7 • AI &amp; DS Sem 3 • OOP with Java
            </span>
            <span className="badge badge-cyan">
              <Code2 size={13} aria-hidden="true" /> Spring Boot + MySQL + Three.js
            </span>
          </div>

          <div>
            <h1 style={{ fontSize: 'clamp(2.45rem, 4.9vw, 3.85rem)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.06 }}>
              <span style={{ color: 'var(--text-primary)' }}>CAMPUS </span>
              <span className="gradient-text">RELOOP</span>
            </h1>
            <div
              aria-hidden="true"
              style={{
                width: '64px',
                height: '4px',
                borderRadius: '999px',
                background: 'linear-gradient(90deg, #5B21B6, #3B82F6)',
                marginBlockStart: '0.45rem'
              }}
            />
          </div>

          <p style={{ fontSize: '1.22rem', color: 'var(--text-primary)', fontWeight: 700, fontStyle: 'italic' }}>
            "Your old resources. Someone else's new beginning."
          </p>

          <p style={{ color: 'var(--text-secondary)', maxWidth: '58ch', fontSize: '0.96rem' }}>
            Give your old academic resources a new academic life. A campus-native 3D marketplace where seniors sell, bid, exchange, or donate textbooks, reference manuals, and laboratory kits directly to juniors at fair Java-calculated prices.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginBlockStart: '0.15rem' }}>
            <Link to="/marketplace" className="btn btn-primary">
              <Rocket size={16} aria-hidden="true" />
              <span>Explore Marketplace</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/add-resource" className="btn btn-ghost">
              <Gift size={16} color="#4F46E5" aria-hidden="true" />
              <span>List or Donate Resource</span>
            </Link>
            <Link to="/calculator" className="btn btn-ghost">
              <Calculator size={16} color="#0D9488" aria-hidden="true" />
              <span>Fair Price Calculator</span>
            </Link>
          </div>

          {/* Horizontal 4-Metric Statistics Bar */}
          <div className="glass-card hero-stats-bar" style={{ marginBlockStart: '0.35rem' }}>
            <div className="hero-stat-item">
              <span className="hero-stat-icon" style={{ background: 'rgba(59, 130, 246, 0.14)', color: '#2563EB' }}>
                <BookOpen size={18} aria-hidden="true" />
              </span>
              <div>
                <div style={{ fontSize: '1.42rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.15 }}>
                  <AnimatedStat value={impact ? impact.booksReused : 3} />
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Books Reused</div>
              </div>
            </div>

            <div className="hero-stat-item">
              <span className="hero-stat-icon" style={{ background: 'rgba(20, 184, 166, 0.14)', color: '#0D9488' }}>
                <FlaskConical size={18} aria-hidden="true" />
              </span>
              <div>
                <div style={{ fontSize: '1.42rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.15 }}>
                  <AnimatedStat value={impact ? impact.labKitsReused : 1} />
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Lab Kits Reused</div>
              </div>
            </div>

            <div className="hero-stat-item">
              <span className="hero-stat-icon" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#059669' }}>
                <Users size={18} aria-hidden="true" />
              </span>
              <div>
                <div style={{ fontSize: '1.42rem', fontWeight: 800, color: '#059669', lineHeight: 1.15 }}>
                  <AnimatedStat value={impact ? impact.estimatedMoneySaved : 3230} prefix="₹" />
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Student Savings</div>
              </div>
            </div>

            <div className="hero-stat-item">
              <span className="hero-stat-icon" style={{ background: 'rgba(245, 158, 11, 0.16)', color: '#D97706' }}>
                <Zap size={18} aria-hidden="true" />
              </span>
              <div>
                <div style={{ fontSize: '1.42rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.15 }}>
                  <AnimatedStat value={impact ? impact.activeListingsCount : 9} />
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Active Listings</div>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Suspense fallback={<Scene3DFallback height={420} label="Loading 3D University Campus Showcase..." />}>
            <HeroScene3D
              onObjectClick={(info) => {
                if (info?.route) navigate(info.route);
              }}
            />
          </Suspense>
        </motion.div>
      </section>

      {/* 2. Interactive 3D Virtual Campus ("Explore Five Academic Zones") */}
      <ScrollReveal>
        <section aria-labelledby="virtual-hub-heading" style={{ display: 'grid', gap: '1.1rem' }}>
          <div style={{ display: 'grid', gap: '0.45rem' }}>
            <span className="badge badge-emerald" style={{ width: 'fit-content' }}>
              <Landmark size={13} aria-hidden="true" /> Interactive 3D Virtual Campus
              <ArrowRight size={13} aria-hidden="true" />
            </span>
            <h2 id="virtual-hub-heading" style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.15rem)', fontWeight: 800 }}>
              Explore <span className="gradient-text" style={{ textDecoration: 'underline', textDecorationColor: 'rgba(99, 102, 241, 0.35)', textUnderlineOffset: '5px' }}>Five</span> Academic Zones
            </h2>
            <p className="page-subtitle" style={{ marginBlockStart: 0 }}>
              Click any 3D pavilion or accessible zone card below to jump straight into that marketplace department.
            </p>
          </div>

          <Suspense fallback={<Scene3DFallback height={340} label="Loading 3D Virtual Campus Hub..." />}>
            <VirtualMarketplace3D onNavigate={(route) => navigate(route)} zoneCounts={zoneCounts} />
          </Suspense>
        </section>
      </ScrollReveal>
    </div>
  );
}
