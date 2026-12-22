// Nazaré kit · People: CC0 Innerscene/MakeHuman rigged bodies (public/models/m1(_lod).glb, f1(_lod).glb; license in
// jm-parts/deliver/humans/LICENSES.md) worn as a full black neoprene wetsuit (surfers) or dark clothing (backlit
// spectator silhouettes). Procedural bone poses (no stickman/primitive people). Plus a PBR surfboard.
// <Surfer position rotation scale t />  (board along local X, rider faces +Z, stance knees bent, arms out)
// <Spectator model="m1"|"f1" pose="stand"|"point"|"phone" position rotation />
import React, {useLayoutEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {staticFile, delayRender, continueRender} from 'remotion';
import {V3} from './Ocean';

const CACHE: Record<string, Promise<any>> = {};
const load = (f: string) => (CACHE[f] ??= new Promise((res, rej) => new GLTFLoader().load(staticFile('models/' + f + '.glb'), res, undefined, rej)));
const useGltf = (f: string) => {
  const [g, setG] = useState<any>(null);
  const [h] = useState(() => delayRender('body ' + f, {timeoutInMilliseconds: 90000}));
  useLayoutEffect(() => { load(f).then((x) => { setG(x); continueRender(h); }).catch((e) => { console.error('body load failed', f, e); continueRender(h); }); }, [f, h]);
  return g;
};
const sn = (n: string) => n.replace(/[.]/g, '');
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _t = new THREE.Vector3();
const aim = (b: THREE.Object3D, tip: THREE.Object3D, d: V3) => {
  b.updateWorldMatrix(true, true); b.getWorldPosition(_a); tip.getWorldPosition(_b);
  const cur = _b.sub(_a).normalize(); _t.set(d[0], d[1], d[2]).normalize(); _q.setFromUnitVectors(cur, _t); b.parent!.getWorldQuaternion(_pq);
  b.quaternion.premultiply(_pq.clone().invert().multiply(_q).multiply(_pq)); b.updateWorldMatrix(false, true);
};
const rotW = (b: THREE.Object3D, axis: V3, ang: number) => { b.parent!.updateWorldMatrix(true, false); b.parent!.getWorldQuaternion(_pq); _q.setFromAxisAngle(new THREE.Vector3(...axis).normalize(), ang); const inv = _pq.clone().invert(); b.quaternion.premultiply(inv.multiply(_q).multiply(_pq)); b.updateWorldMatrix(false, true); };

// figure space: faces +Z, its left is +X, up +Y
type Pose = {armL: V3; foreL: V3; armR: V3; foreR: V3; thighL: V3; shinL: V3; thighR: V3; shinR: V3; spine: number; twist: number; neck: number};
const STAND: Pose = {armL: [0.14, -1, 0.02], foreL: [0.06, -1, 0.12], armR: [-0.14, -1, 0.02], foreR: [-0.06, -1, 0.12], thighL: [0.05, -1, 0], shinL: [0, -1, -0.02], thighR: [-0.05, -1, 0], shinR: [0, -1, -0.02], spine: 0, twist: 0, neck: 0.05};
export const POSES: Record<string, Pose> = {
  stand: STAND,
  // surf stance (regular foot, board along X): feet wide along X, knees bent forward, torso low, arms out for balance
  surf: {armL: [1, -0.25, 0.25], foreL: [1, -0.05, 0.45], armR: [-1, -0.55, 0.2], foreR: [-0.85, -0.75, 0.35], thighL: [0.55, -1, 0.55], shinL: [0.25, -1, -0.35], thighR: [-0.45, -1, 0.6], shinR: [-0.3, -1, -0.3], spine: 0.38, twist: 0.25, neck: -0.25},
  point: {...STAND, armR: [-0.3, 0.15, 1], foreR: [-0.25, 0.25, 1], neck: -0.05},
  phone: {...STAND, armR: [-0.2, -0.6, 0.6], foreR: [0.1, 0.9, 0.5], armL: [0.2, -0.6, 0.6], foreL: [-0.1, 0.9, 0.5], neck: -0.1},
  armsCrossed: {...STAND, armL: [0.25, -1, 0.2], foreL: [-1, 0.15, 0.25], armR: [-0.25, -1, 0.2], foreR: [1, 0.2, 0.3]},
};
const FEET = ['footL', 'footR', 'toe1-1L', 'toe1-1R'];
const MATS = {
  wetsuit: () => new THREE.MeshPhysicalMaterial({color: '#0b0c0e', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color('#5a6470')}),
  dark: () => new THREE.MeshStandardMaterial({color: '#1b1a1c', roughness: 0.85}),
  jacket: () => new THREE.MeshStandardMaterial({color: '#2b3038', roughness: 0.8}),
};
export const Body: React.FC<{model?: 'm1' | 'f1'; lod?: boolean; pose?: keyof typeof POSES | Pose; mat?: keyof typeof MATS; sway?: number; position?: V3; rotation?: V3; scale?: number}> =
({model = 'm1', lod = true, pose = 'stand', mat = 'dark', sway = 0, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1}) => {
  const gltf = useGltf(model + (lod ? '_lod' : ''));
  const rig = useMemo(() => {
    if (!gltf) return null;
    const obj = SkeletonUtils.clone(gltf.scene) as THREE.Object3D; const bones: Record<string, THREE.Bone> = {}; const rest: [THREE.Bone, THREE.Quaternion][] = [];
    obj.traverse((m: any) => { if (m.isBone) { bones[sn(m.name)] = m; rest.push([m, m.quaternion.clone()]); } });
    const material = MATS[mat]();
    obj.traverse((m: any) => { if (m.isMesh) { m.material = material; m.frustumCulled = false; } });
    return {obj, bones, rest};
  }, [gltf, mat]);
  if (!rig) return null;
  const P = typeof pose === 'string' ? POSES[pose] : pose; const B = rig.bones;
  for (const [b, q] of rig.rest) b.quaternion.copy(q);
  rig.obj.position.set(0, 0, 0); rig.obj.updateMatrixWorld(true);
  const par = rig.obj.parent; rig.obj.parent = null; rig.obj.updateMatrixWorld(true);
  if (B.spine03) rotW(B.spine03, [1, 0, 0], P.spine * 0.55 + sway); if (B.spine01) rotW(B.spine01, [1, 0, 0], P.spine * 0.45);
  if (P.twist && B.spine03) rotW(B.spine03, [0, 1, 0], P.twist);
  const seg: [string, string, V3][] = [['upperarm01L', 'lowerarm01L', P.armL], ['lowerarm01L', 'wristL', P.foreL], ['upperarm01R', 'lowerarm01R', P.armR], ['lowerarm01R', 'wristR', P.foreR],
    ['upperleg01L', 'lowerleg01L', P.thighL], ['lowerleg01L', 'footL', P.shinL], ['upperleg01R', 'lowerleg01R', P.thighR], ['lowerleg01R', 'footR', P.shinR]];
  for (const [a, b, d] of seg) if (B[a] && B[b]) aim(B[a], B[b], d);
  if (B.neck01) rotW(B.neck01, [1, 0, 0], P.neck);
  rig.obj.updateMatrixWorld(true); let minY = 99; const w = new THREE.Vector3();
  for (const n of FEET) if (B[n]) { B[n].getWorldPosition(w); minY = Math.min(minY, w.y - 0.05); }
  rig.obj.position.y = -minY; rig.obj.parent = par; rig.obj.updateMatrixWorld(true);
  return <group position={position} rotation={rotation} scale={scale}><primitive object={rig.obj} /></group>;
};

// PBR big-wave gun surfboard (length ~2.2 m for tow boards), along X, deck at y=0
export const Surfboard: React.FC<{color?: string; position?: V3; rotation?: V3}> = ({color = '#f2efe8', position = [0, 0, 0], rotation = [0, 0, 0]}) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape(); const L = 2.2, Wd = 0.27; const n = 40;
    for (let i = 0; i <= n; i++) { const u = i / n; const x = -L / 2 + L * u; const w = Wd * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.7) * (u > 0.97 ? 0.6 : 1); i ? s.lineTo(x, w) : s.moveTo(x, 0.0); }
    for (let i = n; i >= 0; i--) { const u = i / n; const x = -L / 2 + L * u; const w = Wd * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.7); s.lineTo(x, -w); }
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 3}); g.rotateX(Math.PI / 2); g.translate(0, 0, 0); return g;
  }, []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1}), [color]);
  return <mesh geometry={geo} material={mat} position={position} rotation={rotation} />;
};
// rider on board. Group frame: board along X (nose +X), rider faces +Z (toward the wave's open face when rotated so)
export const Surfer: React.FC<{position?: V3; rotation?: V3; scale?: number; sway?: number; lod?: boolean}> = ({position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, sway = 0, lod = true}) => (
  <group position={position} rotation={rotation} scale={scale}>
    <Surfboard position={[0, 0.06, 0]} />
    <Body model="m1" lod={lod} pose="surf" mat="wetsuit" sway={sway} position={[-0.1, 0.1, 0]} rotation={[0, 0, 0]} />
  </group>
);
// a small group of backlit spectators (dark clothing), deterministic poses
export const Spectator: React.FC<{model?: 'm1' | 'f1'; pose?: keyof typeof POSES; position?: V3; rotation?: V3; scale?: number; sway?: number}> = ({model = 'm1', pose = 'stand', position, rotation, scale = 1, sway = 0}) => (
  <Body model={model} lod pose={pose} mat={model === 'f1' ? 'jacket' : 'dark'} sway={sway} position={position} rotation={rotation} scale={scale} />
);
