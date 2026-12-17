import React, {useEffect, useMemo, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {ContactShadows, Environment, Lightformer} from '@react-three/drei';
import {continueRender, delayRender} from 'remotion';
import {MODEL_DATA} from '../assets/models-data';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone as skeletonClone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {HABITS, SCENES, W, H, clamp01, lerp, pop, prog} from '../lib';

/* ---------- real GLTF models (CC0 / CC-BY, see REFERENCE-NOTES v3) ---------- */
const MODEL_FILES = [
  'brain-google', 'moon', 'guitar', 'smartphone', 'bell', 'heart', 'shield',
  'sneaker', 'character1', 'character2', 'book', 'speech', 'alarm', 'battery',
  'bed', 'books', 'laptop', 'lamp', 'doorway', 'pillow',
  'bottle-oil', 'fish', 'plate-dinner', 'tomato', 'broccoli', 'lemon', 'salad', 'avocado',
] as const;
type ModelName = (typeof MODEL_FILES)[number];
type Loaded = {scene: THREE.Group; animations: THREE.AnimationClip[]};
const cache = new Map<string, Loaded>();
let loadPromise: Promise<void> | null = null;
const loadAll = () => {
  if (!loadPromise) {
    const loader = new GLTFLoader();
    // Kenney food GLBs reference Textures/colormap.png externally -> serve embedded copy
    loader.manager.setURLModifier((url) =>
      url.endsWith('colormap.png')
        ? `data:image/png;base64,${MODEL_DATA['__colormap']}` : url);
    const b64ToBuffer = (b64: string) => {
      const bin = atob(b64);
      const buf = new ArrayBuffer(bin.length);
      const view = new Uint8Array(buf);
      for (let i = 0; i < bin.length; i++) view[i] = bin.charCodeAt(i);
      return buf;
    };
    loadPromise = Promise.all(MODEL_FILES.map(async (name) => {
      const g = await loader.parseAsync(b64ToBuffer(MODEL_DATA[name]), '');
      cache.set(name, {scene: g.scene as THREE.Group, animations: g.animations});
    })).then(() => undefined);
  }
  return loadPromise;
};

const useModelsReady = () => {
  const [ready, setReady] = useState(cache.size === MODEL_FILES.length);
  const [handle] = useState(() => (ready ? null : delayRender('loading GLTF models')));
  useEffect(() => {
    if (ready) return;
    let alive = true;
    loadAll().then(() => {
      if (alive) setReady(true);
      if (handle !== null) continueRender(handle);
    }).catch(() => { if (handle !== null) continueRender(handle); });
    return () => { alive = false; };
  }, [ready, handle]);
  return ready;
};

type ModelProps = {
  name: ModelName;
  /** target size = largest bbox dimension, world units */
  size: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  /** pop-in start time; scale springs from 0 */
  popAt?: number;
  t: number;
  /** idle float amplitude */
  float?: number;
  /** slow spin (rad/s) */
  spin?: number;
  /** emissive glow color + strength (reactive pulse) */
  glow?: string;
  glowStrength?: number;
  /** built-in animation clip name (substring match), frame-driven */
  clip?: string;
  clipSpeed?: number;
  /** anchor: 'center' (default) or 'bottom' (feet/base on position y) */
  anchor?: 'center' | 'bottom';
  opacity?: number;
  tint?: string;
};

const Model: React.FC<ModelProps> = ({
  name, size, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1,
  popAt, t, float = 0.05, spin = 0, glow, glowStrength = 0,
  clip, clipSpeed = 1, anchor = 'center', opacity = 1, tint,
}) => {
  const obj = useMemo(() => {
    const src = cache.get(name);
    if (!src) return null;
    const root = skeletonClone(src.scene) as THREE.Group;
    const mats: THREE.MeshStandardMaterial[] = [];
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const m = (mesh.material as THREE.MeshStandardMaterial).clone();
        mesh.material = m;
        mats.push(m);
      }
    });
    root.updateMatrixWorld(true);
    const box = name.startsWith('character')
      ? new THREE.Box3(new THREE.Vector3(-0.45, 0, -0.3), new THREE.Vector3(0.45, 1.85, 0.3))
      : new THREE.Box3().setFromObject(root);
    const dims = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = size / Math.max(dims.x, dims.y, dims.z, 0.0001);
    let mixer: THREE.AnimationMixer | null = null;
    if (clip && src.animations.length) {
      const found = src.animations.find((a) => a.name === clip)
        ?? src.animations.find((a) => a.name.toLowerCase().includes(clip.toLowerCase()));
      if (found) {
        mixer = new THREE.AnimationMixer(root);
        mixer.clipAction(found).play();
      }
    }
    return {root, mats, s, center, minY: box.min.y, mixer};
  }, [name, size, clip]);

  if (!obj) return null;
  if (obj.mixer) obj.mixer.setTime(t * clipSpeed);

  const popScale = popAt === undefined ? 1 : pop(t, popAt, 0.5);
  if (popScale <= 0) return null;
  // reactive pulse right after pop-in + gentle breathing
  const sincePop = popAt === undefined ? 99 : t - popAt;
  const pulse = sincePop < 1.1 ? Math.sin(sincePop * 9) * 0.07 * (1 - sincePop / 1.1) : 0;
  const breathe = 1 + Math.sin(t * 2.1 + position[0] * 3) * 0.012;
  const total = obj.s * scale * popScale * (1 + pulse) * breathe;
  const floatY = Math.sin(t * 1.6 + position[0] * 2.4 + position[2]) * float;

  for (const m of obj.mats) {
    if (tint) m.color = new THREE.Color(tint);
    if (glow) {
      m.emissive = new THREE.Color(glow);
      m.emissiveIntensity = glowStrength;
    }
    if (opacity < 1) { m.transparent = true; m.opacity = opacity; }
  }

  const offY = anchor === 'bottom' ? -obj.minY : -obj.center.y;
  return (
    <group position={[position[0], position[1] + floatY, position[2]]}
      rotation={[rotation[0], rotation[1] + t * spin, rotation[2]]}>
      <group scale={[total, total, total]}>
        <primitive object={obj.root} position={[-obj.center.x, offY, -obj.center.z]} />
      </group>
    </group>
  );
};

/* ---------- camera ---------- */
type CamKey = {pos: [number, number, number]; zoom: number; lookY: number};
const CAMS: Array<{t0: number; t1: number; from: CamKey; to: CamKey}> = [
  {t0: SCENES.hook.start, t1: SCENES.hook.end, from: {pos: [8.5, 5.5, 10], zoom: 126, lookY: 1.5}, to: {pos: [6.5, 4.6, 10.5], zoom: 148, lookY: 1.55}},
  {t0: SCENES.sleep.start, t1: SCENES.sleep.end, from: {pos: [8.8, 4.8, 9.2], zoom: 146, lookY: 1.45}, to: {pos: [5.6, 5.4, 10.6], zoom: 152, lookY: 1.5}},
  {t0: SCENES.exercise.start, t1: SCENES.exercise.end, from: {pos: [5.8, 5.0, 10.8], zoom: 148, lookY: 1.45}, to: {pos: [9.0, 4.6, 9.4], zoom: 154, lookY: 1.55}},
  {t0: SCENES.learn.start, t1: SCENES.learn.end, from: {pos: [8.6, 6.4, 9.6], zoom: 144, lookY: 1.3}, to: {pos: [7.4, 4.4, 10.6], zoom: 158, lookY: 1.7}},
  {t0: SCENES.focus.start, t1: SCENES.focus.end, from: {pos: [8.2, 4.2, 10.2], zoom: 150, lookY: 1.6}, to: {pos: [7.2, 6.6, 9.8], zoom: 146, lookY: 1.5}},
  {t0: SCENES.food.start, t1: SCENES.food.end, from: {pos: [8.8, 5.6, 9.8], zoom: 140, lookY: 1.5}, to: {pos: [6.8, 4.8, 10.4], zoom: 164, lookY: 1.6}},
  {t0: SCENES.cta.start, t1: SCENES.cta.end, from: {pos: [7.0, 5.0, 10.4], zoom: 152, lookY: 1.55}, to: {pos: [8.8, 6.2, 10.2], zoom: 132, lookY: 1.5}},
];
const CameraRig: React.FC<{t: number}> = ({t}) => {
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  const seg = CAMS.find((c) => t >= c.t0 && t < c.t1) ?? CAMS[CAMS.length - 1];
  const p = prog(t, seg.t0, seg.t1);
  camera.position.set(
    lerp(seg.from.pos[0], seg.to.pos[0], p) + Math.sin(t * 0.45) * 0.14,
    lerp(seg.from.pos[1], seg.to.pos[1], p),
    lerp(seg.from.pos[2], seg.to.pos[2], p));
  camera.zoom = lerp(seg.from.zoom, seg.to.zoom, p);
  camera.lookAt(0, lerp(seg.from.lookY, seg.to.lookY, p), 0);
  camera.updateProjectionMatrix();
  return null;
};

/* ---------- floating island disc (NO grid, NO tiles) ---------- */
const Island: React.FC<{t: number; color: string}> = ({t, color}) => {
  const bob = Math.sin(t * 0.9) * 0.045;
  return (
    <group position={[0, bob, 0]}>
      <mesh position={[0, -0.16, 0]} receiveShadow>
        <cylinderGeometry args={[2.95, 2.45, 0.34, 72]} />
        <meshStandardMaterial color="#161C28" roughness={0.42} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[2.95, 2.95, 0.05, 72]} />
        <meshStandardMaterial color="#171E2B" roughness={0.5} metalness={0.25} />
      </mesh>
      <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.95, 0.035, 12, 96]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.15}
          roughness={0.3} metalness={0.4} />
      </mesh>
      {/* soft under-glow */}
      <mesh position={[0, -0.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[1.7, 0.9, 48, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.1}
          side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* parallax dust in 3D */
const Dust: React.FC<{t: number}> = ({t}) => {
  const pts = useMemo(() => Array.from({length: 130}, (_, i) => {
    const r = (n: number) => {
      const x = Math.sin(i * 91.7 + n * 47.3) * 24634.63;
      return x - Math.floor(x);
    };
    return {p: [(r(1) - 0.5) * 11, r(2) * 5.2 - 0.4, (r(3) - 0.5) * 7 - 1] as [number, number, number],
      s: 0.012 + r(4) * 0.03, ph: r(5) * 6.28};
  }), []);
  return (
    <group>
      {pts.map((d, i) => (
        <mesh key={i} position={[d.p[0] + Math.sin(t * 0.3 + d.ph) * 0.25,
          d.p[1] + Math.sin(t * 0.22 + d.ph * 2) * 0.3, d.p[2]]}>
          <sphereGeometry args={[d.s, 8, 8]} />
          <meshBasicMaterial color="#AFC6EE" transparent opacity={0.5} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- sharpness ring around the brain ---------- */
const clarityAt = (t: number) => {
  const ends = [SCENES.sleep.end, SCENES.exercise.end, SCENES.learn.end, SCENES.focus.end, SCENES.food.end];
  let c = 0.12;
  for (const e of ends) c += 0.176 * prog(t, e - 1.6, e);
  return Math.min(1, c);
};
const sharpAt = (t: number) => Math.round(clarityAt(t) * 100);

const BrainHero: React.FC<{t: number; color: string; position?: [number, number, number];
  size?: number; ring?: boolean}> = ({t, color, position = [-0.55, 2.05, -0.35], size = 2.15, ring = true}) => {
  const clarity = clarityAt(t);
  const arc = Math.max(clarity, 0.02) * Math.PI * 2;
  const fog = 1 - clarity;
  return (
    <group>
      <Model name="brain-google" size={size} t={t} position={position}
        rotation={[0.08, 0.55 + Math.sin(t * 0.35) * 0.22, 0]} float={0.07}
        tint="#F0A6BC" glow="#FF7A9C"
        glowStrength={0.08 + clarity * 0.42} />
      {/* fog puffs choking the brain, thinning as clarity rises */}
      {fog > 0.06 && Array.from({length: 9}).map((_, i) => {
        const a = (i / 9) * Math.PI * 2 + t * 0.16;
        const r = 1.15 + Math.sin(i * 2.7) * 0.25;
        const s = fog * (0.34 + (i % 3) * 0.1);
        return (
          <mesh key={i} position={[position[0] + Math.cos(a) * r,
            position[1] + Math.sin(i * 1.9 + t * 0.5) * 0.45,
            position[2] + Math.sin(a) * r * 0.7]} scale={[s * 1.5, s, s]}>
            <sphereGeometry args={[1, 20, 16]} />
            <meshStandardMaterial color="#8A94A8" transparent opacity={fog * 0.4}
              roughness={1} depthWrite={false} />
          </mesh>
        );
      })}
      {ring && (
        <group position={position} rotation={[0.42, 0, -t * 0.12]}>
          <mesh>
            <torusGeometry args={[1.42, 0.028, 10, 96]} />
            <meshStandardMaterial color="#46536E" roughness={0.4} metalness={0.5} transparent opacity={0.55} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[1.42, 0.045, 12, 96, arc]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.7}
              roughness={0.3} />
          </mesh>
        </group>
      )}
      <pointLight position={[position[0], position[1] + 0.4, position[2] + 1.2]}
        intensity={2 + clarity * 7} color={color} distance={7} />
    </group>
  );
};

/* arc line with travelling pulse (semantic wiring) */
const WireArc: React.FC<{from: [number, number, number]; to: [number, number, number];
  p: number; color: string; t: number; seed: number}> = ({from, to, p, color, t, seed}) => {
  const curve = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y += 0.6;
    return new THREE.CatmullRomCurve3([a, mid, b]);
  }, [from, to]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 40, 0.024, 8, false), [curve]);
  if (p <= 0) return null;
  const pulsePos = curve.getPointAt(clamp01(p) * ((t * 0.75 + seed) % 1));
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2}
          transparent opacity={p * 0.95} roughness={0.3} />
      </mesh>
      <mesh position={[pulsePos.x, pulsePos.y, pulsePos.z]}>
        <sphereGeometry args={[0.06, 14, 12]} />
        <meshStandardMaterial color="#FFFFFF" emissive={color} emissiveIntensity={2.6} />
      </mesh>
    </group>
  );
};

/* ---------- scenes ---------- */
const HookScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.hook;
  const causes: Array<{name: ModelName; t0: number; size: number}> = [
    {name: 'battery', t0: 2.29, size: 0.95},
    {name: 'moon', t0: 3.23, size: 1.0},
    {name: 'bell', t0: 4.33, size: 0.95},
  ];
  return (
    <group>
      <Island t={t} color="#818CF8" />
      <BrainHero t={t} color="#818CF8" position={[0, 2.25, -0.3]} size={2.5} />
      {causes.map((c, i) => {
        const dim = 1 - prog(t, S.b, S.d) * 0.55;
        return (
          <group key={c.name}>
            <Model name={c.name} size={c.size} t={t} popAt={c.t0} scale={dim}
              position={[-1.7 + i * 1.7, 0.95 + Math.sin(t * 1.8 + i * 2) * 0.06, 1.55]}
              rotation={[0, 0.6, c.name === 'bell' ? Math.sin(t * 13) * 0.16 : 0]}
              glow="#EF4444" glowStrength={0.25} />
            {/* red cross over each cause */}
            <group position={[-1.7 + i * 1.7, 0.95, 2.05]} scale={[dim, dim, dim]}
              rotation={[0, 0.6, 0]}>
              {[0.7, -0.7].map((rz) => (
                <mesh key={rz} rotation={[0, 0, rz]}>
                  <boxGeometry args={[0.09, 0.95, 0.05]} />
                  <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.3} />
                </mesh>
              ))}
            </group>
          </group>
        );
      })}
      {/* five habit orbs rising on "Five ways" */}
      {HABITS.map((h, i) => {
        const rise = prog(t, S.b + i * 0.16, S.b + 0.85 + i * 0.16);
        if (rise <= 0) return null;
        return (
          <mesh key={h.n} position={[-1.9 + i * 0.95, 0.35 + rise * (0.55 + i * 0.22), 2.25]}
            scale={[rise, rise, rise]}>
            <sphereGeometry args={[0.17, 24, 18]} />
            <meshStandardMaterial color={h.color} emissive={h.color} emissiveIntensity={1.2}
              roughness={0.25} />
          </mesh>
        );
      })}
    </group>
  );
};

const SleepScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.sleep;
  const drain = prog(t, 11.29, 13.0);
  const lockIn = prog(t, 12.82, 13.9);
  const pillTip = prog(t, 14.3, 15.2);
  return (
    <group>
      <Island t={t} color="#818CF8" />
      <BrainHero t={t} color="#818CF8" position={[-0.85, 2.35, -0.55]} size={2.1} />
      <Model name="moon" size={1.35} t={t} popAt={S.a} position={[1.55, 3.15, -1.1]}
        spin={0.12} glow="#FDE68A" glowStrength={0.35} />
      <Model name="bed" size={2.5} t={t} popAt={S.start + 0.2} anchor="bottom"
        position={[0.95, 0.05, 0.95]} rotation={[0, -0.5, 0]} float={0.015} />
      <Model name="lamp" size={0.85} t={t} popAt={S.start + 0.45} anchor="bottom"
        position={[2.15, 0.05, 0.1]} glow="#FDE68A" glowStrength={0.5} float={0.01} />
      <Model name="alarm" size={0.8} t={t} popAt={8.71} position={[-2.0, 0.75, 1.35]}
        rotation={[0, 0.6, Math.sin(t * 16) * 0.05]} />
      {/* waste particles draining out of the brain */}
      {drain > 0 && drain < 1 && Array.from({length: 26}).map((_, i) => {
        const u = (drain * 1.6 + i / 26) % 1;
        const x = lerp(-0.85 + Math.sin(i * 2.4) * 0.5, 0.35, u);
        const y = lerp(1.85, 0.28, u * u);
        const z = lerp(-0.2, 1.5, u);
        return (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[0.045, 12, 10]} />
            <meshStandardMaterial color="#A3E635" emissive="#65A30D" emissiveIntensity={1.4}
              transparent opacity={1 - u * 0.5} />
          </mesh>
        );
      })}
      {/* memory orbs flying in and locking */}
      {lockIn > 0 && Array.from({length: 6}).map((_, i) => {
        const u = clamp01(lockIn * 1.25 - i * 0.05);
        const a = (i / 6) * Math.PI * 2;
        const from: [number, number, number] = [1.55 + Math.cos(a) * 0.8, 3.0, -0.6 + Math.sin(a) * 0.5];
        const to: [number, number, number] = [-0.85 + Math.cos(a) * 0.62, 2.5 + Math.sin(a * 2) * 0.3, -0.1];
        return (
          <mesh key={i} position={[lerp(from[0], to[0], u), lerp(from[1], to[1], u) + Math.sin(u * Math.PI) * 0.5,
            lerp(from[2], to[2], u)]} scale={[0.6 + u * 0.4, 0.6 + u * 0.4, 0.6 + u * 0.4]}>
            <sphereGeometry args={[0.1, 18, 14]} />
            <meshStandardMaterial color="#E0E7FF" emissive="#818CF8" emissiveIntensity={2.2} />
          </mesh>
        );
      })}
      {/* supplement bottle (oil bottle stand-in) tipping over, crossed */}
      <Model name="bottle-oil" size={0.95} t={t} popAt={14.04}
        position={[2.0, 0.62 - pillTip * 0.25, 1.7]}
        rotation={[0, 0.5, pillTip * 1.5]} />
      {pillTip > 0.4 && (
        <group position={[2.0, 0.85, 2.15]} scale={[pillTip, pillTip, pillTip]} rotation={[0, 0.6, 0]}>
          <mesh>
            <torusGeometry args={[0.45, 0.05, 10, 44]} />
            <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.4} />
          </mesh>
          <mesh rotation={[0, 0, -0.78]}>
            <boxGeometry args={[0.09, 0.85, 0.05]} />
            <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.4} />
          </mesh>
        </group>
      )}
    </group>
  );
};

const ExerciseScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.exercise;
  const walkP = prog(t, 17.26, 24.5);
  const reveal = prog(t, 25.48, 27.2);
  const charX = lerp(-2.1, 1.15, walkP);
  const beat = 1 + Math.max(0, Math.sin(t * 6.4)) * 0.16;
  return (
    <group>
      <Island t={t} color="#22C55E" />
      <BrainHero t={t} color="#22C55E" position={[-0.7, 2.45, -0.85]} size={1.85} />
      {/* animated character actually walking across the island */}
      <Model name="character1" size={1.0} t={t} popAt={S.start + 0.15} anchor="bottom"
        position={[charX, 0.05 + Math.abs(Math.sin(t * 5.2)) * 0.03, 1.25]}
        rotation={[0, 1.25, 0]} float={0} clip="Walk" clipSpeed={1.35} />
      <Model name="sneaker" size={1.05} t={t} popAt={17.26}
        position={[1.95, 0.85 + Math.abs(Math.sin(t * 5.2)) * 0.14, 1.5]}
        rotation={[0, -1.15, Math.sin(t * 5.2) * 0.14]} />
      <Model name="heart" size={0.95} t={t} popAt={20.06} scale={beat}
        position={[1.75, 2.5, 0.35]} rotation={[0, 0.6, 0]}
        glow="#EF4444" glowStrength={0.55} />
      {/* four week-day orbs on "four times a week" */}
      {[0, 1, 2, 3].map((i) => {
        const s = pop(t, 18.72 + i * 0.22, 0.4);
        if (s <= 0) return null;
        return (
          <mesh key={i} position={[-1.85 + i * 0.72, 3.85 + Math.sin(t * 2 + i) * 0.05, -0.9]}
            scale={[s, s, s]}>
            <sphereGeometry args={[0.24, 24, 18]} />
            <meshStandardMaterial color="#22C55E" emissive="#22C55E" emissiveIntensity={1.1}
              roughness={0.25} />
          </mesh>
        );
      })}
      {/* hippocampus callout: glowing core + ring inside brain silhouette */}
      {reveal > 0 && (
        <group position={[-0.7, 2.45, 0.05]}>
          <mesh scale={[reveal * (1 + Math.sin(t * 4) * 0.08), reveal, reveal]}>
            <sphereGeometry args={[0.3, 24, 18]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={2.4}
              transparent opacity={0.92} />
          </mesh>
          <mesh rotation={[0.5, 0.65, 0]} scale={[0.7 + reveal * 0.9, 0.7 + reveal * 0.9, 1]}>
            <torusGeometry args={[0.62, 0.032, 10, 52]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={1.7}
              transparent opacity={0.95} />
          </mesh>
          <pointLight intensity={reveal * 7} color="#F59E0B" distance={5} />
        </group>
      )}
    </group>
  );
};

const LearnScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.learn;
  const skills: Array<{name: ModelName; t0: number; pos: [number, number, number]; size: number; rot?: [number, number, number]}> = [
    {name: 'speech', t0: 30.36, pos: [-2.05, 2.7, 0.7], size: 1.25},
    {name: 'guitar', t0: 31.3, pos: [1.65, 2.15, 0.35], size: 2.0, rot: [0, 0.5, -0.35]},
    {name: 'laptop', t0: 32.01, pos: [1.15, 0.95, 1.6], size: 1.5, rot: [0, 0.35, 0]},
  ];
  const wire = prog(t, 32.8, 34.9);
  return (
    <group>
      <Island t={t} color="#F59E0B" />
      <BrainHero t={t} color="#F59E0B" position={[-0.45, 2.45, -0.6]} size={2.0} />
      <Model name="book" size={1.35} t={t} popAt={S.start + 0.2}
        position={[-1.45, 0.85, 1.55]} rotation={[-0.35, 0.55, 0]} float={0.04} />
      <Model name="books" size={0.95} t={t} popAt={S.start + 0.4} anchor="bottom"
        position={[-2.25, 0.05, 0.9]} rotation={[0, 0.4, 0]} float={0.01} />
      {skills.map((sk, i) => (
        <group key={sk.name}>
          <Model name={sk.name} size={sk.size} t={t} popAt={sk.t0} position={sk.pos}
            rotation={sk.rot ?? [0, 0.6, 0]} glow="#F59E0B" glowStrength={0.18} />
          <WireArc from={sk.pos} to={[-0.45 + (i - 1) * 0.5, 2.35, -0.1]}
            p={prog(t, sk.t0 + 0.35, sk.t0 + 1.6)} color="#F59E0B" t={t} seed={i * 0.37} />
        </group>
      ))}
      {/* new connections sparking on the brain surface, then stabilizing */}
      {wire > 0 && Array.from({length: 14}).map((_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const on = clamp01(wire * 1.4 - i * 0.03);
        const spark = wire < 0.75 ? Math.abs(Math.sin(t * 22 + i * 3)) : 1;
        return (
          <mesh key={i} position={[-0.45 + Math.cos(a) * 0.95,
            2.45 + Math.sin(a * 2.3) * 0.62, 0.12]}
            scale={[on * spark, on * spark, on * spark]}>
            <sphereGeometry args={[0.07, 14, 12]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={2.4} />
          </mesh>
        );
      })}
    </group>
  );
};

const FocusScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.focus;
  const crush = prog(t, 37.67, 39.05);
  const collapse = prog(t, 39.93, 41.2);
  const phoneAway = prog(t, 41.56, 42.6);
  return (
    <group>
      <Island t={t} color="#38BDF8" />
      <BrainHero t={t} color="#38BDF8" position={[-0.85, 2.55, -0.75]} size={1.95} />
      <Model name="bell" size={1.0} t={t} popAt={S.start + 0.2}
        position={[-2.15, 1.35, 1.15]} rotation={[0, 0.6, Math.sin(t * 15) * 0.2 * (1 - collapse)]}
        glow="#EF4444" glowStrength={0.4 * (1 - collapse)} />
      {/* seven phones orbiting/crushing, collapsing to ONE */}
      {Array.from({length: 7}).map((_, i) => {
        const keep = i === 3;
        const stackP = clamp01(crush * 1.3 - i * 0.06);
        const a = (i / 7) * Math.PI * 2 + t * 0.35 * (1 - crush);
        const orbit: [number, number, number] = [0.75 + Math.cos(a) * 1.65, 2.0 + Math.sin(i * 2.4) * 0.7, 0.75 + Math.sin(a) * 0.7];
        const stacked: [number, number, number] = [0.55 + (i % 3 - 1) * 0.34, 1.35 + Math.floor(i / 3) * 0.55, 1.55];
        let x = lerp(orbit[0], stacked[0], stackP);
        let y = lerp(orbit[1], stacked[1], stackP);
        let z = lerp(orbit[2], stacked[2], stackP);
        if (keep) {
          x = lerp(x, 1.05, collapse); y = lerp(y, 2.35, collapse); z = lerp(z, 1.15, collapse);
        } else {
          x = lerp(x, x + Math.cos(a) * 2.2, collapse);
          y = lerp(y, y + 1.8, collapse);
        }
        const s = keep ? 1 + collapse * 0.55 : 1 - collapse * 0.96;
        if (s <= 0.03) return null;
        return (
          <Model key={i} name="smartphone" size={0.92} t={t} scale={s}
            position={[x, y, z]} rotation={[0.1, 0.6 + Math.sin(t * 3 + i) * 0.12 * (1 - collapse), 0]}
            glow={keep ? '#22C55E' : '#EF4444'} glowStrength={keep ? collapse * 0.18 : 0.06}
            float={0.02} />
        );
      })}
      {/* single focused beam from the one phone into the brain */}
      {collapse > 0.25 && (
        <WireArc from={[1.05, 2.35, 1.15]} to={[-0.35, 2.5, -0.15]}
          p={collapse} color="#38BDF8" t={t} seed={0.2} />
      )}
      {/* doorway + phone sliding through it, away */}
      <Model name="doorway" size={2.1} t={t} popAt={41.56} anchor="bottom"
        position={[2.35, 0.05, 0.9]} rotation={[0, 0.55, 0]} float={0.008}
        glow="#38BDF8" glowStrength={0.22} />
      <Model name="smartphone" size={0.95} t={t} popAt={41.56}
        position={[lerp(1.55, 2.75, phoneAway), 1.15 - phoneAway * 0.15, 1.35]}
        rotation={[0.2, 0.6, phoneAway * 0.3]} scale={1 - phoneAway * 0.4}
        glow="#38BDF8" glowStrength={0.3 * (1 - phoneAway)} />
    </group>
  );
};

const FoodScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.food;
  const talk = prog(t, 48.17, 49.6);
  const shieldP = prog(t, 49.28, 50.4);
  return (
    <group>
      <Island t={t} color="#FB7185" />
      <BrainHero t={t} color="#FB7185" position={[-0.95, 2.5, -0.95]} size={1.7} />
      {/* shield model + dome protecting the brain */}
      <Model name="shield" size={1.5} t={t} popAt={49.28}
        position={[0.35, 2.6, -0.35]} rotation={[0.1, 0.6, 0]}
        glow="#FB7185" glowStrength={0.45} />
      {shieldP > 0 && (
        <mesh position={[-0.95, 2.6, -0.95]} scale={[1.3, 1.15, 1.3]}>
          <sphereGeometry args={[1, 40, 26, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshPhysicalMaterial color="#FDA4AF" transparent opacity={shieldP * 0.2}
            roughness={0.12} clearcoat={0.9} side={THREE.DoubleSide} depthWrite={false}
            emissive="#FB7185" emissiveIntensity={0.5} />
        </mesh>
      )}
      {/* plate assembling ingredient by ingredient on the words */}
      <Model name="plate-dinner" size={2.15} t={t} popAt={S.a} anchor="bottom"
        position={[0.75, 0.05, 1.25]} rotation={[0, t * 0.05, 0]} float={0.01} />
      <Model name="bottle-oil" size={1.25} t={t} popAt={46.15} anchor="bottom"
        position={[2.15, 0.05, 0.75]} rotation={[0, 0.4, 0]} float={0.01}
        glow="#A3E635" glowStrength={0.25} />
      <Model name="fish" size={1.15} t={t} popAt={46.81}
        position={[0.75, 0.52, 1.25]} rotation={[0, 0.7 + Math.sin(t * 2.4) * 0.1, 0]} float={0.03} />
      <Model name="tomato" size={0.5} t={t} popAt={47.33}
        position={[0.15, 0.42, 1.75]} float={0.025} />
      <Model name="broccoli" size={0.62} t={t} popAt={47.45}
        position={[1.35, 0.48, 1.7]} float={0.025} />
      <Model name="lemon" size={0.48} t={t} popAt={47.57}
        position={[1.25, 0.4, 0.85]} float={0.025} />
      <Model name="salad" size={0.95} t={t} popAt={47.69} anchor="bottom"
        position={[-0.55, 0.05, 1.85]} float={0.01} />
      {/* two animated characters in conversation */}
      <Model name="character2" size={0.95} t={t} popAt={45.05} anchor="bottom"
        position={[-1.85, 0.05, 0.75]} rotation={[0, 1.05, 0]} float={0}
        clip={talk > 0 ? 'Wave' : 'Idle'} clipSpeed={1.1} />
      <Model name="character1" size={0.95} t={t} popAt={45.2} anchor="bottom"
        position={[2.0, 0.05, -0.85]} rotation={[0, -0.95, 0]} float={0}
        clip={talk > 0 ? 'Idle' : 'Idle'} clipSpeed={1} />
      <Model name="speech" size={1.0} t={t} popAt={48.17}
        position={[-1.35, 2.35, 0.9]} rotation={[0, 0.6, 0]} float={0.05} />
      {talk > 0 && [0, 1, 2].map((i) => {
        const u = (talk * 1.15 + i / 3) % 1;
        const dir = i % 2 === 0;
        const x = lerp(dir ? -1.5 : 1.7, dir ? 1.7 : -1.5, u);
        const y = 2.15 + Math.sin(u * Math.PI) * 0.55;
        const z = lerp(dir ? 0.6 : -0.7, dir ? -0.7 : 0.6, u);
        const r = 0.14 + Math.sin(u * Math.PI) * 0.18;
        return (
          <mesh key={i} position={[x, y, z]} rotation={[0.4, 0.65, 0]}>
            <torusGeometry args={[r, 0.034, 10, 40]} />
            <meshStandardMaterial color={dir ? '#7DD3FC' : '#FDA4AF'}
              emissive={dir ? '#38BDF8' : '#FB7185'} emissiveIntensity={1.7}
              transparent opacity={Math.sin(u * Math.PI) * 0.95 + 0.05} />
          </mesh>
        );
      })}
    </group>
  );
};

const CtaScene: React.FC<{t: number}> = ({t}) => {
  const S = SCENES.cta;
  const icons: ModelName[] = ['moon', 'sneaker', 'book', 'smartphone', 'plate-dinner'];
  const sizes = [1.0, 1.05, 1.0, 0.95, 1.15];
  return (
    <group>
      <Island t={t} color="#FACC15" />
      <BrainHero t={t} color="#FACC15" position={[0, 2.75, -0.55]} size={2.35} />
      <Model name="character2" size={0.95} t={t} popAt={S.a + 0.3} anchor="bottom"
        position={[-2.3, 0.05, 0.9]} rotation={[0, 0.85, 0]} float={0}
        clip="Wave" clipSpeed={1.2} />
      {HABITS.map((h, i) => {
        const rise = prog(t, S.a + i * 0.14, S.a + 0.85 + i * 0.14);
        if (rise <= 0) return null;
        const x = -1.85 + i * 0.93;
        const topY = 0.3 + rise * (0.5 + i * 0.24);
        return (
          <group key={h.n}>
            <mesh position={[x, topY / 2, 1.75]} castShadow>
              <cylinderGeometry args={[0.3, 0.36, Math.max(topY, 0.05), 36]} />
              <meshStandardMaterial color={h.color} emissive={h.color} emissiveIntensity={0.5}
                roughness={0.3} metalness={0.3} />
            </mesh>
            <Model name={icons[i]} size={sizes[i]} t={t}
              popAt={S.a + 0.55 + i * 0.14}
              position={[x, topY + 0.55 + Math.sin(t * 2.2 + i * 1.6) * 0.05, 1.75]}
              rotation={[0, 0.6, 0]} float={0.03} />
          </group>
        );
      })}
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
  const islandColor = {hook: '#818CF8', sleep: '#818CF8', exercise: '#22C55E',
    learn: '#F59E0B', focus: '#38BDF8', food: '#FB7185', cta: '#FACC15'}[scene];
  return (
    <>
      <CameraRig t={t} />
      <fog attach="fog" args={['#0B0E16', 17, 32]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[6, 10, 5]} intensity={2.5} castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6}
        shadow-camera-top={6} shadow-camera-bottom={-6} />
      <directionalLight position={[-7, 4, -6]} intensity={0.95} color="#60A5FA" />
      <pointLight position={[0, 1.2, 4.5]} intensity={7} color="#FFE3B3" distance={12} />
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer form="rect" intensity={4} position={[0, 5, -9]} scale={[10, 10, 1]} />
          <Lightformer form="rect" intensity={2} position={[-5, 1, -1]} scale={[8, 2, 1]} color="#BFD7FF" />
          <Lightformer form="rect" intensity={2} position={[5, 0, 0]} scale={[8, 2, 1]} color="#FFE3B3" />
          <Lightformer form="circle" intensity={2.5} position={[0, 6, 2]} scale={[3, 3, 1]} />
        </group>
      </Environment>
      <Dust t={t} />
      <group position={[0, 0.35, 0]}>
        {scene === 'hook' && <HookScene t={t} />}
        {scene === 'sleep' && <SleepScene t={t} />}
        {scene === 'exercise' && <ExerciseScene t={t} />}
        {scene === 'learn' && <LearnScene t={t} />}
        {scene === 'focus' && <FocusScene t={t} />}
        {scene === 'food' && <FoodScene t={t} />}
        {scene === 'cta' && <CtaScene t={t} />}
      </group>
      <ContactShadows position={[0, 0.42, 0]} opacity={0.55} scale={11} blur={2.6}
        far={4.5} resolution={384} color="#000000" />
      <pointLight position={[0, -0.6, 0]} intensity={3} color={islandColor} distance={7} />
    </>
  );
};

export const IsoStage: React.FC<{t: number}> = ({t}) => {
  const ready = useModelsReady();
  return (
    <ThreeCanvas width={W} height={H} orthographic
      camera={{position: [8.5, 5.5, 10], zoom: 126, near: -50, far: 80}}
      gl={{antialias: true, alpha: true}} shadows
      style={{position: 'absolute', inset: 0}}>
      {ready && <World t={t} />}
    </ThreeCanvas>
  );
};

export {sharpAt};
