import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';

const STORY_SCENES = [
  {
    id: 1,
    tag: '01 • Baseline Operations',
    title: 'Communication Tower Operating Normally',
    caption:
      'Regional telecom lattice maintains steady cellular coverage and microwave backhaul links across the coastal valley.',
    tamil: 'சாதாரண நிலையில் தகவல் கோபுரம் மற்றும் பிணைய இணைப்பு',
    accent: '#38BDF8',
  },
  {
    id: 2,
    tag: '02 • Severe Weather Impact',
    title: 'Heavy Rainfall Triggers Power & Link Disruption',
    caption:
      'Dense storm fronts roll in across the basin as rising surface water threatens roadside sub-stations and fiber feeds.',
    tamil: 'கனமழை மற்றும் வெள்ளத்தால் முதன்மை தொடர்பு தடைபடுகிறது',
    accent: '#60A5FA',
  },
  {
    id: 3,
    tag: '03 • Network Instability',
    title: 'Cellular Grid Degrades Across Affected Districts',
    caption:
      'Backhaul drops into intermittent brownout; stranded neighborhoods isolate offline while storing critical requests locally.',
    tamil: 'சிக்னல் பலவீனமடைந்து தனிமைப்படுத்தப்பட்ட பகுதிகள் ஆஃப்லைன் ஆகின்றன',
    accent: '#EF4444',
  },
  {
    id: 4,
    tag: '04 • SignalBridge Orchestration',
    title: 'Disruption Detected — Offline Requests Organized',
    caption:
      'Store-and-forward D2D relays (BLE GATT, local peer broadcast, Shelter Gateways, and Android native mesh) route trapped SOS packets into SignalBridge multi-responder queues.',
    tamil: 'சிக்னல்பிரிட்ஜ் ஆஃப்லைன் கோரிக்கைகளை வகைப்படுத்தி ஒருங்கிணைக்கிறது',
    accent: '#F59E0B',
  },
  {
    id: 5,
    tag: '05 • Coordinated Dispatch',
    title: 'Control Center, Rescue Teams & Volunteers Mobilize',
    caption:
      'Coordinators verify urgency, align relief resources, and route rescue craft directly toward confirmed distress coordinates.',
    tamil: 'கட்டுப்பாட்டு மையம், மீட்புக் குழு மற்றும் தன்னார்வலர்கள் விரைகின்றனர்',
    accent: '#06B6D4',
  },
  {
    id: 6,
    tag: '06 • Network Recovery',
    title: 'Storm Clears & Full Connectivity Restores',
    caption:
      'Auxiliary microwave relays lock back online as operations conclude smoothly and full valley coverage stabilizes.',
    tamil: 'மழை தணிந்து முழு தகவல் தொடர்பு பிணையம் மீண்டும் இயங்குகிறது',
    accent: '#22C55E',
  },
];

// Smooth camera spline across scenes 1 -> 6 (never hard cuts)
const CAMERA_TRACK = [
  { pos: [5.4, 3.6, 8.2], look: [0.0, 1.5, -1.0] },   // 01 Normal tower overview
  { pos: [3.2, 4.1, 6.2], look: [0.1, 2.3, -1.5] },   // 02 Storm arrives & tower array
  { pos: [-2.8, 2.2, 5.2], look: [-1.4, 0.9, 0.7] },  // 03 Unstable dark zone & stranded nodes
  { pos: [0.6, 3.1, 6.8], look: [0.6, 2.0, -0.2] },   // 04 Relay arcs & cloud organization
  { pos: [2.8, 2.9, 6.1], look: [0.2, 1.2, 0.5] },    // 05 Control hub + rescue craft moving
  { pos: [0.0, 4.3, 9.2], look: [0.0, 1.8, -0.8] },   // 06 Recovered sunrise-navy vista
];

const FIELD_SHELTERS = [
  { pos: [-3.6, 0.25, 1.1], size: [1.15, 0.72, 0.95] },
  { pos: [-1.8, 0.3, 2.1], size: [1.0, 0.85, 0.9] },
  { pos: [1.1, 0.38, 1.6], size: [1.1, 0.95, 1.0] },
  { pos: [3.4, 0.48, 0.4], size: [1.2, 1.25, 1.05] },
  { pos: [-4.2, 0.42, -2.0], size: [1.3, 1.15, 1.1] },
  { pos: [4.2, 0.55, -2.1], size: [1.35, 1.45, 1.1] },
];

const DISTRICT_NODES = [
  [-3.6, 0.72, 1.1],
  [-1.8, 0.82, 2.1],
  [1.1, 0.95, 1.6],
  [3.4, 1.2, 0.4],
];

const CLOUD_COORD_POS = [0.2, 3.9, -0.5];
const CONTROL_HUB_POS = [2.9, 2.55, -1.8];
const TOWER_POS = [-0.4, 0.35, -2.1];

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

function clamp01(val) {
  return Math.max(0, Math.min(1, val));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function storyTerrainHeight(x, z) {
  const ridge = Math.max(0, (-z - 3.0) * 0.28);
  const valley = Math.exp(-Math.pow(z - 0.8, 2) / 6.5) * -0.55;
  const undulation = Math.sin(x * 0.32) * Math.cos(z * 0.28) * 0.28;
  const towerKnoll = Math.exp(-(Math.hypot(x + 0.4, z + 2.1) ** 2) / 5.0) * 0.72;
  return ridge + valley + undulation + towerKnoll - 0.22;
}

function computeStrut(a, b) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const mid = start.clone().add(end).multiplyScalar(0.5);
  const dir = end.clone().sub(start);
  const len = dir.length();
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.normalize()
  );
  return { pos: [mid.x, mid.y, mid.z], quat, len };
}

function makeArc(start, end, lift = 0.85, segments = 24) {
  const mid = [
    (start[0] + end[0]) / 2,
    Math.max(start[1], end[1]) + lift,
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

function RealisticTerrain() {
  const geo = useMemo(() => {
    const plane = new THREE.PlaneGeometry(34, 30, 56, 50);
    plane.rotateX(-Math.PI / 2);
    const pos = plane.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color('#071324');
    const cHigh = new THREE.Color('#172d48');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = storyTerrainHeight(x, z);
      pos.setY(i, y);
      const h = clamp01((y + 0.7) / 2.2);
      tmp.lerpColors(cLow, cHigh, h);
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    plane.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    plane.computeVertexNormals();
    return plane;
  }, []);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.86} metalness={0.14} />
    </mesh>
  );
}

function RainSystem({ intensityRef }) {
  const ref = useRef();
  const matRef = useRef();
  const count = 240;

  const { geo, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 6);
    const vel = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const x = (Math.random() - 0.5) * 18;
      const y = Math.random() * 8;
      const z = (Math.random() - 0.5) * 14;
      const idx = i * 6;
      pos[idx] = x;
      pos[idx + 1] = y;
      pos[idx + 2] = z;
      pos[idx + 3] = x - 0.08;
      pos[idx + 4] = y - 0.34;
      pos[idx + 5] = z;
      vel[i] = 5.5 + Math.random() * 2.8;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo: g, speeds: vel };
  }, []);

  useEffect(() => () => geo.dispose(), [geo]);

  useFrame((_, delta) => {
    const inten = intensityRef.current;
    if (matRef.current) {
      matRef.current.opacity = inten * 0.36;
    }
    if (!ref.current || inten < 0.02) return;
    const dt = Math.min(delta, 0.05);
    const attr = ref.current.geometry.attributes.position;
    const arr = attr.array;
    for (let i = 0; i < count; i += 1) {
      const idx = i * 6;
      const dy = speeds[i] * dt;
      const dx = dy * 0.22;
      arr[idx] -= dx;
      arr[idx + 1] -= dy;
      arr[idx + 3] -= dx;
      arr[idx + 4] -= dy;
      if (arr[idx + 1] < -0.4) {
        const nx = (Math.random() - 0.5) * 18;
        const ny = 7.2 + Math.random() * 1.1;
        arr[idx] = nx;
        arr[idx + 1] = ny;
        arr[idx + 3] = nx - 0.08;
        arr[idx + 4] = ny - 0.34;
      }
    }
    attr.needsUpdate = true;
  });

  return (
    <lineSegments ref={ref} geometry={geo}>
      <lineBasicMaterial ref={matRef} color="#93c5fd" transparent opacity={0} />
    </lineSegments>
  );
}

function ContinuousStoryWorld({ progressRef, onSceneChange }) {
  const lastSceneRef = useRef(0);
  const rainIntensityRef = useRef(0);

  const fogRef = useRef();
  const dirLightRef = useRef();
  const cloudGroupRef = useRef();
  const cloudMatRef = useRef();
  const waterRef = useRef();
  const beaconMatRef = useRef();
  const towerWaveRefs = [useRef(), useRef(), useRef()];
  const towerWaveMatRefs = [useRef(), useRef(), useRef()];

  const nodeMatRefs = [useRef(), useRef(), useRef(), useRef()];
  const relayLineRefs = [useRef(), useRef(), useRef(), useRef()];
  const cloudCoreMatRef = useRef();
  const cloudRingRef = useRef();
  const ctrlScreenMatRef = useRef();
  const ctrlStatusMatRef = useRef();
  const packetARef = useRef();
  const packetBRef = useRef();
  const dispatchLineARef = useRef();
  const dispatchLineBRef = useRef();
  const craftARef = useRef();
  const craftBRef = useRef();
  const rippleRef = useRef();
  const rippleMatRef = useRef();

  const towerGeometry = useMemo(() => {
    const h = 4.3;
    const b = 0.52;
    const t = 0.16;
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    const pt = (frac, c) => {
      const r = THREE.MathUtils.lerp(b, t, frac);
      return [c[0] * r, frac * h, c[1] * r];
    };
    const legs = corners.map((c) => computeStrut(pt(0, c), pt(1, c)));
    const braces = [];
    for (let tier = 0; tier < 5; tier += 1) {
      const f0 = tier / 5;
      const f1 = (tier + 1) / 5;
      for (let s = 0; s < 4; s += 1) {
        const c1 = corners[s];
        const c2 = corners[(s + 1) % 4];
        braces.push(computeStrut(pt(f1, c1), pt(f1, c2)));
        braces.push(computeStrut(pt(f0, c1), pt(f1, c2)));
      }
    }
    return { legs, braces, h };
  }, []);

  const routes = useMemo(() => {
    const relayA = makeArc(DISTRICT_NODES[0], DISTRICT_NODES[1], 0.72);
    const relayB = makeArc(DISTRICT_NODES[1], DISTRICT_NODES[2], 0.85);
    const relayC = makeArc(DISTRICT_NODES[2], DISTRICT_NODES[3], 0.9);
    const toCloud = makeArc(DISTRICT_NODES[3], CLOUD_COORD_POS, 0.55);
    const ctrlLink = makeArc(CLOUD_COORD_POS, CONTROL_HUB_POS, 0.35);

    const boatPathA = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(2.8, -0.05, 2.2),
      new THREE.Vector3(0.4, -0.05, 2.6),
      new THREE.Vector3(-3.3, -0.05, 1.45)
    );
    const boatPathB = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(2.9, -0.05, -1.2),
      new THREE.Vector3(1.5, -0.05, 0.8),
      new THREE.Vector3(-1.55, -0.05, 2.35)
    );
    return { relayA, relayB, relayC, toCloud, ctrlLink, boatPathA, boatPathB };
  }, []);

  const scratch = useMemo(
    () => ({
      camPos: new THREE.Vector3(...CAMERA_TRACK[0].pos),
      camLook: new THREE.Vector3(...CAMERA_TRACK[0].look),
      tgtPos: new THREE.Vector3(),
      tgtLook: new THREE.Vector3(),
      craftPos: new THREE.Vector3(),
      craftAhead: new THREE.Vector3(),
      skyBlue: new THREE.Color('#38BDF8'),
      cyan: new THREE.Color('#06B6D4'),
      amber: new THREE.Color('#F59E0B'),
      red: new THREE.Color('#EF4444'),
      green: new THREE.Color('#22C55E'),
      slate: new THREE.Color('#1E293B'),
      fogCalm: new THREE.Color('#051021'),
      fogStorm: new THREE.Color('#030812'),
    }),
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;
    const p = clamp01(progressRef.current);

    // 6-scene active index (0..5)
    const sceneIdx = Math.min(5, Math.floor(p * 6));
    if (sceneIdx !== lastSceneRef.current) {
      lastSceneRef.current = sceneIdx;
      onSceneChange?.(sceneIdx);
    }

    // Continuous atmospheric envelopes across scenes 1 -> 6
    const stormEnvelope = smoothstep(0.14, 0.3, p) * (1 - smoothstep(0.8, 0.96, p));
    rainIntensityRef.current = stormEnvelope;

    const failureEnvelope = smoothstep(0.28, 0.42, p) * (1 - smoothstep(0.82, 0.95, p));
    const healthyFactor = 1 - failureEnvelope;

    // 1. Storm clouds & fog depth
    if (fogRef.current) {
      fogRef.current.color.lerpColors(scratch.fogCalm, scratch.fogStorm, stormEnvelope);
      fogRef.current.density = THREE.MathUtils.lerp(0.03, 0.054, stormEnvelope);
    }
    if (cloudGroupRef.current && cloudMatRef.current) {
      cloudGroupRef.current.position.x = Math.sin(elapsed * 0.12) * 0.65;
      cloudMatRef.current.opacity = 0.24 + stormEnvelope * 0.38;
    }
    if (dirLightRef.current) {
      dirLightRef.current.intensity = THREE.MathUtils.lerp(1.35, 0.65, stormEnvelope);
    }

    // 2. Floodwater surface swells gently in Scenes 2-4, stabilizes & recedes by Scene 6
    if (waterRef.current) {
      const surge = smoothstep(0.15, 0.42, p) * (1 - 0.55 * smoothstep(0.84, 0.98, p));
      waterRef.current.position.y = -0.45 + surge * 0.42 + Math.sin(elapsed * 1.4) * 0.012;
    }

    // 3. Tower status (Normal sky blue -> Disruption amber droop -> Dark offline -> Recovery cyan)
    if (beaconMatRef.current) {
      if (p < 0.22) {
        beaconMatRef.current.color.copy(scratch.skyBlue);
        beaconMatRef.current.emissive.copy(scratch.skyBlue);
        beaconMatRef.current.emissiveIntensity = 1.2 + Math.sin(elapsed * 2) * 0.3;
      } else if (p < 0.46) {
        // Gentle slow pulse fade (<= 1.5Hz, accessibility safe)
        const brownout = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(elapsed * 6.5));
        beaconMatRef.current.color.copy(scratch.amber);
        beaconMatRef.current.emissive.copy(scratch.amber);
        beaconMatRef.current.emissiveIntensity = brownout * (1 - smoothstep(0.38, 0.46, p));
      } else if (p < 0.82) {
        beaconMatRef.current.color.copy(scratch.slate);
        beaconMatRef.current.emissive.copy(scratch.slate);
        beaconMatRef.current.emissiveIntensity = 0.05;
      } else {
        const rec = smoothstep(0.82, 0.94, p);
        beaconMatRef.current.color.lerpColors(scratch.cyan, scratch.skyBlue, rec);
        beaconMatRef.current.emissive.lerpColors(scratch.cyan, scratch.skyBlue, rec);
        beaconMatRef.current.emissiveIntensity = rec * 1.5;
      }
    }

    // Tower radial coverage rings active proportionally to healthyFactor
    towerWaveRefs.forEach((ref, idx) => {
      const m = ref.current;
      const mat = towerWaveMatRefs[idx].current;
      if (!m || !mat) return;
      const cycle = (elapsed * 0.3 + idx / 3) % 1;
      const scale = 0.5 + cycle * 4.4;
      m.scale.set(scale, scale, 1);
      mat.opacity = (1 - cycle) * 0.38 * healthyFactor;
    });

    // 4. Scene 3-4: Ground distress nodes & SignalBridge organizing requests via relay + cloud hub
    const distress = smoothstep(0.32, 0.45, p) * (1 - smoothstep(0.85, 0.96, p));
    const organize = smoothstep(0.5, 0.68, p);
    const rescued = smoothstep(0.82, 0.95, p);

    nodeMatRefs.forEach((matRef, i) => {
      const mat = matRef.current;
      if (!mat) return;
      if (rescued > 0.5) {
        mat.color.copy(scratch.green);
        mat.emissive.copy(scratch.green);
        mat.emissiveIntensity = 1.25;
      } else if (organize > i * 0.22) {
        mat.color.copy(i === 3 ? scratch.cyan : scratch.amber);
        mat.emissive.copy(i === 3 ? scratch.cyan : scratch.amber);
        mat.emissiveIntensity = 1.2;
      } else if (distress > 0.1) {
        mat.color.copy(scratch.red);
        mat.emissive.copy(scratch.red);
        mat.emissiveIntensity = 1.15 * distress;
      } else {
        mat.color.copy(scratch.skyBlue);
        mat.emissive.copy(scratch.skyBlue);
        mat.emissiveIntensity = 0.35;
      }
    });

    if (rippleRef.current && rippleMatRef.current) {
      rippleRef.current.visible = distress > 0.05;
      const rCycle = (elapsed * 0.55) % 1;
      rippleRef.current.scale.setScalar(1 + rCycle * 3.8);
      rippleMatRef.current.color.copy(rescued > 0.5 ? scratch.green : scratch.red);
      rippleMatRef.current.opacity = (1 - rCycle) * 0.55 * distress;
    }

    // Relay arcs opacity
    const arcAlpha = smoothstep(0.48, 0.6, p) * (1 - smoothstep(0.88, 0.99, p) * 0.5);
    relayLineRefs.forEach((lr) => {
      if (lr.current?.material) lr.current.material.opacity = arcAlpha * 0.72;
    });

    // Travelling structured packets in Scenes 4 & 5
    const packetsActive = p >= 0.48 && p <= 0.88;
    if (packetARef.current) {
      packetARef.current.visible = packetsActive;
      if (packetsActive) {
        const sub = ((elapsed * 0.35) % 1);
        if (sub < 0.33) {
          routes.relayA.curve.getPoint(sub * 3, packetARef.current.position);
        } else if (sub < 0.66) {
          routes.relayB.curve.getPoint((sub - 0.33) * 3, packetARef.current.position);
        } else {
          routes.relayC.curve.getPoint((sub - 0.66) * 3, packetARef.current.position);
        }
      }
    }
    if (packetBRef.current) {
      packetBRef.current.visible = p >= 0.54 && p <= 0.9;
      if (packetBRef.current.visible) {
        const sub = (elapsed * 0.42 + 0.3) % 1;
        if (sub < 0.55) {
          routes.toCloud.curve.getPoint(sub / 0.55, packetBRef.current.position);
        } else {
          routes.ctrlLink.curve.getPoint((sub - 0.55) / 0.45, packetBRef.current.position);
        }
      }
    }

    // Cloud Coordination Ring & Control Center Screen
    if (cloudRingRef.current && cloudCoreMatRef.current) {
      cloudRingRef.current.rotation.z += dt * 0.32;
      cloudCoreMatRef.current.emissiveIntensity = 0.25 + organize * 1.15;
    }

    const dispatchOn = smoothstep(0.65, 0.78, p);
    if (ctrlScreenMatRef.current && ctrlStatusMatRef.current) {
      ctrlScreenMatRef.current.emissiveIntensity = 0.2 + dispatchOn * 0.9;
      ctrlStatusMatRef.current.color.copy(rescued > 0.45 ? scratch.green : scratch.cyan);
      ctrlStatusMatRef.current.emissive.copy(rescued > 0.45 ? scratch.green : scratch.cyan);
      ctrlStatusMatRef.current.emissiveIntensity = 0.3 + dispatchOn * 1.3;
    }
    if (dispatchLineARef.current?.material) dispatchLineARef.current.material.opacity = dispatchOn * 0.55;
    if (dispatchLineBRef.current?.material) dispatchLineBRef.current.material.opacity = dispatchOn * 0.55;

    // 5. Response Craft glide toward stranded zones in Scene 5
    const craftProgress = smoothstep(0.66, 0.88, p);
    if (craftARef.current) {
      routes.boatPathA.getPoint(craftProgress, scratch.craftPos);
      routes.boatPathA.getPoint(Math.min(1, craftProgress + 0.02), scratch.craftAhead);
      craftARef.current.position.copy(scratch.craftPos);
      if (craftProgress > 0.02 && craftProgress < 0.98) {
        craftARef.current.lookAt(scratch.craftAhead);
      }
    }
    if (craftBRef.current) {
      routes.boatPathB.getPoint(craftProgress, scratch.craftPos);
      routes.boatPathB.getPoint(Math.min(1, craftProgress + 0.02), scratch.craftAhead);
      craftBRef.current.position.copy(scratch.craftPos);
      if (craftProgress > 0.02 && craftProgress < 0.98) {
        craftBRef.current.lookAt(scratch.craftAhead);
      }
    }

    // 6. Smooth spline camera movement (0..5 segments)
    const seg = p * (CAMERA_TRACK.length - 1);
    const k0 = Math.min(CAMERA_TRACK.length - 2, Math.floor(seg));
    const k1 = k0 + 1;
    const alpha = seg - k0;
    const eased = alpha * alpha * (3 - 2 * alpha);

    scratch.tgtPos.set(
      THREE.MathUtils.lerp(CAMERA_TRACK[k0].pos[0], CAMERA_TRACK[k1].pos[0], eased) + state.pointer.x * 0.25,
      THREE.MathUtils.lerp(CAMERA_TRACK[k0].pos[1], CAMERA_TRACK[k1].pos[1], eased) + state.pointer.y * 0.12,
      THREE.MathUtils.lerp(CAMERA_TRACK[k0].pos[2], CAMERA_TRACK[k1].pos[2], eased)
    );
    scratch.tgtLook.set(
      THREE.MathUtils.lerp(CAMERA_TRACK[k0].look[0], CAMERA_TRACK[k1].look[0], eased),
      THREE.MathUtils.lerp(CAMERA_TRACK[k0].look[1], CAMERA_TRACK[k1].look[1], eased),
      THREE.MathUtils.lerp(CAMERA_TRACK[k0].look[2], CAMERA_TRACK[k1].look[2], eased)
    );

    scratch.camPos.x = THREE.MathUtils.damp(scratch.camPos.x, scratch.tgtPos.x, 4.2, dt);
    scratch.camPos.y = THREE.MathUtils.damp(scratch.camPos.y, scratch.tgtPos.y, 4.2, dt);
    scratch.camPos.z = THREE.MathUtils.damp(scratch.camPos.z, scratch.tgtPos.z, 4.2, dt);

    scratch.camLook.x = THREE.MathUtils.damp(scratch.camLook.x, scratch.tgtLook.x, 4.8, dt);
    scratch.camLook.y = THREE.MathUtils.damp(scratch.camLook.y, scratch.tgtLook.y, 4.8, dt);
    scratch.camLook.z = THREE.MathUtils.damp(scratch.camLook.z, scratch.tgtLook.z, 4.8, dt);

    state.camera.position.copy(scratch.camPos);
    state.camera.lookAt(scratch.camLook);
  });

  return (
    <>
      <color attach="background" args={['#040A17']} />
      <fogExp2 ref={fogRef} attach="fog" args={['#051021', 0.032]} />

      <hemisphereLight args={['#38bdf8', '#020617', 0.45]} />
      <directionalLight ref={dirLightRef} position={[-6, 8, 5]} intensity={1.3} color="#bae6fd" />
      <pointLight position={[2, 4, 3]} intensity={0.9} color="#0ea5e9" />

      <RealisticTerrain />

      {/* Valley Buildings */}
      {FIELD_SHELTERS.map((b, i) => (
        <group key={i} position={b.pos}>
          <mesh>
            <boxGeometry args={b.size} />
            <meshStandardMaterial color="#102038" roughness={0.68} metalness={0.28} />
          </mesh>
          <mesh position={[0, b.size[1] * 0.5 + 0.02, 0]}>
            <boxGeometry args={[b.size[0] * 1.04, 0.04, b.size[2] * 1.04]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Rising & Receding Floodwater Surface */}
      <mesh ref={waterRef} position={[0, -0.45, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[32, 16]} />
        <meshStandardMaterial
          color="#062238"
          emissive="#07314f"
          emissiveIntensity={0.2}
          roughness={0.14}
          metalness={0.78}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Architectural Communication Tower */}
      <group position={TOWER_POS}>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[1.65, 0.18, 1.65]} />
          <meshStandardMaterial color="#1e293b" roughness={0.88} />
        </mesh>
        {towerGeometry.legs.map((leg, i) => (
          <mesh key={`sl-${i}`} position={leg.pos} quaternion={leg.quat}>
            <cylinderGeometry args={[0.026, 0.042, leg.len, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.72} roughness={0.32} />
          </mesh>
        ))}
        {towerGeometry.braces.map((br, i) => (
          <mesh key={`sb-${i}`} position={br.pos} quaternion={br.quat}>
            <cylinderGeometry args={[0.012, 0.012, br.len, 6]} />
            <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.38} />
          </mesh>
        ))}
        {[0, 2.09, 4.18].map((ang, i) => (
          <mesh key={`ant-${i}`} rotation={[0, ang, 0]} position={[Math.sin(ang) * 0.25, 4.05, Math.cos(ang) * 0.25]}>
            <boxGeometry args={[0.12, 0.5, 0.07]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.25} />
          </mesh>
        ))}
        <mesh position={[0, 4.58, 0]}>
          <sphereGeometry args={[0.075, 12, 12]} />
          <meshStandardMaterial ref={beaconMatRef} color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.2} />
        </mesh>
        <group position={[0, 4.15, 0]}>
          {[0, 1, 2].map((idx) => (
            <mesh key={`tw-${idx}`} ref={towerWaveRefs[idx]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.8, 0.85, 44]} />
              <meshBasicMaterial
                ref={towerWaveMatRefs[idx]}
                color="#38bdf8"
                transparent
                opacity={0.28}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Atmospheric Cloud Layer */}
      <group ref={cloudGroupRef} position={[0, 5.2, -3.5]}>
        {[-5, -1, 3.5].map((cx, i) => (
          <mesh key={i} position={[cx, i % 2 === 0 ? 0.2 : -0.1, (i - 1) * -0.8]} scale={[2.6, 0.65, 1.5]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial
              ref={i === 0 ? cloudMatRef : undefined}
              color="#0f233d"
              roughness={0.92}
              transparent
              opacity={0.26}
            />
          </mesh>
        ))}
      </group>

      {/* District Nodes + Ripple */}
      {DISTRICT_NODES.map((pos, idx) => (
        <mesh key={`dn-${idx}`} position={pos}>
          <sphereGeometry args={[0.1, 14, 14]} />
          <meshStandardMaterial
            ref={nodeMatRefs[idx]}
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={0.45}
          />
        </mesh>
      ))}
      <mesh ref={rippleRef} position={DISTRICT_NODES[0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.18, 0.24, 32]} />
        <meshBasicMaterial ref={rippleMatRef} color="#EF4444" transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>

      {/* SignalBridge Coordination Cloud Ring */}
      <group position={CLOUD_COORD_POS}>
        <mesh>
          <icosahedronGeometry args={[0.28, 1]} />
          <meshStandardMaterial
            ref={cloudCoreMatRef}
            color="#0ea5e9"
            emissive="#38bdf8"
            emissiveIntensity={0.3}
            metalness={0.45}
            roughness={0.25}
          />
        </mesh>
        <mesh ref={cloudRingRef} rotation={[Math.PI / 2.6, 0, 0]}>
          <torusGeometry args={[0.62, 0.022, 10, 48]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.65} />
        </mesh>
      </group>

      {/* Control Center Command Matrix */}
      <group position={CONTROL_HUB_POS} rotation={[0, -0.32, 0]}>
        <mesh>
          <boxGeometry args={[1.6, 0.95, 0.08]} />
          <meshStandardMaterial ref={ctrlScreenMatRef} color="#09162d" emissive="#1d4ed8" emissiveIntensity={0.2} />
        </mesh>
        <mesh position={[-0.22, 0.16, 0.05]}>
          <boxGeometry args={[0.85, 0.08, 0.02]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        <mesh position={[-0.28, -0.04, 0.05]}>
          <boxGeometry args={[0.72, 0.08, 0.02]} />
          <meshBasicMaterial color="#06b6d4" />
        </mesh>
        <mesh position={[0.48, 0, 0.06]}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial ref={ctrlStatusMatRef} color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* Geodesic Relay & Organization Arcs */}
      <Line ref={relayLineRefs[0]} points={routes.relayA.points} color="#F59E0B" lineWidth={1.8} transparent opacity={0} />
      <Line ref={relayLineRefs[1]} points={routes.relayB.points} color="#F59E0B" lineWidth={1.8} transparent opacity={0} />
      <Line ref={relayLineRefs[2]} points={routes.relayC.points} color="#38BDF8" lineWidth={2.0} transparent opacity={0} />
      <Line ref={relayLineRefs[3]} points={routes.toCloud.points} color="#38BDF8" lineWidth={2.0} transparent opacity={0} />
      <Line ref={dispatchLineARef} points={routes.ctrlLink.points} color="#06B6D4" lineWidth={1.8} transparent opacity={0} />
      <Line ref={dispatchLineBRef} points={[CONTROL_HUB_POS, DISTRICT_NODES[0]]} color="#22C55E" lineWidth={1.4} transparent opacity={0} />

      {/* Travelling Encrypted Capsules */}
      <mesh ref={packetARef} visible={false}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      <mesh ref={packetBRef} visible={false}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshBasicMaterial color="#bae6fd" />
      </mesh>

      {/* Two Realistic Rescue Response Craft / Vehicles */}
      {[craftARef, craftBRef].map((cRef, i) => (
        <group key={`craft-${i}`} ref={cRef} position={[2.8, -0.05, 2.2]}>
          <mesh>
            <boxGeometry args={[0.26, 0.12, 0.56]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.08, -0.05]}>
            <boxGeometry args={[0.2, 0.1, 0.24]} />
            <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.16, -0.05]}>
            <sphereGeometry args={[0.045, 10, 10]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.4} />
          </mesh>
        </group>
      ))}

      <RainSystem intensityRef={rainIntensityRef} />
    </>
  );
}

function StaticStoryFallback({ activeScene = 0, onSelectScene }) {
  const scene = STORY_SCENES[activeScene] || STORY_SCENES[0];
  return (
    <div
      className="relative flex w-full flex-col justify-between rounded-2xl border border-white/10 bg-[#060E1F] p-5 text-white shadow-glass"
      aria-label="SignalBridge 6-stage continuity sequence"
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
              className={`min-h-[28px] min-w-[28px] rounded-lg px-2 py-1 text-xs font-bold transition ${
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

      <svg viewBox="0 0 640 210" className="my-4 h-52 w-full rounded-xl bg-sb-obsidian/80 p-2" aria-hidden="true">
        <rect x="0" y="152" width="640" height="58" fill="#062238" opacity={activeScene >= 1 && activeScene <= 4 ? 0.9 : 0.45} />
        <line x1="115" y1="165" x2="128" y2="52" stroke="#64748b" strokeWidth="2.5" />
        <line x1="145" y1="165" x2="132" y2="52" stroke="#64748b" strokeWidth="2.5" />
        <circle cx="130" cy="48" r="5" fill={activeScene === 0 || activeScene === 5 ? '#38BDF8' : activeScene === 1 ? '#F59E0B' : '#334155'} />
        <path d="M210 140 Q315 60 415 110" fill="none" stroke="#F59E0B" strokeWidth="2" strokeOpacity={activeScene >= 3 ? 0.9 : 0.2} />
        <line x1="415" y1="110" x2="495" y2="62" stroke="#38BDF8" strokeWidth="2.2" strokeOpacity={activeScene >= 3 ? 0.9 : 0.2} />
        <rect x="520" y="42" width="84" height="46" rx="6" fill="#0D1B34" stroke={activeScene >= 4 ? '#22C55E' : '#334155'} strokeWidth="2" />
        <circle cx="210" cy="140" r="7" fill={activeScene === 2 ? '#EF4444' : activeScene >= 5 ? '#22C55E' : '#38BDF8'} />
        <circle cx="495" cy="62" r="10" fill={activeScene >= 3 ? '#0EA5E9' : '#1E293B'} />
      </svg>

      <div className="rounded-xl border border-white/10 bg-[#0A162D] p-4">
        <p className="text-sm font-bold text-white">{scene.title}</p>
        <p className="mt-1 text-xs text-slate-300">{scene.caption}</p>
        <p className="mt-2 text-xs font-medium text-sky-300">{scene.tamil}</p>
      </div>
    </div>
  );
}

export default function HeroNetwork3D({
  progressRef: externalProgressRef = null,
  activeScene: controlledScene,
  onSceneChange,
  onSelectScene,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [webglReady, setWebglReady] = useState(() => detectWebGLSupport());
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
    <div className="relative h-[64vh] min-h-[430px] max-h-[680px] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#040A17] shadow-glass">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: CAMERA_TRACK[0].pos, fov: 44, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setWebglReady(false);
          });
        }}
      >
        <ContinuousStoryWorld progressRef={progressRef} onSceneChange={handleSceneChange} />
      </Canvas>

      {/* Top Minimal Chapter Bar */}
      <div className="pointer-events-none absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#040A17]/80 px-3.5 py-1.5 text-[11px] font-bold tracking-wide text-white backdrop-blur-md">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: scene.accent }} />
          {scene.tag}
        </span>

        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-white/15 bg-[#040A17]/80 p-1 backdrop-blur-md">
          {STORY_SCENES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleJumpScene(idx)}
              className={`min-h-[28px] min-w-[28px] rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                activeScene === idx
                  ? 'bg-sb-blue text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
              aria-label={`Jump to scene ${item.id}: ${item.title}`}
            >
              0{item.id}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Editorial Narrative Overlay */}
      <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/15 bg-[#040A17]/90 px-5 py-3.5 text-white backdrop-blur-xl">
        <div className="flex flex-col justify-between gap-2 md:flex-row md:items-center">
          <div>
            <h3 className="text-sm font-extrabold tracking-tight text-white sm:text-base">
              {scene.title}
            </h3>
            <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              {scene.caption}
            </p>
          </div>
          <p className="text-xs font-medium text-sky-300 md:text-right">{scene.tamil}</p>
        </div>
      </div>
    </div>
  );
}
