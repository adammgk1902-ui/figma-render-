import React, {useMemo, useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mono, clamp, lerp, rng} from '../util';
import {INTER, MONO} from '../fonts';

// 3D deep dive: atmosphere slab -> molecule field -> hero N2/O2 -> Rayleigh scatter.
// Duration-agnostic: everything keyed to p (0..1), warp re-times beats to voice.
type V3 = [number, number, number];
const ss = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const eout = (k: number) => 1 - Math.pow(1 - clamp(k), 3);

export const sched = (p: number) => ({
  enter: ss(0.05, 0.32, p),          // slab peels / camera inside
  field: ss(0.02, 0.24, p),          // molecule field density
  hero: ss(0.3, 0.48, p),            // hero molecules resolve
  wave: ss(0.46, 0.58, p) * (1 - ss(0.64, 0.72, p)), // wavelength scale compare
  hit: ss(0.62, 0.72, p),            // blue beam hits
  scatter: ss(0.68, 0.84, p),        // blue radiates everywhere
  red: ss(0.74, 0.9, p),             // red passes straight
  pull: ss(0.9, 1, p),
});

type Key = {p: number; look: V3; dir: V3; dist: number; roll: number};
const KEYS: Key[] = [
  {p: 0.0, look: [0, 1.5, 0], dir: [0.32, 0.14, 1], dist: 58, roll: 0.06},
  {p: 0.2, look: [0, 0.8, 0], dir: [0.3, 0.18, 1], dist: 24, roll: 0.03},
  {p: 0.42, look: [0, 0.2, 0], dir: [0.42, 0.24, 1], dist: 13.5, roll: 0.01},
  {p: 0.62, look: [0, 0, 0], dir: [0.36, 0.2, 1], dist: 10.8, roll: 0},
  {p: 0.82, look: [0, 0.1, 0], dir: [0.24, 0.16, 1], dist: 11.8, roll: 0},
  {p: 1.0, look: [0, 0.6, 0], dir: [0.14, 0.12, 1], dist: 19, roll: 0},
];
const xs = KEYS.map((k) => k.p);
const f = (sel: (k: Key) => number) => mono(xs, KEYS.map(sel));
const LX = f((k) => k.look[0]), LY = f((k) => k.look[1]), LZ = f((k) => k.look[2]);
const nd = (k: Key) => new THREE.Vector3(...k.dir).normalize();
const DX = f((k) => nd(k).x), DY = f((k) => nd(k).y), DZ = f((k) => nd(k).z);
const LD = f((k) => Math.log(k.dist)), RO = f((k) => k.roll);
const FOV = 38;
const camAt = (p: number) => {
  const look = new THREE.Vector3(LX(p), LY(p), LZ(p));
  const dir = new THREE.Vector3(DX(p), DY(p), DZ(p)).normalize();
  const dist = Math.exp(LD(p));
  const pos = look.clone().addScaledVector(dir, dist);
  const fwd = dir.clone().negate();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const up0 = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const roll = RO(p);
  const up = up0.multiplyScalar(Math.cos(roll)).addScaledVector(right, Math.sin(roll));
  return {pos, look, up, dist, near: Math.max(0.01, dist * 0.01), far: dist * 30 + 200};
};
const PC = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 0.01, 1000);
const project = (p: number, pt: V3) => {
  const c = camAt(p);
  PC.near = c.near; PC.far = c.far; PC.updateProjectionMatrix();
  PC.position.copy(c.pos); PC.up.copy(c.up); PC.lookAt(c.look); PC.updateMatrixWorld(true);
  const v = new THREE.Vector3(...pt).project(PC);
  const depth = new THREE.Vector3(...pt).sub(c.pos)
    .dot(c.look.clone().sub(c.pos).normalize());
  return {x: (v.x * 0.5 + 0.5) * 1080, y: (-v.y * 0.5 + 0.5) * 1920, inFront: depth > 0};
};

const radialTex = (stops: [number, string][]) => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

const Setup: React.FC<{p: number}> = ({p}) => {
  const {gl, scene, camera} = useThree();
  useMemo(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    (gl as any).toneMappingExposure = 1.05;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    scene.background = new THREE.Color('#0B0E14');
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    (scene as any).environmentIntensity = 0.3;
  }, [gl, scene]);
  useLayoutEffect(() => {
    const c = camAt(p);
    camera.position.copy(c.pos); camera.up.copy(c.up);
    (camera as THREE.PerspectiveCamera).fov = FOV;
    (camera as THREE.PerspectiveCamera).near = c.near;
    (camera as THREE.PerspectiveCamera).far = c.far;
    camera.lookAt(c.look); camera.updateProjectionMatrix();
    scene.fog = new THREE.Fog('#0B0E14', c.dist * 1.1, c.dist * 3.4);
  }, [p, camera, scene]);
  return null;
};

// atmosphere slab + ground + sun glow, peels away as camera enters
const Slab: React.FC<{p: number}> = ({p}) => {
  const s = sched(p);
  const glow = useMemo(() => radialTex([[0, 'rgba(255,240,190,1)'],
    [0.35, 'rgba(253,224,71,0.55)'], [1, 'rgba(253,224,71,0)']]), []);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(16, 27, 6)), []);
  const slabOp = 0.27 * (1 - s.enter) + 0.03;
  return (<group>
    <mesh position={[0, 0.5, 0]}>
      <boxGeometry args={[16, 27, 6]} />
      <meshBasicMaterial color="#2563EB" transparent opacity={slabOp} depthWrite={false} />
    </mesh>
    <lineSegments geometry={edges} position={[0, 0.5, 0]}>
      <lineBasicMaterial color="#4C7BD9" transparent opacity={0.85 * (1 - s.enter * 0.8)} />
    </lineSegments>
    {[-6, 1, 8].map((y, i) => (
      <mesh key={i} position={[0, y, -2.5 - s.enter * (2 + i * 1.6)]}>
        <planeGeometry args={[16, 0.14]} />
        <meshBasicMaterial color="#7DD3FC" transparent
          opacity={0.5 * (1 - s.enter * 0.7)} depthWrite={false} />
      </mesh>))}
    <mesh position={[0, -13.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[26, 48]} />
      <meshStandardMaterial color="#12241C" roughness={0.95} transparent
        opacity={1 - s.enter * 0.85} />
    </mesh>
    <sprite position={[13.5, 11.5, -4]} scale={[17, 17, 1]}>
      <spriteMaterial map={glow} transparent opacity={0.95 - s.enter * 0.35}
        depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
    <mesh position={[13.5, 11.5, -4]}>
      <sphereGeometry args={[1.7, 32, 32]} />
      <meshBasicMaterial color="#FDE047" transparent opacity={1 - s.enter * 0.4} />
    </mesh>
  </group>);
};

// molecule field: 300 diatomic molecules, instanced atoms + bonds skipped (pairs read)
const NMOL = 300;
const MR = rng(41);
const MOLS = Array.from({length: NMOL}, () => {
  let x = 0, y = 0, z = 0;
  do { x = (MR() - 0.5) * 19; y = (MR() - 0.5) * 23; z = (MR() - 0.5) * 11; }
  while (Math.hypot(x, y, z) < 3.1);
  const th = MR() * Math.PI * 2, ph = Math.acos(2 * MR() - 1);
  return {x, y, z, o2: MR() < 0.24, r: 0.16 + MR() * 0.15, ph: MR() * 6.28,
    ax: Math.sin(ph) * Math.cos(th), ay: Math.cos(ph), az: Math.sin(ph) * Math.sin(th),
    spin: 0.4 + MR() * 0.9};
});
const Field: React.FC<{p: number; t: number}> = ({p, t}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const s = sched(p);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    MOLS.forEach((mol, i) => {
      const on = clamp(s.field * 1.25 - (i / NMOL) * 0.25);
      const bob = Math.sin(t * 1.3 + mol.ph) * 0.14;
      const ang = t * mol.spin + mol.ph;
      const ux = Math.cos(ang) * mol.ax - Math.sin(ang) * mol.ay;
      const uy = Math.sin(ang) * mol.ax + Math.cos(ang) * mol.ay;
      const d = mol.r * 0.85;
      [-1, 1].forEach((sgn, j) => {
        dummy.position.set(mol.x + ux * d * sgn, mol.y + bob + uy * d * sgn,
          mol.z + mol.az * d * sgn);
        const sc = mol.r * on * (1 - s.pull * 0.15);
        dummy.scale.setScalar(Math.max(0.0001, sc));
        dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        m.setMatrixAt(i * 2 + j, dummy.matrix);
        m.setColorAt(i * 2 + j, col.set(mol.o2 ? (j ? '#EF4444' : '#F87171')
          : (j ? '#60A5FA' : '#93C5FD')));
      });
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [p, t, dummy, col, s.field, s.pull]);
  return (<instancedMesh ref={ref} args={[undefined, undefined, NMOL * 2]}
    frustumCulled={false}>
    <sphereGeometry args={[1, 18, 18]} />
    <meshPhysicalMaterial roughness={0.32} clearcoat={0.6} sheen={0.4}
      emissive="#1D4ED8" emissiveIntensity={0.14} />
  </instancedMesh>);
};

// hero molecules: N2 center (blue pair), O2 beside (red pair), labeled
const Hero: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const k = eout(s.hero);
  const jig = 1 + s.hit * 0.05 * Math.sin(t * 26);
  const rot = t * 0.55;
  const atom = (x: number, y: number, z: number, r: number, c: string, e: string) => (
    <mesh position={[x, y, z]} scale={Math.max(0.0001, k * jig)}>
      <sphereGeometry args={[r, 40, 40]} />
      <meshPhysicalMaterial color={c} roughness={0.24} clearcoat={0.85} sheen={0.5}
        emissive={e} emissiveIntensity={0.32 + s.scatter * 0.5} />
    </mesh>);
  const bond = (x: number, y: number, len: number, ang: number) => (
    <mesh position={[x, y, 0]} rotation={[0, 0, ang + Math.PI / 2]}
      scale={[k, k, k]}>
      <cylinderGeometry args={[0.13, 0.13, len, 14]} />
      <meshStandardMaterial color="#C9D3E8" roughness={0.4} />
    </mesh>);
  const nx = Math.cos(rot) * 0.62, ny = Math.sin(rot) * 0.62;
  const ox = 2.35 + Math.cos(-rot * 0.8 + 1) * 0.5, oy = 1.55 + Math.sin(-rot * 0.8 + 1) * 0.5;
  return (<group>
    {bond(0, 0, 1.24, rot)}
    {atom(-nx, -ny, 0, 0.78, '#3B82F6', '#1D4ED8')}
    {atom(nx, ny, 0, 0.78, '#60A5FA', '#2563EB')}
    {bond(2.35, 1.55, 1.0, -rot * 0.8 + 1)}
    {atom(4.7 - ox, 3.1 - oy, -0.4, 0.64, '#EF4444', '#991B1B')}
    {atom(ox, oy, -0.4, 0.64, '#F87171', '#B91C1C')}
  </group>);
};

// beams + photons + scatter rays + wavelength sine points
const SUN: V3 = [13.5, 11.5, -2];
const beamMesh = (a: V3, b: V3, r: number, c: string, op: number) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const dir = vb.clone().sub(va); const len = dir.length();
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0), dir.normalize());
  return (<mesh position={mid} quaternion={quat}>
    <cylinderGeometry args={[r, r, len, 12, 1, true]} />
    <meshBasicMaterial color={c} transparent opacity={op} depthWrite={false}
      blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
  </mesh>);
};
const RAYS = (() => {
  const r = rng(97);
  return Array.from({length: 26}, () => {
    const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
    return {dir: [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)] as V3,
      ph: r() * 6.28, len: 3.4 + r() * 2.6};
  });
})();
const Light: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const photons = useRef<THREE.Points>(null);
  const wavePts = useRef<THREE.Points>(null);
  const glow = useMemo(() => radialTex([[0, 'rgba(186,230,253,1)'],
    [0.4, 'rgba(56,189,248,0.5)'], [1, 'rgba(56,189,248,0)']]), []);
  useLayoutEffect(() => {
    // photons ride the incoming beams (blue to hero, red straight past)
    const N = 90; const pos = new Float32Array(N * 3);
    const a = new THREE.Vector3(...SUN);
    for (let i = 0; i < N; i++) {
      const blue = i < 55;
      const u = ((t * 0.55 + i / N) % 1);
      const end = blue ? new THREE.Vector3(0, 0, 0)
        : new THREE.Vector3(-13.5, -12.5, 1.2);
      const off = blue ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(0.9, -0.7, 0.8);
      const v = a.clone().add(off).lerp(end.clone().add(off), u);
      const vis = blue ? s.hit : s.red;
      pos.set([v.x, v.y, v.z], i * 3);
      if (vis < 0.02) pos.set([0, -999, 0], i * 3);
    }
    const g = photons.current!.geometry;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    // wavelength sine arc over hero molecule (450 nm vs ~0.3 nm molecule)
    const M = 70; const wp = new Float32Array(M * 3);
    for (let i = 0; i < M; i++) {
      const u = i / (M - 1); const x = lerp(-3.4, 3.4, u);
      wp.set([x, 1.8 + Math.sin(u * Math.PI * 4 - t * 6) * 0.42, 0.6], i * 3);
    }
    wavePts.current!.geometry.setAttribute('position',
      new THREE.BufferAttribute(wp, 3));
  }, [p, t, s.hit, s.red]);
  return (<group>
    {beamMesh(SUN, [0, 0, 0], 0.34, '#38BDF8', 0.3 * s.hit)}
    {beamMesh(SUN, [0, 0, 0], 0.1, '#BAE6FD', 0.5 * s.hit)}
    {beamMesh([14.4, 10.8, -1.2], [-12.6, -13.2, 2], 0.3, '#EF4444', 0.26 * s.red)}
    {beamMesh([14.4, 10.8, -1.2], [-12.6, -13.2, 2], 0.11, '#FCA5A5', 0.7 * s.red)}
    {RAYS.map((r, i) => {
      const k = clamp(s.scatter * 1.3 - (i / RAYS.length) * 0.3);
      if (k <= 0.01) return null;
      const pulse = 0.75 + 0.25 * Math.sin(t * 7 + r.ph);
      const end: V3 = [r.dir[0] * r.len * eout(k), r.dir[1] * r.len * eout(k),
        r.dir[2] * r.len * eout(k)];
      return <React.Fragment key={i}>
        {beamMesh([0, 0, 0], end, 0.034, '#38BDF8', 0.55 * k * pulse)}
        <mesh position={end}>
          <sphereGeometry args={[0.13, 14, 14]} />
          <meshBasicMaterial color="#BAE6FD" transparent opacity={k} />
        </mesh>
      </React.Fragment>;
    })}
    <sprite position={[0, 0, 0]} scale={[5.5, 5.5, 1]}>
      <spriteMaterial map={glow} transparent opacity={0.75 * s.scatter}
        depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
    <points ref={photons} frustumCulled={false}>
      <bufferGeometry />
      <pointsMaterial color="#E0F2FE" size={0.22} sizeAttenuation transparent
        opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
    <points ref={wavePts} frustumCulled={false}>
      <bufferGeometry />
      <pointsMaterial color="#7DD3FC" size={0.17} sizeAttenuation transparent
        opacity={0.95 * s.wave} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  </group>);
};

type Label = {title: string; sub: string; anchor: V3; w: [number, number];
  off: [number, number]};
const LABELS: Label[] = [
  {title: 'Air molecules', sub: 'nitrogen N₂ · oxygen O₂', anchor: [2.35, 1.55, 0],
    w: [0.3, 0.5], off: [-40, -330]},
  {title: 'Far smaller than the wave', sub: 'molecule ~0.3 nm · blue wave ~450 nm',
    anchor: [0, 1.8, 0.6], w: [0.48, 0.66], off: [-470, -300]},
  {title: 'Blue bounces everywhere', sub: 'scattered in every direction',
    anchor: [0, 0, 0], w: [0.68, 0.86], off: [-480, 300]},
  {title: 'Red mostly passes through', sub: 'long waves barely bounce',
    anchor: [-4.5, -4.2, 1], w: [0.8, 1.0], off: [240, 190]},
];
const Callout: React.FC<{l: Label; p: number}> = ({l, p}) => {
  const a = ss(l.w[0], l.w[0] + 0.035, p) * (1 - ss(l.w[1] - 0.035, l.w[1], p));
  if (a < 0.01) return null;
  const pr = project(p, l.anchor); if (!pr.inFront) return null;
  const BW = 640, BH = 118;
  const bx = clamp(pr.x + l.off[0], 56, 1080 - 56 - BW);
  const by = clamp(pr.y + l.off[1], 500, 1680 - BH);
  const draw = eout(ss(l.w[0], l.w[0] + 0.05, p));
  const ex = pr.x + (bx + 20 - pr.x) * draw, ey = pr.y + (by + BH / 2 - pr.y) * draw;
  return (<AbsoluteFill style={{opacity: a}}>
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      <line x1={pr.x} y1={pr.y} x2={ex} y2={ey} stroke="rgba(255,255,255,0.85)"
        strokeWidth={2.5} />
      <circle cx={pr.x} cy={pr.y} r={9 + 7 * Math.sin(p * 120) ** 2} fill="none"
        stroke="#3B82F6" strokeWidth={3} opacity={0.9} />
      <circle cx={pr.x} cy={pr.y} r={5.5} fill="#fff" />
    </svg>
    <div style={{position: 'absolute', left: bx, top: by, width: BW, height: BH,
      borderLeft: '3px solid rgba(255,255,255,0.9)', paddingLeft: 22,
      boxSizing: 'border-box', fontFamily: INTER, color: '#fff',
      transform: `translateX(${(1 - draw) * -18}px)`}}>
      <div style={{fontSize: 42, fontWeight: 600, whiteSpace: 'nowrap', letterSpacing: -0.4, lineHeight: 1.1,
        textShadow: '0 2px 14px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,0.6)'}}>{l.title}</div>
      <div style={{fontSize: 25, fontWeight: 500, marginTop: 10,
        color: 'rgba(214,228,255,0.92)', textShadow: '0 2px 10px rgba(0,0,0,0.8)'}}>
        {l.sub}</div>
    </div>
  </AbsoluteFill>);
};

const Legend: React.FC<{p: number}> = ({p}) => {
  const a = ss(0.3, 0.38, p) * (1 - ss(0.92, 1, p));
  if (a < 0.01) return null;
  const chip = (c: string, txt: string) => (
    <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
      <div style={{display: 'flex'}}>
        <div style={{width: 26, height: 26, borderRadius: 13, background: c}} />
        <div style={{width: 26, height: 26, borderRadius: 13, background: c,
          marginLeft: -9, opacity: 0.75}} />
      </div>
      <span style={{fontFamily: MONO, fontSize: 21, letterSpacing: 2, color: '#C9D3E8'}}>
        {txt}</span>
    </div>);
  return (<div style={{position: 'absolute', left: 56, bottom: 210, display: 'flex',
    flexDirection: 'column', gap: 14, opacity: a, padding: '18px 22px', borderRadius: 18,
    background: 'rgba(12,16,26,0.88)', border: '1.5px solid #263048'}}>
    {chip('#60A5FA', 'N₂ NITROGEN · 78%')}
    {chip('#F87171', 'O₂ OXYGEN · 21%')}
  </div>);
};

export const DeepDive: React.FC<{dur: number; warp?: (p: number) => number}> =
({dur, warp}) => {
  const frame = useCurrentFrame();
  const p0 = clamp(frame / Math.max(1, dur - 1));
  const p = warp ? clamp(warp(p0)) : p0;
  const t = frame / 60;
  const s = sched(p);
  return (<AbsoluteFill style={{background: '#0B0E14'}}>
    <ThreeCanvas width={1080} height={1920}
      gl={{antialias: true, preserveDrawingBuffer: true}}
      camera={{fov: FOV, position: [0, 0, 58], near: 0.1, far: 400}}>
      <Setup p={p} />
      <hemisphereLight args={['#BFD7FF', '#0B0E14', 0.55]} />
      <directionalLight position={[14, 12, 8]} intensity={2.4} color="#FFF3D6" />
      <directionalLight position={[-10, -4, -8]} intensity={1.5} color="#3B82F6" />
      <pointLight position={[0, 0, 3]} intensity={14 * s.scatter} color="#38BDF8"
        distance={16} />
      <Slab p={p} /><Field p={p} t={t} /><Hero p={p} t={t} /><Light p={p} t={t} />
    </ThreeCanvas>
    <AbsoluteFill style={{background:
      `radial-gradient(ellipse at 50% 50%, rgba(56,189,248,${0.14 * s.scatter}) 0%, rgba(56,189,248,0) 58%)`}} />
    <AbsoluteFill style={{background:
      `radial-gradient(ellipse at 50% 52%, rgba(11,14,20,0) 52%, rgba(11,14,20,0.72) 100%)`}} />
    {LABELS.map((l, i) => <Callout key={i} l={l} p={p} />)}
    <Legend p={p} />
  </AbsoluteFill>);
};
