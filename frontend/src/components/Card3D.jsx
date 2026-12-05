import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Subtle tactile 3D perspective hover card wrapper.
 * Keeps text sharp, falls back to clean hover border/shadow on reduced-motion or touch devices.
 */
export function TiltCard({ children, className = 'glass-card', style = {}, maxTilt = 3.2 }) {
  const shouldReduceMotion = useReducedMotion();
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, hovered: false });

  const handlePointerMove = (e) => {
    if (shouldReduceMotion || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xRatio = (e.clientX - rect.left) / rect.width - 0.5;
    const yRatio = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: Number((-yRatio * maxTilt * 2).toFixed(2)),
      rotateY: Number((xRatio * maxTilt * 2).toFixed(2)),
      hovered: true
    });
  };

  const resetTilt = () => setTilt({ rotateX: 0, rotateY: 0, hovered: false });

  return (
    <motion.div
      className={`${className} card-3d`}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      animate={
        shouldReduceMotion
          ? undefined
          : {
              rotateX: tilt.rotateX,
              rotateY: tilt.rotateY,
              y: tilt.hovered ? -3 : 0
            }
      }
      transition={{ type: 'spring', stiffness: 260, damping: 24, mass: 0.6 }}
      style={{
        transformPerspective: 1000,
        transformStyle: 'preserve-3d',
        ...style
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Compositor-friendly scroll reveal container for landing & content sections.
 */
export function ScrollReveal({ children, delay = 0, style = {}, className = '' }) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.4, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Clean lightweight Suspense fallback when a 3D scene chunk is loading.
 */
export function Scene3DFallback({ height = 300, label = 'Loading interactive 3D visualization...' }) {
  return (
    <div
      className="scene-wrapper"
      style={{
        height: typeof height === 'number' ? `${height}px` : height,
        display: 'grid',
        placeItems: 'center',
        padding: '1.5rem',
        color: '#D4E4F7',
        textAlign: 'center'
      }}
    >
      <div style={{ display: 'grid', gap: '0.45rem', justifyItems: 'center' }}>
        <span className="badge badge-emerald">3D Workspace</span>
        <span style={{ fontSize: '0.9rem' }}>{label}</span>
      </div>
    </div>
  );
}
