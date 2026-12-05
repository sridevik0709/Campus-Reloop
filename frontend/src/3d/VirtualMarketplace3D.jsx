import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, RoundedBox, Html } from '@react-three/drei';
import * as THREE from 'three';
import { ArrowRight, BookOpenCheck, Code2, Cog, Compass, Cpu, Pause, Play } from 'lucide-react';
import WebGLErrorBoundary from './WebGLErrorBoundary';
import useViewport3DState from './useViewport3DState';
import { TiltCard } from '../components/Card3D';

export const MARKETPLACE_SECTIONS = [
  {
    id: 'cse',
    title: 'Computer Science Zone',
    shortLabel: 'CSE Zone',
    subtitle: 'Java Textbooks • DSA Guides • Coding Manuals',
    route: '/marketplace?department=CSE',
    deptCodes: ['CSE', 'AIDS', 'ISE'],
    color: '#6366F1',
    accentBg: 'rgba(99, 102, 241, 0.14)',
    position: [-3.4, 0.12, -0.35],
    icon: Code2
  },
  {
    id: 'ece',
    title: 'Electronics & Communication Zone',
    shortLabel: 'ECE Zone',
    subtitle: 'Arduino Boards • VLSI Kits • Circuit Trainers',
    route: '/marketplace?department=ECE',
    deptCodes: ['ECE', 'EEE'],
    color: '#0EA5E9',
    accentBg: 'rgba(14, 165, 233, 0.14)',
    position: [-1.7, 0.18, 0.88],
    icon: Cpu
  },
  {
    id: 'me',
    title: 'Mechanical Engineering Zone',
    shortLabel: 'ME Zone',
    subtitle: 'Thermodynamics • Mini-Drafters • Lab Kits',
    route: '/marketplace?department=ME',
    deptCodes: ['ME'],
    color: '#14B8A6',
    accentBg: 'rgba(20, 184, 166, 0.15)',
    position: [0, 0.25, -0.78],
    icon: Cog
  },
  {
    id: 'ce',
    title: 'Civil Engineering Zone',
    shortLabel: 'CE Zone',
    subtitle: 'Structural Analysis • Surveying • CAD Tools',
    route: '/marketplace?department=CE',
    deptCodes: ['CE'],
    color: '#10B981',
    accentBg: 'rgba(16, 185, 129, 0.15)',
    position: [1.7, 0.18, 0.88],
    icon: Compass
  },
  {
    id: 'general',
    title: 'General Academic Resources Zone',
    shortLabel: 'General Resources',
    subtitle: 'Class Notes • Question Banks • Senior Archive',
    route: '/academic-resources',
    deptCodes: ['ALL'],
    color: '#8B5CF6',
    accentBg: 'rgba(139, 92, 246, 0.14)',
    position: [3.4, 0.12, -0.35],
    icon: BookOpenCheck
  }
];

function TwilightStars({ paused }) {
  const starsRef = useRef();
  const positions = useMemo(() => {
    const pos = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 1] = Math.random() * 4.5 + 0.5;
      pos[i * 3 + 2] = -3 - Math.random() * 6;
    }
    return pos;
  }, []);

  useFrame((_, delta) => {
    if (!paused && starsRef.current) {
      starsRef.current.rotation.y += delta * 0.02;
    }
  });

  return (
    <points ref={starsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={90} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.07} color="#E0F2FE" transparent opacity={0.85} />
    </points>
  );
}

function BuildingPavilion({ section, onNavigate, paused }) {
  const emblemRef = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    if (!emblemRef.current) return;
    const scaleTarget = hovered ? 1.18 : 1.0;
    emblemRef.current.scale.lerp(new THREE.Vector3(scaleTarget, scaleTarget, scaleTarget), 0.14);
    if (!paused) {
      emblemRef.current.rotation.y += delta * (hovered ? 1.35 : 0.45);
      emblemRef.current.position.y = 0.72 + Math.sin(state.clock.elapsedTime * 1.6 + section.position[0]) * 0.08;
    }
  });

  const renderBuilding = () => {
    switch (section.id) {
      case 'cse':
        return (
          <group>
            <RoundedBox args={[0.8, 0.96, 0.62]} position={[-0.14, 0.04, 0]} radius={0.03}>
              <meshStandardMaterial color="#312E81" metalness={0.35} roughness={0.28} />
            </RoundedBox>
            <RoundedBox args={[0.48, 0.65, 0.48]} position={[0.25, -0.1, 0.08]} radius={0.03}>
              <meshStandardMaterial color="#4F46E5" metalness={0.35} roughness={0.28} />
            </RoundedBox>
            <mesh position={[-0.14, 0.08, 0.32]}>
              <boxGeometry args={[0.56, 0.62, 0.02]} />
              <meshStandardMaterial color="#C7D2FE" emissive="#6366F1" emissiveIntensity={0.55} />
            </mesh>
          </group>
        );
      case 'ece':
        return (
          <group>
            <RoundedBox args={[0.92, 0.72, 0.72]} radius={0.03}>
              <meshStandardMaterial color="#0C4A6E" metalness={0.38} roughness={0.28} />
            </RoundedBox>
            <mesh position={[0, 0.06, 0.37]}>
              <boxGeometry args={[0.7, 0.38, 0.02]} />
              <meshStandardMaterial color="#7DD3FC" emissive="#0EA5E9" emissiveIntensity={0.65} />
            </mesh>
            <mesh position={[0.22, 0.56, 0]}>
              <cylinderGeometry args={[0.03, 0.05, 0.42, 8]} />
              <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.85} />
            </mesh>
          </group>
        );
      case 'me':
        return (
          <group>
            <mesh position={[0, -0.04, 0]}>
              <cylinderGeometry args={[0.52, 0.62, 0.68, 18]} />
              <meshStandardMaterial color="#115E59" metalness={0.35} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.32, 0]}>
              <sphereGeometry args={[0.48, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#2DD4BF" emissive="#14B8A6" emissiveIntensity={0.45} />
            </mesh>
          </group>
        );
      case 'ce':
        return (
          <group>
            <RoundedBox args={[0.96, 0.58, 0.65]} position={[0, -0.08, 0]} radius={0.03}>
              <meshStandardMaterial color="#065F46" metalness={0.3} roughness={0.32} />
            </RoundedBox>
            <RoundedBox args={[0.6, 0.48, 0.5]} position={[0, 0.28, 0]} radius={0.03}>
              <meshStandardMaterial color="#10B981" metalness={0.3} roughness={0.3} />
            </RoundedBox>
            <mesh position={[0, -0.06, 0.34]}>
              <boxGeometry args={[0.66, 0.3, 0.02]} />
              <meshStandardMaterial color="#A7F3D0" emissive="#10B981" emissiveIntensity={0.55} />
            </mesh>
          </group>
        );
      default:
        return (
          <group>
            <mesh position={[0, -0.02, 0]}>
              <cylinderGeometry args={[0.56, 0.62, 0.66, 24]} />
              <meshStandardMaterial color="#4C1D95" metalness={0.35} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
              <coneGeometry args={[0.6, 0.38, 24]} />
              <meshStandardMaterial color="#8B5CF6" emissive="#7C3AED" emissiveIntensity={0.55} />
            </mesh>
          </group>
        );
    }
  };

  return (
    <group
      position={section.position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onNavigate(section.route);
      }}
    >
      <mesh position={[0, -0.68, 0]}>
        <cylinderGeometry args={[0.75, 0.88, 0.2, 24]} />
        <meshStandardMaterial
          color="#0B193D"
          metalness={0.55}
          roughness={0.32}
          emissive={section.color}
          emissiveIntensity={hovered ? 0.55 : 0.2}
        />
      </mesh>
      <mesh position={[0, -0.57, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.77, 0.026, 10, 36]} />
        <meshStandardMaterial color={section.color} emissive={section.color} emissiveIntensity={1} />
      </mesh>

      <group position={[0, -0.15, 0]}>{renderBuilding()}</group>

      <mesh ref={emblemRef} position={[0, 0.72, 0]}>
        <octahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial color={section.color} emissive={section.color} emissiveIntensity={0.85} metalness={0.4} roughness={0.2} />
      </mesh>

      <Html distanceFactor={10} position={[0, -1.16, 0]} center>
        <button
          type="button"
          onClick={() => onNavigate(section.route)}
          style={{
            background: hovered ? section.color : 'rgba(13, 22, 56, 0.92)',
            border: `1px solid ${section.color}`,
            color: '#FFFFFF',
            borderRadius: '999px',
            padding: '0.26rem 0.68rem',
            fontSize: '0.72rem',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            cursor: 'pointer'
          }}
        >
          {section.shortLabel}
        </button>
      </Html>
    </group>
  );
}

export default function VirtualMarketplace3D({ onNavigate, zoneCounts = {} }) {
  const { containerRef, paused, frameloop, togglePaused } = useViewport3DState();

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div
        ref={containerRef}
        className="scene-wrapper"
        style={{
          height: '340px',
          width: '100%',
          background: 'linear-gradient(180deg, #1E3A8A 0%, #172554 100%)'
        }}
      >
        <WebGLErrorBoundary>
          <Canvas dpr={[1, 1.5]} frameloop={frameloop} camera={{ position: [0, 2.25, 6.9], fov: 46 }}>
            <color attach="background" args={['#173072']} />
            <fog attach="fog" args={['#173072', 8.5, 20]} />
            <ambientLight intensity={0.85} />
            <pointLight position={[0, 5, 4]} intensity={2.3} color="#38BDF8" />
            <pointLight position={[-4, 3, -2]} intensity={1.8} color="#818CF8" />

            <TwilightStars paused={paused} />

            {/* Futuristic Illuminated Blue Campus Quad Ring */}
            <mesh position={[0, -0.82, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[2.0, 4.8, 56]} />
              <meshStandardMaterial color="#3B82F6" emissive="#2563EB" emissiveIntensity={0.35} transparent opacity={0.45} side={THREE.DoubleSide} />
            </mesh>

            {MARKETPLACE_SECTIONS.map((section) => (
              <BuildingPavilion
                key={section.id}
                section={section}
                onNavigate={onNavigate}
                paused={paused}
              />
            ))}

            <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2.1} minPolarAngle={Math.PI / 4} />
          </Canvas>
        </WebGLErrorBoundary>

        <div
          style={{
            position: 'absolute',
            insetBlockStart: '0.85rem',
            insetInlineEnd: '0.85rem'
          }}
        >
          <button
            type="button"
            className="btn"
            onClick={togglePaused}
            style={{
              minBlockSize: 34,
              padding: '0.35rem 0.9rem',
              fontSize: '0.78rem',
              background: 'rgba(255, 255, 255, 0.94)',
              color: '#0F172A',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)'
            }}
          >
            {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
            <span>{paused ? 'Resume Hub' : 'Pause Hub'}</span>
          </button>
        </div>
      </div>

      {/* Interactive Five Academic Zone Cards */}
      <nav aria-label="Academic Zones Directory">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
            gap: '0.95rem'
          }}
        >
          {MARKETPLACE_SECTIONS.map((section) => {
            const Icon = section.icon;
            const countVal = zoneCounts[section.id];
            return (
              <TiltCard key={section.id} maxTilt={3.2} style={{ padding: 0 }}>
                <button
                  type="button"
                  onClick={() => onNavigate(section.route)}
                  style={{
                    width: '100%',
                    height: '100%',
                    textAlign: 'left',
                    padding: '1.1rem',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    display: 'grid',
                    gap: '0.7rem',
                    alignContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        display: 'grid',
                        placeItems: 'center',
                        inlineSize: 40,
                        blockSize: 40,
                        borderRadius: 12,
                        background: section.accentBg,
                        color: section.color,
                        flexShrink: 0
                      }}
                    >
                      <Icon size={20} aria-hidden="true" />
                    </span>

                    <span
                      className="badge"
                      style={{
                        background: section.accentBg,
                        borderColor: `${section.color}55`,
                        color: section.color
                      }}
                    >
                      {countVal != null ? `${countVal} Resources` : section.shortLabel}
                    </span>
                  </div>

                  <div>
                    <strong style={{ display: 'block', fontSize: '0.98rem', lineHeight: 1.3 }}>{section.title}</strong>
                    <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBlockStart: '0.25rem' }}>
                      {section.subtitle}
                    </span>
                  </div>

                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: section.color
                    }}
                  >
                    <span>Explore Zone</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </button>
              </TiltCard>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
