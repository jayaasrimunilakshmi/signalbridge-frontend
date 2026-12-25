import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';

const HERO_CAMERA_VIEWS = {
  overview: { pos: [-1.4, 2.75, 8.8], look: [1.3, 2.45, -1.0] },
  tower: { pos: [-0.45, 4.45, 3.65], look: [1.95, 4.5, -1.2] },
  relay: { pos: [-4.2, 2.2, 5.4], look: [-0.2, 1.55, 0.1] },
};

const CLOUD_BANKS = [
  { pos: [-5.5, 6.2, -7.5], scale: [3.2, 0.72, 1.6], puffs: [[-0.9, 0.05, 0.2], [0, 0.22, 0], [1.0, -0.04, -0.2]] },
  { pos: [1.8, 6.8, -8.5], scale: [3.6, 0.85, 1.8], puffs: [[-1.1, 0, 0.15], [0.1, 0.28, 0], [1.2, 0.05, -0.1]] },
  { pos: [6.4, 5.9, -6.2], scale: [2.8, 0.68, 1.5], puffs: [[-0.8, 0.04, 0], [0.15, 0.2, 0.1], [0.95, -0.02, -0.1]] },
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

function getTerrainHeight(x, z) {
  // Sculpt realistic coastal ridge + valley basin + elevated tower knoll at (1.9, -1.2)
  const distantMountains = Math.max(0, (-z - 3.5) * 0.34) * (1 + 0.35 * Math.sin(x * 0.38));
  const rollingHills =
    Math.sin(x * 0.28 + 0.4) * Math.cos(z * 0.25) * 0.52 +
    Math.sin(x * 0.62 - z * 0.48) * 0.16;
  const distToTowerKnoll = Math.hypot(x - 1.9, z + 1.2);
  const towerKnoll = Math.exp(-(distToTowerKnoll * distToTowerKnoll) / 5.5) * 1.15;
  const distToRelayOutcrop = Math.hypot(x + 2.6, z - 1.3);
  const relayOutcrop = Math.exp(-(distToRelayOutcrop * distToRelayOutcrop) / 4.2) * 0.65;
  const riverChannel = Math.exp(-Math.pow(z - 0.15 * Math.sin(x * 0.4), 2) / 3.4) * -0.78;
  return distantMountains + rollingHills + towerKnoll + relayOutcrop + riverChannel - 0.38;
}

function computeStrutTransform(a, b) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const mid = start.clone().add(end).multiplyScalar(0.5);
  const dir = end.clone().sub(start);
  const len = dir.length();
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.normalize()
  );
  return { position: [mid.x, mid.y, mid.z], quaternion: quat, length: len };
}

function TerrainEnvironment() {
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(44, 40, 68, 64);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const lowCol = new THREE.Color('#071324');
    const midCol = new THREE.Color('#0d1f36');
    const highCol = new THREE.Color('#162c47');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const t = Math.min(1, Math.max(0, (y + 0.9) / 2.6));
      if (t < 0.45) {
        tmp.lerpColors(lowCol, midCol, t / 0.45);
      } else {
        tmp.lerpColors(midCol, highCol, (t - 0.45) / 0.55);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => () => terrainGeo.dispose(), [terrainGeo]);

  return (
    <group>
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.88} metalness={0.12} />
      </mesh>

      {/* Reflective floodwater channel sitting naturally inside the valley contours */}
      <mesh position={[0, -0.34, 0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[44, 16]} />
        <meshStandardMaterial
          color="#062238"
          emissive="#072c46"
          emissiveIntensity={0.18}
          roughness={0.14}
          metalness={0.8}
          transparent
          opacity={0.82}
        />
      </mesh>

      {/* Distant regional relay ridge silhouette */}
      <group position={[-6.4, getTerrainHeight(-6.4, -4.6) + 0.1, -4.6]}>
        <mesh position={[0, 0.75, 0]}>
          <cylinderGeometry args={[0.04, 0.11, 1.5, 6]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.55, 0]}>
          <sphereGeometry args={[0.06, 10, 10]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.2} />
        </mesh>
      </group>
    </group>
  );
}

function ArchitecturalTower({ position }) {
  const signalRingRefs = [useRef(), useRef(), useRef()];
  const ringMatRefs = [useRef(), useRef(), useRef()];
  const beaconMatRef = useRef();

  const structure = useMemo(() => {
    const height = 5.2;
    const baseHalf = 0.62;
    const topHalf = 0.18;
    const tiers = 6;
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];

    const getCornerAt = (tierFraction, corner) => {
      const r = THREE.MathUtils.lerp(baseHalf, topHalf, tierFraction);
      return [corner[0] * r, tierFraction * height, corner[1] * r];
    };

    const legs = corners.map((c) =>
      computeStrutTransform(getCornerAt(0, c), getCornerAt(1, c))
    );

    const braces = [];
    for (let t = 0; t < tiers; t += 1) {
      const f0 = t / tiers;
      const f1 = (t + 1) / tiers;
      for (let side = 0; side < 4; side += 1) {
        const cA = corners[side];
        const cB = corners[(side + 1) % 4];
        const a0 = getCornerAt(f0, cA);
        const b0 = getCornerAt(f0, cB);
        const a1 = getCornerAt(f1, cA);
        const b1 = getCornerAt(f1, cB);
        braces.push(computeStrutTransform(a1, b1));
        braces.push(computeStrutTransform(a0, b1));
        braces.push(computeStrutTransform(b0, a1));
      }
    }

    return { legs, braces, height };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (beaconMatRef.current) {
      // Gentle breathing warning light (well below 1 Hz for visual comfort)
      const glow = 0.65 + 0.55 * Math.sin(t * 2.2);
      beaconMatRef.current.emissiveIntensity = glow;
    }
    signalRingRefs.forEach((ref, idx) => {
      const mesh = ref.current;
      const mat = ringMatRefs[idx].current;
      if (!mesh || !mat) return;
      const phase = (t * 0.28 + idx / 3) % 1;
      const scale = 0.45 + phase * 4.8;
      mesh.scale.set(scale, scale, 1);
      mat.opacity = (1 - phase) * 0.34;
    });
  });

  const sectorAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];

  return (
    <group position={position}>
      {/* Reinforced Concrete Foundation Pad */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[2.1, 0.22, 2.1]} />
        <meshStandardMaterial color="#1e293b" roughness={0.9} metalness={0.08} />
      </mesh>

      {/* BTS Telecom Equipment Shelter */}
      <group position={[-0.72, 0.44, 0.55]}>
        <mesh>
          <boxGeometry args={[0.78, 0.55, 0.56]} />
          <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.35} />
        </mesh>
        <mesh position={[0.395, 0.08, 0]}>
          <boxGeometry args={[0.02, 0.06, 0.22]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.1} />
        </mesh>
      </group>

      {/* Primary Tapered Steel Lattice Legs */}
      {structure.legs.map((leg, i) => (
        <mesh key={`leg-${i}`} position={leg.position} quaternion={leg.quaternion}>
          <cylinderGeometry args={[0.032, 0.048, leg.length, 8]} />
          <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.32} />
        </mesh>
      ))}

      {/* Horizontal Ring Girts & Cross K-Bracing */}
      {structure.braces.map((brace, i) => (
        <mesh key={`brace-${i}`} position={brace.position} quaternion={brace.quaternion}>
          <cylinderGeometry args={[0.014, 0.014, brace.length, 6]} />
          <meshStandardMaterial color="#475569" metalness={0.68} roughness={0.38} />
        </mesh>
      ))}

      {/* Central Feeder Waveguide Cable Conduit */}
      <mesh position={[0, structure.height * 0.48, 0]}>
        <cylinderGeometry args={[0.045, 0.055, structure.height * 0.94, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.45} />
      </mesh>

      {/* Steel Maintenance Decks */}
      {[3.45, 4.72].map((deckY, idx) => (
        <group key={`deck-${idx}`} position={[0, deckY, 0]}>
          <mesh>
            <cylinderGeometry args={[idx === 0 ? 0.44 : 0.34, idx === 0 ? 0.44 : 0.34, 0.05, 12]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[idx === 0 ? 0.43 : 0.33, 0.012, 8, 24]} />
            <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Directional 5G/LTE Sector Panel Antennas (3-sector crown) */}
      <group position={[0, 4.88, 0]}>
        {sectorAngles.map((ang, idx) => (
          <group key={`sector-${idx}`} rotation={[0, ang, 0]}>
            <mesh position={[0, 0, 0.36]}>
              <boxGeometry args={[0.16, 0.62, 0.085]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.38} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0, 0.22]}>
              <boxGeometry args={[0.04, 0.06, 0.24]} />
              <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Parabolic Microwave Backhaul Dishes */}
      <group position={[-0.28, 3.85, -0.05]} rotation={[0.12, -0.7, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.32, 0.11, 0.14, 18]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.3} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.22, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      <group position={[0.25, 4.18, 0.16]} rotation={[-0.08, 2.25, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.26, 0.09, 0.12, 16]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.4} />
        </mesh>
      </group>

      {/* Crown Mast + Aviation Obstruction Beacon */}
      <mesh position={[0, 5.48, 0]}>
        <cylinderGeometry args={[0.018, 0.04, 0.7, 8]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 5.84, 0]}>
        <sphereGeometry args={[0.068, 12, 12]} />
        <meshStandardMaterial
          ref={beaconMatRef}
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={1.1}
        />
      </mesh>

      {/* Atmospheric Radial Signal Waves */}
      <group position={[0, 4.92, 0]}>
        {[0, 1, 2].map((idx) => (
          <mesh key={`sig-${idx}`} ref={signalRingRefs[idx]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.88, 0.92, 48]} />
            <meshBasicMaterial
              ref={ringMatRefs[idx]}
              color="#38bdf8"
              transparent
              opacity={0.25}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function AtmosphericRain({ stormActive }) {
  const rainRef = useRef();
  const count = 210;

  const { geometry, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 6);
    const vel = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const x = (Math.random() - 0.5) * 20;
      const y = Math.random() * 8.5;
      const z = (Math.random() - 0.5) * 14;
      const idx = i * 6;
      positions[idx] = x;
      positions[idx + 1] = y;
      positions[idx + 2] = z;
      positions[idx + 3] = x - 0.08;
      positions[idx + 4] = y - 0.36;
      positions[idx + 5] = z;
      vel[i] = 5.4 + Math.random() * 3.0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, speeds: vel };
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    if (!rainRef.current) return;
    const dt = Math.min(delta, 0.05);
    const speedFactor = stormActive ? 1 : 0.38;
    const posAttr = rainRef.current.geometry.attributes.position;
    const arr = posAttr.array;

    for (let i = 0; i < count; i += 1) {
      const idx = i * 6;
      const dy = speeds[i] * speedFactor * dt;
      const dx = dy * 0.22;
      arr[idx] -= dx;
      arr[idx + 1] -= dy;
      arr[idx + 3] -= dx;
      arr[idx + 4] -= dy;
      if (arr[idx + 1] < -0.5) {
        const nx = (Math.random() - 0.5) * 20;
        const ny = 7.6 + Math.random() * 1.4;
        arr[idx] = nx;
        arr[idx + 1] = ny;
        arr[idx + 3] = nx - 0.08;
        arr[idx + 4] = ny - 0.36;
      }
    }
    posAttr.needsUpdate = true;
  });

  return (
    <lineSegments ref={rainRef} geometry={geometry}>
      <lineBasicMaterial
        color="#93c5fd"
        transparent
        opacity={stormActive ? 0.3 : 0.1}
      />
    </lineSegments>
  );
}

function HeroWorldScene({ viewMode, stormActive, pointerRef }) {
  const cloudGroupRef = useRef();
  const packetRef = useRef();
  const boatRef = useRef();
  const vehicleBeaconRef = useRef();
  const citizenBeaconMatRefs = [useRef(), useRef()];

  const camState = useMemo(
    () => ({
      pos: new THREE.Vector3(...HERO_CAMERA_VIEWS.overview.pos),
      look: new THREE.Vector3(...HERO_CAMERA_VIEWS.overview.look),
      targetPos: new THREE.Vector3(),
      targetLook: new THREE.Vector3(),
      packetVec: new THREE.Vector3(),
    }),
    []
  );

  const linkCurve = useMemo(() => {
    const towerY = getTerrainHeight(1.9, -1.2) + 4.1;
    const stationY = getTerrainHeight(-2.6, 1.3) + 0.72;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(1.9, towerY, -1.2),
      new THREE.Vector3(-0.35, 3.6, 0.2),
      new THREE.Vector3(-2.6, stationY, 1.3)
    );
    return {
      curve,
      points: curve.getPoints(28).map((v) => [v.x, v.y, v.z]),
    };
  }, []);

  const valleyRelayCurve = useMemo(() => {
    const towerDishY = getTerrainHeight(1.9, -1.2) + 3.85;
    const ridgeY = getTerrainHeight(-6.4, -4.6) + 1.6;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(1.9, towerDishY, -1.2),
      new THREE.Vector3(-2.2, 4.9, -3.1),
      new THREE.Vector3(-6.4, ridgeY, -4.6)
    );
    return curve.getPoints(24).map((v) => [v.x, v.y, v.z]);
  }, []);

  const citizenSosCurve = useMemo(() => {
    const houseY = 0.28;
    const stationY = getTerrainHeight(-2.6, 1.3) + 0.7;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.15, houseY, 0.85),
      new THREE.Vector3(-1.2, 1.4, 1.15),
      new THREE.Vector3(-2.6, stationY, 1.3)
    );
    return curve.getPoints(20).map((v) => [v.x, v.y, v.z]);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const preset = HERO_CAMERA_VIEWS[viewMode] || HERO_CAMERA_VIEWS.overview;

    if (cloudGroupRef.current) {
      cloudGroupRef.current.position.x = Math.sin(t * 0.08) * 0.75;
    }

    if (packetRef.current) {
      const cycle = (t * 0.34) % 1;
      linkCurve.curve.getPoint(cycle, camState.packetVec);
      packetRef.current.position.copy(camState.packetVec);
    }

    if (boatRef.current) {
      boatRef.current.position.x = -0.9 + Math.sin(t * 0.24) * 0.75;
      boatRef.current.position.y = -0.31 + Math.sin(t * 1.4) * 0.015;
    }

    if (vehicleBeaconRef.current) {
      vehicleBeaconRef.current.emissiveIntensity = 0.85 + 0.75 * Math.sin(t * 2.4);
    }

    citizenBeaconMatRefs.forEach((matRef, idx) => {
      if (matRef.current) {
        matRef.current.emissiveIntensity = 0.75 + 0.75 * Math.sin(t * 2.1 + idx * 1.3);
      }
    });

    camState.targetPos.set(
      preset.pos[0] + pointerRef.current.x * 0.55 + Math.sin(t * 0.22) * 0.16,
      preset.pos[1] - pointerRef.current.y * 0.28 + Math.cos(t * 0.18) * 0.08,
      preset.pos[2]
    );
    camState.targetLook.set(
      preset.look[0] + pointerRef.current.x * 0.22,
      preset.look[1] - pointerRef.current.y * 0.14,
      preset.look[2]
    );

    camState.pos.x = THREE.MathUtils.damp(camState.pos.x, camState.targetPos.x, 3.2, dt);
    camState.pos.y = THREE.MathUtils.damp(camState.pos.y, camState.targetPos.y, 3.2, dt);
    camState.pos.z = THREE.MathUtils.damp(camState.pos.z, camState.targetPos.z, 3.2, dt);

    camState.look.x = THREE.MathUtils.damp(camState.look.x, camState.targetLook.x, 3.8, dt);
    camState.look.y = THREE.MathUtils.damp(camState.look.y, camState.targetLook.y, 3.8, dt);
    camState.look.z = THREE.MathUtils.damp(camState.look.z, camState.targetLook.z, 3.8, dt);

    state.camera.position.copy(camState.pos);
    state.camera.lookAt(camState.look);
  });

  const towerBaseY = getTerrainHeight(1.9, -1.2);
  const stationBaseY = getTerrainHeight(-2.6, 1.3);

  return (
    <>
      <color attach="background" args={['#030916']} />
      <fogExp2 attach="fog" args={[stormActive ? '#050e1d' : '#061224', stormActive ? 0.046 : 0.032]} />

      <hemisphereLight args={['#7dd3fc', '#020617', 0.62]} />
      <directionalLight position={[-6, 9, 5]} intensity={1.75} color="#e0f2fe" />
      <directionalLight position={[5, 4, -5]} intensity={1.0} color="#0ea5e9" />
      <pointLight position={[1.9, towerBaseY + 5.1, -1.2]} intensity={2.1} distance={11} color="#38bdf8" />

      <TerrainEnvironment />
      <ArchitecturalTower position={[1.9, towerBaseY, -1.2]} />

      {/* Valley Emergency Coordination Node / Field Shelter */}
      <group position={[-2.6, stationBaseY + 0.14, 1.3]} rotation={[0, 0.45, 0]}>
        <mesh>
          <boxGeometry args={[0.92, 0.34, 0.62]} />
          <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.19, 0]}>
          <boxGeometry args={[0.98, 0.05, 0.68]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0.32, 0.42, 0.16]}>
          <cylinderGeometry args={[0.015, 0.02, 0.45, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0.32, 0.66, 0.16]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.4} />
        </mesh>
      </group>

      {/* Emergency Response Vehicle (Ambulance / Police Command Unit) on High Shoulder */}
      <group position={[-3.6, getTerrainHeight(-3.6, 2.05) + 0.18, 2.05]} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[0.78, 0.24, 0.36]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.35} roughness={0.35} />
        </mesh>
        <mesh position={[0.3, 0.04, 0]}>
          <boxGeometry args={[0.24, 0.17, 0.33]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.4} roughness={0.35} />
        </mesh>
        <mesh position={[0.05, 0.23, 0]}>
          <boxGeometry args={[0.22, 0.05, 0.26]} />
          <meshStandardMaterial
            ref={vehicleBeaconRef}
            color="#38bdf8"
            emissive="#ef4444"
            emissiveIntensity={1.1}
          />
        </mesh>
      </group>

      {/* Partially Submerged Flooded Homes with Citizen SOS Beacons */}
      {[
        { pos: [0.15, -0.18, 0.85], rot: 0.2, beaconIdx: 0 },
        { pos: [2.6, -0.16, 1.45], rot: -0.3, beaconIdx: 1 },
      ].map((home) => (
        <group key={home.beaconIdx} position={home.pos} rotation={[0, home.rot, 0]}>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.72, 0.34, 0.56]} />
            <meshStandardMaterial color="#1e293b" metalness={0.2} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.36, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.48, 0.22, 4]} />
            <meshStandardMaterial color="#334155" metalness={0.3} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial
              ref={citizenBeaconMatRefs[home.beaconIdx]}
              color="#f87171"
              emissive="#ef4444"
              emissiveIntensity={1.3}
            />
          </mesh>
        </group>
      ))}

      {/* Swift-Water Rescue Boat & Crew navigating flood channel */}
      <group ref={boatRef} position={[-0.9, -0.31, 0.55]} rotation={[0, 0.28, 0]}>
        <mesh>
          <boxGeometry args={[0.68, 0.11, 0.32]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.2} roughness={0.5} />
        </mesh>
        {[-0.12, 0.12].map((bx, i) => (
          <group key={i} position={[bx, 0.11, 0]}>
            <mesh>
              <cylinderGeometry args={[0.04, 0.05, 0.14, 8]} />
              <meshStandardMaterial color="#f97316" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <sphereGeometry args={[0.036, 8, 8]} />
              <meshStandardMaterial color="#fef08a" roughness={0.4} />
            </mesh>
          </group>
        ))}
        <mesh position={[0.31, 0.08, 0]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* Atmospheric Cloud Layers */}
      <group ref={cloudGroupRef}>
        {CLOUD_BANKS.map((bank, idx) => (
          <group key={idx} position={bank.pos} scale={bank.scale}>
            {bank.puffs.map((offset, j) => (
              <mesh key={j} position={offset}>
                <sphereGeometry args={[1.15, 16, 12]} />
                <meshStandardMaterial
                  color="#0f233d"
                  emissive="#1e3a5f"
                  emissiveIntensity={0.22}
                  roughness={0.95}
                  transparent
                  opacity={stormActive ? 0.56 : 0.32}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Subtle Signal Transmission Trails */}
      <Line points={linkCurve.points} color="#38bdf8" lineWidth={1.6} transparent opacity={0.42} />
      <Line points={valleyRelayCurve} color="#0ea5e9" lineWidth={1.2} transparent opacity={0.28} />
      <Line points={citizenSosCurve} color="#f59e0b" lineWidth={1.4} transparent opacity={0.45} />

      {/* Travelling Encrypted Telemetry Capsule */}
      <mesh ref={packetRef}>
        <sphereGeometry args={[0.075, 12, 12]} />
        <meshBasicMaterial color="#e0f2fe" />
      </mesh>

      <AtmosphericRain stormActive={stormActive} />
    </>
  );
}

function StaticHeroFallback() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#030712] via-[#07152a] to-[#0b2340]">
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-80"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="towerGlow" cx="72%" cy="32%" r="45%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#030712" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="720" fill="url(#towerGlow)" />
        <path d="M0 540 Q320 480 620 535 T1200 500 L1200 720 L0 720 Z" fill="#07162b" />
        <path d="M0 585 Q420 560 820 595 T1200 570 L1200 720 L0 720 Z" fill="#051e34" opacity="0.8" />
        {/* Architectural Tower Silhouette */}
        <g stroke="#64748b" strokeWidth="2.5" fill="none">
          <line x1="855" y1="530" x2="885" y2="160" />
          <line x1="945" y1="530" x2="915" y2="160" />
          <line x1="862" y1="450" x2="938" y2="450" />
          <line x1="868" y1="365" x2="932" y2="365" />
          <line x1="875" y1="280" x2="925" y2="280" />
          <line x1="882" y1="200" x2="918" y2="200" />
          <line x1="900" y1="125" x2="900" y2="160" stroke="#94a3b8" />
        </g>
        <circle cx="900" cy="122" r="5" fill="#38bdf8" />
        <circle cx="900" cy="180" r="64" fill="none" stroke="#38bdf8" strokeOpacity="0.22" strokeWidth="1.5" />
        <circle cx="900" cy="180" r="118" fill="none" stroke="#38bdf8" strokeOpacity="0.14" strokeWidth="1.5" />
        <path d="M900 185 Q650 280 420 530" fill="none" stroke="#38bdf8" strokeOpacity="0.35" strokeDasharray="6 6" />
      </svg>
    </div>
  );
}

export default function HeroTowerEnvironment3D({
  viewMode = 'overview',
  stormActive = true,
  pointerRef: externalPointerRef,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [webglReady, setWebglReady] = useState(() => detectWebGLSupport());
  const localPointerRef = useRef({ x: 0, y: 0 });
  const pointerRef = externalPointerRef || localPointerRef;

  if (!webglReady || prefersReducedMotion) {
    return <StaticHeroFallback />;
  }

  return (
    <div className="relative h-full w-full">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: HERO_CAMERA_VIEWS.overview.pos, fov: 44, near: 0.1, far: 80 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setWebglReady(false);
          });
        }}
      >
        <HeroWorldScene viewMode={viewMode} stormActive={stormActive} pointerRef={pointerRef} />
      </Canvas>
    </div>
  );
}
