import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, Sparkles } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';

const STORY_SCENES = [
  {
    id: 1,
    tag: '01 • Flood at Night',
    enTitle: 'Floodwaters Rise Across the City',
    enCaption: 'Heavy night rain swells river water across the dark city streets.',
    taTitle: 'இரவு வெள்ளப் பெருக்கு',
    taCaption: 'கனமழையால் இரவில் நகர வீதிகளில் வெள்ள நீர் உயர்கிறது.',
    accent: '#38BDF8',
  },
  {
    id: 2,
    tag: '02 • Cell Tower Fails',
    enTitle: 'Cell Tower Flickers and Goes Dark',
    enCaption: 'The neighborhood cell mast surges, flickers, and loses power completely.',
    taTitle: 'செல் கோபுரம் செயலிழப்பு',
    taCaption: 'அருகிலுள்ள செல் கோபுரம் மினுங்கி முற்றிலும் அணைகிறது.',
    accent: '#F59E0B',
  },
  {
    id: 3,
    tag: '03 • Offline SOS',
    enTitle: 'Phone Creates Offline SOS',
    enCaption: 'With zero signal, Phone A records an SOS locally and pulses a red beacon.',
    taTitle: 'ஆஃப்லைன் SOS எச்சரிக்கை',
    taCaption: 'சிக்னல் இல்லாதபோதும் தொலைபேசி A SOS பதிவு செய்து சிவப்பு அலை அனுப்புகிறது.',
    accent: '#EF4444',
  },
  {
    id: 4,
    tag: '04 • QR Packet Relay',
    enTitle: 'QR Packet Hops Across 4 Phones',
    enCaption: 'The glowing checksummed QR packet relays across Phones A → B → C → D along light trails.',
    taTitle: '4 தொலைபேசிகளில் QR கைமாற்றம்',
    taCaption: 'ஒளிரும் QR தகவல் A → B → C → D வழியாக ஒளிப்பாதையில் கைமாறுகிறது.',
    accent: '#F59E0B',
  },
  {
    id: 5,
    tag: '05 • Signal Returns',
    enTitle: 'Phone D Regains Cellular Signal',
    enCaption: 'At the edge of the zone, Phone D restores cyan signal bars and links up.',
    taTitle: 'சிக்னல் மீட்பு',
    taCaption: 'பாதிப்பு எல்லைக்கு வெளியே தொலைபேசி D மீண்டும் சிக்னல் பெறுகிறது.',
    accent: '#06B6D4',
  },
  {
    id: 6,
    tag: '06 • Cloud Uplink',
    enTitle: 'Packet Reaches AWS Cloud',
    enCaption: 'The relayed SOS packet shoots upward along a cyan beam into the cloud.',
    taTitle: 'மேகக் கணினிக்கு தகவல்',
    taCaption: 'கைமாறிய SOS தகவல் நீல ஒளிக்கற்றை வழியாக மேகக் கணினியை அடைகிறது.',
    accent: '#38BDF8',
  },
  {
    id: 7,
    tag: '07 • Coordinator Verifies',
    enTitle: 'Coordinator Dashboard Verifies SOS',
    enCaption: 'The command dashboard lights up, verifies priority, and dispatches rescue.',
    taTitle: 'ஒருங்கிணைப்பாளர் சரிபார்ப்பு',
    taCaption: 'கட்டுப்பாட்டு மையம் தகவலைச் சரிபார்த்து மீட்புப் பணியைத் தொடங்குகிறது.',
    accent: '#38BDF8',
  },
  {
    id: 8,
    tag: '08 • Rescue Arrives',
    enTitle: 'Rescue Boat Reaches the SOS Point',
    enCaption: 'The dispatched boat crosses the floodwater to the green-lit SOS rooftop.',
    taTitle: 'மீட்புப் படகு வருகை',
    taCaption: 'மீட்புப் படகு வெள்ள நீரைக் கடந்து பச்சை SOS இடத்தை அடைகிறது.',
    accent: '#22C55E',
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
  { pos: [-4.1, 0.55, -1.6], size: [0.9, 1.35, 0.9], win: true },
  { pos: [-2.8, 0.2, 1.0], size: [1.05, 1.0, 1.05], win: true }, // Phone A rooftop
  { pos: [-2.9, 0.72, -0.85], size: [0.85, 1.8, 0.85], win: true },
  { pos: [-1.8, 0.45, -2.3], size: [1.0, 1.5, 0.9], win: false },
  { pos: [-1.0, 0.25, 1.5], size: [0.95, 1.15, 0.95], win: true }, // Phone B rooftop
  { pos: [-0.2, 0.65, -0.65], size: [0.9, 1.9, 0.9], win: true },
  { pos: [0.8, 0.35, 0.2], size: [0.95, 1.45, 0.95], win: true }, // Phone C rooftop
  { pos: [1.3, 0.7, -2.1], size: [1.05, 2.0, 0.95], win: false },
  { pos: [2.6, 0.5, 0.8], size: [1.05, 1.75, 1.05], win: true }, // Phone D rooftop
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
  [0, 0, 0, 0.44],
  [-0.4, -0.06, 0.08, 0.32],
  [0.42, -0.05, 0.06, 0.34],
  [-0.18, 0.17, -0.05, 0.28],
  [0.2, 0.15, -0.04, 0.27],
];

// Camera path segments aligned with the 8 story beats
const CAMERA_KEYFRAMES = [
  { pos: [4.7, 3.25, 7.0], look: [-0.3, 0.5, 0.0] }, // 01 Flood at night
  { pos: [1.8, 2.9, 5.0], look: [-0.8, 1.7, -1.8] }, // 02 Cell tower goes dark
  { pos: [-3.6, 2.0, 4.1], look: [-2.7, 0.85, 0.95] }, // 03 Phone A SOS
  { pos: [-0.3, 2.35, 5.4], look: [-0.1, 1.25, 0.85] }, // 04 QR hops across 4 phones (blended with packet tracking)
  { pos: [3.6, 2.55, 4.5], look: [2.6, 1.7, 0.7] }, // 05 Signal returns on Phone D
  { pos: [3.4, 3.45, 5.2], look: [2.6, 2.55, -0.1] }, // 06 Packet enters AWS cloud
  { pos: [1.2, 2.9, 4.8], look: [0.8, 2.2, -1.5] }, // 07 Coordinator dashboard verifies
  { pos: [-0.6, 2.95, 6.2], look: [-1.4, 0.6, 0.8] }, // 08 Rescue boat arrives at SOS
];

function sampleCurve(start, end, arcHeight, segments = 20) {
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

function RainField() {
  const rainRef = useRef();
  const count = 160;

  const { geometry, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 6);
    const dropSpeeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const x = (Math.random() - 0.5) * 14;
      const y = Math.random() * 6.5;
      const z = (Math.random() - 0.5) * 10;
      const idx = i * 6;
      positions[idx] = x;
      positions[idx + 1] = y;
      positions[idx + 2] = z;
      positions[idx + 3] = x - 0.04;
      positions[idx + 4] = y - 0.28;
      positions[idx + 5] = z;
      dropSpeeds[i] = 4.2 + Math.random() * 2.4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, speeds: dropSpeeds };
  }, []);

  useFrame((_, delta) => {
    if (!rainRef.current) return;
    const dt = Math.min(delta, 0.05);
    const attr = rainRef.current.geometry.attributes.position;
    const arr = attr.array;
    for (let i = 0; i < count; i += 1) {
      const idx = i * 6;
      const dy = speeds[i] * dt;
      arr[idx + 1] -= dy;
      arr[idx + 4] -= dy;
      if (arr[idx + 1] < 0) {
        const resetY = 6.2 + Math.random() * 0.8;
        arr[idx + 1] = resetY;
        arr[idx + 4] = resetY - 0.28;
      }
    }
    attr.needsUpdate = true;
  });

  return (
    <lineSegments ref={rainRef} geometry={geometry}>
      <lineBasicMaterial color="#7DD3FC" transparent opacity={0.28} />
    </lineSegments>
  );
}

function PhoneModel({ position, screenMatRef }) {
  return (
    <group position={position} rotation={[-0.28, 0.18, 0]}>
      <mesh>
        <boxGeometry args={[0.28, 0.48, 0.045]} />
        <meshStandardMaterial color="#0F172A" metalness={0.5} roughness={0.35} />
      </mesh>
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

  const waterRef = useRef();
  const waveRing1Ref = useRef();
  const waveRing2Ref = useRef();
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
  const dashVerifyCheckRef = useRef();
  const boatGroupRef = useRef();
  const boatBeaconMatRef = useRef();
  const boatWakeMatRef = useRef();
  const sosPointMatRef = useRef();

  const paths = useMemo(() => {
    const ab = sampleCurve(PHONES[0].pos, PHONES[1].pos, 0.78);
    const bc = sampleCurve(PHONES[1].pos, PHONES[2].pos, 0.88);
    const cd = sampleCurve(PHONES[2].pos, PHONES[3].pos, 0.92);
    const dCloud = sampleCurve(PHONES[3].pos, [2.6, 3.1, -0.4], 0.35);
    const boatRoute = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(1.6, 0.25, -1.75),
      new THREE.Vector3(-0.3, 0.25, 2.4),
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

    // 8 discrete scenes along scroll progress 0..1
    const sceneIdx = Math.min(7, Math.floor(p * 8));
    if (sceneIdx !== lastSceneRef.current) {
      lastSceneRef.current = sceneIdx;
      onSceneChange?.(sceneIdx);
    }

    // 1. Water rises in Scene 1 & moves continuously with ripples
    if (waterRef.current) {
      const riseT = clamp01(p / 0.14);
      const baseY = THREE.MathUtils.lerp(-0.42, 0.22, riseT);
      waterRef.current.position.y = baseY + Math.sin(elapsed * 1.6) * 0.018;
      waterRef.current.position.x = Math.sin(elapsed * 0.65) * 0.08;
      waterRef.current.position.z = Math.cos(elapsed * 0.55) * 0.08;
    }
    if (waveRing1Ref.current && waveRing2Ref.current) {
      const c1 = (elapsed * 0.45) % 1;
      const c2 = (elapsed * 0.45 + 0.5) % 1;
      waveRing1Ref.current.scale.setScalar(1 + c1 * 2.4);
      waveRing2Ref.current.scale.setScalar(1 + c2 * 2.4);
    }

    // 2. Scene 2: Cell tower flickers then goes dark
    if (towerBeaconMatRef.current && towerRingMatRef.current) {
      if (p < 0.11) {
        towerBeaconMatRef.current.emissive.copy(scratch.cyan);
        towerBeaconMatRef.current.emissiveIntensity = 1.5;
        towerRingMatRef.current.opacity = 0.45;
      } else if (p < 0.22) {
        const flicker = Math.sin(elapsed * 34) * Math.cos(elapsed * 21) > 0 ? 1 : 0.05;
        towerBeaconMatRef.current.emissive.copy(scratch.amber);
        towerBeaconMatRef.current.emissiveIntensity = flicker * 2.2;
        towerRingMatRef.current.opacity = flicker * 0.35;
      } else {
        towerBeaconMatRef.current.emissive.copy(scratch.slate);
        towerBeaconMatRef.current.emissiveIntensity = 0;
        towerRingMatRef.current.opacity = 0;
      }
    }

    // 3. Scene 3 & 8: Phone A SOS -> Red expanding ring -> Green when rescued
    const sosActive = clamp01((p - 0.22) / 0.08);
    const rescued = clamp01((p - 0.91) / 0.06);

    if (phoneScreenRefs[0].current) {
      phoneScreenRefs[0].current.emissive.copy(rescued > 0.5 ? scratch.green : scratch.red);
      phoneScreenRefs[0].current.emissiveIntensity = sosActive > 0 ? 1.5 : 0.25;
    }

    const animatePulse = (meshRef, matRef, offset) => {
      if (!meshRef.current || !matRef.current) return;
      if (sosActive <= 0.05) {
        meshRef.current.visible = false;
        return;
      }
      meshRef.current.visible = true;
      const cycle = (elapsed * 0.72 + offset) % 1;
      const scale = 1 + cycle * 4.4;
      meshRef.current.scale.set(scale, scale, 1);
      matRef.current.color.copy(rescued > 0.5 ? scratch.green : scratch.red);
      matRef.current.opacity = (1 - cycle) * 0.78 * sosActive;
    };
    animatePulse(pulseRing1Ref, pulseRing1MatRef, 0);
    animatePulse(pulseRing2Ref, pulseRing2MatRef, 0.5);

    if (sosPointMatRef.current) {
      sosPointMatRef.current.color.copy(rescued > 0.5 ? scratch.green : scratch.red);
      sosPointMatRef.current.emissive.copy(rescued > 0.5 ? scratch.green : scratch.red);
      sosPointMatRef.current.emissiveIntensity = sosActive > 0 ? 1.55 : 0.2;
    }

    // 4. Scenes 4, 5, 6: QR Packet hops A -> B -> C -> D -> Cloud
    const hop1 = clamp01((p - 0.35) / 0.06);
    const hop2 = clamp01((p - 0.41) / 0.06);
    const hop3 = clamp01((p - 0.47) / 0.06);
    const signalReady = clamp01((p - 0.54) / 0.08);
    const uplink = clamp01((p - 0.63) / 0.12);

    if (lineABRef.current?.material) lineABRef.current.material.opacity = 0.14 + hop1 * 0.82;
    if (lineBCRef.current?.material) lineBCRef.current.material.opacity = 0.14 + hop2 * 0.82;
    if (lineCDRef.current?.material) lineCDRef.current.material.opacity = 0.14 + hop3 * 0.82;
    if (lineCloudRef.current?.material) {
      lineCloudRef.current.material.opacity = p >= 0.62 ? 0.22 + uplink * 0.75 : 0.06;
    }

    if (phoneScreenRefs[1].current) {
      phoneScreenRefs[1].current.emissive.copy(hop1 > 0.7 ? scratch.cyan : scratch.slate);
      phoneScreenRefs[1].current.emissiveIntensity = hop1 > 0.7 ? 1.35 : 0.25;
    }
    if (phoneScreenRefs[2].current) {
      phoneScreenRefs[2].current.emissive.copy(hop2 > 0.7 ? scratch.cyan : scratch.slate);
      phoneScreenRefs[2].current.emissiveIntensity = hop2 > 0.7 ? 1.35 : 0.25;
    }
    if (phoneScreenRefs[3].current) {
      phoneScreenRefs[3].current.emissive.copy(hop3 > 0.7 ? scratch.teal : scratch.slate);
      phoneScreenRefs[3].current.emissiveIntensity = hop3 > 0.7 ? 1.55 : 0.25;
    }

    // Move QR packet along active curve
    const packetActive = p >= 0.34 && p <= 0.76;
    if (packetGroupRef.current && packetMatRef.current) {
      packetGroupRef.current.visible = packetActive;
      if (packetActive) {
        packetGroupRef.current.rotation.y = elapsed * 2.5;
        packetGroupRef.current.rotation.x = elapsed * 1.1;
        if (p < 0.41) {
          paths.ab.curve.getPoint(hop1, packetGroupRef.current.position);
          packetMatRef.current.emissive.copy(scratch.amber);
        } else if (p < 0.47) {
          paths.bc.curve.getPoint(hop2, packetGroupRef.current.position);
          packetMatRef.current.emissive.copy(scratch.amber);
        } else if (p < 0.55) {
          paths.cd.curve.getPoint(hop3, packetGroupRef.current.position);
          packetMatRef.current.emissive.copy(scratch.cyan);
        } else if (p < 0.63) {
          packetGroupRef.current.position.set(...PHONES[3].pos);
          packetGroupRef.current.position.y += 0.25;
          packetMatRef.current.emissive.copy(scratch.teal);
        } else {
          paths.dCloud.curve.getPoint(uplink, packetGroupRef.current.position);
          packetMatRef.current.emissive.copy(scratch.cyan);
        }
      }
    }

    // Signal bars on Phone D
    signalBarRefs.forEach((barRef, idx) => {
      if (!barRef.current) return;
      const barOn = signalReady > idx * 0.28;
      barRef.current.visible = barOn;
      if (barOn) {
        barRef.current.scale.y = 0.85 + Math.sin(elapsed * 4 + idx) * 0.15;
      }
    });

    // Cloud cluster pulse
    if (cloudGroupRef.current && cloudMatRef.current) {
      cloudGroupRef.current.position.y = 3.12 + Math.sin(elapsed * 1.2) * 0.06;
      const cloudHot = p >= 0.72 ? 1.4 : 0.35;
      cloudMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
        cloudMatRef.current.emissiveIntensity,
        cloudHot,
        4,
        dt
      );
    }

    // 5. Scene 7 & 8: Coordinator Dashboard verifies & Rescue Boat moves to SOS
    const dashActive = clamp01((p - 0.74) / 0.08);
    if (dashGroupRef.current && dashScreenMatRef.current && dashStatusMatRef.current) {
      dashGroupRef.current.position.y = 2.35 + Math.sin(elapsed * 1.5) * 0.04;
      dashScreenMatRef.current.emissiveIntensity = 0.18 + dashActive * 0.95;
      const verified = p >= 0.8;
      dashStatusMatRef.current.color.copy(rescued > 0.5 || verified ? scratch.green : dashActive > 0.2 ? scratch.cyan : scratch.slate);
      dashStatusMatRef.current.emissive.copy(
        rescued > 0.5 || verified ? scratch.green : dashActive > 0.2 ? scratch.cyan : scratch.slate
      );
      dashStatusMatRef.current.emissiveIntensity = dashActive > 0.1 ? 1.65 : 0.1;
    }
    if (dashVerifyCheckRef.current) {
      dashVerifyCheckRef.current.visible = p >= 0.78;
    }
    if (lineDispatchRef.current?.material) {
      lineDispatchRef.current.material.opacity = clamp01((p - 0.81) / 0.06) * 0.82;
    }

    if (boatGroupRef.current && boatBeaconMatRef.current && boatWakeMatRef.current) {
      const boatT = clamp01((p - 0.84) / 0.14);
      paths.boatRoute.getPoint(boatT, scratch.boatPos);
      paths.boatRoute.getPoint(Math.min(1, boatT + 0.02), scratch.boatAhead);
      boatGroupRef.current.position.copy(scratch.boatPos);
      boatGroupRef.current.position.y += Math.sin(elapsed * 3) * 0.02;
      if (boatT < 0.98) {
        boatGroupRef.current.lookAt(scratch.boatAhead);
      }
      boatBeaconMatRef.current.color.copy(rescued > 0.5 ? scratch.green : scratch.cyan);
      boatBeaconMatRef.current.emissive.copy(rescued > 0.5 ? scratch.green : scratch.cyan);
      boatBeaconMatRef.current.emissiveIntensity = boatT > 0.02 ? 1.65 : 0.4;
      boatWakeMatRef.current.opacity = boatT > 0.02 && boatT < 0.97 ? 0.55 : 0.15;
    }

    // 6. Camera choreography + active packet tracking during relay & cloud uplink
    const segFloat = p * 7;
    const k0 = Math.min(6, Math.floor(segFloat));
    const k1 = Math.min(7, k0 + 1);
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

    // Follow the packet smoothly while it hops across phones & climbs into the cloud
    if (packetActive && packetGroupRef.current) {
      const followWeight = p < 0.56 ? 0.72 : p < 0.75 ? 0.55 : 0.2;
      scratch.targetLook.lerp(packetGroupRef.current.position, followWeight);
      scratch.targetPos.x = THREE.MathUtils.lerp(
        scratch.targetPos.x,
        packetGroupRef.current.position.x * 0.75,
        followWeight * 0.55
      );
      scratch.targetPos.y = THREE.MathUtils.lerp(
        scratch.targetPos.y,
        packetGroupRef.current.position.y + 1.25,
        followWeight * 0.45
      );
    }

    scratch.targetPos.x += state.pointer.x * 0.22;
    scratch.targetPos.y += state.pointer.y * 0.12;

    scratch.camPos.x = THREE.MathUtils.damp(scratch.camPos.x, scratch.targetPos.x, 4.5, dt);
    scratch.camPos.y = THREE.MathUtils.damp(scratch.camPos.y, scratch.targetPos.y, 4.5, dt);
    scratch.camPos.z = THREE.MathUtils.damp(scratch.camPos.z, scratch.targetPos.z, 4.5, dt);

    scratch.camLook.x = THREE.MathUtils.damp(scratch.camLook.x, scratch.targetLook.x, 5, dt);
    scratch.camLook.y = THREE.MathUtils.damp(scratch.camLook.y, scratch.targetLook.y, 5, dt);
    scratch.camLook.z = THREE.MathUtils.damp(scratch.camLook.z, scratch.targetLook.z, 5, dt);

    state.camera.position.copy(scratch.camPos);
    state.camera.lookAt(scratch.camLook);
  });

  return (
    <>
      <color attach="background" args={['#060D1A']} />
      <fog attach="fog" args={['#060D1A', 7.5, 17.5]} />
      <ambientLight intensity={0.55} />
      <pointLight position={[3, 6, 4]} intensity={1.6} color="#38BDF8" />
      <pointLight position={[-4, 3, 2]} intensity={0.85} color="#1D4ED8" />

      <RainField />
      <Sparkles count={24} scale={[10, 4.5, 8]} size={1.4} speed={0.22} color="#38BDF8" opacity={0.4} />

      <mesh position={[0, -0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18, 14]} />
        <meshStandardMaterial color="#050B16" roughness={0.95} />
      </mesh>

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

      {/* Rising Moving Flood Water */}
      <mesh ref={waterRef} position={[0, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[19, 15]} />
        <meshStandardMaterial
          color="#0B3B5B"
          emissive="#0284C7"
          emissiveIntensity={0.22}
          roughness={0.16}
          metalness={0.68}
          transparent
          opacity={0.74}
        />
      </mesh>
      <mesh ref={waveRing1Ref} position={[-1.4, 0.24, 0.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.35, 0.4, 24]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.18} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={waveRing2Ref} position={[1.2, 0.24, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.35, 0.4, 24]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.16} side={THREE.DoubleSide} />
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

      {PHONES.map((phone, idx) => (
        <PhoneModel key={phone.id} position={phone.pos} screenMatRef={phoneScreenRefs[idx]} />
      ))}

      {/* Phone A SOS Beacon & Expanding Rings */}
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

      {/* Light Trails */}
      <Line ref={lineABRef} points={paths.ab.points} color="#38BDF8" lineWidth={2.3} transparent opacity={0.15} />
      <Line ref={lineBCRef} points={paths.bc.points} color="#38BDF8" lineWidth={2.3} transparent opacity={0.15} />
      <Line ref={lineCDRef} points={paths.cd.points} color="#38BDF8" lineWidth={2.3} transparent opacity={0.15} />
      <Line ref={lineCloudRef} points={paths.dCloud.points} color="#06B6D4" lineWidth={2.5} transparent opacity={0.1} />
      <Line ref={lineDispatchRef} points={paths.dispatchPoints} color="#22C55E" lineWidth={2} transparent opacity={0} />

      {/* Glowing QR Packet */}
      <group ref={packetGroupRef} visible={false}>
        <mesh>
          <boxGeometry args={[0.17, 0.17, 0.17]} />
          <meshStandardMaterial ref={packetMatRef} color="#FFFFFF" emissive="#F59E0B" emissiveIntensity={1.65} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.2, 12, 12]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.3} />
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
            <meshStandardMaterial color="#06B6D4" emissive="#38BDF8" emissiveIntensity={1.65} />
          </mesh>
        ))}
      </group>

      {/* AWS Cloud Cluster */}
      <group ref={cloudGroupRef} position={[2.6, 3.12, -0.4]}>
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
          <boxGeometry args={[1.55, 0.92, 0.06]} />
          <meshStandardMaterial ref={dashScreenMatRef} color="#0B1930" emissive="#1E3A8A" emissiveIntensity={0.2} />
        </mesh>
        <mesh position={[0, 0.3, 0.035]}>
          <boxGeometry args={[1.34, 0.12, 0.015]} />
          <meshBasicMaterial color="#38BDF8" />
        </mesh>
        <mesh position={[-0.2, 0.05, 0.035]}>
          <boxGeometry args={[0.85, 0.08, 0.015]} />
          <meshBasicMaterial color="#06B6D4" />
        </mesh>
        <mesh position={[-0.28, -0.13, 0.035]}>
          <boxGeometry args={[0.68, 0.08, 0.015]} />
          <meshBasicMaterial color="#F59E0B" />
        </mesh>
        <mesh position={[0.48, -0.05, 0.05]}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial ref={dashStatusMatRef} color="#1E293B" emissive="#1E293B" emissiveIntensity={0.2} />
        </mesh>
        <mesh ref={dashVerifyCheckRef} position={[0.48, 0.15, 0.05]} visible={false}>
          <boxGeometry args={[0.22, 0.07, 0.015]} />
          <meshBasicMaterial color="#22C55E" />
        </mesh>
      </group>

      {/* Rescue Boat */}
      <group ref={boatGroupRef} position={[1.6, 0.25, -1.75]}>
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
      className="relative flex w-full flex-col justify-between rounded-2xl border border-sky-400/20 bg-sb-midnight/95 p-5 text-white shadow-glass"
      aria-label="SignalBridge 8-step offline rescue storyboard"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-[11px] font-bold text-sb-sky">
          {scene.tag}
        </span>
        <div className="flex flex-wrap gap-1">
          {STORY_SCENES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectScene?.(idx)}
              className={`rounded-lg px-2 py-1 text-xs font-bold transition ${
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
        <rect x="0" y="160" width="640" height="60" fill="#0B3B5B" opacity="0.75" />
        <rect x="40" y="95" width="52" height="80" fill="#122747" rx="3" />
        <rect x="145" y="105" width="48" height="70" fill="#122747" rx="3" />
        <rect x="255" y="88" width="52" height="87" fill="#122747" rx="3" />
        <rect x="370" y="75" width="52" height="100" fill="#122747" rx="3" />
        <polygon points="210,160 222,70 234,160" fill="none" stroke="#475569" strokeWidth="2" />
        <circle cx="222" cy="66" r="6" fill={activeScene <= 0 ? '#38BDF8' : '#1E293B'} opacity={activeScene <= 1 ? 0.9 : 0.3} />
        <path d="M66 95 Q118 55 169 105" fill="none" stroke="#38BDF8" strokeWidth={activeScene >= 3 ? 3 : 1.5} opacity={activeScene >= 3 ? 0.9 : 0.25} />
        <path d="M169 105 Q225 45 281 88" fill="none" stroke="#38BDF8" strokeWidth={activeScene >= 3 ? 3 : 1.5} opacity={activeScene >= 3 ? 0.9 : 0.25} />
        <path d="M281 88 Q338 35 396 75" fill="none" stroke="#38BDF8" strokeWidth={activeScene >= 3 ? 3 : 1.5} opacity={activeScene >= 3 ? 0.9 : 0.25} />
        <line x1="396" y1="75" x2="465" y2="42" stroke="#06B6D4" strokeWidth={activeScene >= 5 ? 3 : 1.2} opacity={activeScene >= 5 ? 0.95 : 0.2} />
        <ellipse cx="475" cy="40" rx="34" ry="18" fill={activeScene >= 5 ? '#0EA5E9' : '#1E3A5F'} />
        <rect x="525" y="36" width="86" height="52" rx="6" fill="#0D1B34" stroke={activeScene >= 6 ? '#22C55E' : '#334155'} strokeWidth="2" />
        <circle cx="592" cy="62" r="7" fill={activeScene >= 6 ? '#22C55E' : '#475569'} />
        <circle cx="66" cy="95" r={activeScene === 2 ? 12 : 8} fill={activeScene >= 7 ? '#22C55E' : '#EF4444'} />
        <circle cx="169" cy="105" r="7" fill={activeScene >= 3 ? '#38BDF8' : '#334155'} />
        <circle cx="281" cy="88" r="7" fill={activeScene >= 3 ? '#38BDF8' : '#334155'} />
        <circle cx="396" cy="75" r="8" fill={activeScene >= 4 ? '#06B6D4' : '#334155'} />
        <polygon points={activeScene >= 7 ? '95,172 135,172 125,182 102,182' : '480,172 520,172 510,182 487,182'} fill={activeScene >= 7 ? '#22C55E' : '#F59E0B'} />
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
  const [webglReady] = useState(() => (typeof window !== 'undefined' ? detectWebGLSupport() : false));
  const [internalScene, setInternalScene] = useState(0);
  const localProgressRef = useRef(0);

  const activeScene = controlledScene !== undefined ? controlledScene : internalScene;
  const progressRef = externalProgressRef || localProgressRef;

  const handleSceneChange = (idx) => {
    setInternalScene(idx);
    onSceneChange?.(idx);
  };

  const handleJumpScene = (idx) => {
    if (onSelectScene) {
      onSelectScene(idx);
    } else {
      localProgressRef.current = (idx + 0.5) / STORY_SCENES.length;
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

      {/* Top Legend & 8-Scene Stepper */}
      <div className="pointer-events-none absolute left-3 right-3 top-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-sb-midnight/85 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: scene.accent }} />
          {scene.tag}
        </span>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-sb-midnight/85 p-1 backdrop-blur-md">
          {STORY_SCENES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleJumpScene(idx)}
              className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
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
      <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-white/15 bg-sb-midnight/90 px-4 py-3 text-white backdrop-blur-md">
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
