// S5 · "The Bridge (as-Sirat)" — visuals only (no text). Duration-agnostic: camera + light are driven by frame/dur.
// A long thin luminous bridge runs straight away from camera (-Z) over a dark chasm with a distant deep-orange glow far below.
// Crossers move at different speeds (Sahih Muslim 195): lightning, wind, birds, running, walking. Nobody falls; no flames close up.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, Easing, interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Person, ModelKey} from '../humans/Humans';
import {S as SW, XF} from '../timeline';
// PROPHET_HOLD: global seconds where the subtitle mentions the Prophet (61.26-63.92) +/- ~0.6 s -> empty wide bridge, no figures
const G0 = SW.s5[0] - XF / 2; export const HOLD: [number, number] = [60.6 - G0, 64.6 - G0];

// ---------- small self-contained helpers ----------
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ez = Easing.bezier(0.45, 0, 0.25, 1);
const ramp = (v: number, a: number, b: number) => interpolate(v, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ez});
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const radial = (inner: string, mid: string, outer: string) => canvasTex(256, 256, (x) => {
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, inner); g.addColorStop(0.35, mid); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
});
// vertical shaft: bright core fading at the sides and towards the bottom
const shaftTex = () => canvasTex(128, 512, (x) => {
  for (let i = 0; i < 128; i++) { const d = Math.abs(i - 64) / 64; const a = Math.pow(1 - d, 2.2);
    const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, `rgba(210,225,255,${a * 0.9})`); g.addColorStop(0.6, `rgba(200,215,255,${a * 0.35})`); g.addColorStop(1, 'rgba(200,215,255,0)');
    x.fillStyle = g; x.fillRect(i, 0, 1, 512); }
});
// lengthwise streak: bright head at v=1, tail to v=0, soft edges
const streakTex = () => canvasTex(64, 512, (x) => {
  for (let i = 0; i < 64; i++) { const d = Math.abs(i - 32) / 32; const a = Math.pow(1 - d, 3);
    const g = x.createLinearGradient(0, 512, 0, 0); g.addColorStop(0, 'rgba(160,200,255,0)'); g.addColorStop(0.75, `rgba(200,225,255,${a * 0.6})`); g.addColorStop(0.97, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(i, 0, 1, 512); }
});
// cross-section glow for the bridge: bright centre line, soft falloff
const bandTex = () => canvasTex(256, 4, (x) => {
  const g = x.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, 'rgba(255,200,140,0)'); g.addColorStop(0.42, 'rgba(255,215,160,0.35)'); g.addColorStop(0.5, 'rgba(255,245,220,1)'); g.addColorStop(0.58, 'rgba(255,215,160,0.35)'); g.addColorStop(1, 'rgba(255,200,140,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 4);
});

const Setup: React.FC<{bg: string; fog: [number, number]; exposure: number}> = ({bg, fog, exposure}) => {
  const {gl, scene} = useThree();
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = exposure; gl.outputColorSpace = THREE.SRGBColorSpace; gl.shadowMap.enabled = false;
  scene.background = new THREE.Color(bg);
  if (!scene.fog) scene.fog = new THREE.Fog(bg, fog[0], fog[1]);
  return null;
};
const CamRig: React.FC<{pos: number[]; look: number[]; fov: number}> = ({pos, look, fov}) => {
  const {camera} = useThree(); const c = camera as THREE.PerspectiveCamera;
  c.position.set(pos[0], pos[1], pos[2]); c.lookAt(look[0], look[1], look[2]);
  if (c.fov !== fov || c.far < 2900) { c.fov = fov; c.near = 0.05; c.far = 3000; c.updateProjectionMatrix(); }
  return null;
};

// ---------- world constants ----------
export const BRIDGE_FAR = -420; // bridge runs from z = +2 (the near ledge edge) to here
const BW = 0.56;                // walking width
const ADD = THREE.AdditiveBlending;

const World: React.FC<{t: number; k: number}> = ({t, k}) => {
  const tex = useMemo(() => ({
    band: bandTex(), shaft: shaftTex(), streak: streakTex(),
    ember: radial('rgba(255,150,70,0.9)', 'rgba(170,60,20,0.45)', 'rgba(60,15,5,0)'),
    warm: radial('rgba(255,244,222,1)', 'rgba(255,214,160,0.35)', 'rgba(255,190,120,0)'),
    mist: radial('rgba(70,90,130,0.5)', 'rgba(40,52,80,0.22)', 'rgba(10,14,22,0)'),
    mote: radial('rgba(255,236,205,1)', 'rgba(255,220,170,0.3)', 'rgba(255,200,140,0)'),
  }), []);
  const rock = useMemo(() => new THREE.MeshStandardMaterial({color: '#2A2A33', roughness: 0.95, metalness: 0}), []);
  // jagged near ledge (rock), built once
  const ledgeGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(14, 6, 40, 28, 6, 40); const p = g.attributes.position; const r = rng(11);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 2.9) { p.setX(i, p.getX(i) + (r() - 0.5) * 0.8); p.setZ(i, p.getZ(i) + (r() - 0.5) * 0.8); } }
    g.computeVertexNormals(); return g;
  }, []);
  // posts / lamp nodes along the bridge (give parallax + scale)
  const nodes = useMemo(() => Array.from({length: 70}, (_, i) => 2 - i * 6), []);
  const motes = useMemo(() => { const r = rng(5); return Array.from({length: 90}, () => ({x: (r() - 0.5) * 7, y: -2 + r() * 7, z: 6 - r() * 40, s: 0.025 + r() * 0.05, ph: r() * 6.28, v: 0.04 + r() * 0.1})); }, []);
  const embers = useMemo(() => { const r = rng(23); return Array.from({length: 40}, () => ({x: (r() - 0.5) * 120, z: -30 - r() * 160, y0: r(), v: 0.01 + r() * 0.02, s: 0.6 + r() * 1.4})); }, []);
  const mists = useMemo(() => { const r = rng(31); return Array.from({length: 14}, () => ({x: (r() - 0.5) * 40, y: -6 - r() * 18, z: -10 - r() * 160, s: 30 + r() * 40, d: (r() - 0.5) * 0.4})); }, []);
  const shafts = [{x: -1.6, z: -14, r: 0.12, o: 0.16}, {x: 2.2, z: -34, r: -0.1, o: 0.13}, {x: -2.6, z: -60, r: 0.08, o: 0.12}, {x: 1.4, z: -95, r: -0.06, o: 0.1}];
  const breathe = 0.9 + 0.1 * Math.sin(t * 1.3);
  const LEN = 2 - BRIDGE_FAR;
  return (<>
    {/* ---- the chasm: a deep-orange glow far, far below ---- */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -170, -520]}><planeGeometry args={[1600, 1100]} /><meshBasicMaterial map={tex.ember} transparent opacity={0.95} depthWrite={false} fog={false} blending={ADD} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, -140, -220]}><planeGeometry args={[500, 360]} /><meshBasicMaterial map={tex.ember} transparent opacity={0.4} depthWrite={false} fog={false} blending={ADD} /></mesh>
    {embers.map((e, i) => { const y = -110 + ((e.y0 + t * e.v) % 1) * 40; return (
      <sprite key={i} position={[e.x, y, e.z]} scale={[e.s, e.s, 1]}><spriteMaterial map={tex.ember} transparent opacity={0.35} depthWrite={false} fog={false} blending={ADD} /></sprite>); })}
    {/* low cold mist banks between bridge and the glow */}
    {mists.map((m, i) => (
      <sprite key={i} position={[m.x + Math.sin(t * 0.05 + i) * 3, m.y, m.z]} scale={[m.s * 1.6, m.s * 0.5, 1]}><spriteMaterial map={tex.mist} transparent opacity={0.55} depthWrite={false} fog={false} /></sprite>))}

    {/* ---- near ledge (rock) that the bridge leaves from ---- */}
    <mesh geometry={ledgeGeo} material={rock} position={[0, -3.02, 22]} />

    {/* ---- the bridge ---- */}
    {/* walking surface: thin bright strip */}
    <mesh position={[0, -0.02, 2 - LEN / 2]}><boxGeometry args={[BW, 0.04, LEN]} /><meshBasicMaterial color="#E8CFA0" /></mesh>
    {/* edge filaments */}
    {[-1, 1].map((s) => <mesh key={s} position={[s * (BW / 2 + 0.01), 0.005, 2 - LEN / 2]}><boxGeometry args={[0.012, 0.012, LEN]} /><meshBasicMaterial color="#FFFFFF" /></mesh>)}
    {/* soft glow halo around the strip (horizontal band, additive) */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 2 - LEN / 2]}><planeGeometry args={[1.8, LEN]} /><meshBasicMaterial map={tex.band} transparent opacity={0.5 * breathe} depthWrite={false} blending={ADD} /></mesh>
    {/* underside glow seen from above: a faint wider veil a little lower */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 2 - LEN / 2]}><planeGeometry args={[7, LEN]} /><meshBasicMaterial map={tex.band} color="#FFB36B" transparent opacity={0.25} depthWrite={false} blending={ADD} /></mesh>
    {/* light nodes every 6 units: small glow beads, a slow pulse travels away from camera */}
    {nodes.map((z, i) => { const pulse = Math.max(0, Math.sin((-z * 0.15) - t * 2.2)); return (
      <sprite key={i} position={[0, 0.02, z]} scale={[0.9, 0.35, 1]}><spriteMaterial map={tex.warm} transparent opacity={0.35 + 0.4 * pulse * pulse} depthWrite={false} blending={ADD} /></sprite>); })}
    {/* far end: a soft warm-white light where the bridge disappears (hope, not a figure) */}
    <sprite position={[0, 0, BRIDGE_FAR + 20]} scale={[220, 220, 1]}><spriteMaterial map={tex.warm} transparent opacity={0.12} depthWrite={false} fog={false} blending={ADD} /></sprite>
    <sprite position={[0, 1, BRIDGE_FAR + 20]} scale={[50, 50, 1]}><spriteMaterial map={tex.warm} transparent opacity={0.22} depthWrite={false} fog={false} blending={ADD} /></sprite>

    {/* ---- volumetric-feel light shafts falling across the bridge ---- */}
    {shafts.map((s, i) => (
      <mesh key={i} position={[s.x, 6, s.z]} rotation={[0, 0, s.r]}><planeGeometry args={[3.2, 18]} /><meshBasicMaterial map={tex.shaft} transparent opacity={s.o * (0.85 + 0.15 * Math.sin(t * 0.7 + i))} depthWrite={false} side={THREE.DoubleSide} blending={ADD} /></mesh>))}

    {/* ---- dust motes drifting in the light ---- */}
    {motes.map((m, i) => { const y = m.y + ((t * m.v) % 7); const x = m.x + Math.sin(t * 0.4 + m.ph) * 0.15; return (
      <sprite key={i} position={[x, y > 5 ? y - 7 : y, m.z]} scale={[m.s * 2.4, m.s * 2.4, 1]}><spriteMaterial map={tex.mote} transparent opacity={0.45 * (0.6 + 0.4 * Math.sin(t * 2 + m.ph))} depthWrite={false} blending={ADD} /></sprite>); })}

    {/* ---- lights for clothed figures (no shadows anywhere) ---- */}
    <hemisphereLight args={['#4A5A80', '#6A2A10', 0.55]} />
    <directionalLight position={[0, 5, -40]} intensity={1.6} color="#FFE6C2" />{/* rim from the far end */}
    <directionalLight position={[2, 8, 10]} intensity={0.35} color="#9FB4E0" />{/* cool key from behind */}
    <directionalLight position={[0, -10, -5]} intensity={0.55} color="#FF9A50" />{/* bridge / chasm under-glow */}

    {!(t >= HOLD[0] && t < HOLD[1]) && <Figures t={t} k={k} streak={tex.streak} glow={tex.warm} />}
  </>);
};

export const S5Sirat: React.FC<{dur: number}> = ({dur}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const t = frame / fps; const k = Math.min(1, Math.max(0, frame / Math.max(1, dur - 1)));
  // slow crane: starts high behind the crossers, descends and tracks forward along the bridge
  const c = ramp(k, 0, 1);
  let pos = [Math.sin(k * Math.PI) * 0.15, lerp(9.0, 4.4, c), lerp(13, 5, c)];
  let look = [0, lerp(-2.6, -1.6, c), lerp(-12, -44, c)];
  let fov = lerp(42, 36, c);
  if (t >= HOLD[0] && t < HOLD[1]) { // wide empty view over the chasm: bridge and light only
    const h = (t - HOLD[0]) / (HOLD[1] - HOLD[0]);
    pos = [lerp(9, 7, h), lerp(30, 27, h), lerp(-20, -34, h)]; look = [0, -10, lerp(-150, -170, h)]; fov = 50;
  }
  return (
    <AbsoluteFill style={{background: '#06080D'}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 44, position: [0, 7, 9.5], near: 0.05, far: 3000}}>
        <Setup bg="#06080D" fog={[14, 190]} exposure={1.0} />
        <CamRig pos={pos} look={look} fov={fov} />
        <World t={t} k={k} />
      </ThreeCanvas>
      {/* lens: vignette + faint warm bloom from below, film grain */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 60% at 50% 48%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.65) 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(4,6,10,0.55) 0%, rgba(4,6,10,0) 22%, rgba(0,0,0,0) 80%, rgba(40,14,4,0.25) 100%)'}} />
      <Grain seed={frame} />
    </AbsoluteFill>
  );
};

export const Grain: React.FC<{seed: number; o?: number}> = ({seed, o = 0.07}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: o, mixBlendMode: 'overlay'}}>
    <filter id={`g${seed % 7}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed % 97} /><feColorMatrix type="saturate" values="0" /></filter>
    <rect width="100%" height="100%" filter={`url(#g${seed % 7})`} />
  </svg>
);

// ---------- crossers ----------
type Kind = 'walk' | 'run' | 'bird' | 'wind' | 'light';
type Crosser = {idx: number; kind: Kind; v: number; off: number; x: number; s: number; ph: number; col: string; head: string; m: ModelKey};
const MK: ModelKey[] = ['m1', 'f1', 'm2', 'f2', 'm3', 'f3'];
const CLOTH = ['#E9E3D6', '#2B3142', '#3A3F35', '#5A4A3A', '#D8D2C4', '#232838', '#4A4F5E', '#6B5B47'];
const HEAD = ['#E9E3D6', '#1E2230', '#3B3A36', '#D8D2C4', '#2A2E3A'];
const useCrossers = () => useMemo(() => {
  const r = rng(77); const L: Crosser[] = [];
  const add = (kind: Kind, n: number, v0: number, v1: number, lane: number) => { for (let i = 0; i < n; i++) L.push({idx: i, kind, v: lerp(v0, v1, r()), off: r(), x: lane + (r() - 0.5) * 0.05, s: 0.92 + r() * 0.14, ph: r() * 6.28, col: CLOTH[Math.floor(r() * CLOTH.length)], head: HEAD[Math.floor(r() * HEAD.length)], m: MK[Math.floor(r() * MK.length)]}); };
  add('walk', 12, 1.0, 1.4, -0.14); add('run', 7, 4.2, 5.6, 0.14); add('bird', 4, 9, 12, 0.14); add('wind', 3, 17, 22, 0.14); add('light', 3, 85, 95, 0.16);
  return L;
}, []);
// position along the bridge. walkers are spread once (no wrap); faster kinds loop from behind the camera into the fog
const zOf = (c: Crosser, t: number) => {
  if (c.kind === 'walk') return 3 - (c.idx + c.off * 0.6) * 9 - c.v * t;
  const span = c.kind === 'light' ? 520 : c.kind === 'wind' ? 300 : 230;
  const off = c.kind === 'light' ? 0.1 + c.idx / 3 : c.off; // lightning spaced evenly so a strike passes close every ~2 s
  const v = c.kind === 'light' ? 90 : c.v;
  const start = 16; return start - (((off * span + v * t) % span) + span) % span;
};

// stand-in clothed silhouette (long robe, covered head), faceless and seen only from behind/above
const robeGeo = (() => { let g: THREE.LatheGeometry | null = null; return () => g || (g = new THREE.LatheGeometry(
  [[0, 0], [0.24, 0], [0.22, 0.25], [0.19, 0.7], [0.17, 1.05], [0.2, 1.3], [0.21, 1.4], [0.15, 1.47], [0.06, 1.5], [0, 1.5]].map(([x, y]) => new THREE.Vector2(x, y)), 14)); })();
const StandIn: React.FC<{c: Crosser; t: number; lean: number; stride: number; amp: number; opacity?: number}> = ({c, t, lean, stride, amp, opacity = 1}) => {
  const ph = t * stride + c.ph; const bob = Math.abs(Math.sin(ph)) * amp;
  const mat = useMemo(() => new THREE.MeshStandardMaterial({color: c.col, roughness: 0.85, transparent: opacity < 1, opacity}), [c.col, opacity]);
  const hm = useMemo(() => new THREE.MeshStandardMaterial({color: c.head, roughness: 0.9, transparent: opacity < 1, opacity}), [c.head, opacity]);
  return (
    <group position={[0, bob, 0]} rotation={[-lean, 0, Math.sin(ph) * 0.03]} scale={[1, c.s, 1]}>
      <mesh geometry={robeGeo()} material={mat} scale={[1, 1, 0.72]} />
      <mesh position={[0, 1.62, 0]} material={hm} scale={[1, 1.12, 1]}><sphereGeometry args={[0.115, 14, 10]} /></mesh>
      <mesh position={[0, 1.5, 0.01]} material={hm} scale={[1.25, 0.6, 1]}><sphereGeometry args={[0.13, 12, 8]} /></mesh>
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.22, 1.2, 0]} rotation={[Math.sin(ph) * sd * amp * 6, 0, sd * 0.08]} material={mat}><capsuleGeometry args={[0.055, 0.5, 4, 8]} /></mesh>)}
    </group>
  );
};

export const Figures: React.FC<{t: number; k: number; streak: THREE.Texture; glow: THREE.Texture}> = ({t, streak, glow}) => {
  const cs = useCrossers();
  const lz = cs.filter((c) => c.kind === 'light').map((c) => zOf(c, t)).filter((q) => q > BRIDGE_FAR + 30 && q < 18);
  return (<>{cs.map((c, i) => {
    const z = zOf(c, t);
    if (z < BRIDGE_FAR + 30 || z > 18) return null;
    const near = z > -110;
    if (c.kind === 'light') {
      // LIGHTNING_V2: a flat streak of light running along the bridge surface; no round glows, no figure inside it
      const L = 46; const fade = Math.max(0, Math.min(1, (z - BRIDGE_FAR - 30) / 60)); const fo = Math.min(1, fade * 1.6); const big = Math.max(1, (12 - z) / 25);
      return (<group key={i}>
        <group position={[c.x, 0.12, z + L / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh><planeGeometry args={[1.4 * Math.sqrt(big), L]} /><meshBasicMaterial map={streak} color="#BCD6FF" transparent opacity={fo} depthWrite={false} fog={false} side={THREE.DoubleSide} blending={ADD} /></mesh>
        </group>
        <group position={[c.x, 0.3, z + L / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.6, L]} /><meshBasicMaterial map={streak} color="#9EC5FF" transparent opacity={0.8 * fo} depthWrite={false} fog={false} side={THREE.DoubleSide} blending={ADD} /></mesh>
        </group>
        <mesh position={[c.x, 0.1, z + L * 0.35]}><boxGeometry args={[0.06, 0.04, L * 0.75]} /><meshBasicMaterial color="#E6F0FF" transparent opacity={fo} fog={false} /></mesh>
        <mesh position={[0, 0.03, z + 6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.2, 14]} /><meshBasicMaterial map={streak} color="#CFE0FF" transparent opacity={0.7 * fo} depthWrite={false} fog={false} blending={ADD} /></mesh>
      </group>);
    }
    // hide any crosser while a lightning streak is passing over their spot
    if (lz.some((q) => z > q - 6 && z < q + 52)) return null;
    const P = c.kind === 'walk' ? {lean: 0.04, stride: 3.6, amp: 0.025} : c.kind === 'run' ? {lean: 0.2, stride: 9, amp: 0.06} : c.kind === 'bird' ? {lean: 0.32, stride: 12, amp: 0.05} : {lean: 0.4, stride: 14, amp: 0.04};
    const trail = c.kind === 'wind' ? 7 : c.kind === 'bird' ? 3.5 : 0;
    return (<group key={i} position={[c.x, 0, z]}>
      {near ? <Person model={c.m} lod pose={c.kind === 'walk' ? 'walk' : 'run'} t={((t * P.stride) / (Math.PI * 2) + c.ph) % 1} rotation={[0, Math.PI, 0]} scale={c.s} seed={c.idx} />
        : <StandIn c={c} t={t} {...P} />}
      {/* the light each one walks in: a soft pool on the bridge */}
      <sprite position={[0, 0.04, 0]} scale={[1.1, 0.45, 1]}><spriteMaterial map={glow} transparent opacity={0.55} depthWrite={false} blending={ADD} /></sprite>
      {trail > 0 && <group position={[0, 0.85, trail / 2 + 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh><planeGeometry args={[0.5, trail]} /><meshBasicMaterial map={streak} color={c.kind === 'wind' ? '#CFE3FF' : '#FFE2B8'} transparent opacity={0.55} depthWrite={false} side={THREE.DoubleSide} blending={ADD} /></mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.2, trail]} /><meshBasicMaterial map={streak} color={c.kind === 'wind' ? '#CFE3FF' : '#FFE2B8'} transparent opacity={0.45} depthWrite={false} side={THREE.DoubleSide} blending={ADD} /></mesh>
      </group>}
    </group>);
  })}</>);
};
