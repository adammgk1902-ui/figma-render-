import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {ContactShadows, Environment, Grid, Lightformer, RoundedBox} from '@react-three/drei';
import * as THREE from 'three';
import {HABITS, SCENES, W, H, clamp01, lerp, pop, prog} from '../lib';

/* deterministic pseudo-random */
const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const textTexture = (text: string, fg: string, bg: string) => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(14, 14, 228, 228);
  g.fillStyle = fg; g.font = '800 150px Inter, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 138);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
};

/* camera: unique move per scene */
type CamKey = {pos: [number, number, number]; zoom: number; lookY: number};
const CAMS: Array<{t0: number; t1: number; from: CamKey; to: CamKey}> = [
  {t0: SCENES.hook.start, t1: SCENES.hook.end, from: {pos: [9, 7.5, 9], zoom: 96, lookY: 1.0}, to: {pos: [7.6, 6.4, 8.6], zoom: 120, lookY: 1.1}}, // dolly-in
  {t0: SCENES.sleep.start, t1: SCENES.sleep.end, from: {pos: [8.8, 6.2, 6.4], zoom: 122, lookY: 1.0}, to: {pos: [6.2, 6.8, 9.0], zoom: 126, lookY: 1.05}}, // orbit
  {t0: SCENES.exercise.start, t1: SCENES.exercise.end, from: {pos: [6.4, 6.6, 9.2], zoom: 124, lookY: 1.0}, to: {pos: [9.4, 6.0, 6.8], zoom: 128, lookY: 1.1}}, // tracking
  {t0: SCENES.learn.start, t1: SCENES.learn.end, from: {pos: [8.6, 8.6, 8.6], zoom: 120, lookY: 0.7}, to: {pos: [8.2, 5.6, 8.8], zoom: 132, lookY: 1.5}}, // tilt-up
  {t0: SCENES.focus.start, t1: SCENES.focus.end, from: {pos: [8.4, 5.2, 8.4], zoom: 126, lookY: 1.2}, to: {pos: [7.8, 9.0, 7.8], zoom: 122, lookY: 1.1}}, // crane
  {t0: SCENES.food.start, t1: SCENES.food.end, from: {pos: [8.8, 7.0, 8.8], zoom: 114, lookY: 1.1}, to: {pos: [7.4, 6.2, 8.2], zoom: 140, lookY: 1.25}}, // push-in
  {t0: SCENES.cta.start, t1: SCENES.cta.end, from: {pos: [7.6, 6.4, 8.4], zoom: 128, lookY: 1.1}, to: {pos: [9.2, 7.8, 9.2], zoom: 104, lookY: 1.0}}, // pull-back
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

const HingedTile: React.FC<{n: number; color: string; t: number; t0: number; position: [number, number, number]; scale?: number}> = ({n, color, t, t0, position, scale = 1}) => {
  const tex = useMemo(() => textTexture(`${n}`, '#FFFFFF', color), [n, color]);
  const p = prog(t, t0 + 0.15, t0 + 0.85);
  const angle = lerp(-Math.PI / 2 + 0.12, -0.32, p);
  return (
    <group position={position} scale={[scale, scale, scale]}>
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

/** Brain centrepiece: clarity 0..1 clears fog particles, raises glow. */
const Brain: React.FC<{t: number; clarity: number; color: string; hippo?: number}> = ({t, clarity, color, hippo = 0}) => {
  const bumps = useMemo(() => {
    const pts: Array<{p: [number, number, number]; r: number}> = [];
    for (let i = 0; i < 110; i += 2) {
      const side = i % 2 ? 1 : -1;
      const th = rnd(i * 3 + 1) * Math.PI * 2;
      const ph = Math.acos(2 * rnd(i * 3 + 2) - 1);
      const rx = 0.62, ry = 0.52, rz = 0.78;
      const x = side * 0.34 + Math.sin(ph) * Math.cos(th) * rx * 0.82;
      const y = Math.cos(ph) * ry * 0.92;
      const z = Math.sin(ph) * Math.sin(th) * rz * 0.9;
      if (y < -0.42) continue;
      pts.push({p: [x, y, z], r: 0.16 + rnd(i * 3 + 3) * 0.15});
    }
    return pts;
  }, []);
  const fog = useMemo(() => Array.from({length: 26}, (_, i) => ({
    a: rnd(i + 50) * Math.PI * 2, r: 1.05 + rnd(i + 90) * 0.75,
    y: -0.3 + rnd(i + 130) * 1.15, s: 0.1 + rnd(i + 170) * 0.17, sp: 0.25 + rnd(i + 210) * 0.5,
  })), []);
  const pulse = 1 + Math.sin(t * 2.1) * 0.018;
  const fogAmt = 1 - clarity;
  return (
    <group position={[-0.35, 1.62, -0.3]} scale={[pulse, pulse, pulse]}>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.34, 0, 0]} scale={[0.68, 0.58, 0.86]} castShadow>
          <sphereGeometry args={[1, 28, 22]} />
          <meshStandardMaterial color="#F2A7BB" roughness={0.42} metalness={0.05}
            emissive={color} emissiveIntensity={0.12 + clarity * 0.5} />
        </mesh>
      ))}
      {bumps.map((b, i) => (
        <mesh key={i} position={b.p} castShadow>
          <sphereGeometry args={[b.r, 10, 8]} />
          <meshStandardMaterial color={i % 3 ? '#F6B8C6' : '#EE93AC'} roughness={0.48} metalness={0.04}
            emissive={color} emissiveIntensity={0.08 + clarity * 0.42} />
        </mesh>
      ))}
      {/* glowing synapse nodes appear with clarity */}
      {Array.from({length: 14}).map((_, i) => {
        const on = clamp01(clarity * 14 - i);
        if (on <= 0) return null;
        const a = rnd(i + 300) * Math.PI * 2;
        return (
          <mesh key={`n${i}`} position={[Math.cos(a) * 0.72, -0.25 + rnd(i + 340) * 0.85, Math.sin(a) * 0.8]}
            scale={[on, on, on]}>
            <sphereGeometry args={[0.055, 14, 14]} />
            <meshStandardMaterial color="#FFFFFF" emissive={color} emissiveIntensity={2.2} roughness={0.2} />
          </mesh>
        );
      })}
      {/* hippocampus glow (exercise) */}
      {hippo > 0 && (
        <group position={[0.1, -0.28, 0.42]} rotation={[0.4, 0.3, 0.8]} scale={[hippo, hippo, hippo]}>
          <mesh>
            <torusGeometry args={[0.3, 0.1, 14, 36, Math.PI * 1.45]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={1.8} roughness={0.25} />
          </mesh>
          <pointLight intensity={8 * hippo} color="#F59E0B" distance={5} />
        </group>
      )}
      {/* fog / waste particles */}
      {fogAmt > 0.03 && fog.map((f, i) => {
        const a = f.a + t * f.sp * 0.35;
        const rr = f.r + (1 - fogAmt) * 0.9;
        return (
          <mesh key={`f${i}`} position={[Math.cos(a) * rr, f.y + Math.sin(t * 0.9 + i) * 0.08, Math.sin(a) * rr]}>
            <sphereGeometry args={[f.s * fogAmt + 0.01, 12, 10]} />
            <meshStandardMaterial color="#8A919C" roughness={0.9} transparent opacity={0.5 * fogAmt} />
          </mesh>
        );
      })}
      <pointLight position={[0, 0.4, 1.2]} intensity={3 + clarity * 9} color={color} distance={8} />
    </group>
  );
};

/** Sharpness meter column: cumulative % lands by scene end. */
const SharpColumn: React.FC<{t: number; from: number; to: number; t0: number; t1: number; color: string}> = ({t, from, to, t0, t1, color}) => {
  const p = prog(t, t0, t1);
  const pct = lerp(from, to, p);
  const h = 0.25 + (pct / 100) * 2.5;
  return (
    <group position={[1.62, 0.42, -1.2]}>
      <RoundedBox args={[0.66, 2.85, 0.66]} radius={0.08} position={[0, 1.425, 0]}>
        <meshStandardMaterial color="#232830" roughness={0.5} metalness={0.4} transparent opacity={0.34} />
      </RoundedBox>
      <RoundedBox args={[0.56, h, 0.56]} radius={0.07} position={[0, h / 2, 0]} castShadow>
        <meshStandardMaterial color={color} roughness={0.28} metalness={0.3} emissive={color} emissiveIntensity={0.55} />
      </RoundedBox>
      <mesh position={[0, h + 0.12, 0]}>
        <sphereGeometry args={[0.11, 20, 20]} />
        <meshStandardMaterial color="#FFFFFF" emissive={color} emissiveIntensity={1.8} roughness={0.2} />
      </mesh>
    </group>
  );
};

const clarityAt = (t: number) => {
  // cumulative clarity per scene end: hook .12, then +.176 each habit
  const ends = [SCENES.sleep.end, SCENES.exercise.end, SCENES.learn.end, SCENES.focus.end, SCENES.food.end];
  let c = 0.12;
  for (const e of ends) c += 0.176 * prog(t, e - 1.6, e);
  return Math.min(1, c);
};
const sharpAt = (t: number) => {
  const ends = [SCENES.sleep.end, SCENES.exercise.end, SCENES.learn.end, SCENES.focus.end, SCENES.food.end];
  let s = 12;
  for (const e of ends) s += 17.6 * prog(t, e - 1.6, e);
  return Math.min(100, s);
};

const HookScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.hook;
  return (
    <group>
      <Plinth color="#818CF8" t={t} t0={0.1} />
      <Brain t={t} clarity={clarityAt(t)} color="#818CF8" />
      {HABITS.map((h, i) => {
        const rise = prog(t, S.b + i * 0.16, S.b + 0.8 + i * 0.16);
        const hgt = (0.5 + i * 0.3) * rise;
        return (
          <group key={h.n} position={[-1.7 + i * 0.85, 0.42, 1.35]}>
            <RoundedBox args={[0.66, Math.max(hgt, 0.04), 0.66]} radius={0.07} position={[0, hgt / 2, 0]} castShadow>
              <meshStandardMaterial color={h.color} roughness={0.32} metalness={0.3} emissive={h.color} emissiveIntensity={0.42} />
            </RoundedBox>
          </group>
        );
      })}
      <SharpColumn t={t} from={12} to={12} t0={0} t1={1} color="#818CF8" />
    </group>
  );
};

const SleepScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.sleep;
  const moon = pop(t, S.a, 0.5);
  const clear = prog(t, S.b, S.c);
  return (
    <group>
      <Plinth color="#818CF8" t={t} t0={S.start} />
      <HingedTile n={1} color="#4338CA" t={t} t0={S.start} position={[-1.65, 0.42, 1.2]} />
      <Brain t={t} clarity={clarityAt(t)} color="#818CF8" />
      {/* crescent moon */}
      <group position={[0.95, 2.95, -0.9]} scale={[moon, moon, moon]} rotation={[0, 0.5, -0.35]}>
        <mesh castShadow>
          <sphereGeometry args={[0.42, 32, 24]} />
          <meshStandardMaterial color="#FDE68A" emissive="#FACC15" emissiveIntensity={0.85} roughness={0.35} />
        </mesh>
        <mesh position={[0.2, 0.1, 0.14]}>
          <sphereGeometry args={[0.37, 32, 24]} />
          <meshStandardMaterial color="#14171C" roughness={0.9} />
        </mesh>
        <pointLight intensity={7} color="#FACC15" distance={7} />
      </group>
      {/* bed block */}
      <group position={[0.75, 0.42, 1.05]}>
        <RoundedBox args={[1.7, 0.34, 0.95]} radius={0.08} position={[0, 0.17, 0]} castShadow>
          <meshStandardMaterial color="#312E81" roughness={0.55} />
        </RoundedBox>
        <RoundedBox args={[0.55, 0.22, 0.8]} radius={0.09} position={[-0.5, 0.45, 0]} castShadow>
          <meshStandardMaterial color="#E0E7FF" roughness={0.7} />
        </RoundedBox>
        <RoundedBox args={[1.05, 0.16, 0.9]} radius={0.06} position={[0.28, 0.42, 0]} castShadow>
          <meshStandardMaterial color="#6366F1" roughness={0.6} emissive="#6366F1" emissiveIntensity={0.25} />
        </RoundedBox>
      </group>
      {/* waste particles spiralling away */}
      {clear > 0 && clear < 1 && Array.from({length: 16}).map((_, i) => {
        const a = i * 0.9 + clear * 5;
        const r = 0.8 + clear * 1.7;
        return (
          <mesh key={i} position={[-0.35 + Math.cos(a) * r, 1.5 + clear * 1.5 + Math.sin(i * 2.1) * 0.25, -0.3 + Math.sin(a) * r]}>
            <sphereGeometry args={[0.07 * (1 - clear) + 0.015, 10, 10]} />
            <meshStandardMaterial color="#A5B4FC" emissive="#818CF8" emissiveIntensity={1.1} transparent opacity={1 - clear} />
          </mesh>
        );
      })}
      <SharpColumn t={t} from={12} to={29.6} t0={S.end - 1.6} t1={S.end} color="#818CF8" />
    </group>
  );
};

const ExerciseScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.exercise;
  const walk = prog(t, S.a, S.b);
  const hippo = pop(t, S.d, 0.5);
  return (
    <group>
      <Plinth color="#22C55E" t={t} t0={S.start} />
      <HingedTile n={2} color="#15803D" t={t} t0={S.start} position={[-1.65, 0.42, 1.2]} />
      <Brain t={t} clarity={clarityAt(t)} color="#22C55E" hippo={hippo} />
      {/* walking path tiles lighting in sequence */}
      {Array.from({length: 7}).map((_, i) => {
        const lit = clamp01(walk * 7 - i);
        const x = -1.35 + i * 0.45;
        const z = 1.55 - Math.sin(i * 0.9) * 0.28;
        return (
          <RoundedBox key={i} args={[0.4, 0.12 + lit * 0.1, 0.4]} radius={0.05}
            position={[x, 0.48 + lit * 0.06, z]} rotation={[0, i * 0.35, 0]} castShadow>
            <meshStandardMaterial color={lit > 0 ? '#22C55E' : '#26303B'} roughness={0.4}
              emissive="#22C55E" emissiveIntensity={lit * 0.8} />
          </RoundedBox>
        );
      })}
      {/* shoe-ish block stepping along path */}
      <group position={[-1.35 + walk * 2.7, 0.78 + Math.abs(Math.sin(t * 6)) * 0.09, 1.55 - Math.sin(walk * 5.4) * 0.28]}
        rotation={[0, -0.5, Math.sin(t * 6) * 0.08]}>
        <RoundedBox args={[0.62, 0.22, 0.3]} radius={0.09} castShadow>
          <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
        </RoundedBox>
        <RoundedBox args={[0.66, 0.1, 0.34]} radius={0.04} position={[0, -0.14, 0]}>
          <meshStandardMaterial color="#22C55E" emissive="#22C55E" emissiveIntensity={0.5} roughness={0.4} />
        </RoundedBox>
      </group>
      <SharpColumn t={t} from={29.6} to={47.2} t0={S.end - 1.6} t1={S.end} color="#22C55E" />
    </group>
  );
};

const LearnScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.learn;
  const nodes = useMemo(() => Array.from({length: 13}, (_, i) => ({
    p: new THREE.Vector3(-1.5 + rnd(i + 400) * 2.6, 0.7 + rnd(i + 440) * 2.3, 0.9 + rnd(i + 480) * 0.7),
    d: rnd(i + 520),
  })), []);
  const grow = prog(t, S.b, S.d);
  return (
    <group>
      <Plinth color="#F59E0B" t={t} t0={S.start} />
      <HingedTile n={3} color="#B45309" t={t} t0={S.start} position={[-1.65, 0.42, 1.2]} />
      <Brain t={t} clarity={clarityAt(t)} color="#F59E0B" />
      {/* book block */}
      <group position={[0.85, 0.55, 1.15]} rotation={[0, -0.5, 0]}>
        {[-1, 1].map((s) => (
          <RoundedBox key={s} args={[0.62, 0.09, 0.85]} radius={0.03}
            position={[s * 0.3, 0.1, 0]} rotation={[0, 0, s * -0.22]} castShadow>
            <meshStandardMaterial color="#FEF3C7" roughness={0.65} />
          </RoundedBox>
        ))}
        <RoundedBox args={[1.3, 0.07, 0.92]} radius={0.03} position={[0, 0.0, 0]}>
          <meshStandardMaterial color="#B45309" roughness={0.5} emissive="#F59E0B" emissiveIntensity={0.3} />
        </RoundedBox>
      </group>
      {/* rising connection network */}
      {nodes.map((n, i) => {
        const on = clamp01(grow * 1.25 - n.d * 0.55);
        if (on <= 0) return null;
        const y = n.p.y - (1 - on) * 0.7 + Math.sin(t * 1.8 + i * 1.7) * 0.045;
        return (
          <group key={i}>
            <mesh position={[n.p.x, y, n.p.z]} scale={[on, on, on]}>
              <sphereGeometry args={[0.09, 16, 16]} />
              <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={1.7} roughness={0.25} />
            </mesh>
            {i > 0 && (() => {
              const prev = nodes[i - 1].p;
              const mid = new THREE.Vector3((n.p.x + prev.x) / 2, (y + prev.y) / 2, (n.p.z + prev.z) / 2);
              const dir = new THREE.Vector3(n.p.x - prev.x, y - prev.y, n.p.z - prev.z);
              const len = dir.length();
              const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
              return (
                <mesh position={[mid.x, mid.y, mid.z]} quaternion={quat}>
                  <cylinderGeometry args={[0.02, 0.02, len, 8]} />
                  <meshStandardMaterial color="#FBBF24" emissive="#F59E0B" emissiveIntensity={0.9} transparent opacity={on * 0.85} />
                </mesh>
              );
            })()}
          </group>
        );
      })}
      <SharpColumn t={t} from={47.2} to={64.8} t0={S.end - 1.6} t1={S.end} color="#F59E0B" />
    </group>
  );
};

const FocusScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.focus;
  const collapse = prog(t, S.b, S.c);
  const phoneAway = prog(t, S.d, S.d + 0.8);
  return (
    <group>
      <Plinth color="#38BDF8" t={t} t0={S.start} />
      <HingedTile n={4} color="#0369A1" t={t} t0={S.start} position={[-1.65, 0.42, 1.2]} />
      <Brain t={t} clarity={clarityAt(t)} color="#38BDF8" />
      {/* notification cards collapsing to one */}
      {Array.from({length: 7}).map((_, i) => {
        const keep = i === 3;
        const a = (i / 7) * Math.PI * 2 + t * 0.25 * (1 - collapse);
        const r = lerp(1.55, keep ? 0 : 2.6, collapse);
        const x = keep ? lerp(0.55 + Math.cos(a) * 1.55, 0.8, collapse) : 0.55 + Math.cos(a) * r;
        const y = lerp(1.15 + Math.sin(i * 2.4) * 0.75, keep ? 1.55 : 2.9, collapse);
        const z = keep ? lerp(0.85 + Math.sin(a) * 0.7, 1.05, collapse) : 0.85 + Math.sin(a) * r * 0.45;
        const s = keep ? 1 + collapse * 0.65 : 1 - collapse * 0.92;
        if (s <= 0.03) return null;
        return (
          <group key={i} position={[x, y, z]} rotation={[0.1, lerp(-0.45, 0.65, keep ? collapse : 0) + Math.sin(t * 2 + i) * 0.08 * (1 - collapse), 0]}
            scale={[s, s, s]}>
            <RoundedBox args={[0.95, 0.34, 0.07]} radius={0.06} castShadow>
              <meshStandardMaterial color={keep ? '#0C4A6E' : '#1E293B'} roughness={0.4}
                emissive="#38BDF8" emissiveIntensity={keep ? 0.55 : 0.22} />
            </RoundedBox>
            <mesh position={[-0.32, 0, 0.045]}>
              <sphereGeometry args={[0.075, 14, 14]} />
              <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.4} />
            </mesh>
            <RoundedBox args={[0.5, 0.07, 0.02]} radius={0.03} position={[0.12, 0.05, 0.045]}>
              <meshStandardMaterial color="#E2E8F0" roughness={0.5} />
            </RoundedBox>
            <RoundedBox args={[0.38, 0.06, 0.02]} radius={0.03} position={[0.06, -0.08, 0.045]}>
              <meshStandardMaterial color="#94A3B8" roughness={0.5} />
            </RoundedBox>
          </group>
        );
      })}
      {/* phone sliding away */}
      <group position={[lerp(1.15, 2.35, phoneAway), 0.72, 1.5]} rotation={[0.5, -0.4, 0]}>
        <RoundedBox args={[0.42, 0.82, 0.07]} radius={0.06} castShadow>
          <meshStandardMaterial color="#0F172A" roughness={0.3} metalness={0.6}
            emissive="#38BDF8" emissiveIntensity={0.35 * (1 - phoneAway)} />
        </RoundedBox>
      </group>
      <SharpColumn t={t} from={64.8} to={82.4} t0={S.end - 1.6} t1={S.end} color="#38BDF8" />
    </group>
  );
};

const FoodScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.food;
  const plate = pop(t, S.a, 0.5);
  const rings = prog(t, S.c, S.d);
  return (
    <group>
      <Plinth color="#FB7185" t={t} t0={S.start} />
      <HingedTile n={5} color="#BE123C" t={t} t0={S.start} position={[-1.65, 0.42, 1.2]} />
      <Brain t={t} clarity={clarityAt(t)} color="#FB7185" />
      {/* plate diorama */}
      <group position={[0.8, 0.5, 1.1]} scale={[plate * 1.28, plate * 1.28, plate * 1.28]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.92, 0.7, 0.14, 44]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} metalness={0.1} />
        </mesh>
        {/* fish */}
        <group position={[-0.15, 0.16, 0.05]} rotation={[0, 0.6, 0]}>
          <mesh scale={[1.5, 0.42, 0.62]} castShadow>
            <sphereGeometry args={[0.34, 26, 20]} />
            <meshStandardMaterial color="#FDA4AF" roughness={0.35} emissive="#FB7185" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[-0.55, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.2, 0.34, 4]} />
            <meshStandardMaterial color="#F43F5E" roughness={0.4} />
          </mesh>
        </group>
        {/* olives + greens + tomato */}
        {Array.from({length: 6}).map((_, i) => {
          const a = i * 1.15;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.55, 0.15, Math.sin(a) * 0.55]} castShadow>
              <sphereGeometry args={[0.1, 16, 14]} />
              <meshStandardMaterial color={i % 2 ? '#65A30D' : '#3F6212'} roughness={0.35}
                emissive="#65A30D" emissiveIntensity={0.25} />
            </mesh>
          );
        })}
        {Array.from({length: 5}).map((_, i) => (
          <mesh key={`g${i}`} position={[0.35 + Math.cos(i * 2.2) * 0.28, 0.18, -0.3 + Math.sin(i * 2.2) * 0.24]}
            rotation={[rnd(i) * 0.8, i, rnd(i + 9) * 0.8]} castShadow>
            <coneGeometry args={[0.13, 0.3, 8]} />
            <meshStandardMaterial color="#22C55E" roughness={0.55} emissive="#22C55E" emissiveIntensity={0.3} />
          </mesh>
        ))}
        <mesh position={[0.48, 0.17, 0.38]} castShadow>
          <sphereGeometry args={[0.15, 20, 16]} />
          <meshStandardMaterial color="#EF4444" roughness={0.3} emissive="#EF4444" emissiveIntensity={0.35} />
        </mesh>
        {/* olive oil bottle */}
        <group position={[1.05, 0.1, -0.5]}>
          <mesh position={[0, 0.32, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.16, 0.64, 20]} />
            <meshStandardMaterial color="#365314" roughness={0.2} metalness={0.2} emissive="#65A30D" emissiveIntensity={0.35} />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <cylinderGeometry args={[0.05, 0.09, 0.22, 14]} />
            <meshStandardMaterial color="#365314" roughness={0.2} />
          </mesh>
        </group>
      </group>
      {/* conversation rings */}
      {rings > 0 && [0, 1, 2].map((i) => {
        const rp = clamp01(rings * 1.4 - i * 0.22);
        const r = 0.35 + rp * 1.15;
        return (
          <mesh key={i} position={[0.35, 2.55, 0.5]} rotation={[Math.PI / 2.6, 0, 0]}>
            <torusGeometry args={[r, 0.035, 10, 52]} />
            <meshStandardMaterial color="#FDA4AF" emissive="#FB7185" emissiveIntensity={1.2}
              transparent opacity={(1 - rp) * 0.9 + 0.1} />
          </mesh>
        );
      })}
      <SharpColumn t={t} from={82.4} to={100} t0={S.end - 1.6} t1={S.end} color="#FB7185" />
    </group>
  );
};

const CtaScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.cta;
  return (
    <group>
      <Plinth color="#22C55E" t={t} t0={S.start - 0.2} />
      <Brain t={t} clarity={1} color="#FACC15" />
      {HABITS.map((h, i) => {
        const rise = prog(t, S.a + i * 0.14, S.a + 0.8 + i * 0.14);
        const hgt = (0.5 + i * 0.3) * rise;
        const pulse = 1 + Math.sin(t * 3 + i) * 0.02;
        return (
          <group key={h.n} position={[-1.75 + i * 0.88, 0.42, 1.5]}>
            <RoundedBox args={[0.66, Math.max(hgt, 0.05), 0.66]} radius={0.08} position={[0, hgt / 2, 0]}
              scale={[pulse, 1, pulse]} castShadow>
              <meshStandardMaterial color={h.color} roughness={0.28} metalness={0.3}
                emissive={h.color} emissiveIntensity={0.55} />
            </RoundedBox>
            <mesh position={[0, hgt + 0.12, 0]}>
              <sphereGeometry args={[0.1, 20, 20]} />
              <meshStandardMaterial color="#FFFFFF" emissive={h.color} emissiveIntensity={1.8} roughness={0.2} />
            </mesh>
          </group>
        );
      })}
      <SharpColumn t={t} from={100} to={100} t0={0} t1={1} color="#FACC15" />
    </group>
  );
};

const World: React.FC<{t: number}> = ({t}) => {
  const scene =
    t < SCENES.sleep.start ? 'hook'
    : t < SCENES.exercise.start ? 'sleep'
    : t < SCENES.learn.start ? 'exercise'
    : t < SCENES.focus.start ? 'learn'
    : t < SCENES.food.start ? 'focus'
    : t < SCENES.cta.start ? 'food'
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
      <Grid position={[0, 0, 0]} args={[30, 30]} cellSize={0.55} cellThickness={0.7}
        cellColor="#232830" sectionSize={2.75} sectionThickness={1.1} sectionColor="#334155"
        fadeDistance={17} fadeStrength={2.2} followCamera={false} />
      <group position={[0, 0.55, 0]}>
        {scene === 'hook' && <HookScene t={t} />}
        {scene === 'sleep' && <SleepScene t={t} />}
        {scene === 'exercise' && <ExerciseScene t={t} />}
        {scene === 'learn' && <LearnScene t={t} />}
        {scene === 'focus' && <FocusScene t={t} />}
        {scene === 'food' && <FoodScene t={t} />}
        {scene === 'cta' && <CtaScene t={t} />}
      </group>
      <ContactShadows position={[0, 0.56, 0]} opacity={0.72} scale={13} blur={2.4} far={4.5} resolution={384} color="#000000" />
    </>
  );
};

export const IsoStage: React.FC<{t: number}> = ({t}) => (
  <ThreeCanvas width={W} height={H} orthographic
    camera={{position: [9, 7.5, 9], zoom: 96, near: -50, far: 80}}
    gl={{antialias: true, alpha: true}} shadows
    style={{position: 'absolute', inset: 0}}>
    <World t={t} />
  </ThreeCanvas>
);

export {sharpAt};
