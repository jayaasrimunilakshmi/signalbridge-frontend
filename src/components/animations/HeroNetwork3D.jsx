import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Line, Sparkles } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';

function detectWebGLSupport() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

const NODES = [
  { id: 'hub', pos: [0, 0.25, 0], color: '#38BDF8', size: 0.24, group: 'cloud', label: 'AWS Cloud Core' },
  { id: 'devA', pos: [-2.25, -0.75, 0.5], color: '#DC2626', size: 0.17, group: 'offline', label: 'Device A (Offline)' },
  { id: 'devB', pos: [-1.35, 0.55, 0.9], color: '#F59E0B', size: 0.16, group: 'offline', label: 'Device B (QR Relay)' },
  { id: 'devC', pos: [-0.35, 1.35, -0.3], color: '#F59E0B', size: 0.15, group: 'offline', label: 'Device C (QR Relay)' },
  { id: 'devD', pos: [1.55, 0.85, 0.45], color: '#06B6D4', size: 0.18, group: 'cloud', label: 'Device D (Online Sync)' },
  { id: 'vol', pos: [1.95, -0.85, 0.7], color: '#16A34A', size: 0.17, group: 'cloud', label: 'Verified Volunteer' },
  { id: 'shelter', pos: [0.3, -1.35, -0.4], color: '#2563EB', size: 0.15, group: 'cloud', label: 'Relief Shelter' },
];

const EDGES = [
  ['devA', 'devB', 'offline'],
  ['devB', 'devC', 'offline'],
  ['devC', 'devD', 'offline'],
  ['devD', 'hub', 'cloud'],
  ['hub', 'vol', 'cloud'],
  ['hub', 'shelter', 'cloud'],
  ['vol', 'shelter', 'cloud'],
  ['devB', 'shelter', 'offline'],
];

const QR_MATRIX_CELLS = [
  [-0.22, 0.22], [0, 0.22], [0.22, 0.22],
  [-0.22, 0], [0.22, 0],
  [-0.22, -0.22], [0, -0.22], [0.22, -0.22],
];

function PulsePacket({ from, to, color, speed = 0.55, offset = 0 }) {
  const ref = useRef();
  const startVec = useMemo(() => new THREE.Vector3(...from), [from]);
  const endVec = useMemo(() => new THREE.Vector3(...to), [to]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.getElapsedTime() * speed + offset) % 1;
    ref.current.position.lerpVectors(startVec, endVec, t);
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.055, 12, 12]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

function QrLattice({ position }) {
  const latticeRef = useRef();

  useFrame((_, delta) => {
    if (!latticeRef.current) return;
    latticeRef.current.rotation.y += delta * 0.45;
    latticeRef.current.rotation.x += delta * 0.2;
  });

  return (
    <group ref={latticeRef} position={position}>
      {QR_MATRIX_CELLS.map(([x, y], idx) => (
        <mesh key={idx} position={[x, y, 0]}>
          <boxGeometry args={[0.12, 0.12, 0.08]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#38BDF8' : '#F59E0B'}
            emissive={idx % 2 === 0 ? '#38BDF8' : '#F59E0B'}
            emissiveIntensity={0.45}
            roughness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

function NetworkScene({ activeFilter }) {
  const groupRef = useRef();
  const nodeMap = useMemo(() => Object.fromEntries(NODES.map((n) => [n.id, n])), []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.1;
    const targetX = state.pointer.y * 0.16;
    const targetZ = -state.pointer.x * 0.08;
    groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.05;
    groupRef.current.rotation.z += (targetZ - groupRef.current.rotation.z) * 0.05;
  });

  return (
    <>
      <Sparkles count={45} scale={[6.5, 4.2, 4]} size={1.8} speed={0.35} color="#38BDF8" opacity={0.55} />
      <group ref={groupRef}>
        {EDGES.map(([a, b, kind], idx) => {
          const highlighted = activeFilter === 'all' || activeFilter === kind;
          const color = kind === 'offline' ? '#F59E0B' : '#38BDF8';
          return (
            <React.Fragment key={`${a}-${b}`}>
              <Line
                points={[nodeMap[a].pos, nodeMap[b].pos]}
                color={color}
                lineWidth={highlighted ? 1.8 : 0.8}
                transparent
                opacity={highlighted ? 0.65 : 0.15}
              />
              {highlighted && (
                <PulsePacket
                  from={nodeMap[a].pos}
                  to={nodeMap[b].pos}
                  color={color}
                  speed={0.4 + (idx % 3) * 0.12}
                  offset={idx * 0.23}
                />
              )}
            </React.Fragment>
          );
        })}

        {NODES.map((node, idx) => {
          const highlighted = activeFilter === 'all' || activeFilter === node.group;
          return (
            <Float
              key={node.id}
              speed={1.4 + idx * 0.14}
              rotationIntensity={0.2}
              floatIntensity={0.32}
            >
              <mesh position={node.pos}>
                <sphereGeometry args={[node.size, 24, 24]} />
                <meshStandardMaterial
                  color={node.color}
                  emissive={node.color}
                  emissiveIntensity={highlighted ? 0.85 : 0.2}
                  roughness={0.25}
                  metalness={0.4}
                  transparent
                  opacity={highlighted ? 1 : 0.35}
                />
              </mesh>
              <mesh position={node.pos}>
                <sphereGeometry args={[node.size * 1.48, 16, 16]} />
                <meshBasicMaterial color={node.color} transparent opacity={highlighted ? 0.16 : 0.04} />
              </mesh>
            </Float>
          );
        })}

        <QrLattice position={[-1.4, -0.05, 1.05]} />
      </group>
    </>
  );
}

function StaticNetworkFallback() {
  return (
    <div
      className="relative flex h-full w-full items-center justify-center rounded-2xl border border-sky-400/20 bg-sb-midnight/80 p-6"
      aria-label="SignalBridge offline QR relay and cloud network diagram"
    >
      <svg viewBox="0 0 380 260" className="h-full w-full max-w-md">
        <g stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.8">
          <line x1="60" y1="190" x2="120" y2="115" stroke="#F59E0B" />
          <line x1="120" y1="115" x2="185" y2="55" stroke="#F59E0B" />
          <line x1="185" y1="55" x2="265" y2="95" stroke="#38BDF8" />
          <line x1="265" y1="95" x2="210" y2="145" />
          <line x1="210" y1="145" x2="310" y2="195" />
          <line x1="210" y1="145" x2="155" y2="210" />
        </g>
        <circle cx="60" cy="190" r="11" fill="#DC2626" />
        <circle cx="120" cy="115" r="10" fill="#F59E0B" />
        <circle cx="185" cy="55" r="10" fill="#F59E0B" />
        <circle cx="265" cy="95" r="12" fill="#06B6D4" />
        <circle cx="210" cy="145" r="16" fill="#38BDF8" />
        <circle cx="310" cy="195" r="11" fill="#16A34A" />
        <circle cx="155" cy="210" r="10" fill="#2563EB" />
      </svg>
    </div>
  );
}

export default function HeroNetwork3D({ compact = false }) {
  const prefersReducedMotion = useReducedMotion();
  const [webglReady, setWebglReady] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    setWebglReady(detectWebGLSupport());
  }, []);

  if (!webglReady || prefersReducedMotion) {
    return <StaticNetworkFallback />;
  }

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-sky-400/20 bg-sb-midnight/50 ${
        compact ? 'h-[300px]' : 'h-[340px] sm:h-[400px] lg:h-[450px]'
      }`}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.2, 5.4], fov: 46 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={0.8} />
        <pointLight position={[4, 4, 5]} intensity={1.5} color="#38BDF8" />
        <pointLight position={[-4, -3, 3]} intensity={1.0} color="#F59E0B" />
        <NetworkScene activeFilter={filter} />
      </Canvas>

      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-sb-midnight/85 px-3 py-2 text-xs text-slate-200 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sb-red" /> Offline Origin
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sb-amber" /> QR Multi-Hop
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sb-sky" /> AWS Sync
          </span>
        </div>

        <div className="flex items-center gap-1">
          {[
            { id: 'all', label: 'All' },
            { id: 'offline', label: 'QR Relay' },
            { id: 'cloud', label: 'Cloud & Dispatch' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                filter === btn.id
                  ? 'bg-sb-blue text-white'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
