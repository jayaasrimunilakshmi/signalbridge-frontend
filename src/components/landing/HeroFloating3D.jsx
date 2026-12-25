import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Line, Sparkles } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';
import { ArrowDown, CloudUpload, Navigation, QrCode, Radio } from 'lucide-react';

const SIGNAL_MODES = [
  {
    id: 'sos',
    label: 'SOS Pulse',
    shortTitle: 'Offline SOS Distress',
    tamil: 'சிக்னல் இல்லா அவசர அழைப்பு',
    caption: 'Device generates an encrypted SOS beacon without cellular towers.',
    color: '#ef4444',
    emissive: '#991b1b',
    badgeClass: 'border-red-400/40 bg-red-500/15 text-red-200',
    dotClass: 'bg-red-400',
    Icon: Radio,
  },
  {
    id: 'qr',
    label: 'QR Hop',
    shortTitle: 'Peer-to-Peer QR Mesh',
    tamil: 'QR வழியாக போன்-போன் பயணம்',
    caption: 'Signed QR packet hops across nearby phones A → B → C → D.',
    color: '#f59e0b',
    emissive: '#92400e',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    dotClass: 'bg-amber-400',
    Icon: QrCode,
  },
  {
    id: 'cloud',
    label: 'Cloud Sync',
    shortTitle: 'Gateway Uplink',
    tamil: 'சிக்னல் கிடைத்ததும் கிளவுட் இணைப்பு',
    caption: 'The first phone reaching connectivity syncs queued alerts safely.',
    color: '#22d3ee',
    emissive: '#155e75',
    badgeClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
    dotClass: 'bg-cyan-400',
    Icon: CloudUpload,
  },
  {
    id: 'rescue',
    label: 'Rescue',
    shortTitle: 'Verified Dispatch',
    tamil: 'மீட்பு குழு விரைவு செயல்பாடு',
    caption: 'Coordinators verify priority and route volunteers to the beacon.',
    color: '#10b981',
    emissive: '#065f46',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    dotClass: 'bg-emerald-400',
    Icon: Navigation,
  },
];

const NODE_POSITIONS = [
  [-1.75, 0.55, 0.35],
  [-0.55, -1.05, 0.9],
  [1.45, -0.55, 0.5],
  [1.6, 0.85, -0.45],
];

const CLOUD_ANCHOR = [0, 1.55, -0.35];

function detectWebGLSupport() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function FloatingRelayScene({ modeIndex, pointerRef, pulseRef }) {
  const rootGroupRef = useRef();
  const coreMeshRef = useRef();
  const cageMeshRef = useRef();
  const ringARef = useRef();
  const ringBRef = useRef();
  const packetRef = useRef();
  const pulseRingRef = useRef();
  const nodeGroupRefs = useRef([]);

  const mode = SIGNAL_MODES[modeIndex] || SIGNAL_MODES[0];

  const hopPoints = useMemo(() => {
    const base = NODE_POSITIONS.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    return [base[0], base[1], base[2], base[3], base[0]];
  }, []);

  const uplinkPoints = useMemo(
    () => [
      new THREE.Vector3(NODE_POSITIONS[3][0], NODE_POSITIONS[3][1], NODE_POSITIONS[3][2]),
      new THREE.Vector3(CLOUD_ANCHOR[0], CLOUD_ANCHOR[1], CLOUD_ANCHOR[2]),
      new THREE.Vector3(0, 0.1, 0),
    ],
    []
  );

  const coreLinks = useMemo(
    () =>
      NODE_POSITIONS.map((pos) => [
        [0, 0, 0],
        [pos[0], pos[1], pos[2]],
      ]),
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (rootGroupRef.current) {
      const targetRotY = pointerRef.current.x * 0.42 + Math.sin(t * 0.35) * 0.12;
      const targetRotX = -pointerRef.current.y * 0.28 + Math.cos(t * 0.4) * 0.06;
      rootGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.y,
        targetRotY,
        1 - Math.exp(-6 * dt)
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.x,
        targetRotX,
        1 - Math.exp(-6 * dt)
      );
    }

    if (coreMeshRef.current) {
      coreMeshRef.current.rotation.y += dt * 0.55;
      coreMeshRef.current.rotation.x += dt * 0.22;
      const beat = 1 + Math.sin(t * 3) * 0.04 + pulseRef.current * 0.18;
      coreMeshRef.current.scale.setScalar(beat);
    }

    if (cageMeshRef.current) {
      cageMeshRef.current.rotation.y -= dt * 0.35;
      cageMeshRef.current.rotation.z += dt * 0.28;
    }

    if (ringARef.current) {
      ringARef.current.rotation.z += dt * 0.48;
    }

    if (ringBRef.current) {
      ringBRef.current.rotation.y -= dt * 0.4;
      ringBRef.current.rotation.x += dt * 0.18;
    }

    if (pulseRingRef.current) {
      pulseRef.current = Math.max(0, pulseRef.current - dt * 1.1);
      const cycle = (t * 0.65) % 1;
      const boost = pulseRef.current > 0 ? 1 - pulseRef.current : cycle;
      const scale = 0.75 + boost * 1.95;
      pulseRingRef.current.scale.setScalar(scale);
      const mat = pulseRingRef.current.material;
      if (mat) {
        mat.opacity = Math.max(0, (1 - boost) * (pulseRef.current > 0 ? 0.85 : 0.48));
      }
    }

    NODE_POSITIONS.forEach((basePos, idx) => {
      const grp = nodeGroupRefs.current[idx];
      if (!grp) return;
      grp.position.y = basePos[1] + Math.sin(t * 1.7 + idx * 1.45) * 0.11;
      grp.rotation.z = Math.sin(t * 0.9 + idx) * 0.08;
    });

    if (packetRef.current) {
      const phase = (t * 0.42) % 1;
      if (modeIndex === 2 || modeIndex === 3) {
        // Arc between node D -> Cloud anchor -> Core
        const seg = phase < 0.5 ? phase * 2 : (phase - 0.5) * 2;
        const from = phase < 0.5 ? uplinkPoints[0] : uplinkPoints[1];
        const to = phase < 0.5 ? uplinkPoints[1] : uplinkPoints[2];
        packetRef.current.position.lerpVectors(from, to, seg);
        packetRef.current.position.y += Math.sin(seg * Math.PI) * 0.35;
      } else {
        // Smooth hop around the 4 floating relay phones
        const total = hopPoints.length - 1;
        const scaled = phase * total;
        const i = Math.floor(scaled);
        const frac = scaled - i;
        packetRef.current.position.lerpVectors(hopPoints[i], hopPoints[i + 1], frac);
        packetRef.current.position.y += Math.sin(frac * Math.PI) * 0.25;
      }
      packetRef.current.rotation.x += dt * 2.4;
      packetRef.current.rotation.y += dt * 3.1;
    }
  });

  return (
    <group ref={rootGroupRef}>
      <ambientLight intensity={0.65} color="#cbd5e1" />
      <directionalLight position={[4, 5, 4]} intensity={1.15} color="#e0f2fe" />
      <pointLight position={[0, 0, 2.2]} intensity={2.4} distance={7} color={mode.color} />
      <pointLight position={[-2.5, -1.5, 1.5]} intensity={1.1} distance={6} color="#38bdf8" />

      {/* Central floating encrypted bridge core */}
      <Float speed={2} rotationIntensity={0.25} floatIntensity={0.45}>
        <group>
          <mesh ref={coreMeshRef}>
            <icosahedronGeometry args={[0.62, 1]} />
            <meshStandardMaterial
              color={mode.color}
              emissive={mode.emissive}
              emissiveIntensity={0.95}
              metalness={0.35}
              roughness={0.22}
            />
          </mesh>

          <mesh ref={cageMeshRef}>
            <octahedronGeometry args={[0.92, 0]} />
            <meshBasicMaterial color="#7dd3fc" wireframe transparent opacity={0.45} />
          </mesh>

          {/* Expanding distress / beacon wave */}
          <mesh ref={pulseRingRef} rotation={[-Math.PI / 2.4, 0, 0]}>
            <ringGeometry args={[0.88, 0.96, 48]} />
            <meshBasicMaterial color={mode.color} transparent opacity={0.5} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </Float>

      {/* Tilted orbital signal rings */}
      <mesh ref={ringARef} rotation={[0.95, 0.3, 0]}>
        <torusGeometry args={[1.45, 0.016, 12, 72]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.42} />
      </mesh>

      <mesh ref={ringBRef} rotation={[-0.65, 0.8, 0.4]}>
        <torusGeometry args={[1.82, 0.012, 10, 72]} />
        <meshBasicMaterial color={mode.color} transparent opacity={0.35} />
      </mesh>

      {/* Cloud gateway diamond cluster at the apex */}
      <Float speed={1.5} floatIntensity={0.25}>
        <group position={CLOUD_ANCHOR}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.26, 16, 16]} />
            <meshStandardMaterial
              color={modeIndex >= 2 ? '#22d3ee' : '#1e3a5f'}
              emissive={modeIndex >= 2 ? '#0891b2' : '#0f172a'}
              emissiveIntensity={0.9}
              roughness={0.25}
            />
          </mesh>
          <mesh position={[-0.24, -0.05, 0]}>
            <sphereGeometry args={[0.18, 14, 14]} />
            <meshStandardMaterial
              color={modeIndex >= 2 ? '#38bdf8' : '#1e293b'}
              emissive={modeIndex >= 2 ? '#0369a1' : '#0f172a'}
              emissiveIntensity={0.75}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0.24, -0.05, 0]}>
            <sphereGeometry args={[0.19, 14, 14]} />
            <meshStandardMaterial
              color={modeIndex >= 2 ? '#38bdf8' : '#1e293b'}
              emissive={modeIndex >= 2 ? '#0369a1' : '#0f172a'}
              emissiveIntensity={0.75}
              roughness={0.3}
            />
          </mesh>
        </group>
      </Float>

      {/* 4 floating phone / relay nodes */}
      {NODE_POSITIONS.map((pos, idx) => {
        const isActiveNode =
          (modeIndex === 0 && idx === 0) ||
          modeIndex === 1 ||
          (modeIndex === 2 && idx === 3) ||
          modeIndex === 3;
        const screenColor = isActiveNode ? mode.color : '#38bdf8';

        return (
          <group
            key={idx}
            ref={(el) => {
              nodeGroupRefs.current[idx] = el;
            }}
            position={pos}
          >
            {/* Handset body */}
            <mesh>
              <boxGeometry args={[0.28, 0.48, 0.06]} />
              <meshStandardMaterial color="#0f172a" metalness={0.55} roughness={0.28} />
            </mesh>
            {/* Illuminated screen */}
            <mesh position={[0, 0, 0.034]}>
              <boxGeometry args={[0.22, 0.36, 0.01]} />
              <meshStandardMaterial
                color={screenColor}
                emissive={screenColor}
                emissiveIntensity={isActiveNode ? 0.9 : 0.45}
              />
            </mesh>
            {/* Node beacon dot */}
            <mesh position={[0, 0.3, 0]}>
              <sphereGeometry args={[0.055, 12, 12]} />
              <meshBasicMaterial color={screenColor} />
            </mesh>
          </group>
        );
      })}

      {/* Light trails connecting devices and core */}
      {coreLinks.map((pts, idx) => (
        <Line
          key={`core-${idx}`}
          points={pts}
          color={mode.color}
          transparent
          opacity={0.38}
          lineWidth={1.3}
        />
      ))}
      <Line
        points={NODE_POSITIONS.map((p) => p)}
        color="#38bdf8"
        transparent
        opacity={modeIndex === 1 ? 0.85 : 0.35}
        lineWidth={1.6}
      />
      <Line
        points={[NODE_POSITIONS[3], CLOUD_ANCHOR]}
        color={modeIndex >= 2 ? '#22d3ee' : '#334155'}
        transparent
        opacity={modeIndex >= 2 ? 0.85 : 0.3}
        lineWidth={1.6}
      />

      {/* Travelling glowing encrypted QR packet */}
      <mesh ref={packetRef}>
        <boxGeometry args={[0.16, 0.16, 0.16]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive={mode.color}
          emissiveIntensity={1.5}
        />
      </mesh>

      <Sparkles count={24} scale={4.2} size={2.2} speed={0.45} opacity={0.55} color={mode.color} />
    </group>
  );
}

function StaticHeroVisual({ mode, onCycle }) {
  return (
    <div
      onClick={onCycle}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onCycle();
        }
      }}
      aria-label={`Interactive SignalBridge preview: ${mode.shortTitle}. Click to switch mode.`}
      className="flex h-full w-full cursor-pointer items-center justify-center p-4"
    >
      <svg viewBox="0 0 360 220" className="h-full w-full max-w-[340px]" aria-hidden="true">
        <defs>
          <radialGradient id="sbHeroGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={mode.color} stopOpacity="0.45" />
            <stop offset="100%" stopColor="#081229" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="180" cy="112" r="88" fill="url(#sbHeroGlow)" />
        <ellipse
          cx="180"
          cy="112"
          rx="116"
          ry="44"
          fill="none"
          stroke="#38bdf8"
          strokeOpacity="0.35"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <line x1="68" y1="86" x2="180" y2="112" stroke={mode.color} strokeOpacity="0.55" strokeWidth="1.6" />
        <line x1="120" y1="168" x2="180" y2="112" stroke={mode.color} strokeOpacity="0.55" strokeWidth="1.6" />
        <line x1="252" y1="158" x2="180" y2="112" stroke={mode.color} strokeOpacity="0.55" strokeWidth="1.6" />
        <line x1="286" y1="74" x2="180" y2="112" stroke="#22d3ee" strokeOpacity="0.65" strokeWidth="1.6" />
        <line x1="180" y1="36" x2="286" y2="74" stroke="#22d3ee" strokeOpacity="0.65" strokeWidth="1.6" />

        {/* Central core */}
        <polygon
          points="180,82 206,97 206,127 180,142 154,127 154,97"
          fill={mode.color}
          fillOpacity="0.25"
          stroke={mode.color}
          strokeWidth="2"
        />
        <circle cx="180" cy="112" r="10" fill={mode.color} />

        {/* Cloud node */}
        <rect x="150" y="20" width="60" height="22" rx="11" fill="#0f2942" stroke="#22d3ee" strokeWidth="1.5" />
        <text x="180" y="34" textAnchor="middle" fill="#bae6fd" fontSize="9" fontWeight="700">
          GATEWAY
        </text>

        {/* 4 Phone nodes */}
        {[
          { x: 56, y: 70, label: 'A' },
          { x: 108, y: 152, label: 'B' },
          { x: 240, y: 142, label: 'C' },
          { x: 274, y: 58, label: 'D' },
        ].map((n) => (
          <g key={n.label}>
            <rect
              x={n.x}
              y={n.y}
              width="24"
              height="34"
              rx="4"
              fill="#0f172a"
              stroke={mode.color}
              strokeWidth="1.6"
            />
            <text x={n.x + 12} y={n.y + 21} textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">
              {n.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function HeroFloating3D({ onJumpToStory }) {
  const prefersReducedMotion = useReducedMotion();
  const [webglReady, setWebglReady] = useState(() => detectWebGLSupport());
  const [modeIndex, setModeIndex] = useState(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const pulseRef = useRef(0);

  const activeMode = SIGNAL_MODES[modeIndex];
  const ActiveIcon = activeMode.Icon;

  const handleCycleMode = () => {
    pulseRef.current = 1;
    setModeIndex((prev) => (prev + 1) % SIGNAL_MODES.length);
  };

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerRef.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  };

  const handlePointerLeave = () => {
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative overflow-hidden rounded-2xl border border-cyan-400/25 bg-[#07132c]/85 shadow-[0_0_48px_rgba(34,211,238,0.16)] backdrop-blur-md"
    >
      {/* Top interactive status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${activeMode.dotClass}`} />
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
            Interactive 3D Mesh
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${activeMode.badgeClass}`}
          >
            <ActiveIcon className="h-3 w-3" />
            {activeMode.shortTitle}
          </span>
          {onJumpToStory && (
            <button
              type="button"
              onClick={onJumpToStory}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/15"
            >
              Story
              <ArrowDown className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* 3D Floating Stage */}
      <div
        onClick={handleCycleMode}
        title="Click to pulse and cycle rescue signal stages"
        className="relative h-[220px] w-full cursor-pointer sm:h-[250px]"
      >
        {webglReady && !prefersReducedMotion ? (
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0.2, 5.1], fov: 42 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (ev) => {
                ev.preventDefault();
                setWebglReady(false);
              });
            }}
          >
            <FloatingRelayScene
              modeIndex={modeIndex}
              pointerRef={pointerRef}
              pulseRef={pulseRef}
            />
          </Canvas>
        ) : (
          <StaticHeroVisual mode={activeMode} onCycle={handleCycleMode} />
        )}

        <div className="pointer-events-none absolute bottom-2 right-3 rounded-md bg-slate-950/70 px-2 py-0.5 text-[10px] font-medium text-slate-300">
          Move cursor to tilt • Click core to cycle
        </div>
      </div>

      {/* Bottom caption + stage selector pills */}
      <div className="border-t border-white/10 bg-slate-950/60 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-slate-200">{activeMode.caption}</p>
            <p className="text-[11px] font-medium text-cyan-300">{activeMode.tamil}</p>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-4 gap-1.5" role="group" aria-label="Signal stages">
          {SIGNAL_MODES.map((m, idx) => {
            const selected = idx === modeIndex;
            const PillIcon = m.Icon;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={selected}
                onClick={(e) => {
                  e.stopPropagation();
                  pulseRef.current = 1;
                  setModeIndex(idx);
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                  selected
                    ? 'border-cyan-300/60 bg-cyan-500/20 text-white shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <PillIcon className="h-3 w-3 shrink-0" />
                <span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
