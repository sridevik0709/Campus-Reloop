import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { Pause, Play } from 'lucide-react';
import WebGLErrorBoundary from './WebGLErrorBoundary';
import useViewport3DState from './useViewport3DState';

function ReuseGlobe({ paused, booksReused = 0, labKitsReused = 0 }) {
  const globeRef = useRef();
  const ringRef = useRef();
  const bookOrbitRef = useRef();

  const orbiterPositions = useMemo(() => {
    const count = Math.min(Math.max(Number(booksReused) + Number(labKitsReused), 3), 8);
    return Array.from({ length: count }, (_, idx) => {
      const angle = (idx / count) * Math.PI * 2;
      return {
        angle,
        radius: 1.95,
        isBook: idx % 2 === 0
      };
    });
  }, [booksReused, labKitsReused]);

  useFrame((_, delta) => {
    if (paused) return;
    if (globeRef.current) globeRef.current.rotation.y += delta * 0.25;
    if (ringRef.current) ringRef.current.rotation.z += delta * 0.32;
    if (bookOrbitRef.current) bookOrbitRef.current.rotation.y -= delta * 0.35;
  });

  return (
    <group>
      {/* Deep Navy Ocean Core + Emerald Latitude/Longitude Wire Shell */}
      <group ref={globeRef}>
        <mesh>
          <sphereGeometry args={[1.25, 36, 36]} />
          <meshStandardMaterial color="#0F4C81" metalness={0.28} roughness={0.38} />
        </mesh>
        <mesh>
          <sphereGeometry args={[1.275, 22, 18]} />
          <meshStandardMaterial
            color="#10B981"
            emissive="#059669"
            emissiveIntensity={0.45}
            wireframe
          />
        </mesh>
        {/* Subtle outer atmosphere glow */}
        <mesh>
          <sphereGeometry args={[1.38, 28, 28]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.12} side={THREE.BackSide} />
        </mesh>
      </group>

      {/* Circular Economy Orbital Ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0.25, 0]}>
        <torusGeometry args={[1.95, 0.03, 14, 72]} />
        <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={0.8} />
      </mesh>

      {/* Orbiting Reused Academic Books & Lab Nodes */}
      <group ref={bookOrbitRef} rotation={[0.18, 0, 0.14]}>
        {orbiterPositions.map((node, idx) => (
          <group
            key={idx}
            position={[
              Math.cos(node.angle) * node.radius,
              Math.sin(node.angle * 2) * 0.22,
              Math.sin(node.angle) * node.radius
            ]}
          >
            {node.isBook ? (
              <RoundedBox args={[0.24, 0.32, 0.08]} radius={0.015}>
                <meshStandardMaterial color="#10B981" emissive="#059669" emissiveIntensity={0.45} />
              </RoundedBox>
            ) : (
              <mesh>
                <octahedronGeometry args={[0.14, 0]} />
                <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.55} />
              </mesh>
            )}
          </group>
        ))}
      </group>

      <Html position={[0, -1.68, 0]} center>
        <div
          style={{
            background: 'rgba(11, 31, 58, 0.9)',
            border: '1px solid #34D399',
            borderRadius: '999px',
            padding: '0.24rem 0.75rem',
            color: '#ECFDF5',
            fontSize: '0.72rem',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            pointerEvents: 'none'
          }}
        >
          SMVITM Circular Campus Loop
        </div>
      </Html>
    </group>
  );
}

/**
 * 3D Sustainability Globe illustrating reused books, lab kits, and circular resource flow.
 */
export default function EarthImpact3D({ booksReused = 0, labKitsReused = 0 }) {
  const { containerRef, paused, frameloop, togglePaused } = useViewport3DState();

  const fallback = (
    <div className="scene-wrapper" style={{ height: '320px', display: 'grid', placeItems: 'center', padding: '1.5rem', color: '#E2E8F0', textAlign: 'center' }}>
      <div style={{ display: 'grid', gap: '0.5rem' }}>
        <strong style={{ color: '#6EE7B7' }}>Campus ReLoop Sustainability Impact</strong>
        <span>{booksReused} books and {labKitsReused} lab kits kept in active student circulation.</span>
      </div>
    </div>
  );

  return (
    <div ref={containerRef} className="scene-wrapper" style={{ height: '330px', width: '100%' }}>
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas dpr={[1, 1.5]} frameloop={frameloop} camera={{ position: [0, 0.8, 5.1], fov: 44 }} aria-label="3D Earth Circular Economy Visualization">
          <color attach="background" args={['#08182E']} />
          <ambientLight intensity={0.65} />
          <pointLight position={[4, 4, 4]} intensity={2.3} color="#38BDF8" />
          <pointLight position={[-4, -2, 3]} intensity={1.9} color="#10B981" />
          <directionalLight position={[0, 5, 5]} intensity={0.95} color="#FFFFFF" />

          <ReuseGlobe paused={paused} booksReused={booksReused} labKitsReused={labKitsReused} />
          <OrbitControls enableZoom={false} enablePan={false} />
        </Canvas>
      </WebGLErrorBoundary>

      <div
        style={{
          position: 'absolute',
          insetBlockEnd: '0.75rem',
          insetInlineStart: '0.85rem',
          insetInlineEnd: '0.85rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          pointerEvents: 'none',
          flexWrap: 'wrap'
        }}
      >
        <div
          style={{
            background: 'rgba(11, 31, 58, 0.88)',
            border: '1px solid rgba(52, 211, 153, 0.45)',
            borderRadius: '10px',
            padding: '0.35rem 0.7rem',
            fontSize: '0.76rem',
            color: '#E2E8F0'
          }}
        >
          Drag to spin Earth • Orbiting nodes reflect live reused items
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={togglePaused}
          style={{ pointerEvents: 'auto', minBlockSize: 34, padding: '0.3rem 0.75rem', fontSize: '0.78rem' }}
        >
          {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
          <span>{paused ? 'Play' : 'Pause'}</span>
        </button>
      </div>
    </div>
  );
}
