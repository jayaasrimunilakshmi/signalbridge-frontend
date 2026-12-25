import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { ArrowRight, CloudUpload, Cpu, Radio, Smartphone } from 'lucide-react';

const WORKFLOW_STEPS = [
  {
    id: 0,
    code: '01',
    title: 'Zero-Network SOS Capture',
    subtitle: 'Offline PWA + IndexedDB',
    description:
      'Affected citizens submit multilingual requests with zero connectivity. Payloads save locally inside encrypted-ready IndexedDB storage.',
    icon: Smartphone,
    to: '/citizen/create',
    cta: 'Create Offline SOS',
  },
  {
    id: 1,
    code: '02',
    title: 'Store-and-Forward D2D Relay',
    subtitle: 'BLE GATT, Local Mesh & Shelter Gateways',
    description:
      'Each request encodes a SHA-256 verified v2 packet with 48h expiry and zero PII so nearby phones, shelters, and native Android carriers relay signals out of dead zones.',
    icon: Radio,
    to: '/citizen/relay-network',
    cta: 'Open D2D Relay Hub',
  },
  {
    id: 2,
    code: '03',
    title: 'Automated Edge Synchronization',
    subtitle: 'Gateway Uplink + UUID Deduplication',
    description:
      'As soon as any relay carrier regains cellular signal, queued batches transmit to the cloud backend with automatic duplicate & conflict detection.',
    icon: CloudUpload,
    to: '/citizen/relay-network',
    cta: 'Inspect Relay Engine',
  },
  {
    id: 3,
    code: '04',
    title: 'AI Triage & Verified Dispatch',
    subtitle: 'Human-in-the-Loop Command Center',
    description:
      'Explainable urgency scoring ranks critical incidents for coordinators to verify, match verified resources, and dispatch response teams.',
    icon: Cpu,
    to: '/admin/smart-dispatch',
    cta: 'View Dispatch Flow',
  },
];

const PIPELINE_NODES = [
  [-2.7, -0.35, 0.2],
  [-0.9, -0.1, 0.45],
  [0.95, 0.45, -0.15],
  [2.7, 0.9, -0.3],
];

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

function WorkflowHardwareScene({ activeStep }) {
  const stageRef = useRef();
  const pulseRef = useRef();
  const packetRef = useRef();
  const nodeMatRefs = [useRef(), useRef(), useRef(), useRef()];

  const curves = useMemo(() => {
    const segs = [];
    for (let i = 0; i < PIPELINE_NODES.length - 1; i += 1) {
      const a = new THREE.Vector3(...PIPELINE_NODES[i]);
      const b = new THREE.Vector3(...PIPELINE_NODES[i + 1]);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.y += 0.52;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      segs.push({
        curve,
        points: curve.getPoints(20).map((v) => [v.x, v.y, v.z]),
      });
    }
    return segs;
  }, []);

  const scratch = useMemo(
    () => ({
      activeColor: new THREE.Color('#38BDF8'),
      dimColor: new THREE.Color('#1E293B'),
      greenColor: new THREE.Color('#22C55E'),
      amberColor: new THREE.Color('#F59E0B'),
      packetVec: new THREE.Vector3(),
      camPos: new THREE.Vector3(0, 1.8, 5.8),
      camLook: new THREE.Vector3(0, 0.25, 0),
    }),
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (stageRef.current) {
      stageRef.current.rotation.y = THREE.MathUtils.damp(
        stageRef.current.rotation.y,
        (activeStep - 1.5) * -0.14 + state.pointer.x * 0.16,
        3.5,
        dt
      );
      stageRef.current.rotation.x = THREE.MathUtils.damp(
        stageRef.current.rotation.x,
        state.pointer.y * 0.08,
        3.5,
        dt
      );
    }

    nodeMatRefs.forEach((mRef, idx) => {
      const mat = mRef.current;
      if (!mat) return;
      const isCurrent = idx === activeStep;
      const isPassed = idx < activeStep;
      const targetColor =
        isCurrent && idx === 1
          ? scratch.amberColor
          : isCurrent && idx === 3
          ? scratch.greenColor
          : isCurrent || isPassed
          ? scratch.activeColor
          : scratch.dimColor;
      mat.color.lerp(targetColor, 0.12);
      mat.emissive.lerp(targetColor, 0.12);
      mat.emissiveIntensity = isCurrent ? 1.45 : isPassed ? 0.65 : 0.15;
    });

    if (pulseRef.current) {
      const anchor = PIPELINE_NODES[activeStep] || PIPELINE_NODES[0];
      pulseRef.current.position.set(anchor[0], anchor[1] - 0.15, anchor[2]);
      const ringCycle = (t * 0.65) % 1;
      pulseRef.current.scale.setScalar(0.8 + ringCycle * 1.4);
    }

    if (packetRef.current) {
      const segIdx = Math.min(2, Math.max(0, activeStep === 0 ? 0 : activeStep - 1));
      const frac = activeStep === 0 ? 0.04 : ((t * 0.55) % 1);
      curves[segIdx].curve.getPoint(frac, scratch.packetVec);
      packetRef.current.position.copy(scratch.packetVec);
      packetRef.current.rotation.y += dt * 2.2;
    }

    state.camera.position.x = THREE.MathUtils.damp(
      state.camera.position.x,
      PIPELINE_NODES[activeStep][0] * 0.28,
      3.5,
      dt
    );
    state.camera.lookAt(PIPELINE_NODES[activeStep][0] * 0.25, 0.25, 0);
  });

  return (
    <group ref={stageRef}>
      <ambientLight intensity={0.95} color="#cbd5e1" />
      <directionalLight position={[4, 6, 4]} intensity={1.75} color="#e0f2fe" />
      <directionalLight position={[-4, 3, -2]} intensity={0.75} color="#38bdf8" />
      <pointLight position={[0, 2.2, 2.2]} intensity={1.45} color="#38bdf8" />

      {/* Architectural Grid Floor Plane */}
      <mesh position={[0, -0.95, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 6]} />
        <meshStandardMaterial color="#061022" roughness={0.85} metalness={0.25} />
      </mesh>
      <gridHelper args={[10, 16, '#1e3a5f', '#0f2038']} position={[0, -0.94, 0]} />

      {/* 01 Smartphone Node */}
      <group position={PIPELINE_NODES[0]}>
        <mesh>
          <boxGeometry args={[0.38, 0.72, 0.07]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <boxGeometry args={[0.31, 0.58, 0.01]} />
          <meshStandardMaterial ref={nodeMatRefs[0]} color="#38BDF8" emissive="#38BDF8" />
        </mesh>
      </group>

      {/* 02 Peer Relay Handset & Matrix Pattern */}
      <group position={PIPELINE_NODES[1]} rotation={[0, 0.15, 0]}>
        <mesh>
          <boxGeometry args={[0.42, 0.72, 0.08]} />
          <meshStandardMaterial color="#27364f" metalness={0.55} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0, 0.045]}>
          <boxGeometry args={[0.34, 0.56, 0.01]} />
          <meshStandardMaterial ref={nodeMatRefs[1]} color="#1E293B" emissive="#1E293B" />
        </mesh>
      </group>

      {/* 03 Gateway Lattice Mast */}
      <group position={PIPELINE_NODES[2]}>
        <mesh position={[0, -0.25, 0]}>
          <cylinderGeometry args={[0.045, 0.24, 1.35, 6]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.72} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.48, 0]}>
          <sphereGeometry args={[0.14, 14, 14]} />
          <meshStandardMaterial ref={nodeMatRefs[2]} color="#1E293B" emissive="#1E293B" />
        </mesh>
      </group>

      {/* 04 Control Center Display Terminal */}
      <group position={PIPELINE_NODES[3]} rotation={[0, -0.25, 0]}>
        <mesh>
          <boxGeometry args={[1.05, 0.68, 0.08]} />
          <meshStandardMaterial color="#27364f" metalness={0.55} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0, 0.045]}>
          <boxGeometry args={[0.92, 0.54, 0.01]} />
          <meshStandardMaterial ref={nodeMatRefs[3]} color="#1E293B" emissive="#1E293B" />
        </mesh>
      </group>

      {/* Geodesic Data Flow Trails */}
      {curves.map((c, idx) => (
        <Line
          key={`wf-${idx}`}
          points={c.points}
          color={idx < activeStep ? '#38BDF8' : '#334155'}
          lineWidth={idx < activeStep ? 2.2 : 1.2}
          transparent
          opacity={idx < activeStep ? 0.85 : 0.35}
        />
      ))}

      {/* Active Node Selection Ring */}
      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.38, 0.43, 32]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>

      {/* Travelling Packet */}
      <mesh ref={packetRef}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

export default function Workflow3DStage() {
  const prefersReducedMotion = useReducedMotion();
  const [webglReady, setWebglReady] = useState(() => detectWebGLSupport());
  const [activeStep, setActiveStep] = useState(0);
  const [nearViewport, setNearViewport] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNearViewport(true);
          obs.disconnect();
        }
      },
      { rootMargin: '420px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const current = WORKFLOW_STEPS[activeStep] || WORKFLOW_STEPS[0];

  return (
    <div
      ref={containerRef}
      className="grid items-center gap-8 rounded-3xl border border-white/10 bg-[#060F20]/90 p-5 text-white shadow-glass lg:grid-cols-12 lg:p-8"
    >
      {/* Left Interactive Step List */}
      <div className="space-y-3 lg:col-span-5" role="tablist" aria-label="Communication workflow stages">
        {WORKFLOW_STEPS.map((step, idx) => {
          const selected = idx === activeStep;
          const Icon = step.icon;
          return (
            <button
              key={step.code}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveStep(idx)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                selected
                  ? 'border-sky-400/50 bg-[#0D1F3F] shadow-[0_8px_30px_rgba(56,189,248,0.14)]'
                  : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    selected ? 'bg-sb-blue text-white' : 'bg-white/10 text-sky-300'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                      Stage {step.code}
                    </span>
                    <span className="text-[11px] text-slate-400">{step.subtitle}</span>
                  </div>
                  <h3 className="mt-0.5 text-sm font-bold text-white sm:text-base">{step.title}</h3>
                  {selected && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                      {step.description}
                    </p>
                  )}
                </div>
              </div>
            </button>
          );
        })}

        <div className="pt-2">
          <Link
            to={current.to}
            className="inline-flex items-center gap-2 rounded-xl bg-sb-blue px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-500"
          >
            <span>{current.cta}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Right Interactive 3D Hardware Pipeline Canvas */}
      <div className="relative h-[340px] overflow-hidden rounded-2xl border border-white/10 bg-[#030712] lg:col-span-7 lg:h-[420px]">
        {webglReady && !prefersReducedMotion && nearViewport ? (
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 1.8, 5.8], fov: 40 }}
            gl={{ antialias: true, alpha: false, powerPreference: 'default' }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setWebglReady(false);
              });
            }}
          >
            <WorkflowHardwareScene activeStep={activeStep} />
          </Canvas>
        ) : (
          <div className="flex h-full w-full items-center justify-center p-6">
            <svg viewBox="0 0 480 180" className="h-full w-full" aria-hidden="true">
              <path
                d="M70 110 Q150 40 205 100 Q270 30 335 75 Q385 50 420 75"
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.45"
                strokeWidth="2"
              />
              {PIPELINE_NODES.map((_, i) => {
                const cx = 70 + i * 115;
                const cy = i === 0 ? 110 : i === 1 ? 100 : 75;
                const active = i === activeStep;
                return (
                  <g key={i}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={active ? 14 : 9}
                      fill={active ? '#38BDF8' : '#1E293B'}
                      stroke="#7DD3FC"
                      strokeWidth="2"
                    />
                    <text x={cx} y={cy + 30} textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
                      0{i + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-xl border border-white/10 bg-[#040A17]/80 px-3.5 py-2 text-xs backdrop-blur-md">
          <span className="font-semibold text-white">
            Active Stage: <span className="text-sky-300">{current.title}</span>
          </span>
          <span className="hidden text-[11px] text-slate-400 sm:inline">Interactive 3D Hardware Model</span>
        </div>
      </div>
    </div>
  );
}
