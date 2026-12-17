import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Grid,
  Lightformer,
  RoundedBox,
} from '@react-three/drei';
import * as THREE from 'three';
import {RANKS, SCENES, W, H, barH, clamp01, lerp, pop, prog} from '../lib';

/* ---------- procedural canvas textures ---------- */
const textTexture = (text: string, fg: string, bg: string) => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = fg;
  g.lineWidth = 6;
  g.strokeRect(14, 14, 228, 228);
  g.fillStyle = fg;
  g.font = '800 150px Inter, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 138);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
};

const hexTexture = (stroke: string, bg: string) => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = stroke;
  g.lineWidth = 3;
  const r = 21;
  const w = Math.sqrt(3) * r;
  for (let row = -1; row < 9; row++) {
    for (let col = -1; col < 9; col++) {
      const cx = col * w + (row % 2 ? w / 2 : 0);
      const cy = row * r * 1.5;
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        const x = cx + r * Math.cos(a);
        const y = cy + r * Math.sin(a);
        i === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.closePath();
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
};

/* ---------- camera rig: unique move per scene (§5.3) ---------- */
type CamKey = {pos: [number, number, number]; zoom: number; lookY: number};
const CAMS: Array<{t0: number; t1: number; from: CamKey; to: CamKey}> = [
  // hook: dolly-in (zoom) + slight orbit
  {t0: 0, t1: 8.02, from: {pos: [9, 7.5, 9], zoom: 92, lookY: 0.9}, to: {pos: [7.6, 6.4, 8.6], zoom: 118, lookY: 1.0}},
  // dyneema: orbit swing
  {t0: 8.02, t1: 16.86, from: {pos: [8.8, 6.2, 6.4], zoom: 122, lookY: 1.0}, to: {pos: [6.2, 6.8, 9.0], zoom: 126, lookY: 1.05}},
  // bnnt: tracking pan (lateral slide)
  {t0: 16.86, t1: 24.98, from: {pos: [6.4, 6.6, 9.2], zoom: 124, lookY: 1.0}, to: {pos: [9.4, 6.0, 6.8], zoom: 128, lookY: 1.1}},
  // cnt: tilt-up (camera drops, look rises)
  {t0: 24.98, t1: 33.5, from: {pos: [8.6, 8.6, 8.6], zoom: 120, lookY: 0.7}, to: {pos: [8.2, 5.6, 8.8], zoom: 130, lookY: 1.5}},
  // graphene: crane rise
  {t0: 33.5, t1: 42.8, from: {pos: [8.4, 5.2, 8.4], zoom: 126, lookY: 1.2}, to: {pos: [7.8, 9.0, 7.8], zoom: 122, lookY: 1.1}},
  // carbyne: push-in zoom through
  {t0: 42.8, t1: 56.1, from: {pos: [8.8, 7.0, 8.8], zoom: 112, lookY: 1.1}, to: {pos: [7.4, 6.2, 8.2], zoom: 140, lookY: 1.25}},
  // cta: pull-back reveal
  {t0: 56.1, t1: 60.6, from: {pos: [7.6, 6.4, 8.4], zoom: 128, lookY: 1.1}, to: {pos: [9.2, 7.8, 9.2], zoom: 104, lookY: 1.0}},
];

const CameraRig: React.FC<{t: number}> = ({t}) => {
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  const seg = CAMS.find((c) => t >= c.t0 && t < c.t1) ?? CAMS[CAMS.length - 1];
  const p = prog(t, seg.t0, seg.t1);
  const drift = Math.sin(t * 0.5) * 0.12;
  camera.position.set(
    lerp(seg.from.pos[0], seg.to.pos[0], p) + drift,
    lerp(seg.from.pos[1], seg.to.pos[1], p),
    lerp(seg.from.pos[2], seg.to.pos[2], p),
  );
  camera.zoom = lerp(seg.from.zoom, seg.to.zoom, p);
  camera.lookAt(0, lerp(seg.from.lookY, seg.to.lookY, p), 0);
  camera.updateProjectionMatrix();
  return null;
};

/* ---------- shared pieces ---------- */
const Plinth: React.FC<{color: string; t: number; t0: number}> = ({color, t, t0}) => {
  const s = pop(t, t0, 0.5);
  return (
    <group scale={[s, s, s]}>
      <RoundedBox args={[4.6, 0.42, 4.6]} radius={0.09} position={[0, 0.21, 0]} receiveShadow castShadow>
        <meshStandardMaterial color="#1B1E24" roughness={0.55} metalness={0.25} />
      </RoundedBox>
      <RoundedBox args={[4.72, 0.1, 4.72]} radius={0.04} position={[0, 0.05, 0]}>
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.3} emissive={color} emissiveIntensity={0.35} />
      </RoundedBox>
    </group>
  );
};

/** Hinged rank tile flipping open at scene start. */
const HingedTile: React.FC<{n: number; color: string; t: number; t0: number; position: [number, number, number]; scale?: number}> = ({
  n, color, t, t0, position, scale = 1,
}) => {
  const tex = useMemo(() => textTexture(`#${n}`, '#FFFFFF', color), [n, color]);
  const p = prog(t, t0 + 0.15, t0 + 0.85);
  const angle = lerp(-Math.PI / 2 + 0.12, -0.32, p); // lying flat -> flipped open, leaning back
  return (
    <group position={position} scale={[scale, scale, scale]}>
      {/* hinge base */}
      <RoundedBox args={[1.15, 0.14, 0.3]} radius={0.05} position={[0, 0.07, 0]} castShadow>
        <meshStandardMaterial color="#262B33" roughness={0.4} metalness={0.6} />
      </RoundedBox>
      <group position={[0, 0.14, -0.05]} rotation={[angle, 0, 0]}>
        <RoundedBox args={[1.1, 1.1, 0.12]} radius={0.06} position={[0, 0.55, 0]} castShadow>
          <meshStandardMaterial color={color} roughness={0.35} metalness={0.2} emissive={color} emissiveIntensity={0.18} />
        </RoundedBox>
        <mesh position={[0, 0.55, 0.065]}>
          <planeGeometry args={[1.02, 1.02]} />
          <meshStandardMaterial map={tex} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
};

/** 3D GPa bar column; grows so full height lands on the spoken number. */
const BarColumn: React.FC<{
  gpa: number; color: string; t: number; trigger: number; position: [number, number, number];
  ghost?: boolean;
}> = ({gpa, color, t, trigger, position, ghost}) => {
  const target = barH(gpa);
  const p = t >= trigger ? 1 : prog(t, trigger - 0.55, trigger) * 0.97;
  const h = Math.max(0.06, target * p);
  return (
    <group position={position}>
      <RoundedBox args={[0.62, h, 0.62]} radius={0.07} position={[0, h / 2, 0]} castShadow>
        <meshStandardMaterial
          color={color}
          roughness={0.28}
          metalness={0.35}
          emissive={color}
          emissiveIntensity={ghost ? 0.08 : 0.42}
          transparent={ghost}
          opacity={ghost ? 0.4 : 1}
        />
      </RoundedBox>
      <mesh position={[0, h + 0.09, 0]}>
        <sphereGeometry args={[0.11, 24, 24]} />
        <meshStandardMaterial color="#FFFFFF" emissive={color} emissiveIntensity={1.6} roughness={0.2} />
      </mesh>
      {/* steel baseline mini-column */}
      <RoundedBox args={[0.3, barH(2), 0.3]} radius={0.04} position={[0.62, barH(2) / 2, 0.35]} castShadow>
        <meshStandardMaterial color="#8A919C" roughness={0.35} metalness={0.85} />
      </RoundedBox>
    </group>
  );
};

const TubeBundle: React.FC<{
  t: number; t0: number; body: string; stroke: string; rim: string; highlightAt?: number;
}> = ({t, t0, body, stroke, rim, highlightAt}) => {
  const tex = useMemo(() => hexTexture(stroke, body), [stroke, body]);
  const tubes: Array<[number, number, number]> = [
    [0, 0, 2.5], [-0.62, 0.3, 2.1], [0.62, 0.3, 2.25], [-0.35, -0.55, 1.9],
    [0.38, -0.52, 2.05], [0, 0.68, 1.75], [-0.68, -0.35, 1.6],
  ];
  return (
    <group>
      {tubes.map(([x, z, h], i) => {
        const rise = prog(t, t0 + i * 0.09, t0 + 0.7 + i * 0.09);
        const hh = h * rise;
        const hot = highlightAt !== undefined && i === 0 && t >= highlightAt;
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, hh / 2, 0]} castShadow>
              <cylinderGeometry args={[0.3, 0.3, Math.max(hh, 0.01), 36, 1, true]} />
              <meshStandardMaterial
                map={tex}
                roughness={0.32}
                metalness={0.45}
                side={THREE.DoubleSide}
                emissive={hot ? rim : '#000000'}
                emissiveIntensity={hot ? 0.55 : 0}
              />
            </mesh>
            <mesh position={[0, hh, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.3, 0.045, 14, 40]} />
              <meshStandardMaterial color={rim} roughness={0.25} metalness={0.6} emissive={rim} emissiveIntensity={0.5} />
            </mesh>
            <mesh position={[0, hh - 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.28, 32]} />
              <meshStandardMaterial color="#05070A" roughness={0.9} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/* ---------- dioramas ---------- */
const HookScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.hook;
  const steelP = prog(t, S.steel - 0.4, S.steel + 0.3);
  const laugh = t >= S.laugh ? Math.abs(Math.sin((t - S.laugh) * 9)) * Math.exp(-(t - S.laugh) * 1.4) * 0.16 : 0;
  const pull = prog(t, S.ranked, S.ranked + 0.9);
  return (
    <group>
      <Plinth color="#3B82F6" t={t} t0={0.1} />
      {/* steel block + tiny column */}
      <group position={[-0.9, 0.42, 0.4]}>
        <RoundedBox args={[1.5, 0.9, 1.5]} radius={0.08} position={[0, 0.45, 0]} castShadow>
          <meshStandardMaterial color="#9AA3AE" roughness={0.3} metalness={0.9} />
        </RoundedBox>
        <RoundedBox args={[0.55, Math.max(0.05, barH(2) * steelP), 0.55]} radius={0.06}
          position={[0, 0.9 + (barH(2) * steelP) / 2, 0]} castShadow>
          <meshStandardMaterial color="#C7CDD6" roughness={0.25} metalness={0.9} emissive="#FFFFFF" emissiveIntensity={0.12} />
        </RoundedBox>
      </group>
      {/* five closed rank tiles ascending, bouncing on "laugh" */}
      {RANKS.map((r, i) => {
        const x = -1.7 + i * 0.85;
        const hgt = 0.5 + i * 0.42;
        const rise = prog(t, 2.6 + i * 0.16, 3.4 + i * 0.16);
        return (
          <group key={r.n} position={[x, 0.42 + laugh * (1 + i * 0.25), -1.35]}>
            <RoundedBox args={[0.68, hgt * rise, 0.68]} radius={0.07} position={[0, (hgt * rise) / 2, 0]} castShadow>
              <meshStandardMaterial color={r.color} roughness={0.32} metalness={0.3} emissive={r.color} emissiveIntensity={0.4} />
            </RoundedBox>
          </group>
        );
      })}
      {/* pull arrows stretching on "ranked by pulling strength" */}
      {pull > 0 && [-0.5, 0.5].map((z, i) => (
        <group key={i} position={[0.2, 1.15, z]} rotation={[0, 0, i === 0 ? 0 : Math.PI]}>
          <mesh position={[0.55 * pull, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.05, 0.05, 1.1 * pull, 12]} />
            <meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={0.9} roughness={0.3} />
          </mesh>
          <mesh position={[1.15 * pull, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.16, 0.4, 20]} />
            <meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={0.9} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const DyneemaScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.dyneema;
  const spin = Math.max(0, t - S.name) * 0.55;
  const shield = pop(t, S.bullets, 0.4);
  const ship = prog(t, S.ships - 0.3, S.ships + 0.6);
  const ropePts = useMemo(
    () => new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.1, 1.55, 0.55),
      new THREE.Vector3(0.9, 1.1, 1.15),
      new THREE.Vector3(1.55, 0.85, 1.35),
    ]),
    [],
  );
  return (
    <group>
      <Plinth color="#22D3EE" t={t} t0={S.start} />
      <HingedTile n={5} color="#0E7490" t={t} t0={S.start} position={[-1.65, 0.42, 1.15]} />
      {/* fibre spool */}
      <group position={[-0.35, 0.42, -0.25]} rotation={[0, spin, 0]}>
        <mesh position={[0, 0.95, 0]} castShadow>
          <cylinderGeometry args={[0.52, 0.52, 1.5, 40]} />
          <meshStandardMaterial color="#164E63" roughness={0.4} metalness={0.4} />
        </mesh>
        {Array.from({length: 9}).map((_, i) => (
          <mesh key={i} position={[0, 0.32 + i * 0.155, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.56, 0.075, 14, 44]} />
            <meshStandardMaterial color={i % 2 ? '#67E8F9' : '#22D3EE'} roughness={0.35} metalness={0.15}
              emissive="#22D3EE" emissiveIntensity={0.28} />
          </mesh>
        ))}
        {[0.14, 1.76].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} castShadow>
            <cylinderGeometry args={[0.78, 0.78, 0.12, 40]} />
            <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.7} />
          </mesh>
        ))}
      </group>
      {/* rope to ship block */}
      <mesh>
        <tubeGeometry args={[ropePts, 32, 0.045, 10]} />
        <meshStandardMaterial color="#A5F3FC" roughness={0.4} emissive="#22D3EE" emissiveIntensity={0.5} />
      </mesh>
      <group position={[1.62, 0.42 + (1 - ship) * -0.4, 1.42]} scale={[ship, ship, ship]}>
        <RoundedBox args={[0.95, 0.34, 0.5]} radius={0.08} position={[0, 0.17, 0]} castShadow>
          <meshStandardMaterial color="#B45309" roughness={0.5} metalness={0.3} />
        </RoundedBox>
        <mesh position={[0, 0.75, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.85, 10]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.4} />
        </mesh>
        <RoundedBox args={[0.06, 0.55, 0.42]} radius={0.02} position={[0.05, 0.82, 0]}>
          <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
        </RoundedBox>
      </group>
      {/* bullet shield ring */}
      {shield > 0 && (
        <group position={[-0.35, 1.5, 0.75]} scale={[shield, shield, shield]}>
          <mesh rotation={[0.35, 0.2, 0]}>
            <torusGeometry args={[0.85, 0.06, 14, 56]} />
            <meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={1.1} roughness={0.25} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <circleGeometry args={[0.8, 40]} />
            <meshStandardMaterial color="#FACC15" transparent opacity={0.14} roughness={0.2} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
      <BarColumn gpa={6} color="#22D3EE" t={t} trigger={S.gpa} position={[1.55, 0.42, -1.15]} />
    </group>
  );
};

const BnntScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.bnnt;
  const heat = prog(t, S.heat - 0.2, S.heat + 0.7);
  const flick = 0.85 + Math.sin(t * 17) * 0.15;
  return (
    <group>
      <Plinth color="#E2E8F0" t={t} t0={S.start} />
      <HingedTile n={4} color="#64748B" t={t} t0={S.start} position={[-1.65, 0.42, 1.15]} />
      <group position={[-0.3, 0.42, -0.2]}>
        <TubeBundle t={t} t0={S.name} body="#F1F5F9" stroke="#94A3B8" rim="#38BDF8" />
        {/* heat flames at base — tubes stay white */}
        {heat > 0 && Array.from({length: 7}).map((_, i) => {
          const a = (i / 7) * Math.PI * 2;
          const fh = (0.55 + (i % 3) * 0.22) * heat * flick;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.85, fh / 2, Math.sin(a) * 0.85]}>
              <coneGeometry args={[0.17, fh, 14]} />
              <meshStandardMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={1.8}
                transparent opacity={0.82} roughness={0.4} />
            </mesh>
          );
        })}
        <pointLight position={[0, 0.7, 0]} intensity={heat * 14} color="#F97316" distance={6} />
      </group>
      {/* ghost bar: carbon-class height, dashed feel via transparency */}
      <BarColumn gpa={120} color="#E2E8F0" t={t} trigger={S.heat + 0.35} position={[1.55, 0.42, -1.15]} ghost />
    </group>
  );
};

const CntScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.cnt;
  const unroll = prog(t, S.rolled, S.rolled + 1.1);
  return (
    <group>
      <Plinth color="#60A5FA" t={t} t0={S.start} />
      <HingedTile n={3} color="#1D4ED8" t={t} t0={S.start} position={[-1.65, 0.42, 1.15]} />
      <group position={[-0.3, 0.42, -0.2]}>
        <TubeBundle t={t} t0={S.name} body="#111827" stroke="#3B82F6" rim="#60A5FA" highlightAt={S.atom} />
        {/* rolled sheet hint: curved plane unfurling beside bundle */}
        <mesh position={[1.05, 0.75, 0.55]} rotation={[0, -0.6, 0.25]} scale={[unroll, unroll, unroll]}>
          <cylinderGeometry args={[0.42, 0.42, 1.3, 32, 1, true, 0, Math.PI * 1.25]} />
          <meshStandardMaterial color="#1E3A8A" roughness={0.35} metalness={0.5} side={THREE.DoubleSide}
            emissive="#3B82F6" emissiveIntensity={0.35} />
        </mesh>
      </group>
      <BarColumn gpa={120} color="#60A5FA" t={t} trigger={S.gpa} position={[1.55, 0.42, -1.15]} />
    </group>
  );
};

const GrapheneScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.graphene;
  const {atoms, bonds} = useMemo(() => {
    const a = 0.34;
    const pts: THREE.Vector3[] = [];
    const seen = new Set<string>();
    for (let i = -3; i <= 3; i++) {
      for (let j = -3; j <= 3; j++) {
        const basis: Array<[number, number]> = [[0, 0], [a, 0]];
        for (const [bx, by] of basis) {
          const x = i * 1.5 * a + bx;
          const y = j * Math.sqrt(3) * a + (i % 2 ? (Math.sqrt(3) * a) / 2 : 0) + by;
          const key = `${x.toFixed(3)},${y.toFixed(3)}`;
          if (!seen.has(key) && Math.abs(x) < 1.25 && Math.abs(y) < 1.05) {
            seen.add(key);
            pts.push(new THREE.Vector3(x, y, 0));
          }
        }
      }
    }
    const bnds: Array<[THREE.Vector3, THREE.Vector3]> = [];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = pts[i].distanceTo(pts[j]);
        if (d > a * 0.8 && d < a * 1.25) bnds.push([pts[i], pts[j]]);
      }
    }
    return {atoms: pts, bonds: bnds};
  }, []);
  const grow = prog(t, S.name, S.honeycomb);
  const ripple = Math.sin(t * 2.2) * 0.05;
  const crown = pop(t, S.strongest, 0.45);
  return (
    <group>
      <Plinth color="#D946EF" t={t} t0={S.start} />
      <HingedTile n={2} color="#A21CAF" t={t} t0={S.start} position={[-1.65, 0.42, 1.15]} />
      <group position={[-0.25, 1.75 + ripple, -0.25]} rotation={[-0.5, 0.55, 0.08]} scale={[grow, grow, grow]}>
        {atoms.map((p, i) => (
          <mesh key={i} position={[p.x, p.y, Math.sin(t * 2.4 + p.x * 2.2) * 0.035]}>
            <sphereGeometry args={[0.085, 18, 18]} />
            <meshStandardMaterial color="#F0ABFC" roughness={0.22} metalness={0.35}
              emissive="#D946EF" emissiveIntensity={0.75} />
          </mesh>
        ))}
        {bonds.map(([p1, p2], i) => {
          const mid = p1.clone().add(p2).multiplyScalar(0.5);
          const dir = p2.clone().sub(p1);
          const len = dir.length();
          const quat = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          return (
            <mesh key={i} position={[mid.x, mid.y, 0]} quaternion={quat}>
              <cylinderGeometry args={[0.028, 0.028, len, 8]} />
              <meshStandardMaterial color="#E879F9" roughness={0.3} metalness={0.4}
                emissive="#D946EF" emissiveIntensity={0.5} />
            </mesh>
          );
        })}
      </group>
      {/* strongest crown ring */}
      {crown > 0 && (
        <mesh position={[-0.25, 3.05, -0.25]} rotation={[Math.PI / 2.4, 0, 0]} scale={[crown, crown, crown]}>
          <torusGeometry args={[0.62, 0.07, 14, 52]} />
          <meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={1.2} roughness={0.22} metalness={0.7} />
        </mesh>
      )}
      <BarColumn gpa={130} color="#D946EF" t={t} trigger={S.gpa} position={[1.55, 0.42, -1.15]} />
    </group>
  );
};

const CarbyneScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.carbyne;
  const build = prog(t, S.name, S.chain + 0.6);
  const split = prog(t, S.tiny, S.tiny + 0.9);
  const N = 11;
  const x0 = -1.55;
  const dx = 0.31;
  const segOf = (i: number) => (i < 4 ? -1 : i < 7 ? 0 : 1);
  return (
    <group>
      <Plinth color="#E3B341" t={t} t0={S.start} />
      <HingedTile n={1} color="#B45309" t={t} t0={S.start} position={[-1.65, 0.42, 1.15]} />
      {/* anchor blocks */}
      {[-1.85, 1.05].map((x, i) => (
        <RoundedBox key={i} args={[0.55, 1.5, 0.55]} radius={0.08} position={[x, 1.17, -0.35]} castShadow>
          <meshStandardMaterial color="#292524" roughness={0.4} metalness={0.6} />
        </RoundedBox>
      ))}
      {/* atom chain */}
      <group position={[0.15, 1.95, -0.35]} rotation={[0, 0.32, 0]}>
        {Array.from({length: N}).map((_, i) => {
          const appear = clamp01(build * N - i);
          const seg = segOf(i);
          const drift = split * seg * 0.34;
          const drop = split * (seg === 0 ? 0.12 : 0.3);
          const x = x0 + i * dx + drift;
          const y = Math.sin(t * 2.6 + i * 0.8) * 0.03 - drop;
          return (
            <group key={i}>
              <mesh position={[x, y, 0]} scale={[appear, appear, appear]}>
                <sphereGeometry args={[0.13, 24, 24]} />
                <meshStandardMaterial color="#FDE68A" roughness={0.18} metalness={0.55}
                  emissive="#E3B341" emissiveIntensity={1.05 - split * 0.45} />
              </mesh>
              {i < N - 1 && segOf(i + 1) === seg && (
                <>
                  {(i % 2 === 0 ? [0] : [-0.055, 0, 0.055]).map((off, k) => (
                    <mesh key={k} position={[x + dx / 2 + split * seg * 0.34, y + off - split * 0, off]}
                      rotation={[0, 0, Math.PI / 2]} scale={[appear, appear, appear]}>
                      <cylinderGeometry args={[i % 2 === 0 ? 0.035 : 0.02, i % 2 === 0 ? 0.035 : 0.02, dx, 10]} />
                      <meshStandardMaterial color="#F59E0B" roughness={0.3} metalness={0.5}
                        emissive="#E3B341" emissiveIntensity={0.8} />
                    </mesh>
                  ))}
                </>
              )}
            </group>
          );
        })}
        <pointLight position={[0, 0.3, 0.6]} intensity={10 - split * 5} color="#E3B341" distance={7} />
      </group>
      <BarColumn gpa={270} color="#E3B341" t={t} trigger={S.gpa} position={[1.55, 0.42, -1.35]} />
    </group>
  );
};

const CtaScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.cta;
  const gpas = [6, 120, 120, 130, 270];
  return (
    <group>
      <Plinth color="#22C55E" t={t} t0={S.start - 0.2} />
      {RANKS.map((r, i) => {
        const x = -1.75 + i * 0.88;
        const rise = prog(t, S.carbon + i * 0.14, S.carbon + 0.8 + i * 0.14);
        const h = barH(gpas[i]) * rise;
        const pulse = 1 + Math.sin(t * 3 + i) * 0.02;
        return (
          <group key={r.n} position={[x, 0.42, -0.55 + Math.abs(i - 2) * 0.22]}>
            <RoundedBox args={[0.66, Math.max(h, 0.05), 0.66]} radius={0.08} position={[0, h / 2, 0]}
              scale={[pulse, 1, pulse]} castShadow>
              <meshStandardMaterial color={r.color} roughness={0.28} metalness={0.35}
                emissive={r.color} emissiveIntensity={0.5} />
            </RoundedBox>
            <mesh position={[0, h + 0.12, 0]}>
              <sphereGeometry args={[0.1, 20, 20]} />
              <meshStandardMaterial color="#FFFFFF" emissive={r.color} emissiveIntensity={1.7} roughness={0.2} />
            </mesh>
          </group>
        );
      })}
      <HingedTile n={1} color="#B45309" t={t} t0={S.follow} position={[0, 0.42, 1.35]} scale={0.9} />
    </group>
  );
};

const World: React.FC<{t: number}> = ({t}) => {
  const scene =
    t < SCENES.dyneema.start ? 'hook'
    : t < SCENES.bnnt.start ? 'dyneema'
    : t < SCENES.cnt.start ? 'bnnt'
    : t < SCENES.graphene.start ? 'cnt'
    : t < SCENES.carbyne.start ? 'graphene'
    : t < SCENES.cta.start ? 'carbyne'
    : 'cta';
  return (
    <>
      <CameraRig t={t} />
      <fog attach="fog" args={['#0F0F0F', 16, 30]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 10, 4]} intensity={2.4} castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6}
        shadow-camera-top={6} shadow-camera-bottom={-6} />
      <directionalLight position={[-7, 4, -6]} intensity={0.9} color="#60A5FA" />
      <pointLight position={[0, 0.4, 3.5]} intensity={6} color="#E3B341" distance={10} />
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer form="rect" intensity={4} position={[0, 5, -9]} scale={[10, 10, 1]} />
          <Lightformer form="rect" intensity={2} position={[-5, 1, -1]} scale={[8, 2, 1]} color="#BFD7FF" />
          <Lightformer form="rect" intensity={2} position={[5, 0, 0]} scale={[8, 2, 1]} color="#FFE3B3" />
          <Lightformer form="circle" intensity={2.5} position={[0, 6, 2]} scale={[3, 3, 1]} />
        </group>
      </Environment>
      {/* tilted isometric grid floor */}
      <Grid
        position={[0, 0, 0]}
        args={[30, 30]}
        cellSize={0.55}
        cellThickness={0.7}
        cellColor="#232830"
        sectionSize={2.75}
        sectionThickness={1.1}
        sectionColor="#334155"
        fadeDistance={17}
        fadeStrength={2.2}
        followCamera={false}
      />
      <group position={[0, 0.55, 0]}>
        {scene === 'hook' && <HookScene t={t} />}
        {scene === 'dyneema' && <DyneemaScene t={t} />}
        {scene === 'bnnt' && <BnntScene t={t} />}
        {scene === 'cnt' && <CntScene t={t} />}
        {scene === 'graphene' && <GrapheneScene t={t} />}
        {scene === 'carbyne' && <CarbyneScene t={t} />}
        {scene === 'cta' && <CtaScene t={t} />}
      </group>
      <ContactShadows position={[0, 0.56, 0]} opacity={0.72} scale={13} blur={2.4} far={4.5} resolution={384} color="#000000" />
    </>
  );
};

export const IsoStage: React.FC<{t: number}> = ({t}) => (
  <ThreeCanvas
    width={W}
    height={H}
    orthographic
    camera={{position: [9, 7.5, 9], zoom: 92, near: -50, far: 80}}
    gl={{antialias: true, alpha: true}}
    shadows
    style={{position: 'absolute', inset: 0}}
  >
    <World t={t} />
  </ThreeCanvas>
);
