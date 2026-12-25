import React, {useMemo, useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mono, clamp, lerp, rng} from '../util';
import {INTER, MONO} from '../fonts';

// 3D deep dive: through the ice surface -> liquid H2O crowd -> bonds lock into
// open hexagonal lattice with gaps. Same molecules morph; keyed to p, warp = voice.
type V3 = [number, number, number];
const ss = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const eout = (k: number) => 1 - Math.pow(1 - clamp(k), 3);

export const sched = (p: number) => ({
  enter: ss(0.02, 0.2, p),
  field: ss(0.05, 0.26, p),
  crowd: ss(0.2, 0.4, p),
  freeze: ss(0.52, 0.84, p),
  gaps: ss(0.82, 0.92, p),
  pull: ss(0.93, 1, p),
});

type Key = {p: number; look: V3; dir: V3; dist: number; roll: number};
const KEYS: Key[] = [
  {p: 0.0, look: [0, 1.2, 0], dir: [0.3, 0.34, 1], dist: 44, roll: 0.05},
  {p: 0.2, look: [0, 0.5, 0], dir: [0.34, 0.2, 1], dist: 27, roll: 0.02},
  {p: 0.45, look: [0, 0.7, 0], dir: [0.4, 0.22, 1], dist: 22, roll: 0},
  {p: 0.7, look: [0, 0.85, 0], dir: [0.3, 0.18, 1], dist: 21, roll: 0},
  {p: 0.9, look: [0, 0.85, 0], dir: [0.22, 0.15, 1], dist: 20.5, roll: 0},
  {p: 1.0, look: [0, 0.5, 0], dir: [0.14, 0.12, 1], dist: 24, roll: 0},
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

const Setup: React.FC<{p: number}> = ({p}) => {
  const {gl, scene, camera} = useThree();
  useMemo(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    (gl as any).toneMappingExposure = 1.05;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    scene.background = new THREE.Color('#0B0E14');
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    (scene as any).environmentIntensity = 0.32;
  }, [gl, scene]);
  useLayoutEffect(() => {
    const c = camAt(p);
    camera.position.copy(c.pos); camera.up.copy(c.up);
    (camera as THREE.PerspectiveCamera).fov = FOV;
    (camera as THREE.PerspectiveCamera).near = c.near;
    (camera as THREE.PerspectiveCamera).far = c.far;
    camera.lookAt(c.look); camera.updateProjectionMatrix();
    scene.fog = new THREE.Fog('#0B0E14', c.dist * 1.15, c.dist * 3.6);
  }, [p, camera, scene]);
  return null;
};

// ---- molecule set: honeycomb lattice targets + packed liquid starts ----
const D = 1.62; // lattice bond spacing (illustrative)
type Mol = {lat: V3; liq: V3; ph: number; ax: V3; spin: number; layer: number};
const MOLS: Mol[] = (() => {
  const pts: {x: number; y: number; z: number; layer: number}[] = [];
  const a1: [number, number] = [1.5 * D, (Math.sqrt(3) / 2) * D];
  const a2: [number, number] = [1.5 * D, -(Math.sqrt(3) / 2) * D];
  [-1.75, 0, 1.75].forEach((z, layer) => {
    const ox = layer === 1 ? D * 0.75 : 0, oy = layer === 1 ? D * 0.43 : 0;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      for (const [bx, by] of [[0, 0], [D, 0]] as [number, number][]) {
        const x = i * a1[0] + j * a2[0] + bx + ox - D * 0.5;
        const y = i * a1[1] + j * a2[1] + by + oy;
        if (Math.hypot(x, y * 1.12) < 5.1) pts.push({x, y, z, layer});
      }
    }
  });
  const r = rng(97);
  // packed liquid: jittered tight grid, smaller volume than lattice
  const grid: V3[] = [];
  for (let gx = -3; gx <= 3; gx++) for (let gy = -3; gy <= 3; gy++)
    for (let gz = -1; gz <= 1; gz++)
      if (Math.hypot(gx * 1.12, gy * 1.25) < 4.1)
        grid.push([gx * 1.12 + (r() - 0.5) * 0.5, gy * 1.18 + (r() - 0.5) * 0.5,
          gz * 1.35 + (r() - 0.5) * 0.5]);
  for (let i = grid.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1)); [grid[i], grid[j]] = [grid[j], grid[i]];
  }
  return pts.map((pt, i) => {
    const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
    return {lat: [pt.x, pt.y, pt.z] as V3,
      liq: grid[i % grid.length], ph: r() * 6.28,
      ax: [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)] as V3,
      spin: 0.5 + r() * 1.1, layer: pt.layer};
  });
})();
const BONDS: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let i = 0; i < MOLS.length; i++) for (let j = i + 1; j < MOLS.length; j++) {
    const a = MOLS[i].lat, b = MOLS[j].lat;
    const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (d < D * 1.12) out.push([i, j]);
  }
  return out;
})();

const molPos = (m: Mol, fr: number, t: number): V3 => {
  const jig = (1 - fr) * 0.16;
  return [
    lerp(m.liq[0], m.lat[0], fr) + Math.sin(t * 2.2 + m.ph) * jig,
    lerp(m.liq[1], m.lat[1], fr) + Math.cos(t * 1.9 + m.ph * 1.7) * jig,
    lerp(m.liq[2], m.lat[2], fr) + Math.sin(t * 1.6 + m.ph * 2.3) * jig,
  ];
};

const Molecules: React.FC<{p: number; t: number}> = ({p, t}) => {
  const oRef = useRef<THREE.InstancedMesh>(null);
  const hRef = useRef<THREE.InstancedMesh>(null);
  const bRef = useRef<THREE.InstancedMesh>(null);
  const s = sched(p);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  const q1 = useMemo(() => new THREE.Quaternion(), []);
  const q2 = useMemo(() => new THREE.Quaternion(), []);
  const axis = useMemo(() => new THREE.Vector3(), []);
  const va = useMemo(() => new THREE.Vector3(), []);
  const vb = useMemo(() => new THREE.Vector3(), []);
  useLayoutEffect(() => {
    const fr = eout(s.freeze);
    const pos = MOLS.map((m) => molPos(m, fr, t));
    const on = clamp(s.field * 1.3);
    MOLS.forEach((m, i) => {
      const [x, y, z] = pos[i];
      const sc = Math.max(0.0001, on * (1 - s.pull * 0.08));
      dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(0.44 * sc); dummy.updateMatrix();
      oRef.current!.setMatrixAt(i, dummy.matrix);
      oRef.current!.setColorAt(i, col.set(m.layer === 1 ? '#F87171' : '#EF4444'));
      // orientation: tumbling in liquid -> locked flat in lattice
      axis.set(...m.ax).normalize();
      q1.setFromAxisAngle(axis, t * m.spin + m.ph);
      q2.identity(); q1.slerp(q2, fr);
      [-1, 1].forEach((sgn, j) => {
        va.set(sgn * 0.36, 0.29, 0).applyQuaternion(q1);
        dummy.position.set(x + va.x * sc, y + va.y * sc, z + va.z * sc);
        dummy.scale.setScalar(0.24 * sc); dummy.updateMatrix();
        hRef.current!.setMatrixAt(i * 2 + j, dummy.matrix);
        hRef.current!.setColorAt(i * 2 + j, col.set('#F5F7FB'));
      });
    });
    BONDS.forEach(([i, j], k) => {
      va.set(...pos[i]); vb.set(...pos[j]);
      const mid = va.clone().add(vb).multiplyScalar(0.5);
      const dir = vb.clone().sub(va); const len = dir.length();
      dummy.position.copy(mid);
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      const rad = (0.035 + 0.075 * fr) * on;
      dummy.scale.set(rad, len, rad); dummy.updateMatrix();
      bRef.current!.setMatrixAt(k, dummy.matrix);
      bRef.current!.setColorAt(k, col.set(fr > 0.5 ? '#7DD3FC' : '#3B82F6'));
    });
    [oRef, hRef, bRef].forEach((r) => {
      if (!r.current) return;
      r.current.instanceMatrix.needsUpdate = true;
      if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
    });
  }, [p, t, s.field, s.freeze, s.pull, dummy, col, q1, q2, axis, va, vb]);
  return (<group>
    <instancedMesh ref={oRef} args={[undefined, undefined, MOLS.length]} frustumCulled={false}>
      <sphereGeometry args={[1, 26, 26]} />
      <meshPhysicalMaterial roughness={0.24} clearcoat={0.85} sheen={0.5}
        emissive="#991B1B" emissiveIntensity={0.34} />
    </instancedMesh>
    <instancedMesh ref={hRef} args={[undefined, undefined, MOLS.length * 2]}
      frustumCulled={false}>
      <sphereGeometry args={[1, 20, 20]} />
      <meshPhysicalMaterial roughness={0.3} clearcoat={0.7}
        emissive="#334155" emissiveIntensity={0.25} />
    </instancedMesh>
    <instancedMesh ref={bRef} args={[undefined, undefined, BONDS.length]} frustumCulled={false}>
      <cylinderGeometry args={[1, 1, 1, 10]} />
      <meshStandardMaterial roughness={0.35} emissive="#155E8A" emissiveIntensity={0.7}
        transparent opacity={0.9} />
    </instancedMesh>
  </group>);
};

// ice surface slab the camera dives through + frost motes
const Slab: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const motes = useRef<THREE.Points>(null);
  useLayoutEffect(() => {
    const N = 260; const pos = new Float32Array(N * 3); const r = rng(31);
    for (let i = 0; i < N; i++) {
      pos.set([(r() - 0.5) * 17, ((r() * 13 + t * (0.7 + r())) % 13) - 6.5,
        (r() - 0.5) * 9], i * 3);
    }
    motes.current!.geometry.setAttribute('position',
      new THREE.BufferAttribute(pos, 3));
  }, [t]);
  return (<group>
    <mesh position={[0, 5.6 + s.enter * 3.4, 0]} rotation={[0.12, 0, 0.04]}>
      <boxGeometry args={[19, 0.85, 11]} />
      <meshPhysicalMaterial color="#BAE6FD" roughness={0.18} clearcoat={0.9}
        transparent opacity={0.5 * (1 - s.enter) + 0.05} depthWrite={false} />
    </mesh>
    <mesh position={[0, -6.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[17, 48]} />
      <meshStandardMaterial color="#082C52" roughness={0.9} transparent
        opacity={0.85 - s.enter * 0.4} />
    </mesh>
    <points ref={motes} frustumCulled={false}>
      <bufferGeometry />
      <pointsMaterial color="#BAE6FD" size={0.11} sizeAttenuation transparent
        opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
    {/* glowing hexagon gap ring, front layer */}
    <mesh position={[0, 0, 1.75]} scale={Math.max(0.0001, eout(s.gaps))}>
      <torusGeometry args={[D * 0.92, 0.055, 12, 6]} />
      <meshBasicMaterial color="#FBBF24" transparent opacity={0.95} />
    </mesh>
    <sprite position={[0, 0, 1.6]} scale={[4.6, 4.6, 1]}>
      <spriteMaterial color="#38BDF8" transparent opacity={0.16 * s.gaps}
        depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  </group>);
};

type Label = {title: string; sub: string; anchor: V3; w: [number, number];
  off: [number, number]};
const LABELS: Label[] = [
  {title: 'Liquid water', sub: 'molecules crowd close together', anchor: [-2.6, 1.8, 0],
    w: [0.16, 0.44], off: [-60, -320]},
  {title: 'Hydrogen bonds lock', sub: 'each molecule held by its neighbours',
    anchor: [2.4, 1.4, 0], w: [0.46, 0.68], off: [-560, -330]},
  {title: 'Open hexagonal lattice', sub: 'a scaffold, not a crowd', anchor: [-2.8, -1.6, 0],
    w: [0.68, 0.88], off: [230, 40]},
  {title: 'Empty gaps', sub: 'same molecules, more space', anchor: [0, 0, 1.75],
    w: [0.86, 1.0], off: [150, 250]},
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
      boxSizing: 'border-box', fontFamily: INTER, color: '#fff', background: 'rgba(11,14,20,0.72)', borderRadius: 14, paddingTop: 10, paddingBottom: 10,
      transform: `translateX(${(1 - draw) * -18}px)`}}>
      <div style={{fontSize: 42, fontWeight: 600, whiteSpace: 'nowrap', letterSpacing: -0.4,
        lineHeight: 1.1, textShadow: '0 2px 14px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,0.6)'}}>
        {l.title}</div>
      <div style={{fontSize: 25, fontWeight: 500, marginTop: 10,
        color: 'rgba(214,228,255,0.92)', textShadow: '0 2px 10px rgba(0,0,0,0.8)'}}>
        {l.sub}</div>
    </div>
  </AbsoluteFill>);
};

const Legend: React.FC<{p: number}> = ({p}) => {
  const a = ss(0.14, 0.22, p) * (1 - ss(0.93, 1, p));
  if (a < 0.01) return null;
  const chip = (c: string, r: number, txt: string) => (
    <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
      <div style={{width: r, height: r, borderRadius: r / 2, background: c}} />
      <span style={{fontFamily: MONO, fontSize: 21, letterSpacing: 2, color: '#C9D3E8'}}>
        {txt}</span>
    </div>);
  return (<div style={{position: 'absolute', left: 56, bottom: 210, display: 'flex',
    flexDirection: 'column', gap: 14, opacity: a, padding: '18px 22px', borderRadius: 18,
    background: 'rgba(12,16,26,0.88)', border: '1.5px solid #263048'}}>
    {chip('#EF4444', 30, 'OXYGEN')}
    {chip('#F5F7FB', 20, 'HYDROGEN ×2 · H₂O')}
    {chip('#7DD3FC', 14, 'HYDROGEN BOND')}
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
      camera={{fov: FOV, position: [0, 0, 44], near: 0.1, far: 400}}>
      <Setup p={p} />
      <hemisphereLight args={['#BFD7FF', '#0B0E14', 0.55]} />
      <directionalLight position={[12, 12, 9]} intensity={2.4} color="#FFF3D6" />
      <directionalLight position={[-10, -4, -8]} intensity={1.6} color="#3B82F6" />
      <pointLight position={[0, 0, 4]} intensity={16 * s.gaps} color="#38BDF8"
        distance={18} />
      <Slab p={p} t={t} /><Molecules p={p} t={t} />
    </ThreeCanvas>
    <AbsoluteFill style={{background:
      `radial-gradient(ellipse at 50% 50%, rgba(56,189,248,${0.13 * s.gaps}) 0%, rgba(56,189,248,0) 58%)`}} />
    <AbsoluteFill style={{background:
      'radial-gradient(ellipse at 50% 52%, rgba(11,14,20,0) 52%, rgba(11,14,20,0.72) 100%)'}} />
    {LABELS.map((l, i) => <Callout key={i} l={l} p={p} />)}
    <Legend p={p} />
  </AbsoluteFill>);
};
