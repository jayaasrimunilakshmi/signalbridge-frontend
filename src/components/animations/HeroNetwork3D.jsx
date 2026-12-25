import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, Sparkles } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';

export const STORY_SCENES = [
  {
    id: 1,
    tag: 'Scene 01 • Network Blackout',
    enTitle: 'Flooded City & Tower Blackout',
    enCaption: 'Floodwaters rise across the city at night as the cell tower flickers and goes dark.',
    taTitle: 'வெள்ள நகரமும் கோபுர மின்தடையும்',
    taCaption: 'இரவில் வெள்ள நீர் உயர, செல் கோபுரம் மினுங்கி இணைப்பை இழக்கிறது.',
    accent: '#38BDF8',
  },
  {
    id: 2,
    tag: 'Scene 02 • Offline SOS',
    enTitle: 'Phone Creates Offline SOS',
    enCaption: 'With zero mobile signal, Phone A saves an SOS in IndexedDB and radiates a red pulse.',
    taTitle: 'ஆஃப்லைன் SOS எச்சரிக்கை',
    taCaption: 'சிக்னல் இல்லாதபோதும் தொலைபேசி A SOS பதிவு செய்து சிவப்பு அலை வெளியிடுகிறது.',
    accent: '#EF4444',
  },
  {
    id: 3,
    tag: 'Scene 03 • Multi-Hop QR',
    enTitle: 'QR Packet Hops A → B → C → D',
    enCaption: 'A glowing checksummed QR packet relays across phones A, B, C, and D along light trails.',
    taTitle: 'பல-தாவு QR கைமாற்றம்',
    taCaption: 'பாதுகாப்பான QR தகவல் A → B → C → D வழியாக ஒளிப்பாதையில் நகர்கிறது.',
    accent: '#F59E0B',
  },
  {
    id: 4,
    tag: 'Scene 04 • Cloud Uplink',
    enTitle: 'Signal Restored & Cloud Sync',
    enCaption: 'Phone D regains cyan cellular bars and launches the SOS packet up into the cloud.',
    taTitle: 'சிக்னல் மீட்பும் மேக ஒத்திசைவும்',
    taCaption: 'தொலைபேசி D சிக்னல் பெற்றதும் அவசரத் தகவல் மேகக் கணினிக்குப் பறக்கிறது.',
    accent: '#06B6D4',
  },
  {
    id: 5,
    tag: 'Scene 05 • Rescue Dispatch',
    enTitle: 'Dashboard Alert & Boat Rescue',
    enCaption: 'The coordinator dashboard lights up and guides a rescue boat to the green-lit SOS point.',
    taTitle: 'ஒருங்கிணைப்பு & படகு மீட்பு',
    taCaption: 'கட்டுப்பாட்டு மையம் ஒளிர்ந்து, மீட்புப் படகு பச்சை SOS இடத்தை அடைகிறது.',
    accent: '#16A34A',
  },
];

function detectWebGLSupport() {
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

const BUILDINGS = [
  { pos: [-4.0, 0.55, -1.6], size: [0.9, 1.3, 0.9], win: true },
  { pos: [-2.8, 0.2, 1.0], size: [1.05, 1.0, 1.05], win: true }, // Phone A building
  { pos: [-2.9, 0.7, -0.8], size: [0.85, 1.8, 0.85], win: true },
  { pos: [-1.8, 0.45, -2.3], size: [1.0, 1.5, 0.9], win: false },
  { pos: [-1.0, 0.25, 1.5], size: [0.95, 1.15, 0.95], win: true }, // Phone B building
  { pos: [-0.2, 0.65, -0.6], size: [0.9, 1.9, 0.9], win: true },
  { pos: [0.8, 0.35, 0.2], size: [0.95, 1.45, 0.95], win: true }, // Phone C building
  { pos: [1.3, 0.7, -2.1], size: [1.05, 2.0, 0.95], win: false },
  { pos: [2.6, 0.5, 0.8], size: [1.05, 1.75, 1.05], win: true }, // Phone D building
  { pos: [3.6, 0.85, -1.1], size: [0.95, 2.3, 0.95], win: true },
  { pos: [3.9, 0.45, 1.5], size: [0.9, 1.5, 0.85], win: false },
  { pos: [-4.1, 0.3, 1.7], size: [0.85, 1.2, 0.85], win: false },
];

const PHONES = [
  { id: 'A', pos: [-2.8, 0.95, 1.0] },
  { id: 'B', pos: [-1.0, 1.08, 1.5] },
  { id: 'C', pos: [0.8, 1.32, 0.2] },
  { id: 'D', pos: [2.6, 1.62, 0.8] },
];

const CLOUD_PUFFS = [
  [0, 0, 0, 0.42],
  [-0.38, -0.06, 0.08, 0.3],
  [0.4, -0.05, 0.06, 0.32],
  [-0.18, 0.16, -0.05, 0.28],
  [0.2, 0.14, -0.04, 0.26],
];

const CAMERA_KEYFRAMES = [
  { pos: [4.6, 3.2, 6.9], look: [-0.3, 0.5, 0.0] }, // Scene 1: City & Cell Tower
  { pos: [-3.4, 2.1, 4.3], look: [-2.6, 0.85, 0.9] }, // Scene 2: Phone A SOS
  { pos: [0.0, 2.55, 6.4], look: [-0.1, 1.05, 0.7] }, // Scene 3: QR Hop A->B->C->D
  { pos: [3.2, 3.2, 5.4], look: [2.4, 2.25, 0.1] }, // Scene 4: Phone D -> Cloud
  { pos: [-0.3, 3.15, 6.7], look: [-0.6, 0.9, 0.2] }, // Scene 5: Dashboard & Rescue Boat
];

function sampleCurve(start, end, arcHeight, segments = 18) {
  const mid = [
    (start[0] + end[0]) / 2,
    Math.max(start[1], end[1]) + arcHeight,
    (start[2] + end[2]) / 2,
  ];
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(...start),
    new THREE.Vector3(...mid),
    new THREE.Vector3(...end)
  );
  return {
    curve,
    points: curve.getPoints(segments).map((v) => [v.x, v.y, v.z]),
  };
}

function clamp01(val) {
  return Math.max(0, Math.min(1, val));
}

function PhoneModel({ position, screenMatRef }) {
  return (
    <group position={position} rotation={[-0.28, 0.18, 0]}>
      {/* Phone Body */}
      <mesh>
        <boxGeometry args={[0.28, 0.48, 0.045]} />
        <meshStandardMaterial color="#0F172A" metalness={0.5} roughness={0.35} />
      </mesh>
      {/* Glowing Screen */}
      <mesh position={[0, 0, 0.025]}>
        <planeGeometry args={[0.22, 0.39]} />
        <meshStandardMaterial
          ref={screenMatRef}
          color="#1E293B"
          emissive="#1E293B"
          emissiveIntensity={0.4}
          roughness={0.25}
        />
      </mesh>
      {/* Mini QR 2x2 grid marker */}
      {[
        [-0.04, 0.04],
        [0.04, 0.04],
        [-0.04, -0.04],
        [0.04, -0.04],
      ].map(([x, y], idx) => (
        <mesh key={idx} position={[x, y, 0.028]}>
          <boxGeometry args={[0.045, 0.045, 0.008]} />
          <meshBasicMaterial color="#060D1A" />
        </mesh>
      ))}
    </group>
  );
}

function StoryScene({ progressRef, onSceneChange }) {
  const lastSceneRef = useRef(0);

  // Refs updated directly inside useFrame to keep 60fps without React re-renders
  const waterRef = useRef();
  const towerBeaconMatRef = useRef();
  const towerRingMatRef = useRef();
  const phoneScreenRefs = [useRef(), useRef(), useRef(), useRef()];
  const pulseRing1Ref = useRef();
  const pulseRing1MatRef = useRef();
  const pulseRing2Ref = useRef();
  const pulseRing2MatRef = useRef();
  const lineABRef = useRef();
  const lineBCRef = useRef();
  const lineCDRef = useRef();
  const lineCloudRef = useRef();
  const lineDispatchRef = useRef();
  const packetGroupRef = useRef();
  const packetMatRef = useRef();
  const signalBarRefs = [useRef(), useRef(), useRef()];
  const cloudGroupRef = useRef();
  const cloudMatRef = useRef();
  const dashGroupRef = useRef();
  const dashScreenMatRef = useRef();
  const dashStatusMatRef = useRef();
  const boatGroupRef = useRef();
  const boatBeaconMatRef = useRef();
  const boatWakeMatRef = useRef();
  const sosPointMatRef = useRef();

  // Precomputed curves & reusable vectors (zero per-frame allocations)
  const paths = useMemo(() => {
    const ab = sampleCurve(PHONES[0].pos, PHONES[1].pos, 0.75);
    const bc = sampleCurve(PHONES[1].pos, PHONES[2].pos, 0.85);
    const cd = sampleCurve(PHONES[2].pos, PHONES[3].pos, 0.9);
    const dCloud = sampleCurve(PHONES[3].pos, [2.6, 3.1, -0.4], 0.35);
    const boatRoute = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(1.5, 0.25, -1.7),
      new THREE.Vector3(-0.3, 0.25, 2.35),
      new THREE.Vector3(-2.15, 0.25, 1.35)
    );
    const dispatchPoints = [
      [0.8, 2.2, -1.5],
      [-2.15, 0.45, 1.35],
    ];
    return { ab, bc, cd, dCloud, boatRoute, dispatchPoints };
  }, []);

  const scratch = useMemo(
    () => ({
      camPos: new THREE.Vector3(...CAMERA_KEYFRAMES[0].pos),
      camLook: new THREE.Vector3(...CAMERA_KEYFRAMES[0].look),
      targetPos: new THREE.Vector3(),
      targetLook: new THREE.Vector3(),
      boatPos: new THREE.Vector3(),
      boatAhead: new THREE.Vector3(),
      red: new THREE.Color('#EF4444'),
      amber: new THREE.Color('#F59E0B'),
      cyan: new THREE.Color('#38BDF8'),
      teal: new THREE.Color('#06B6D4'),
      green: new THREE.Color('#22C55E'),
      slate: new THREE.Color('#1E293B'),
    }),
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.getElapsedTime();
    const p = clamp01(progressRef.current);

    // Notify React caption HUD only when discrete scene index changes
    const sceneIdx = Math.min(4, Math.floor(p * 5));
    if (sceneIdx !== lastSceneRef.current) {
      lastSceneRef.current = sceneIdx;
      onSceneChange?.(sceneIdx);
    }

    // 1. Smooth scroll-linked camera interpolation across 5 keyframes
    const segFloat = p * 4;
    const k0 = Math.min(3, Math.floor(segFloat));
    const k1 = Math.min(4, k0 + 1);
    const alpha = segFloat - k0;

    scratch.targetPos.set(
      THREE.MathUtils.lerp(CAMERA_KEYFRAMES[k0].pos[0], CAMERA_KEYFRAMES[k1].pos[0], alpha),
      THREE.MathUtils.lerp(CAMERA_KEYFRAMES[k0].pos[1], CAMERA_KEYFRAMES[k1].pos[1], alpha),
      THREE.MathUtils.lerp(CAMERA_KEYFRAMES[k0].pos[2], CAMERA_KEYFRAMES[k1].pos[2], alpha)
    );
    scratch.targetLook.set(
      THREE.MathUtils.lerp(CAMERA_KEYFRAMES[k0].look[0], CAMERA_KEYFRAMES[k1].look[0], alpha),
      THREE.MathUtils.lerp(CAMERA_KEYFRAMES[k0].look[1], CAMERA_KEYFRAMES[k1].look[1], alpha),
      THREE.MathUtils.lerp(CAMERA_KEYFRAMES[k0].look[2], CAMERA_KEYFRAMES[k1].look[2], alpha)
    );

    // Subtle pointer parallax
    scratch.targetPos.x += state.pointer.x * 0.25;
    scratch.targetPos.y += state.pointer.y * 0.14;

    scratch.camPos.x = THREE.MathUtils.damp(scratch.camPos.x, scratch.targetPos.x, 4.5, dt);
    scratch.camPos.y = THREE.MathUtils.damp(scratch.camPos.y, scratch.targetPos.y, 4.5, dt);
    scratch.camPos.z = THREE.MathUtils.damp(scratch.camPos.z, scratch.targetPos.z, 4.5, dt);

    scratch.camLook.x = THREE.MathUtils.damp(scratch.camLook.x, scratch.targetLook.x, 5, dt);
    scratch.camLook.y = THREE.MathUtils.damp(scratch.camLook.y, scratch.targetLook.y, 5, dt);
    scratch.camLook.z = THREE.MathUtils.damp(scratch.camLook.z, scratch.targetLook.z, 5, dt);

    state.camera.position.copy(scratch.camPos);
    state.camera.lookAt(scratch.camLook);

    // 2. Scene 1: Floodwater rises & cell tower flickers then dies
    if (waterRef.current) {
      const riseT = clamp01(p / 0.18);
      const baseWaterY = THREE.MathUtils.lerp(-0.42, 0.22, riseT);
      waterRef.current.position.y = baseWaterY + Math.sin(elapsed * 1.4) * 0.015;
    }

    if (towerBeaconMatRef.current && towerRingMatRef.current) {
      if (p < 0.07) {
        towerBeaconMatRef.current.emissive.copy(scratch.cyan);
        towerBeaconMatRef.current.emissiveIntensity = 1.5;
        towerRingMatRef.current.opacity = 0.45;
      } else if (p < 0.16) {
        const flicker = Math.sin(elapsed * 32) * Math.cos(elapsed * 19) > 0 ? 1 : 0.05;
        towerBeaconMatRef.current.emissive.copy(scratch.amber);
        towerBeaconMatRef.current.emissiveIntensity = flicker * 2.2;
        towerRingMatRef.current.opacity = flicker * 0.35;
      } else {
        towerBeaconMatRef.current.emissive.copy(scratch.slate);
        towerBeaconMatRef.current.emissiveIntensity = 0;
        towerRingMatRef.current.opacity = 0;
      }
    }

    // 3. Scene 2 & 5: Phone A SOS & Expanding Red Pulse Rings -> Green on Rescue
    const sosActive = clamp01((p - 0.16) / 0.08);
    const rescued = clamp01((p - 0.9) / 0.06);

    if (phoneScreenRefs[0].current) {
      phoneScreenRefs[0].current.emissive.copy(rescued > 0.5 ? scratch.green : scratch.red);
      phoneScreenRefs[0].current.emissiveIntensity = sosActive > 0 ? 1.45 : 0.25;
    }

    const animatePulse = (meshRef, matRef, offset) => {
      if (!meshRef.current || !matRef.current) return;
      if (sosActive <= 0.05) {
        meshRef.current.visible = false;
        return;
      }
      meshRef.current.visible = true;
      const cycle = (elapsed * 0.7 + offset) % 1;
      const scale = 1 + cycle * 4.2;
      meshRef.current.scale.set(scale, scale, 1);
      matRef.current.color.copy(rescued > 0.5 ? scratch.green : scratch.red);
      matRef.current.opacity = (1 - cycle) * 0.75 * sosActive;
    };
    animatePulse(pulseRing1Ref, pulseRing1MatRef, 0);
    animatePulse(pulseRing2Ref, pulseRing2MatRef, 0.5);

    if (sosPointMatRef.current) {
      sosPointMatRef.current.color.copy(rescued > 0.5 ? scratch.green : scratch.red);
      sosPointMatRef.current.emissive.copy(rescued > 0.5 ? scratch.green : scratch.red);
      sosPointMatRef.current.emissiveIntensity = sosActive > 0 ? 1.5 : 0.2;
    }

    // 4. Scene 3 & 4: QR Packet Hops A -> B -> C -> D -> Cloud
    const hop1 = clamp01((p - 0.36) / 0.08);
    const hop2 = clamp01((p - 0.44) / 0.08);
    const hop3 = clamp01((p - 0.52) / 0.08);
    const uplink = clamp01((p - 0.62) / 0.16);

    if (lineABRef.current?.material) {
      lineABRef.current.material.opacity = 0.12 + hop1 * 0.8;
    }
    if (lineBCRef.current?.material) {
      lineBCRef.current.material.opacity = 0.12 + hop2 * 0.8;
    }
    if (lineCDRef.current?.material) {
      lineCDRef.current.material.opacity = 0.12 + hop3 * 0.8;
    }
    if (lineCloudRef.current?.material) {
      lineCloudRef.current.material.opacity = p >= 0.6 ? 0.2 + uplink * 0.75 : 0.05;
    }

    // Light up relay phones as packet reaches them
    if (phoneScreenRefs[1].current) {
      phoneScreenRefs[1].current.emissive.copy(hop1 > 0.7 ? scratch.cyan : scratch.slate);
      phoneScreenRefs[1].current.emissiveIntensity = hop1 > 0.7 ? 1.3 : 0.25;
    }
    if (phoneScreenRefs[2].current) {
      phoneScreenRefs[2].current.emissive.copy(hop2 > 0.7 ? scratch.cyan : scratch.slate);
      phoneScreenRefs[2].current.emissiveIntensity = hop2 > 0.7 ? 1.3 : 0.25;
    }
    if (phoneScreenRefs[3].current) {
      phoneScreenRefs[3].current.emissive.copy(hop3 > 0.7 ? scratch.teal : scratch.slate);
      phoneScreenRefs[3].current.emissiveIntensity = hop3 > 0.7 ? 1.5 : 0.25;
    }

    // Move QR packet along active curve
    if (packetGroupRef.current && packetMatRef.current) {
      const visiblePacket = p >= 0.35 && p <= 0.8;
      packetGroupRef.current.visible = visiblePacket;
      if (visiblePacket) {
        packetGroupRef.current.rotation.y = elapsed * 2.4;
        packetGroupRef.current.rotation.x = elapsed * 1.1;
        if (p < 0.44) {
          paths.ab.curve.getPoint(hop1, packetGroupRef.current.position);
          packetMatRef.current.emissive.copy(scratch.amber);
        } else if (p < 0.52) {
          paths.bc.curve.getPoint(hop2, packetGroupRef.current.position);
          packetMatRef.current.emissive.copy(scratch.amber);
        } else if (p < 0.62) {
          paths.cd.curve.getPoint(hop3, packetGroupRef.current.position);
          packetMatRef.current.emissive.copy(scratch.cyan);
        } else {
          paths.dCloud.curve.getPoint(uplink, packetGroupRef.current.position);
          packetMatRef.current.emissive.copy(scratch.cyan);
        }
      }
    }

    // Phone D signal bars appear in Scene 4
    const signalReady = clamp01((p - 0.59) / 0.06);
    signalBarRefs.forEach((barRef, idx) => {
      if (!barRef.current) return;
      const barOn = signalReady > idx * 0.28;
      barRef.current.visible = barOn;
      if (barOn) {
        barRef.current.scale.y = 0.85 + Math.sin(elapsed * 4 + idx) * 0.15;
      }
    });

    // Cloud pulse in Scene 4 & 5
    if (cloudGroupRef.current && cloudMatRef.current) {
      cloudGroupRef.current.position.y = 3.1 + Math.sin(elapsed * 1.2) * 0.06;
      const cloudHot = p >= 0.72 ? 1.35 : 0.35;
      cloudMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
        cloudMatRef.current.emissiveIntensity,
        cloudHot,
        4,
        dt
      );
    }

    // 5. Scene 5: Coordinator Dashboard lights up & Rescue Boat navigates to SOS
    const dashActive = clamp01((p - 0.76) / 0.08);
    if (dashGroupRef.current && dashScreenMatRef.current && dashStatusMatRef.current) {
      dashGroupRef.current.position.y = 2.35 + Math.sin(elapsed * 1.5) * 0.04;
      dashScreenMatRef.current.emissiveIntensity = 0.15 + dashActive * 0.9;
      dashStatusMatRef.current.color.copy(rescued > 0.5 ? scratch.green : dashActive > 0.3 ? scratch.cyan : scratch.slate);
      dashStatusMatRef.current.emissive.copy(
        rescued > 0.5 ? scratch.green : dashActive > 0.3 ? scratch.cyan : scratch.slate
      );
      dashStatusMatRef.current.emissiveIntensity = dashActive > 0.1 ? 1.6 : 0.1;
    }

    if (lineDispatchRef.current?.material) {
      lineDispatchRef.current.material.opacity = dashActive * 0.75;
    }

    if (boatGroupRef.current && boatBeaconMatRef.current && boatWakeMatRef.current) {
      const boatT = clamp01((p - 0.8) / 0.16);
      paths.boatRoute.getPoint(boatT, scratch.boatPos);
      paths.boatRoute.getPoint(Math.min(1, boatT + 0.02), scratch.boatAhead);
      boatGroupRef.current.position.copy(scratch.boatPos);
      boatGroupRef.current.position.y += Math.sin(elapsed * 3) * 0.02;
      if (boatT < 0.98) {
        boatGroupRef.current.lookAt(scratch.boatAhead);
      }
      boatBeaconMatRef.current.color.copy(rescued > 0.5 ? scratch.green : scratch.cyan);
      boatBeaconMatRef.current.emissive.copy(rescued > 0.5 ? scratch.green : scratch.cyan);
      boatBeaconMatRef.current.emissiveIntensity = boatT > 0.02 ? 1.6 : 0.4;
      boatWakeMatRef.current.opacity = boatT > 0.02 && boatT < 0.97 ? 0.5 : 0.15;
    }
  });

  return (
    <>
      <color attach="background" args={['#060D1A']} />
      <fog attach="fog" args={['#060D1A', 7.5, 17]} />
      <ambientLight intensity={0.55} />
      <pointLight position={[3, 6, 4]} intensity={1.6} color="#38BDF8" />
      <pointLight position={[-4, 3, 2]} intensity={0.85} color="#1D4ED8" />

      <Sparkles count={28} scale={[10, 4.5, 8]} size={1.5} speed={0.25} color="#38BDF8" opacity={0.45} />

      {/* City Ground */}
      <mesh position={[0, -0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18, 14]} />
        <meshStandardMaterial color="#050B16" roughness={0.95} />
      </mesh>

      {/* City Buildings */}
      {BUILDINGS.map((b, i) => (
        <group key={i} position={b.pos}>
          <mesh>
            <boxGeometry args={b.size} />
            <meshStandardMaterial color="#0E203B" roughness={0.75} metalness={0.2} />
          </mesh>
          {b.win && (
            <mesh position={[0, b.size[1] * 0.25, b.size[2] / 2 + 0.01]}>
              <planeGeometry args={[b.size[0] * 0.6, 0.12]} />
              <meshBasicMaterial color="#1D4ED8" transparent opacity={0.45} />
            </mesh>
          )}
        </group>
      ))}

      {/* Rising Flood Water */}
      <mesh ref={waterRef} position={[0, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18, 14]} />
        <meshStandardMaterial
          color="#0B3B5B"
          emissive="#0284C7"
          emissiveIntensity={0.2}
          roughness={0.18}
          metalness={0.65}
          transparent
          opacity={0.72}
        />
      </mesh>

      {/* Flickering Cell Tower */}
      <group position={[-0.8, 0.65, -1.9]}>
        <mesh>
          <cylinderGeometry args={[0.07, 0.32, 2.2, 4]} />
          <meshStandardMaterial color="#1E293B" wireframe />
        </mesh>
        <mesh position={[0, 1.35, 0]}>
          <cylinderGeometry args={[0.025, 0.035, 0.6, 8]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        <mesh position={[0, 1.68, 0]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshStandardMaterial ref={towerBeaconMatRef} color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.5} />
        </mesh>
        <mesh position={[0, 1.68, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.2, 0.26, 20]} />
          <meshBasicMaterial ref={towerRingMatRef} color="#38BDF8" transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* 4 Relay Phones (A, B, C, D) */}
      {PHONES.map((phone, idx) => (
        <PhoneModel key={phone.id} position={phone.pos} screenMatRef={phoneScreenRefs[idx]} />
      ))}

      {/* Phone A SOS Beacon & Expanding Pulse Rings */}
      <mesh position={[-2.8, 0.72, 1.0]}>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshStandardMaterial ref={sosPointMatRef} color="#EF4444" emissive="#EF4444" emissiveIntensity={1.4} />
      </mesh>
      <mesh ref={pulseRing1Ref} position={[-2.8, 0.72, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.28, 24]} />
        <meshBasicMaterial ref={pulseRing1MatRef} color="#EF4444" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={pulseRing2Ref} position={[-2.8, 0.72, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.28, 24]} />
        <meshBasicMaterial ref={pulseRing2MatRef} color="#EF4444" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>

      {/* Multi-Hop QR Light Trails & Cloud Uplink */}
      <Line ref={lineABRef} points={paths.ab.points} color="#38BDF8" lineWidth={2.2} transparent opacity={0.15} />
      <Line ref={lineBCRef} points={paths.bc.points} color="#38BDF8" lineWidth={2.2} transparent opacity={0.15} />
      <Line ref={lineCDRef} points={paths.cd.points} color="#38BDF8" lineWidth={2.2} transparent opacity={0.15} />
      <Line ref={lineCloudRef} points={paths.dCloud.points} color="#06B6D4" lineWidth={2.4} transparent opacity={0.1} />
      <Line ref={lineDispatchRef} points={paths.dispatchPoints} color="#22C55E" lineWidth={1.8} transparent opacity={0} />

      {/* Glowing QR Packet */}
      <group ref={packetGroupRef} visible={false}>
        <mesh>
          <boxGeometry args={[0.16, 0.16, 0.16]} />
          <meshStandardMaterial ref={packetMatRef} color="#FFFFFF" emissive="#F59E0B" emissiveIntensity={1.6} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.18, 12, 12]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.28} />
        </mesh>
      </group>

      {/* Phone D Signal Bars */}
      <group position={[2.86, 1.72, 0.8]}>
        {[0, 1, 2].map((barIdx) => (
          <mesh
            key={barIdx}
            ref={signalBarRefs[barIdx]}
            position={[barIdx * 0.08, barIdx * 0.045, 0]}
            visible={false}
          >
            <boxGeometry args={[0.045, 0.1 + barIdx * 0.09, 0.03]} />
            <meshStandardMaterial color="#06B6D4" emissive="#38BDF8" emissiveIntensity={1.6} />
          </mesh>
        ))}
      </group>

      {/* Cloud Cluster */}
      <group ref={cloudGroupRef} position={[2.6, 3.1, -0.4]}>
        {CLOUD_PUFFS.map(([x, y, z, r], idx) => (
          <mesh key={idx} position={[x, y, z]}>
            <sphereGeometry args={[r, 14, 12]} />
            <meshStandardMaterial
              ref={idx === 0 ? cloudMatRef : undefined}
              color="#0EA5E9"
              emissive="#38BDF8"
              emissiveIntensity={0.45}
              roughness={0.35}
              transparent
              opacity={0.92}
            />
          </mesh>
        ))}
      </group>

      {/* Coordinator Dashboard */}
      <group ref={dashGroupRef} position={[0.8, 2.35, -1.6]} rotation={[0.1, -0.2, 0]}>
        <mesh>
          <boxGeometry args={[1.5, 0.9, 0.06]} />
          <meshStandardMaterial
            ref={dashScreenMatRef}
            color="#0B1930"
            emissive="#1E3A8A"
            emissiveIntensity={0.2}
          />
        </mesh>
        {/* Header bar */}
        <mesh position={[0, 0.3, 0.035]}>
          <boxGeometry args={[1.32, 0.12, 0.015]} />
          <meshBasicMaterial color="#38BDF8" />
        </mesh>
        {/* Data bars */}
        <mesh position={[-0.2, 0.05, 0.035]}>
          <boxGeometry args={[0.85, 0.08, 0.015]} />
          <meshBasicMaterial color="#06B6D4" />
        </mesh>
        <mesh position={[-0.28, -0.13, 0.035]}>
          <boxGeometry args={[0.68, 0.08, 0.015]} />
          <meshBasicMaterial color="#F59E0B" />
        </mesh>
        {/* Status Indicator */}
        <mesh position={[0.48, -0.05, 0.05]}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial ref={dashStatusMatRef} color="#1E293B" emissive="#1E293B" emissiveIntensity={0.2} />
        </mesh>
      </group>

      {/* Rescue Boat */}
      <group ref={boatGroupRef} position={[1.5, 0.25, -1.7]}>
        <mesh>
          <boxGeometry args={[0.26, 0.12, 0.56]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.15, 0.22, 4]} />
          <meshStandardMaterial color="#F59E0B" />
        </mesh>
        <mesh position={[0, 0.11, -0.06]}>
          <boxGeometry args={[0.18, 0.12, 0.22]} />
          <meshStandardMaterial color="#0D1B34" />
        </mesh>
        <mesh position={[0, 0.22, -0.06]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshStandardMaterial ref={boatBeaconMatRef} color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.2} />
        </mesh>
        <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.24, 0.34, 16]} />
          <meshBasicMaterial ref={boatWakeMatRef} color="#38BDF8" transparent opacity={0.15} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </>
  );
}

function StaticStoryFallback({ activeScene = 0, onSelectScene }) {
  const scene = STORY_SCENES[activeScene] || STORY_SCENES[0];
  return (
    <div
      className="relative flex w-full flex-col justify-between rounded-2xl border border-sky-400/20 bg-sb-midnight/90 p-5 text-white shadow-glass"
      aria-label="SignalBridge 5-scene offline rescue storyboard"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-[11px] font-bold text-sb-sky">
          {scene.tag}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {STORY_SCENES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectScene?.(idx)}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                activeScene === idx
                  ? 'bg-sb-blue text-white'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
            >
              0{s.id}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox="0 0 640 220" className="my-4 h-52 w-full rounded-xl bg-sb-navy/70 p-2">
        {/* Water layer */}
        <rect x="0" y="160" width="640" height="60" fill="#0B3B5B" opacity="0.75" />
        {/* Skyline silhouettes */}
        <rect x="40" y="95" width="52" height="80" fill="#122747" rx="3" />
        <rect x="145" y="105" width="48" height="70" fill="#122747" rx="3" />
        <rect x="255" y="88" width="52" height="87" fill="#122747" rx="3" />
        <rect x="370" y="75" width="52" height="100" fill="#122747" rx="3" />
        {/* Cell tower (dark after scene 0) */}
        <polygon points="210,160 222,70 234,160" fill="none" stroke="#475569" strokeWidth="2" />
        <circle
          cx="222"
          cy="66"
          r="6"
          fill={activeScene === 0 ? '#F59E0B' : '#1E293B'}
          opacity={activeScene === 0 ? 1 : 0.4}
        />
        {/* Relay trails A -> B -> C -> D -> Cloud */}
        <path
          d="M66 95 Q118 55 169 105"
          fill="none"
          stroke="#38BDF8"
          strokeWidth={activeScene >= 2 ? 3 : 1.5}
          opacity={activeScene >= 2 ? 0.9 : 0.25}
        />
        <path
          d="M169 105 Q225 45 281 88"
          fill="none"
          stroke="#38BDF8"
          strokeWidth={activeScene >= 2 ? 3 : 1.5}
          opacity={activeScene >= 2 ? 0.9 : 0.25}
        />
        <path
          d="M281 88 Q338 35 396 75"
          fill="none"
          stroke="#38BDF8"
          strokeWidth={activeScene >= 2 ? 3 : 1.5}
          opacity={activeScene >= 2 ? 0.9 : 0.25}
        />
        <line
          x1="396"
          y1="75"
          x2="465"
          y2="42"
          stroke="#06B6D4"
          strokeWidth={activeScene >= 3 ? 3 : 1.2}
          opacity={activeScene >= 3 ? 0.95 : 0.2}
        />
        {/* Cloud + Dashboard */}
        <ellipse cx="475" cy="40" rx="34" ry="18" fill={activeScene >= 3 ? '#0EA5E9' : '#1E3A5F'} />
        <rect
          x="525"
          y="36"
          width="86"
          height="52"
          rx="6"
          fill="#0D1B34"
          stroke={activeScene >= 4 ? '#22C55E' : '#334155'}
          strokeWidth="2"
        />
        <circle cx="592" cy="62" r="7" fill={activeScene >= 4 ? '#22C55E' : '#475569'} />
        {/* Phones A-D */}
        <circle
          cx="66"
          cy="95"
          r={activeScene === 1 ? 12 : 8}
          fill={activeScene >= 4 ? '#22C55E' : '#EF4444'}
        />
        <circle cx="169" cy="105" r="7" fill={activeScene >= 2 ? '#38BDF8' : '#334155'} />
        <circle cx="281" cy="88" r="7" fill={activeScene >= 2 ? '#38BDF8' : '#334155'} />
        <circle cx="396" cy="75" r="8" fill={activeScene >= 3 ? '#06B6D4' : '#334155'} />
        {/* Rescue boat */}
        <polygon
          points={activeScene >= 4 ? '95,172 135,172 125,182 102,182' : '480,172 520,172 510,182 487,182'}
          fill={activeScene >= 4 ? '#22C55E' : '#F59E0B'}
        />
      </svg>

      <div className="rounded-xl border border-white/10 bg-sb-navy/85 p-4">
        <p className="text-sm font-bold text-white">{scene.enTitle}</p>
        <p className="mt-1 text-xs text-slate-200">{scene.enCaption}</p>
        <p className="mt-2 text-xs font-semibold text-sb-sky">{scene.taTitle}</p>
        <p className="text-xs text-slate-300">{scene.taCaption}</p>
      </div>
    </div>
  );
}

export default function HeroNetwork3D({
  progressRef: externalProgressRef = null,
  activeScene: controlledScene,
  onSceneChange,
  onSelectScene,
  compact = false,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [webglReady, setWebglReady] = useState(false);
  const [internalScene, setInternalScene] = useState(0);
  const localProgressRef = useRef(0);

  const activeScene = controlledScene !== undefined ? controlledScene : internalScene;
  const progressRef = externalProgressRef || localProgressRef;

  useEffect(() => {
    setWebglReady(detectWebGLSupport());
  }, []);

  const handleSceneChange = (idx) => {
    setInternalScene(idx);
    onSceneChange?.(idx);
  };

  const handleJumpScene = (idx) => {
    if (onSelectScene) {
      onSelectScene(idx);
    } else {
      localProgressRef.current = (idx + 0.5) / 5;
      setInternalScene(idx);
    }
  };

  if (!webglReady || prefersReducedMotion) {
    return <StaticStoryFallback activeScene={activeScene} onSelectScene={handleJumpScene} />;
  }

  const scene = STORY_SCENES[activeScene] || STORY_SCENES[0];

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-sky-400/20 bg-sb-midnight ${
        compact ? 'h-[320px]' : 'h-[58vh] min-h-[400px] max-h-[640px]'
      }`}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: CAMERA_KEYFRAMES[0].pos, fov: 44, near: 0.1, far: 40 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'default' }}
      >
        <StoryScene progressRef={progressRef} onSceneChange={handleSceneChange} />
      </Canvas>

      {/* Top Legend & Scene Stepper */}
      <div className="pointer-events-none absolute left-3 right-3 top-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-sb-midnight/80 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: scene.accent }} />
          {scene.tag}
        </span>

        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-white/15 bg-sb-midnight/85 p-1 backdrop-blur-md">
          {STORY_SCENES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleJumpScene(idx)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                activeScene === idx
                  ? 'bg-sb-blue text-white'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
              aria-label={`Jump to scene ${item.id}: ${item.enTitle}`}
            >
              0{item.id}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Bilingual Caption HUD */}
      <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-white/15 bg-sb-midnight/88 px-4 py-3 text-white backdrop-blur-md">
        <div className="grid gap-2 md:grid-cols-2 md:gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-sb-sky">
              {scene.enTitle}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
              {scene.enCaption}
            </p>
          </div>
          <div className="border-t border-white/10 pt-2 md:border-l md:border-t-0 md:pl-4 md:pt-0">
            <p className="text-xs font-bold text-amber-300">{scene.taTitle}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
              {scene.taCaption}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
