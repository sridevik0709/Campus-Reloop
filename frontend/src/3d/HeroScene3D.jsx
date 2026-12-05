import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, RoundedBox, Float, Html } from '@react-three/drei';
import * as THREE from 'three';
import { Box, Pause, Play } from 'lucide-react';
import WebGLErrorBoundary from './WebGLErrorBoundary';
import useViewport3DState from './useViewport3DState';

function FloatingCloudsAndLeaves({ paused }) {
  const leafGroupRef = useRef();
  const cloudGroupRef = useRef();

  const leaves = useMemo(
    () => [
      { pos: [-2.7, -0.85, 1.3], rot: [0.4, 0.2, 0.5] },
      { pos: [-2.1, -1.05, 1.8], rot: [-0.2, 0.8, 0.3] },
      { pos: [1.3, -0.95, 1.75], rot: [0.5, -0.3, 0.2] },
      { pos: [2.75, -0.8, 1.35], rot: [0.1, 0.7, -0.4] },
      { pos: [2.35, 1.45, 0.3], rot: [0.3, 0.5, 0.4] },
      { pos: [-0.45, 1.6, 0.5], rot: [0.2, -0.6, 0.1] }
    ],
    []
  );

  useFrame((state) => {
    if (paused) return;
    const t = state.clock.elapsedTime;
    if (leafGroupRef.current) {
      leafGroupRef.current.children.forEach((child, idx) => {
        child.position.y += Math.sin(t * 1.5 + idx) * 0.0012;
        child.rotation.z += 0.004;
      });
    }
    if (cloudGroupRef.current) {
      cloudGroupRef.current.position.x = Math.sin(t * 0.15) * 0.25;
    }
  });

  return (
    <group>
      {/* Soft Daytime Sky Clouds */}
      <group ref={cloudGroupRef} position={[0, 2.35, -5.2]}>
        {[
          [-3.4, 0.2, 0.65],
          [-2.7, 0.42, 0.78],
          [-2.0, 0.15, 0.62],
          [2.3, 0.35, 0.72],
          [3.0, 0.52, 0.85],
          [3.7, 0.22, 0.6]
        ].map(([x, y, s], i) => (
          <mesh key={i} position={[x, y, 0]} scale={[s, s * 0.65, s * 0.55]}>
            <sphereGeometry args={[0.9, 14, 14]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.95} />
          </mesh>
        ))}
      </group>

      {/* Floating Emerald Campus Leaves */}
      <group ref={leafGroupRef}>
        {leaves.map((leaf, i) => (
          <mesh key={i} position={leaf.pos} rotation={leaf.rot} scale={[0.16, 0.04, 0.28]}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#22C55E' : '#10B981'} roughness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function UniversityCampusQuad() {
  const trees = [
    [-3.7, -1.7, 1.05],
    [-3.05, -2.55, 0.9],
    [-2.5, -1.45, 0.85],
    [2.6, -1.6, 0.95],
    [3.35, -2.25, 1.1],
    [3.85, -1.35, 0.88]
  ];

  return (
    <group>
      {/* Stone Quad Plaza Terrace */}
      <mesh position={[0, -1.28, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[6.8, 56]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.78} metalness={0.05} />
      </mesh>
      <mesh position={[0, -1.26, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.45, 3.6, 56]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.8} />
      </mesh>

      {/* Modern Sunlit University Campus Hall (Left Wing, Main Atrium, Right Wing) */}
      <group position={[-0.25, -0.05, -3.55]}>
        {/* Left Academic Wing */}
        <RoundedBox args={[2.1, 1.95, 1.2]} position={[-2.05, -0.25, 0.1]} radius={0.03}>
          <meshStandardMaterial color="#E5D5C5" roughness={0.65} />
        </RoundedBox>
        <mesh position={[-2.05, -0.2, 0.71]}>
          <boxGeometry args={[1.65, 1.35, 0.02]} />
          <meshStandardMaterial color="#60A5FA" metalness={0.45} roughness={0.18} emissive="#3B82F6" emissiveIntensity={0.22} />
        </mesh>

        {/* Central Modern University Glass Atrium */}
        <RoundedBox args={[2.35, 2.7, 1.45]} position={[0, 0.12, -0.15]} radius={0.04}>
          <meshStandardMaterial color="#F1E7DD" roughness={0.6} />
        </RoundedBox>
        <mesh position={[0, 0.08, 0.59]}>
          <boxGeometry args={[1.65, 1.95, 0.03]} />
          <meshStandardMaterial color="#38BDF8" metalness={0.55} roughness={0.15} emissive="#0EA5E9" emissiveIntensity={0.25} />
        </mesh>
        {/* Architectural Roof Accent */}
        <RoundedBox args={[2.55, 0.16, 1.65]} position={[0, 1.5, -0.15]} radius={0.02}>
          <meshStandardMaterial color="#1E3A8A" metalness={0.3} roughness={0.4} />
        </RoundedBox>

        {/* Right Academic Wing */}
        <RoundedBox args={[2.05, 1.85, 1.15]} position={[2.0, -0.3, 0.15]} radius={0.03}>
          <meshStandardMaterial color="#E2D2C1" roughness={0.65} />
        </RoundedBox>
        <mesh position={[2.0, -0.25, 0.74]}>
          <boxGeometry args={[1.55, 1.2, 0.02]} />
          <meshStandardMaterial color="#93C5FD" metalness={0.45} roughness={0.2} emissive="#38BDF8" emissiveIntensity={0.2} />
        </mesh>
      </group>

      {/* Lush Emerald Green Campus Trees */}
      {trees.map(([x, z, s], i) => (
        <group key={i} position={[x, -1.25, z]} scale={s}>
          <mesh position={[0, 0.35, 0]}>
            <cylinderGeometry args={[0.08, 0.12, 0.7, 10]} />
            <meshStandardMaterial color="#64748B" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.95, 0]}>
            <dodecahedronGeometry args={[0.58, 1]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#16A34A' : '#22C55E'} roughness={0.65} />
          </mesh>
          <mesh position={[0.25, 0.8, 0.18]}>
            <dodecahedronGeometry args={[0.38, 1]} />
            <meshStandardMaterial color="#15803D" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function OpenLaptopAndBooks({ onSelect, paused }) {
  const stackRef = useRef();
  const [hoveredTarget, setHoveredTarget] = useState('');

  useFrame((state) => {
    if (!paused && stackRef.current) {
      stackRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.1) * 0.03;
    }
  });

  const bookLayers = [
    {
      id: 'java',
      y: -0.98,
      rotY: 0.12,
      color: '#1D4ED8',
      spine: '#1E3A8A',
      title: 'Core Java OOP',
      detail: 'Module 1-5 Textbook • Digital Library',
      route: '/marketplace?category=Digital%20Library'
    },
    {
      id: 'clrs',
      y: -0.74,
      rotY: 0.24,
      color: '#F59E0B',
      spine: '#D97706',
      title: 'CLRS Algorithms',
      detail: 'Reference Textbook • Digital Library',
      route: '/marketplace?category=Digital%20Library'
    },
    {
      id: 'dsa',
      y: -0.5,
      rotY: 0.08,
      color: '#60A5FA',
      spine: '#0284C7',
      title: 'DSA & Study Guide',
      detail: 'Semester Rescue • Digital Library',
      route: '/marketplace?category=Digital%20Library'
    }
  ];

  return (
    <group ref={stackRef}>
      {/* Sleek Open Laptop on Left Foreground */}
      <group
        position={[-1.65, -1.04, 0.55]}
        rotation={[0, 0.45, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredTarget('laptop');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoveredTarget('');
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect({
            title: 'Academic Resources & Digital Library',
            detail: 'Access notes, PDFs, and previous year question papers',
            route: '/academic-resources'
          });
        }}
      >
        <RoundedBox args={[1.38, 0.07, 0.95]} radius={0.02}>
          <meshStandardMaterial color="#64748B" metalness={0.6} roughness={0.25} />
        </RoundedBox>
        <group position={[0, 0.48, -0.44]} rotation={[-0.24, 0, 0]}>
          <RoundedBox args={[1.38, 0.92, 0.05]} radius={0.02}>
            <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.25} />
          </RoundedBox>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[1.26, 0.8, 0.01]} />
            <meshStandardMaterial
              color="#7DD3FC"
              emissive="#38BDF8"
              emissiveIntensity={hoveredTarget === 'laptop' ? 0.85 : 0.45}
            />
          </mesh>
        </group>
      </group>

      {/* Stacked Colorful Textbooks (Matching Image 1 Blue / Orange / Sky Stack) */}
      <group position={[-0.45, 0, 0.95]}>
        {bookLayers.map((bk) => {
          const isHov = hoveredTarget === bk.id;
          return (
            <group
              key={bk.id}
              position={[0, bk.y, 0]}
              rotation={[0, bk.rotY, 0]}
              scale={isHov ? 1.06 : 1}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredTarget(bk.id);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHoveredTarget('');
                document.body.style.cursor = 'auto';
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelect({ title: bk.title, detail: bk.detail, route: bk.route });
              }}
            >
              <RoundedBox args={[1.38, 0.22, 0.98]} radius={0.025}>
                <meshStandardMaterial
                  color={bk.color}
                  roughness={0.38}
                  metalness={0.18}
                  emissive={isHov ? '#38BDF8' : '#000000'}
                  emissiveIntensity={isHov ? 0.3 : 0}
                />
              </RoundedBox>
              <mesh position={[0, 0, 0.04]}>
                <boxGeometry args={[1.28, 0.16, 0.9]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
              </mesh>
              <mesh position={[-0.64, 0, 0]}>
                <boxGeometry args={[0.1, 0.23, 1.0]} />
                <meshStandardMaterial color={bk.spine} roughness={0.35} />
              </mesh>
            </group>
          );
        })}

        {hoveredTarget && hoveredTarget !== 'laptop' && (
          <Html distanceFactor={8} position={[0, -0.05, 0]} center>
            <div
              style={{
                background: 'rgba(13, 22, 56, 0.94)',
                border: '1px solid #38BDF8',
                borderRadius: '8px',
                padding: '0.3rem 0.6rem',
                color: '#fff',
                fontSize: '0.72rem',
                whiteSpace: 'nowrap',
                pointerEvents: 'none'
              }}
            >
              {bookLayers.find((b) => b.id === hoveredTarget)?.title} • Click to Browse
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

function LabEquipmentRig({ position, onSelect, paused }) {
  const rigRef = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (!paused && rigRef.current) {
      rigRef.current.rotation.y += delta * (hovered ? 0.7 : 0.25);
    }
  });

  return (
    <Float speed={paused ? 0 : 1.5} rotationIntensity={paused ? 0 : 0.18} floatIntensity={paused ? 0 : 0.22}>
      <group
        position={position}
        scale={0.78}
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
          onSelect({
            title: 'Arduino IoT & Electronics Lab Kit',
            detail: 'Click to explore Laboratory Zone resources',
            route: '/marketplace?category=Laboratory%20Zone'
          });
        }}
      >
        <group ref={rigRef}>
          <RoundedBox args={[1.38, 0.1, 0.94]} radius={0.02}>
            <meshStandardMaterial
              color="#0D9488"
              metalness={0.35}
              roughness={0.3}
              emissive={hovered ? '#2DD4BF' : '#0F766E'}
              emissiveIntensity={hovered ? 0.45 : 0.15}
            />
          </RoundedBox>
          <mesh position={[-0.08, 0.08, 0]}>
            <boxGeometry args={[0.56, 0.07, 0.26]} />
            <meshStandardMaterial color="#0F172A" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0.45, 0.09, 0.22]}>
            <sphereGeometry args={[0.06, 16, 16]} />
            <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={1.6} />
          </mesh>
          {[-0.4, -0.2, 0, 0.2, 0.4].map((x) => (
            <mesh key={x} position={[x, 0.09, -0.38]}>
              <boxGeometry args={[0.06, 0.11, 0.06]} />
              <meshStandardMaterial color="#FBBF24" metalness={0.8} roughness={0.25} />
            </mesh>
          ))}
        </group>
        {hovered && (
          <Html distanceFactor={8} position={[0, 0.75, 0]} center>
            <div
              style={{
                background: 'rgba(13, 22, 56, 0.94)',
                border: '1px solid #2DD4BF',
                borderRadius: '8px',
                padding: '0.3rem 0.6rem',
                color: '#fff',
                fontSize: '0.72rem',
                whiteSpace: 'nowrap',
                pointerEvents: 'none'
              }}
            >
              <strong>Arduino &amp; IoT Kit</strong> • Lab Zone
            </div>
          </Html>
        )}
      </group>
    </Float>
  );
}

/**
 * Glowing Circular Glass Halo Ring with Open Book, Green Recycling Arrows, and Graduation Cap (matching Image 1).
 */
function GlowingCircularGlassHub({ position, onSelect, paused }) {
  const outerRingRef = useRef();
  const capRef = useRef();
  const recycleRef = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (paused) return;
    if (outerRingRef.current) outerRingRef.current.rotation.z += delta * 0.22;
    if (capRef.current) capRef.current.rotation.y += delta * 0.45;
    if (recycleRef.current) recycleRef.current.rotation.z -= delta * 0.38;
  });

  return (
    <Float speed={paused ? 0 : 1.4} floatIntensity={paused ? 0 : 0.24}>
      <group
        position={position}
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
          onSelect({
            title: 'Campus ReLoop Circular Hub',
            detail: 'View real database impact & circular economy metrics',
            route: '/impact'
          });
        }}
      >
        {/* Frosted Circular Glass Disc */}
        <mesh>
          <circleGeometry args={[1.18, 48]} />
          <meshStandardMaterial
            color="#BAE6FD"
            transparent
            opacity={0.28}
            roughness={0.15}
            metalness={0.2}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Glowing Cyan-Mint Outer Glass Ring */}
        <mesh ref={outerRingRef}>
          <torusGeometry args={[1.2, 0.07, 18, 64]} />
          <meshStandardMaterial
            color={hovered ? '#67E8F9' : '#38BDF8'}
            emissive="#22D3EE"
            emissiveIntensity={hovered ? 1.15 : 0.78}
            metalness={0.35}
            roughness={0.18}
          />
        </mesh>

        {/* Top Emblem: 3D Book */}
        <group position={[0.02, 0.56, 0.12]} rotation={[0.15, -0.25, 0]}>
          <RoundedBox args={[0.42, 0.34, 0.08]} radius={0.015}>
            <meshStandardMaterial color="#3B82F6" emissive="#2563EB" emissiveIntensity={0.4} />
          </RoundedBox>
          <mesh position={[0, 0, 0.045]}>
            <boxGeometry args={[0.34, 0.26, 0.01]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
        </group>

        {/* Bottom-Left Emblem: 3-Arrow Emerald Recycle Cluster */}
        <group ref={recycleRef} position={[-0.45, -0.28, 0.14]}>
          {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, i) => (
            <mesh
              key={i}
              position={[Math.cos(ang) * 0.2, Math.sin(ang) * 0.2, 0]}
              rotation={[0, 0, ang + Math.PI / 2]}
            >
              <coneGeometry args={[0.09, 0.24, 3]} />
              <meshStandardMaterial color="#10B981" emissive="#059669" emissiveIntensity={0.55} />
            </mesh>
          ))}
        </group>

        {/* Bottom-Right Emblem: Graduation Cap */}
        <group ref={capRef} position={[0.5, -0.24, 0.14]}>
          <mesh position={[0, 0.09, 0]} rotation={[0.18, Math.PI / 4, 0]}>
            <boxGeometry args={[0.5, 0.045, 0.5]} />
            <meshStandardMaterial color="#1E3A8A" metalness={0.3} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.02, 0]}>
            <cylinderGeometry args={[0.17, 0.2, 0.16, 16]} />
            <meshStandardMaterial color="#3B82F6" metalness={0.25} roughness={0.35} />
          </mesh>
        </group>
      </group>
    </Float>
  );
}

function CameraRig({ paused }) {
  const { camera, pointer } = useThree();
  useFrame(() => {
    if (paused) return;
    const targetX = pointer.x * 0.38;
    const targetY = 0.52 + pointer.y * 0.22;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.04);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.04);
    camera.lookAt(0, -0.05, 0);
  });
  return null;
}

export default function HeroScene3D({ onObjectClick }) {
  const { containerRef, paused, frameloop, togglePaused } = useViewport3DState();
  const [selectedInfo, setSelectedInfo] = useState(null);

  const handleSelect = (info) => {
    setSelectedInfo(info);
    if (onObjectClick) onObjectClick(info);
  };

  const fallback = (
    <div
      className="scene-wrapper"
      style={{
        height: '420px',
        display: 'grid',
        placeItems: 'center',
        padding: '1.5rem',
        background: 'linear-gradient(180deg, #60A5FA 0%, #DBEAFE 100%)',
        color: '#0F172A',
        textAlign: 'center'
      }}
    >
      <div style={{ display: 'grid', gap: '0.85rem', justifyItems: 'center' }}>
        <img src="/assets/textbook-card.svg" alt="Campus ReLoop 3D Campus Showcase" style={{ width: '250px', borderRadius: '14px' }} />
        <p style={{ maxWidth: '40ch', fontSize: '0.9rem', fontWeight: 500 }}>
          Interactive 3D showcase fallback active. Explore textbooks, manuals, and Arduino kits in the Marketplace.
        </p>
      </div>
    </div>
  );

  return (
    <div
      ref={containerRef}
      className="scene-wrapper"
      style={{
        height: '420px',
        width: '100%',
        background: 'linear-gradient(180deg, #4F9CF9 0%, #93C5FD 65%, #DBEAFE 100%)',
        border: '1px solid rgba(255, 255, 255, 0.85)'
      }}
    >
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas
          dpr={[1, 1.5]}
          frameloop={frameloop}
          camera={{ position: [0, 0.52, 5.9], fov: 44 }}
          aria-label="Interactive 3D University Campus & Academic Resource Showcase"
        >
          <color attach="background" args={['#7CC0FA']} />
          <fog attach="fog" args={['#A5D5FD', 8.5, 19]} />
          <ambientLight intensity={1.1} />
          <directionalLight position={[4, 8, 6]} intensity={1.35} color="#FFFBEB" />
          <pointLight position={[2.5, 1.8, 3]} intensity={1.4} color="#38BDF8" />
          <pointLight position={[-3, 2, 2]} intensity={1.0} color="#6366F1" />

          <FloatingCloudsAndLeaves paused={paused} />
          <UniversityCampusQuad />
          <OpenLaptopAndBooks onSelect={handleSelect} paused={paused} />
          <LabEquipmentRig position={[-1.95, 0.25, 0.4]} onSelect={handleSelect} paused={paused} />
          <GlowingCircularGlassHub position={[1.75, -0.02, 1.05]} onSelect={handleSelect} paused={paused} />

          <CameraRig paused={paused} />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            maxPolarAngle={Math.PI / 1.9}
            minPolarAngle={Math.PI / 3.4}
          />
        </Canvas>
      </WebGLErrorBoundary>

      {/* Bottom Interactive Overlay Bar Matching Image 1 */}
      <div
        style={{
          position: 'absolute',
          insetBlockEnd: '0.8rem',
          insetInlineStart: '0.85rem',
          insetInlineEnd: '0.85rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.65rem',
          pointerEvents: 'none',
          flexWrap: 'wrap'
        }}
      >
        <div
          style={{
            pointerEvents: 'auto',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            background: 'rgba(15, 23, 42, 0.84)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '999px',
            padding: '0.42rem 0.85rem',
            fontSize: '0.76rem',
            color: '#F8FAFC',
            backdropFilter: 'blur(8px)'
          }}
        >
          <Box size={14} color="#FFFFFF" aria-hidden="true" />
          {selectedInfo ? (
            <span>
              <strong style={{ color: '#67E8F9' }}>{selectedInfo.title}:</strong> {selectedInfo.detail}
            </span>
          ) : (
            <span>Drag to orbit • Hover &amp; click 3D books or Arduino kit to inspect</span>
          )}
        </div>

        <button
          type="button"
          className="btn"
          onClick={togglePaused}
          style={{
            pointerEvents: 'auto',
            minBlockSize: 34,
            padding: '0.35rem 0.9rem',
            fontSize: '0.78rem',
            background: 'rgba(255, 255, 255, 0.94)',
            color: '#0F172A',
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.18)'
          }}
        >
          {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
          <span>{paused ? 'Resume 3D' : 'Pause 3D'}</span>
        </button>
      </div>
    </div>
  );
}
