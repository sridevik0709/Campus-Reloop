import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float, OrbitControls, RoundedBox } from '@react-three/drei';
import { Pause, Play } from 'lucide-react';
import WebGLErrorBoundary from './WebGLErrorBoundary';
import useViewport3DState from './useViewport3DState';

function BookModel({ color = '#047857', spineColor = '#065F46', accentColor = '#38BDF8', paused }) {
  const ref = useRef();
  useFrame((_, delta) => {
    if (!paused && ref.current) {
      ref.current.rotation.y += delta * 0.42;
    }
  });

  return (
    <Float speed={paused ? 0 : 1.7} rotationIntensity={paused ? 0 : 0.25} floatIntensity={paused ? 0 : 0.3}>
      <group ref={ref}>
        <RoundedBox args={[1.35, 1.82, 0.34]} radius={0.04} smoothness={3}>
          <meshStandardMaterial color={color} roughness={0.32} metalness={0.22} />
        </RoundedBox>
        <mesh position={[-0.63, 0, 0]}>
          <boxGeometry args={[0.14, 1.84, 0.36]} />
          <meshStandardMaterial color={spineColor} roughness={0.28} metalness={0.35} />
        </mesh>
        <mesh position={[0.06, 0, 0]}>
          <boxGeometry args={[1.2, 1.7, 0.26]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.85} />
        </mesh>
        <mesh position={[0.06, 0.42, 0.175]}>
          <boxGeometry args={[0.82, 0.2, 0.02]} />
          <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0.06, -0.32, 0.175]}>
          <boxGeometry args={[0.62, 0.09, 0.02]} />
          <meshStandardMaterial color="#D1FAE5" />
        </mesh>
      </group>
    </Float>
  );
}

function LabKitModel({ paused }) {
  const ref = useRef();
  const ringRef = useRef();
  useFrame((state, delta) => {
    if (paused) return;
    if (ref.current) ref.current.rotation.y += delta * 0.45;
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.55;
      ringRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.4) * 0.06;
    }
  });

  return (
    <group>
      <group ref={ref}>
        <RoundedBox args={[1.85, 0.14, 1.25]} radius={0.03} smoothness={3}>
          <meshStandardMaterial color="#0F4C81" metalness={0.35} roughness={0.3} />
        </RoundedBox>
        <mesh position={[-0.1, 0.11, 0]}>
          <boxGeometry args={[0.72, 0.1, 0.38]} />
          <meshStandardMaterial color="#0B1F3A" metalness={0.65} roughness={0.25} />
        </mesh>
        <mesh position={[-0.82, 0.14, -0.18]}>
          <boxGeometry args={[0.3, 0.2, 0.38]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0.58, 0.12, 0.3]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={1.5} />
        </mesh>
        <mesh position={[0.58, 0.12, -0.25]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.2} />
        </mesh>
        {[-0.5, -0.25, 0, 0.25, 0.5].map((x) => (
          <mesh key={x} position={[x, 0.13, -0.48]}>
            <boxGeometry args={[0.08, 0.14, 0.08]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.8} roughness={0.25} />
          </mesh>
        ))}
      </group>
      <mesh ref={ringRef} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[1.32, 0.025, 12, 48]} />
        <meshStandardMaterial color="#34D399" emissive="#059669" emissiveIntensity={0.65} />
      </mesh>
    </group>
  );
}

function StationeryModel({ paused }) {
  const ref = useRef();
  useFrame((_, delta) => {
    if (!paused && ref.current) {
      ref.current.rotation.y += delta * 0.4;
    }
  });

  return (
    <Float speed={paused ? 0 : 1.5} floatIntensity={paused ? 0 : 0.28}>
      <group ref={ref}>
        {/* Scientific calculator body */}
        <RoundedBox args={[1.15, 1.75, 0.18]} radius={0.05}>
          <meshStandardMaterial color="#13315C" metalness={0.35} roughness={0.32} />
        </RoundedBox>
        <mesh position={[0, 0.45, 0.095]}>
          <boxGeometry args={[0.88, 0.42, 0.02]} />
          <meshStandardMaterial color="#ECFDF5" emissive="#10B981" emissiveIntensity={0.35} />
        </mesh>
        {[-0.25, 0, 0.25].map((x) =>
          [-0.02, -0.28, -0.54].map((y) => (
            <mesh key={`${x}-${y}`} position={[x, y, 0.1]}>
              <boxGeometry args={[0.18, 0.16, 0.04]} />
              <meshStandardMaterial color={x === 0.25 && y === -0.54 ? '#10B981' : '#38BDF8'} />
            </mesh>
          ))
        )}
      </group>
    </Float>
  );
}

function DocumentCluster({ paused }) {
  const ref = useRef();
  useFrame((state, delta) => {
    if (!paused && ref.current) {
      ref.current.rotation.y += delta * 0.34;
      ref.current.position.y = Math.sin(state.clock.elapsedTime * 1.4) * 0.08;
    }
  });

  return (
    <group ref={ref}>
      {/* Stacked textbooks & digital PDF folio sheets */}
      <RoundedBox args={[1.65, 0.22, 1.2]} position={[0, -0.35, 0]} radius={0.03}>
        <meshStandardMaterial color="#0F4C81" roughness={0.35} />
      </RoundedBox>
      <RoundedBox args={[1.55, 0.22, 1.12]} position={[0.08, -0.1, 0.05]} rotation={[0, 0.18, 0]} radius={0.03}>
        <meshStandardMaterial color="#059669" roughness={0.35} />
      </RoundedBox>
      <RoundedBox args={[1.25, 0.08, 1.5]} position={[-0.04, 0.18, 0]} rotation={[0.08, -0.22, 0.04]} radius={0.02}>
        <meshStandardMaterial color="#FFFFFF" roughness={0.75} />
      </RoundedBox>
      <mesh position={[0.18, 0.24, 0.22]} rotation={[0.08, -0.22, 0.04]}>
        <boxGeometry args={[0.72, 0.02, 0.16]} />
        <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.45} />
      </mesh>
      {/* Floating prism / knowledge crystal */}
      <mesh position={[0.92, 0.55, 0.25]} rotation={[0.3, 0.4, 0]}>
        <octahedronGeometry args={[0.26, 0]} />
        <meshStandardMaterial color="#34D399" emissive="#059669" emissiveIntensity={0.6} metalness={0.45} roughness={0.2} />
      </mesh>
    </group>
  );
}

/**
 * Reusable interactive 3D showcase stage for Product Details, Dashboard, and Academic Resources.
 * Automatically switches off continuous rendering when offscreen or reduced-motion is preferred.
 */
export default function AcademicObject3D({
  itemType = 'TEXTBOOK',
  height = 290,
  fallbackImage = '/assets/textbook-card.svg',
  label = 'Interactive 3D Resource View'
}) {
  const { containerRef, paused, frameloop, togglePaused } = useViewport3DState();

  const renderSubject = () => {
    switch (itemType) {
      case 'LAB_KIT':
        return <LabKitModel paused={paused} />;
      case 'REFERENCE_BOOK':
        return <BookModel color="#0F4C81" spineColor="#0B1F3A" accentColor="#34D399" paused={paused} />;
      case 'STATIONERY':
        return <StationeryModel paused={paused} />;
      case 'DOCUMENTS':
        return <DocumentCluster paused={paused} />;
      default:
        return <BookModel color="#047857" spineColor="#065F46" accentColor="#38BDF8" paused={paused} />;
    }
  };

  const fallback = (
    <div className="scene-wrapper" style={{ height: `${height}px`, display: 'grid', placeItems: 'center', padding: '1rem' }}>
      <img
        src={fallbackImage}
        alt={label}
        style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: '12px', objectFit: 'contain' }}
      />
    </div>
  );

  return (
    <div ref={containerRef} className="scene-wrapper" style={{ height: `${height}px`, width: '100%' }}>
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas dpr={[1, 1.5]} frameloop={frameloop} camera={{ position: [0, 1.15, 3.8], fov: 44 }} aria-label={label}>
          <color attach="background" args={['#08182E']} />
          <ambientLight intensity={0.7} />
          <pointLight position={[3, 4, 3]} intensity={2.1} color="#38BDF8" />
          <pointLight position={[-3, 2, 2]} intensity={1.8} color="#10B981" />
          <directionalLight position={[0, 5, 4]} intensity={0.95} color="#FFFFFF" />

          {renderSubject()}
          <ContactShadows position={[0, -1.15, 0]} opacity={0.45} scale={6} blur={2.2} color="#020617" />
          <OrbitControls enableZoom={false} enablePan={false} />
        </Canvas>
      </WebGLErrorBoundary>

      <div
        style={{
          position: 'absolute',
          insetBlockEnd: '0.65rem',
          insetInlineStart: '0.75rem',
          insetInlineEnd: '0.75rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          pointerEvents: 'none'
        }}
      >
        <span
          style={{
            background: 'rgba(11, 31, 58, 0.88)',
            border: '1px solid rgba(52, 211, 153, 0.4)',
            borderRadius: '8px',
            padding: '0.28rem 0.6rem',
            fontSize: '0.74rem',
            color: '#E2E8F0'
          }}
        >
          Drag to rotate 3D model
        </span>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={togglePaused}
          style={{ pointerEvents: 'auto', minBlockSize: 32, padding: '0.25rem 0.65rem', fontSize: '0.74rem' }}
        >
          {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
          <span>{paused ? 'Play' : 'Pause'}</span>
        </button>
      </div>
    </div>
  );
}
