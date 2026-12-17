import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {ContactShadows, Environment, Grid, Lightformer, RoundedBox} from '@react-three/drei';
import * as THREE from 'three';
import {HABITS, SCENES, W, H, clamp01, lerp, pop, prog} from '../lib';
import {
  Bed, Book, Brain, Guitar, HeadSilhouette, Laptop, MoonLamp, Phone, Plate,
  Shoe, SpeechBubble, extrudeGeo, latheGeo, rnd, textTex, tubeGeo,
} from './props';

type CamKey = {pos: [number, number, number]; zoom: number; lookY: number};
const CAMS: Array<{t0: number; t1: number; from: CamKey; to: CamKey}> = [
  {t0: SCENES.hook.start, t1: SCENES.hook.end, from: {pos: [9, 7.5, 9], zoom: 96, lookY: 1.0}, to: {pos: [7.6, 6.4, 8.6], zoom: 120, lookY: 1.1}},
  {t0: SCENES.sleep.start, t1: SCENES.sleep.end, from: {pos: [8.8, 6.2, 6.4], zoom: 122, lookY: 1.0}, to: {pos: [6.2, 6.8, 9.0], zoom: 126, lookY: 1.05}},
  {t0: SCENES.exercise.start, t1: SCENES.exercise.end, from: {pos: [6.4, 6.6, 9.2], zoom: 124, lookY: 1.0}, to: {pos: [9.4, 6.0, 6.8], zoom: 128, lookY: 1.1}},
  {t0: SCENES.learn.start, t1: SCENES.learn.end, from: {pos: [8.6, 8.6, 8.6], zoom: 120, lookY: 0.7}, to: {pos: [8.2, 5.6, 8.8], zoom: 132, lookY: 1.5}},
  {t0: SCENES.focus.start, t1: SCENES.focus.end, from: {pos: [8.4, 5.2, 8.4], zoom: 126, lookY: 1.2}, to: {pos: [7.8, 9.0, 7.8], zoom: 122, lookY: 1.1}},
  {t0: SCENES.food.start, t1: SCENES.food.end, from: {pos: [8.8, 7.0, 8.8], zoom: 114, lookY: 1.1}, to: {pos: [7.4, 6.2, 8.2], zoom: 140, lookY: 1.25}},
  {t0: SCENES.cta.start, t1: SCENES.cta.end, from: {pos: [7.6, 6.4, 8.4], zoom: 128, lookY: 1.1}, to: {pos: [9.2, 7.8, 9.2], zoom: 104, lookY: 1.0}},
];

const CameraRig: React.FC<{t: number}> = ({t}) => {
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  const seg = CAMS.find((c) => t >= c.t0 && t < c.t1) ?? CAMS[CAMS.length - 1];
  const p = prog(t, seg.t0, seg.t1);
  const drift = Math.sin(t * 0.5) * 0.12;
  camera.position.set(
    lerp(seg.from.pos[0], seg.to.pos[0], p) + drift,
    lerp(seg.from.pos[1], seg.to.pos[1], p),
    lerp(seg.from.pos[2], seg.to.pos[2], p));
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
        <meshStandardMaterial color="#1B1E24" roughness={0.5} metalness={0.3} />
      </RoundedBox>
      <RoundedBox args={[4.72, 0.1, 4.72]} radius={0.04} position={[0, 0.05, 0]}>
        <meshStandardMaterial color={color} roughness={0.38} metalness={0.35}
          emissive={color} emissiveIntensity={0.4} />
      </RoundedBox>
      {[-2.05, 2.05].map((x) => [-2.05, 2.05].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 0.44, z]}>
          <cylinderGeometry args={[0.07, 0.07, 0.05, 16]} />
          <meshStandardMaterial color="#3A4150" roughness={0.3} metalness={0.8} />
        </mesh>
      )))}
    </group>
  );
};

const HingedTile: React.FC<{n: number; color: string; t: number; t0: number;
  position: [number, number, number]}> = ({n, color, t, t0, position}) => {
  const tex = useMemo(() => textTex(`${n}`, '#FFFFFF', color), [n, color]);
  const p = prog(t, t0 + 0.15, t0 + 0.85);
  const angle = lerp(-Math.PI / 2 + 0.12, -0.32, p);
  return (
    <group position={position}>
      <RoundedBox args={[1.15, 0.14, 0.3]} radius={0.05} position={[0, 0.07, 0]} castShadow>
        <meshStandardMaterial color="#262B33" roughness={0.38} metalness={0.65} />
      </RoundedBox>
      {[-0.42, 0.42].map((x) => (
        <mesh key={x} position={[x, 0.15, -0.05]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.045, 0.2, 14]} />
          <meshStandardMaterial color="#9AA3B2" roughness={0.25} metalness={0.9} />
        </mesh>
      ))}
      <group position={[0, 0.14, -0.05]} rotation={[angle, 0, 0]}>
        <RoundedBox args={[1.1, 1.1, 0.12]} radius={0.06} position={[0, 0.55, 0]} castShadow>
          <meshStandardMaterial color={color} roughness={0.33} metalness={0.25}
            emissive={color} emissiveIntensity={0.2} />
        </RoundedBox>
        <mesh position={[0, 0.55, 0.065]}>
          <planeGeometry args={[1.02, 1.02]} />
          <meshStandardMaterial map={tex} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
};

const SharpColumn: React.FC<{t: number; from: number; to: number; t0: number; t1: number; color: string}> =
({t, from, to, t0, t1, color}) => {
  const p = prog(t, t0, t1);
  const pct = lerp(from, to, p);
  const h = 0.25 + (pct / 100) * 2.5;
  return (
    <group position={[1.62, 0.42, -1.2]}>
      <RoundedBox args={[0.8, 0.18, 0.8]} radius={0.05} position={[0, 0.09, 0]} castShadow>
        <meshStandardMaterial color="#232830" roughness={0.4} metalness={0.6} />
      </RoundedBox>
      <RoundedBox args={[0.66, 2.85, 0.66]} radius={0.08} position={[0, 1.6, 0]}>
        <meshPhysicalMaterial color="#232830" roughness={0.18} metalness={0.2}
          transparent opacity={0.3} clearcoat={0.7} />
      </RoundedBox>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <mesh key={f} position={[0.36, 0.35 + f * 2.5, 0]}>
          <boxGeometry args={[0.1, 0.025, 0.3]} />
          <meshStandardMaterial color="#9AA3B2" roughness={0.4} metalness={0.7} />
        </mesh>
      ))}
      <RoundedBox args={[0.54, h, 0.54]} radius={0.07} position={[0, 0.18 + h / 2, 0]} castShadow>
        <meshStandardMaterial color={color} roughness={0.26} metalness={0.3}
          emissive={color} emissiveIntensity={0.6} />
      </RoundedBox>
      <mesh position={[0, 0.3 + h, 0]}>
        <sphereGeometry args={[0.11, 20, 20]} />
        <meshStandardMaterial color="#FFFFFF" emissive={color} emissiveIntensity={1.9} roughness={0.2} />
      </mesh>
      <pointLight position={[0, 0.4 + h, 0.4]} intensity={3.5} color={color} distance={4} />
    </group>
  );
};

const clarityAt = (t: number) => {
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

/* arc tube between two points with a travelling pulse */
const WireArc: React.FC<{from: [number, number, number]; to: [number, number, number];
  p: number; color: string; t: number; seed: number}> = ({from, to, p, color, t, seed}) => {
  const curve = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y += 0.55;
    return new THREE.CatmullRomCurve3([a, mid, b]);
  }, [from, to]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 40, 0.022, 8, false), [curve]);
  if (p <= 0) return null;
  const pulsePos = curve.getPointAt(clamp01(p) * ((t * 0.7 + seed) % 1));
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.1}
          transparent opacity={p * 0.95} roughness={0.3} />
      </mesh>
      <mesh position={[pulsePos.x, pulsePos.y, pulsePos.z]}>
        <sphereGeometry args={[0.055, 14, 12]} />
        <meshStandardMaterial color="#FFFFFF" emissive={color} emissiveIntensity={2.6} />
      </mesh>
    </group>
  );
};

const HookScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.hook;
  const causes = [
    {t0: 2.29, kind: 'battery'}, {t0: 3.23, kind: 'moon'}, {t0: 4.33, kind: 'bell'},
  ] as const;
  return (
    <group>
      <Plinth color="#818CF8" t={t} t0={0.1} />
      <Brain t={t} clarity={clarityAt(t)} color="#818CF8" />
      {/* three causes of the fog, popping on their words */}
      {causes.map((c, i) => {
        const s = pop(t, c.t0, 0.45);
        if (s <= 0) return null;
        const dim = 1 - prog(t, S.b, S.d) * 0.75;
        return (
          <group key={c.kind} position={[-1.65 + i * 1.15, 1.02 + Math.sin(t * 1.7 + i * 2) * 0.05, 1.92]}
            scale={[s * dim, s * dim, s * dim]} rotation={[0, 0.65, 0]}>
            {c.kind === 'battery' && (
              <group>
                <RoundedBox args={[0.85, 0.44, 0.3]} radius={0.07} castShadow>
                  <meshStandardMaterial color="#1F2937" roughness={0.35} metalness={0.5} />
                </RoundedBox>
                <mesh position={[0.48, 0, 0]}>
                  <boxGeometry args={[0.1, 0.2, 0.18]} />
                  <meshStandardMaterial color="#4B5563" roughness={0.4} metalness={0.6} />
                </mesh>
                <RoundedBox args={[0.16, 0.3, 0.32]} radius={0.04} position={[-0.28, 0, 0]}>
                  <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.1} />
                </RoundedBox>
                <mesh position={[0.05, 0, 0.17]} rotation={[0, 0, 0.4]}>
                  <boxGeometry args={[0.07, 0.3, 0.02]} />
                  <meshBasicMaterial color="#FDE68A" />
                </mesh>
              </group>
            )}
            {c.kind === 'moon' && (
              <group scale={[0.85, 0.85, 0.85]}>
                <MoonLamp t={t} />
                <mesh rotation={[0, 0, 0.7]}>
                  <boxGeometry args={[0.08, 1.05, 0.05]} />
                  <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.2} />
                </mesh>
              </group>
            )}
            {c.kind === 'bell' && (
              <group>
                <mesh castShadow>
                  <latheGeometry args={[[
                    new THREE.Vector2(0.02, 0.42), new THREE.Vector2(0.14, 0.4),
                    new THREE.Vector2(0.24, 0.22), new THREE.Vector2(0.3, -0.08),
                    new THREE.Vector2(0.38, -0.22), new THREE.Vector2(0.4, -0.3),
                    new THREE.Vector2(0.3, -0.3)], 36]} />
                  <meshStandardMaterial color="#F59E0B" roughness={0.3} metalness={0.55}
                    emissive="#F59E0B" emissiveIntensity={0.45} />
                </mesh>
                <mesh position={[Math.sin(t * 14) * 0.09, -0.38, 0]}>
                  <sphereGeometry args={[0.09, 16, 12]} />
                  <meshStandardMaterial color="#92400E" roughness={0.4} metalness={0.6} />
                </mesh>
                {[-1, 1].map((sd) => (
                  <mesh key={sd} position={[sd * 0.48, 0.12, 0]} rotation={[0, 0, sd * 0.7]}>
                    <torusGeometry args={[0.2, 0.03, 8, 28, Math.PI * 0.9]} />
                    <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.3} />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        );
      })}
      {HABITS.map((h, i) => {
        const rise = prog(t, S.b + i * 0.16, S.b + 0.8 + i * 0.16);
        const hgt = (0.5 + i * 0.3) * rise;
        return (
          <group key={h.n} position={[-1.7 + i * 0.85, 0.42, 1.35]}>
            <RoundedBox args={[0.66, Math.max(hgt, 0.04), 0.66]} radius={0.07}
              position={[0, hgt / 2, 0]} castShadow>
              <meshStandardMaterial color={h.color} roughness={0.3} metalness={0.3}
                emissive={h.color} emissiveIntensity={0.45} />
            </RoundedBox>
            <mesh position={[0, hgt + 0.1, 0]} scale={[rise, rise, rise]}>
              <sphereGeometry args={[0.09, 18, 14]} />
              <meshStandardMaterial color="#FFFFFF" emissive={h.color} emissiveIntensity={1.7} />
            </mesh>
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
  const drain = prog(t, 11.29, 13.0); // "clears the brain's waste"
  const lockIn = prog(t, 12.82, 13.9); // "locks in memory"
  const pill = pop(t, 14.04, 0.4); // "No supplement replaces it"
  const pillTip = prog(t, 14.3, 15.2);
  const stars = useMemo(() => Array.from({length: 22}, (_, i) => ({
    p: [-2 + rnd(i + 900) * 4.2, 2.3 + rnd(i + 940) * 1.5, -1.7 + rnd(i + 980) * 0.8] as [number, number, number],
    s: 0.03 + rnd(i + 1020) * 0.045,
  })), []);
  return (
    <group>
      <Plinth color="#818CF8" t={t} t0={S.start} />
      <HingedTile n={1} color="#4338CA" t={t} t0={S.start} position={[-1.65, 0.42, 1.2]} />
      <Brain t={t} clarity={clarityAt(t)} color="#818CF8" drain={drain} lockIn={lockIn} />
      <group position={[1.0, 3.0, -0.95]} scale={[moon, moon, moon]}>
        <MoonLamp t={t} />
      </group>
      {stars.map((s, i) => {
        const tw = 0.6 + Math.sin(t * 2.6 + i * 1.9) * 0.5;
        return (
          <mesh key={i} position={s.p} scale={[tw, tw, tw]}>
            <octahedronGeometry args={[s.s]} />
            <meshBasicMaterial color="#E0E7FF" />
          </mesh>
        );
      })}
      <group position={[0.72, 0.42, 1.08]} rotation={[0, -0.18, 0]}>
        <Bed t={t} />
      </group>
      {/* supplement bottle tipping over, crossed out */}
      {pill > 0 && (
        <group position={[1.72, 0.42, 1.55]} scale={[pill, pill, pill]}>
          <group rotation={[0, 0, pillTip * 1.45]} position={[0, 0.34 - pillTip * 0.14, 0]}>
            <mesh castShadow>
              <latheGeometry args={[[
                new THREE.Vector2(0.02, -0.34), new THREE.Vector2(0.21, -0.34),
                new THREE.Vector2(0.23, -0.26), new THREE.Vector2(0.23, 0.2),
                new THREE.Vector2(0.17, 0.3), new THREE.Vector2(0.17, 0.36)], 32]} />
              <meshPhysicalMaterial color="#B45309" roughness={0.25} clearcoat={0.6}
                emissive="#F59E0B" emissiveIntensity={0.18} />
            </mesh>
            <mesh position={[0, 0.44, 0]} castShadow>
              <cylinderGeometry args={[0.19, 0.19, 0.16, 28]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
            </mesh>
            <mesh position={[0, -0.02, 0]}>
              <cylinderGeometry args={[0.236, 0.236, 0.34, 32, 1, true]} />
              <meshStandardMaterial color="#FEF3C7" roughness={0.65} />
            </mesh>
          </group>
          {[0, 1, 2].map((i) => (
            <group key={i} position={[0.3 + pillTip * (0.35 + i * 0.22), 0.07,
              0.1 + (i - 1) * 0.16]} rotation={[Math.PI / 2.4, i, 0]}>
              <mesh>
                <capsuleGeometry args={[0.055, 0.09, 6, 14]} />
                <meshStandardMaterial color={i % 2 ? '#F8FAFC' : '#38BDF8'} roughness={0.35} />
              </mesh>
            </group>
          ))}
          <group position={[0, 0.62, 0.3]} scale={[pillTip, pillTip, pillTip]}>
            <mesh>
              <torusGeometry args={[0.42, 0.045, 10, 44]} />
              <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.4} />
            </mesh>
            <mesh rotation={[0, 0, -0.78]}>
              <boxGeometry args={[0.09, 0.82, 0.05]} />
              <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.4} />
            </mesh>
          </group>
        </group>
      )}
      <SharpColumn t={t} from={12} to={29.6} t0={S.end - 1.6} t1={S.end} color="#818CF8" />
    </group>
  );
};

const ExerciseScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.exercise;
  const walk = prog(t, 17.26, 20.4); // "Brisk walking fifty minutes"
  const reveal = prog(t, 25.48, 27.2); // "it can grow the hippocampus"
  const ecg = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let i = 0; i <= 60; i++) {
      const u = i / 60;
      const ph = (u * 3) % 1;
      const y = ph < 0.42 ? Math.sin(ph * 14) * 0.03
        : ph < 0.5 ? (ph - 0.42) * 6.5
        : ph < 0.56 ? 0.52 - (ph - 0.5) * 11
        : ph < 0.62 ? -0.14 + (ph - 0.56) * 2.3
        : Math.sin(ph * 9) * 0.035;
      pts.push([-0.62 + u * 1.24, y * 0.62, 0]);
    }
    return tubeGeo(pts, 0.021, 140);
  }, []);
  const pathPts = useMemo(() => Array.from({length: 8}, (_, i) => {
    const u = i / 7;
    return {x: -1.5 + u * 3.0, z: 1.62 - Math.sin(u * 4.4) * 0.34, rot: Math.cos(u * 4.4) * 0.5};
  }), []);
  return (
    <group>
      <Plinth color="#22C55E" t={t} t0={S.start} />
      <HingedTile n={2} color="#15803D" t={t} t0={S.start} position={[-1.65, 0.42, 1.2]} />
      <Brain t={t} clarity={clarityAt(t)} color="#22C55E" reveal={reveal} />
      {/* winding walking path, stones lighting in sequence */}
      <mesh geometry={tubeGeo(
        pathPts.map((p) => [p.x, 0.47, p.z] as [number, number, number]), 0.3, 60)}
        scale={[1, 0.16, 1]} position={[0, 0.4, 0]} receiveShadow>
        <meshStandardMaterial color="#22302A" roughness={0.85} />
      </mesh>
      {pathPts.map((p, i) => {
        const lit = clamp01(walk * 8 - i);
        return (
          <group key={i} position={[p.x, 0.5, p.z]} rotation={[0, p.rot, 0]}>
            <RoundedBox args={[0.42, 0.1 + lit * 0.08, 0.42]} radius={0.05}
              position={[0, lit * 0.04, 0]} castShadow receiveShadow>
              <meshStandardMaterial color={lit > 0 ? '#22C55E' : '#2B3A33'} roughness={0.5}
                emissive="#22C55E" emissiveIntensity={lit * 0.75} />
            </RoundedBox>
            {/* footprint appearing on the stone */}
            {lit > 0.4 && (
              <group position={[0, 0.1 + lit * 0.04, 0]} rotation={[0, i % 2 ? 0.25 : -0.25, 0]}>
                <mesh scale={[0.62, 0.24, 1]} position={[0, 0, -0.04]}>
                  <sphereGeometry args={[0.14, 18, 12]} />
                  <meshStandardMaterial color="#052E16" roughness={0.8} />
                </mesh>
                <mesh scale={[0.55, 0.24, 0.7]} position={[0, 0, 0.15]}>
                  <sphereGeometry args={[0.11, 16, 12]} />
                  <meshStandardMaterial color="#052E16" roughness={0.8} />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
      {/* shoe stepping along the path */}
      <group position={[-1.5 + walk * 3.0, 0.82 + Math.abs(Math.sin(t * 6.2)) * 0.1,
        1.62 - Math.sin(walk * 4.4) * 0.34]}
        rotation={[Math.sin(t * 6.2) * 0.14, -0.35 + Math.cos(walk * 4.4) * 0.4, 0]}>
        <Shoe />
      </group>
      {/* heart-rate monitor: ECG line drawing itself */}
      <group position={[1.5, 1.3, 1.3]} rotation={[0.08, 0.62, 0]}>
        <RoundedBox args={[1.5, 0.95, 0.1]} radius={0.07} castShadow>
          <meshStandardMaterial color="#0B1F16" roughness={0.32} metalness={0.45}
            emissive="#22C55E" emissiveIntensity={0.22} />
        </RoundedBox>
        <mesh position={[0, 0, 0.055]}>
          <planeGeometry args={[1.36, 0.8]} />
          <meshStandardMaterial color="#04150C" roughness={0.4} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, -0.3 + i * 0.2, 0.058]}>
            <planeGeometry args={[1.36, 0.008]} />
            <meshBasicMaterial color="#14532D" />
          </mesh>
        ))}
        <mesh geometry={ecg} position={[0, -0.05, 0.07]}>
          <meshStandardMaterial color="#4ADE80" emissive="#22C55E" emissiveIntensity={2.0} />
        </mesh>
        <group position={[-0.55, 0.32, 0.07]} scale={[1 + Math.sin(t * 6.2) * 0.14, 1 + Math.sin(t * 6.2) * 0.14, 1]}>
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.15, 0.15, 0.04]} />
            <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.3} />
          </mesh>
          {[-0.055, 0.055].map((x) => (
            <mesh key={x} position={[x, 0.055, 0]}>
              <sphereGeometry args={[0.062, 16, 12]} />
              <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.3} />
            </mesh>
          ))}
        </group>
        <mesh position={[0, -0.62, -0.05]}>
          <cylinderGeometry args={[0.05, 0.07, 0.4, 14]} />
          <meshStandardMaterial color="#1F2937" roughness={0.4} metalness={0.6} />
        </mesh>
      </group>
      {/* four week-day tiles popping on "four times a week" */}
      {['M', 'T', 'T', 'F'].map((d, i) => {
        const s = pop(t, 18.72 + i * 0.22, 0.4);
        if (s <= 0) return null;
        const tex = textTex(d, '#052E16', '#4ADE80');
        return (
          <group key={i} position={[-1.3 + i * 0.62, 2.62, -0.85]}
            scale={[s, s, s]} rotation={[0.15, 0.65, 0]}>
            <RoundedBox args={[0.52, 0.52, 0.09]} radius={0.07} castShadow>
              <meshStandardMaterial color="#4ADE80" roughness={0.4}
                emissive="#22C55E" emissiveIntensity={0.5} />
            </RoundedBox>
            <mesh position={[0, 0, 0.05]}>
              <planeGeometry args={[0.46, 0.46]} />
              <meshStandardMaterial map={tex} roughness={0.5} />
            </mesh>
          </group>
        );
      })}
      {/* hippocampus callout ring */}
      {reveal > 0.3 && (
        <mesh position={[0.05, 1.62, 0.35]} rotation={[0.5, 0.65, 0]}
          scale={[0.6 + reveal * 0.7, 0.6 + reveal * 0.7, 1]}>
          <torusGeometry args={[0.62, 0.03, 10, 52]} />
          <meshStandardMaterial color="#FDE68A" emissive="#F59E0B"
            emissiveIntensity={1.6} transparent opacity={0.9} />
        </mesh>
      )}
      <SharpColumn t={t} from={29.6} to={47.2} t0={S.end - 1.6} t1={S.end} color="#22C55E" />
    </group>
  );
};

const LearnScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.learn;
  const wire = prog(t, 32.8, 34.9); // "Struggle is the signal that builds new connections"
  const bookOpen = prog(t, 30.36, 33.4);
  const skills = [
    {t0: 30.36, pos: [-1.55, 2.5, 0.75] as [number, number, number], kind: 'lang'},
    {t0: 31.3, pos: [1.15, 2.35, 0.55] as [number, number, number], kind: 'guitar'},
    {t0: 32.01, pos: [0.95, 0.95, 1.45] as [number, number, number], kind: 'code'},
  ] as const;
  return (
    <group>
      <Plinth color="#F59E0B" t={t} t0={S.start} />
      <HingedTile n={3} color="#B45309" t={t} t0={S.start} position={[-1.65, 0.42, 1.2]} />
      <Brain t={t} clarity={clarityAt(t)} color="#F59E0B" wire={wire} />
      {/* open book in front, page flipping */}
      <group position={[-0.75, 0.62, 1.5]} rotation={[0.12, 0.55, 0]} scale={[1.15, 1.15, 1.15]}>
        <Book open={bookOpen} />
      </group>
      {/* lightbulb of understanding above book */}
      {wire > 0.55 && (() => {
        const s = pop(t, 34.05, 0.45);
        return (
          <group position={[-0.75, 1.85 + Math.sin(t * 2) * 0.05, 1.5]} scale={[s, s, s]}>
            <mesh>
              <latheGeometry args={[[
                new THREE.Vector2(0.02, -0.3), new THREE.Vector2(0.13, -0.28),
                new THREE.Vector2(0.3, -0.05), new THREE.Vector2(0.34, 0.22),
                new THREE.Vector2(0.22, 0.44), new THREE.Vector2(0.02, 0.5)], 36]} />
              <meshPhysicalMaterial color="#FDE68A" roughness={0.15} clearcoat={0.8}
                emissive="#FACC15" emissiveIntensity={1.5} transparent opacity={0.94} />
            </mesh>
            <mesh position={[0, -0.4, 0]}>
              <cylinderGeometry args={[0.12, 0.13, 0.2, 20]} />
              <meshStandardMaterial color="#9AA3B2" roughness={0.3} metalness={0.85} />
            </mesh>
            <pointLight intensity={6} color="#FACC15" distance={5.5} />
          </group>
        );
      })()}
      {/* three hard skills, each wiring into the brain on its word */}
      {skills.map((sk, i) => {
        const s = pop(t, sk.t0, 0.5);
        if (s <= 0) return null;
        const arcP = prog(t, sk.t0 + 0.35, sk.t0 + 1.5);
        return (
          <group key={sk.kind}>
            <group position={[sk.pos[0], sk.pos[1] + Math.sin(t * 1.6 + i * 2.1) * 0.06, sk.pos[2]]}
              scale={[s, s, s]} rotation={[0, 0.65, 0]}>
              {sk.kind === 'lang' && <SpeechBubble />}
              {sk.kind === 'guitar' && (
                <group scale={[0.92, 0.92, 0.92]} position={[0, -0.55, 0]}>
                  <Guitar />
                </group>
              )}
              {sk.kind === 'code' && (
                <group rotation={[-0.15, 0.1, 0]}>
                  <Laptop />
                </group>
              )}
            </group>
            <WireArc from={sk.pos} to={[-0.35 + (i - 1) * 0.45, 2.0, 0.15]}
              p={arcP} color="#F59E0B" t={t} seed={i * 0.37} />
          </group>
        );
      })}
      <SharpColumn t={t} from={47.2} to={64.8} t0={S.end - 1.6} t1={S.end} color="#F59E0B" />
    </group>
  );
};

const FocusScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.focus;
  const crush = prog(t, 37.67, 39.05); // "Every notification switch taxes attention"
  const collapse = prog(t, 39.93, 41.2); // "One tab, one task"
  const phoneAway = prog(t, 41.56, 42.6); // "phone in another room"
  const needle = lerp(lerp(0.85, -0.95, crush), 1.05, collapse);
  const squash = 1 - crush * 0.34 * (1 - collapse);
  return (
    <group>
      <Plinth color="#38BDF8" t={t} t0={S.start} />
      <HingedTile n={4} color="#0369A1" t={t} t0={S.start} position={[-1.65, 0.42, 1.2]} />
      <Brain t={t} clarity={clarityAt(t)} color="#38BDF8" beam={collapse} />
      {/* attention gauge being crushed, then recovering */}
      <group position={[0.05, 1.05, 1.6]} rotation={[-0.42, 0.65, 0]} scale={[1.18, 1.18 * squash, 1.18]}>
        <mesh castShadow rotation={[Math.PI / 2, 0, Math.PI]}>
          <cylinderGeometry args={[0.62, 0.62, 0.16, 44, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#0C4A6E" roughness={0.35} metalness={0.4}
            emissive="#38BDF8" emissiveIntensity={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.085]} rotation={[0, 0, 0]}>
          <circleGeometry args={[0.55, 44, 0, Math.PI]} />
          <meshStandardMaterial color="#E0F2FE" roughness={0.5} />
        </mesh>
        {[-1.15, -0.58, 0, 0.58, 1.15].map((a, i) => (
          <mesh key={i} position={[Math.sin(a) * 0.46, Math.cos(a) * 0.46, 0.095]}
            rotation={[0, 0, -a]}>
            <boxGeometry args={[0.035, 0.13, 0.015]} />
            <meshStandardMaterial color={i === 0 ? '#EF4444' : i === 4 ? '#22C55E' : '#0369A1'} />
          </mesh>
        ))}
        <group position={[0, 0, 0.11]} rotation={[0, 0, -needle]}>
          <mesh position={[0, 0.24, 0]}>
            <coneGeometry args={[0.045, 0.5, 12]} />
            <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.9} />
          </mesh>
        </group>
        <mesh position={[0, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.06, 20]} />
          <meshStandardMaterial color="#1F2937" roughness={0.3} metalness={0.7} />
        </mesh>
        <RoundedBox args={[1.35, 0.14, 0.3]} radius={0.05} position={[0, -0.1, 0]} castShadow>
          <meshStandardMaterial color="#1E293B" roughness={0.4} metalness={0.5} />
        </RoundedBox>
      </group>
      {/* notification cards: stacking/crushing, then collapsing to one */}
      {Array.from({length: 7}).map((_, i) => {
        const keep = i === 3;
        const stackP = clamp01(crush * 1.3 - i * 0.06);
        const a = (i / 7) * Math.PI * 2 + t * 0.22 * (1 - crush);
        const orbit: [number, number, number] = [
          0.55 + Math.cos(a) * 1.5, 1.9 + Math.sin(i * 2.4) * 0.65, 0.8 + Math.sin(a) * 0.65];
        const stacked: [number, number, number] = [
          0.05 + (rnd(i + 60) - 0.5) * 0.22, 1.78 + i * 0.17, 1.6 + (rnd(i + 80) - 0.5) * 0.18];
        let x = lerp(orbit[0], stacked[0], stackP);
        let y = lerp(orbit[1], stacked[1], stackP);
        let z = lerp(orbit[2], stacked[2], stackP);
        if (keep) {
          x = lerp(x, 0.95, collapse); y = lerp(y, 2.35, collapse); z = lerp(z, 1.1, collapse);
        } else {
          x = lerp(x, x + Math.cos(a) * 1.6, collapse);
          y = lerp(y, y + 1.3, collapse);
        }
        const s = keep ? 1 + collapse * 0.7 : 1 - collapse * 0.94;
        if (s <= 0.03) return null;
        return (
          <group key={i} position={[x, y, z]}
            rotation={[0.08, lerp(-0.4, 0.65, Math.max(stackP, keep ? collapse : 0)),
              (rnd(i + 40) - 0.5) * 0.22 * stackP * (1 - collapse)]}
            scale={[s, s, s]}>
            <RoundedBox args={[0.98, 0.36, 0.07]} radius={0.07} castShadow>
              <meshStandardMaterial color={keep ? '#0C4A6E' : '#1E293B'} roughness={0.38}
                metalness={0.3} emissive="#38BDF8" emissiveIntensity={keep ? 0.6 : 0.25} />
            </RoundedBox>
            <mesh position={[-0.34, 0, 0.045]}>
              <sphereGeometry args={[0.08, 16, 12]} />
              <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.5} />
            </mesh>
            <RoundedBox args={[0.52, 0.075, 0.02]} radius={0.03} position={[0.13, 0.06, 0.045]}>
              <meshStandardMaterial color="#E2E8F0" roughness={0.5} />
            </RoundedBox>
            <RoundedBox args={[0.4, 0.065, 0.02]} radius={0.03} position={[0.07, -0.08, 0.045]}>
              <meshStandardMaterial color="#94A3B8" roughness={0.5} />
            </RoundedBox>
            {keep && collapse > 0.6 && (
              <mesh position={[0.34, 0, 0.05]}>
                <sphereGeometry args={[0.07, 16, 12]} />
                <meshStandardMaterial color="#22C55E" emissive="#22C55E" emissiveIntensity={1.8} />
              </mesh>
            )}
          </group>
        );
      })}
      {/* single focused beam from the one card into the brain */}
      {collapse > 0.25 && (
        <group>
          <mesh geometry={tubeGeo([[0.95, 2.35, 1.1], [0.35, 2.3, 0.6], [-0.2, 2.05, 0.25]], 0.045, 32)}>
            <meshStandardMaterial color="#BAE6FD" emissive="#38BDF8"
              emissiveIntensity={2.2} transparent opacity={collapse * 0.95} />
          </mesh>
          <mesh position={[0.38, 2.28, 0.62]} rotation={[0, 0.65, 1.15]}
            scale={[collapse, collapse, collapse]}>
            <coneGeometry args={[0.34, 1.15, 26, 1, true]} />
            <meshBasicMaterial color="#38BDF8" transparent opacity={0.16 * collapse}
              side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
      )}
      {/* door frame + phone sliding through it, away */}
      <group position={[2.05, 0.42, 1.35]} rotation={[0, 0.65, 0]}>
        {[-0.42, 0.42].map((x) => (
          <RoundedBox key={x} args={[0.14, 1.7, 0.16]} radius={0.04}
            position={[x, 0.85, 0]} castShadow>
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.4}
              emissive="#38BDF8" emissiveIntensity={0.18} />
          </RoundedBox>
        ))}
        <RoundedBox args={[1.0, 0.16, 0.16]} radius={0.04} position={[0, 1.74, 0]} castShadow>
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.4}
            emissive="#38BDF8" emissiveIntensity={0.18} />
        </RoundedBox>
        <mesh position={[0, 0.85, -0.06]}>
          <planeGeometry args={[0.72, 1.62]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.1 + phoneAway * 0.16}
            depthWrite={false} />
        </mesh>
      </group>
      <group position={[lerp(1.3, 2.45, phoneAway), 0.95 - phoneAway * 0.1, 1.5]}
        rotation={[0.35, 0.65, phoneAway * 0.25]} scale={[1.3 - phoneAway * 0.45, 1.3 - phoneAway * 0.45, 1.3]}>
        <Phone lit={1 - phoneAway} />
      </group>
      <SharpColumn t={t} from={64.8} to={82.4} t0={S.end - 1.6} t1={S.end} color="#38BDF8" />
    </group>
  );
};

const FoodScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.food;
  const plate = pop(t, S.a, 0.5);
  const oil = pop(t, 46.15, 0.55); // "Olive oil,"
  const fish = pop(t, 46.81, 0.55); // "fish,"
  const veg = pop(t, 47.33, 0.55); // "vegetables,"
  const talk = prog(t, 48.17, 49.6); // "real conversation"
  const shield = prog(t, 49.28, 50.4); // "protect the aging brain"
  const heads = pop(t, 45.05, 0.5); // "stay social"
  return (
    <group>
      <Plinth color="#FB7185" t={t} t0={S.start} />
      <HingedTile n={5} color="#BE123C" t={t} t0={S.start} position={[-1.65, 0.42, 1.2]} />
      <Brain t={t} clarity={clarityAt(t)} color="#FB7185" />
      {/* protective shield arc over the brain */}
      {shield > 0 && (
        <group position={[-0.35, 1.66, -0.3]}>
          <mesh scale={[1.35, 1.15, 1.35]} rotation={[0, 0, 0]}>
            <sphereGeometry args={[1, 40, 26, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
            <meshPhysicalMaterial color="#FDA4AF" transparent opacity={shield * 0.22}
              roughness={0.12} clearcoat={0.9} side={THREE.DoubleSide} depthWrite={false}
              emissive="#FB7185" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.35, 1.35, 1]}>
            <torusGeometry args={[0.99, 0.028, 10, 56]} />
            <meshStandardMaterial color="#FDA4AF" emissive="#FB7185"
              emissiveIntensity={1.5 * shield} transparent opacity={shield} />
          </mesh>
        </group>
      )}
      {/* plate assembling ingredient by ingredient */}
      <group position={[0.62, 0.48, 1.2]} scale={[plate * 1.08, plate * 1.08, plate * 1.08]}
        rotation={[0, -0.3 + t * 0.03, 0]}>
        <Plate oil={oil} fish={fish} veg={veg} t={t} />
      </group>
      {/* two heads in conversation, rings travelling between them */}
      {heads > 0 && (
        <group>
          <group position={[-1.75, 2.02, 0.5]} scale={[heads, heads, heads]} rotation={[0, 0.65, 0]}>
            <HeadSilhouette color="#38BDF8" />
          </group>
          <group position={[0.8, 2.22, -0.4]} scale={[heads, heads, heads]} rotation={[0, 0.65, 0]}>
            <HeadSilhouette color="#FB7185" flip />
          </group>
          {talk > 0 && [0, 1, 2].map((i) => {
            const u = (talk * 1.2 + i / 3) % 1;
            const dir = i % 2 === 0;
            const x = lerp(dir ? -1.25 : 0.35, dir ? 0.35 : -1.25, u);
            const y = lerp(dir ? 2.12 : 2.32, dir ? 2.32 : 2.12, u) + Math.sin(u * Math.PI) * 0.22;
            const z = lerp(dir ? 0.3 : -0.5, dir ? -0.5 : 0.3, u);
            const r = 0.13 + Math.sin(u * Math.PI) * 0.17;
            return (
              <group key={i} position={[x, y, z]} rotation={[0.4, 0.65, 0]}>
                <mesh>
                  <torusGeometry args={[r, 0.032, 10, 40]} />
                  <meshStandardMaterial color={dir ? '#7DD3FC' : '#FDA4AF'}
                    emissive={dir ? '#38BDF8' : '#FB7185'} emissiveIntensity={1.7}
                    transparent opacity={Math.sin(u * Math.PI) * 0.95 + 0.05} />
                </mesh>
                {[-0.09, 0, 0.09].map((dx, j) => (
                  <mesh key={j} position={[dx, 0, 0.02]}>
                    <sphereGeometry args={[0.032, 12, 10]} />
                    <meshStandardMaterial color="#FFFFFF"
                      emissive={dir ? '#38BDF8' : '#FB7185'} emissiveIntensity={1.8}
                      transparent opacity={Math.sin(u * Math.PI)} />
                  </mesh>
                ))}
              </group>
            );
          })}
        </group>
      )}
      <SharpColumn t={t} from={82.4} to={100} t0={S.end - 1.6} t1={S.end} color="#FB7185" />
    </group>
  );
};

const CtaScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.cta;
  const icons = ['moon', 'shoe', 'book', 'phone', 'plate'] as const;
  return (
    <group>
      <Plinth color="#22C55E" t={t} t0={S.start - 0.2} />
      <Brain t={t} clarity={1} color="#FACC15" />
      {HABITS.map((h, i) => {
        const rise = prog(t, S.a + i * 0.14, S.a + 0.8 + i * 0.14);
        const hgt = (0.5 + i * 0.3) * rise;
        const pulse = 1 + Math.sin(t * 3 + i) * 0.02;
        const iconS = pop(t, S.a + 0.55 + i * 0.14, 0.45);
        return (
          <group key={h.n} position={[-1.75 + i * 0.88, 0.42, 1.5]}>
            <RoundedBox args={[0.66, Math.max(hgt, 0.05), 0.66]} radius={0.08}
              position={[0, hgt / 2, 0]} scale={[pulse, 1, pulse]} castShadow>
              <meshStandardMaterial color={h.color} roughness={0.27} metalness={0.3}
                emissive={h.color} emissiveIntensity={0.55} />
            </RoundedBox>
            <mesh position={[0, hgt + 0.04, 0]}>
              <cylinderGeometry args={[0.36, 0.4, 0.08, 28]} />
              <meshStandardMaterial color="#1F2937" roughness={0.35} metalness={0.6} />
            </mesh>
            {iconS > 0 && (
              <group position={[0, hgt + 0.42 + Math.sin(t * 2.2 + i * 1.6) * 0.04, 0]}
                scale={[iconS * 0.62, iconS * 0.62, iconS * 0.62]} rotation={[0, 0.65, 0]}>
                {icons[i] === 'moon' && <MoonLamp t={t} />}
                {icons[i] === 'shoe' && <Shoe />}
                {icons[i] === 'book' && (
                  <group rotation={[0.2, 0, 0]}><Book open={1} /></group>
                )}
                {icons[i] === 'phone' && <Phone lit={0.4} />}
                {icons[i] === 'plate' && <Plate oil={1} fish={1} veg={1} t={t} />}
              </group>
            )}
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
