// Nazaré humans: CC0 Innerscene rigged male body (models/m1.glb, MakeHuman-based, see deliver/humans/LICENSES.md)
// dressed IN CODE for big-wave surfing: full black neoprene wetsuit (whole body except hands/face),
// a dark-red impact/flotation vest (smoothed skinned shell) and a matte helmet (skinned shell over the skull).
// Poses are procedural bone aiming, driven by time in seconds so balance motion stays deterministic.
//   pose 'surf'  : side stance on a tow board (front foot = figure's LEFT = +X), knees bent, arms out, weight shifts
//   pose 'tow'   : same stance but both hands forward on a tow-rope handle, leaning back against the pull
//   pose 'ride'  : seated on a jet ski, hands on the grips, knees in the footwells
// The figure faces +Z, its left is +X, up is +Y. The feet (or seat) are snapped to y=0 of the group.
import React, {useLayoutEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {staticFile, delayRender, continueRender} from 'remotion';

type V3 = [number, number, number];
export type SurfPose = 'surf' | 'tow' | 'ride';

const CACHE: Record<string, Promise<any>> = {};
const loadFile = (f: string) => (CACHE[f] ??= new Promise((res, rej) => new GLTFLoader().load(staticFile('models/' + f + '.glb'), res, undefined, rej)));
const useGltf = (f: string) => {
  const [g, setG] = useState<any>(null);
  const [h] = useState(() => delayRender('surfer ' + f, {timeoutInMilliseconds: 90000}));
  useLayoutEffect(() => { loadFile(f).then((x) => { setG(x); continueRender(h); }).catch((e) => { console.error('Surfer load failed', f, e); continueRender(h); }); }, [f, h]);
  return g;
};

const sn = (n: string) => n.replace(/[.]/g, '');
const HEADRE = /^(head|neck|jaw|oris|tongue|levator|special|eye|orbicularis|oculi|temporalis|risorius)/;
const HANDRE = /^(wrist|finger|metacarpal)/;

// keep faces whose verts pass `keep`, offset along the normal; optional Laplacian smoothing (vest)
const shell = (g: THREE.BufferGeometry, keep: (i: number) => boolean, off: (i: number) => number, smooth = 0, fill = true) => {
  const P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; const idx = g.index!;
  const map = new Int32Array(P.count).fill(-1); const pos: number[] = [], si: number[] = [], sw: number[] = [], ind: number[] = [], nrm: number[] = [];
  const use = (i: number) => { if (map[i] < 0) { map[i] = pos.length / 3; pos.push(P.getX(i), P.getY(i), P.getZ(i)); nrm.push(N.getX(i), N.getY(i), N.getZ(i)); si.push(SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)); sw.push(SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)); } return map[i]; };
  const offs: number[] = [];
  for (let f = 0; f < idx.count; f += 3) { const a = idx.getX(f), b = idx.getX(f + 1), c = idx.getX(f + 2); if (keep(a) && keep(b) && keep(c)) { const ia = use(a), ib = use(b), ic = use(c); ind.push(ia, ib, ic); offs[ia] = off(a); offs[ib] = off(b); offs[ic] = off(c); } }
  if (fill) { // close small topology holes (e.g. where the source mesh had separate details) with a fan
    const E = new Map<string, number>(); const nxt = new Map<number, number>();
    for (let f = 0; f < ind.length; f += 3) for (let k = 0; k < 3; k++) { const a = ind[f + k], b = ind[f + (k + 1) % 3]; const key = a < b ? a + '_' + b : b + '_' + a; E.set(key, (E.get(key) || 0) + 1); }
    for (let f = 0; f < ind.length; f += 3) for (let k = 0; k < 3; k++) { const a = ind[f + k], b = ind[f + (k + 1) % 3]; const key = a < b ? a + '_' + b : b + '_' + a; if (E.get(key) === 1) nxt.set(b, a); }
    const seen = new Set<number>();
    for (const st of nxt.keys()) { if (seen.has(st)) continue; const loop: number[] = []; let v: number | undefined = st; while (v !== undefined && !seen.has(v) && loop.length < 200) { seen.add(v); loop.push(v); v = nxt.get(v); }
      if (loop.length < 3 || loop.length > 48 || v !== st) continue;
      let x = 0, y = 0, z = 0; for (const q of loop) { x += pos[q * 3]; y += pos[q * 3 + 1]; z += pos[q * 3 + 2]; }
      { const cx0 = x / loop.length, cy0 = y / loop.length, cz0 = z / loop.length; let rmax = 0; for (const q of loop) rmax = Math.max(rmax, Math.hypot(pos[q * 3] - cx0, pos[q * 3 + 1] - cy0, pos[q * 3 + 2] - cz0)); if (rmax > 0.025) continue; }
      const ci = pos.length / 3; pos.push(x / loop.length, y / loop.length, z / loop.length); nrm.push(nrm[loop[0] * 3], nrm[loop[0] * 3 + 1], nrm[loop[0] * 3 + 2]); offs[ci] = offs[loop[0]];
      for (let k = 0; k < 4; k++) { si.push(si[loop[0] * 4 + k]); sw.push(sw[loop[0] * 4 + k]); }
      for (let k = 0; k < loop.length; k++) ind.push(loop[k], loop[(k + 1) % loop.length], ci);
    }
  }
  const nv = pos.length / 3;
  if (smooth > 0) {
    const nb: number[][] = Array.from({length: nv}, () => []);
    for (let f = 0; f < ind.length; f += 3) for (let k = 0; k < 3; k++) { const a = ind[f + k], b = ind[f + (k + 1) % 3]; nb[a].push(b); nb[b].push(a); }
    let cur = Float32Array.from(pos);
    for (let it = 0; it < smooth; it++) { const nx = new Float32Array(cur.length);
      for (let i = 0; i < nv; i++) { const L = nb[i]; let x = 0, y = 0, z = 0; for (const j of L) { x += cur[j * 3]; y += cur[j * 3 + 1]; z += cur[j * 3 + 2]; } const m = Math.max(1, L.length);
        nx[i * 3] = L.length ? cur[i * 3] * 0.5 + 0.5 * x / m : cur[i * 3]; nx[i * 3 + 1] = L.length ? cur[i * 3 + 1] * 0.5 + 0.5 * y / m : cur[i * 3 + 1]; nx[i * 3 + 2] = L.length ? cur[i * 3 + 2] * 0.5 + 0.5 * z / m : cur[i * 3 + 2]; }
      cur = nx; }
    // keep the smoothed surface outside the original: push each vertex out to at least the original along its normal
    for (let i = 0; i < nv; i++) { const dx = pos[i * 3] - cur[i * 3], dy = pos[i * 3 + 1] - cur[i * 3 + 1], dz = pos[i * 3 + 2] - cur[i * 3 + 2]; const d = Math.max(0, dx * nrm[i * 3] + dy * nrm[i * 3 + 1] + dz * nrm[i * 3 + 2]); offs[i] += d; }
    for (let i = 0; i < cur.length; i++) pos[i] = cur[i];
  }
  for (let i = 0; i < nv; i++) { pos[i * 3] += nrm[i * 3] * offs[i]; pos[i * 3 + 1] += nrm[i * 3 + 1] * offs[i]; pos[i * 3 + 2] += nrm[i * 3 + 2] * offs[i]; }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  o.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); o.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); o.setIndex(ind);
  o.computeVertexNormals(); return o;
};

type Gear = {suit: THREE.BufferGeometry; skin: THREE.BufferGeometry; vest: THREE.BufferGeometry; helmet: THREE.BufferGeometry};
const GEAR = new Map<string, Gear>();
const buildGear = (key: string, body: THREE.SkinnedMesh): Gear => {
  if (GEAR.has(key)) return GEAR.get(key)!;
  const g = body.geometry; const P = g.attributes.position; const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; const N = g.attributes.normal;
  const names = body.skeleton.bones.map((b) => sn(b.name)); const n = P.count; const cls = new Uint8Array(n); // 0 body 1 head 2 hand
  for (let i = 0; i < n; i++) { let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; best = SI.getComponent(i, k); } }
    const nm = names[best] || ''; cls[i] = HEADRE.test(nm) && !/^neck01/.test(nm) ? 1 : HANDRE.test(nm) ? 2 : 0; }
  let H = 0; for (let i = 0; i < n; i++) H = Math.max(H, P.getY(i));
  let hy0 = 9, hy1 = -9, hz1 = -9; for (let i = 0; i < n; i++) if (cls[i] === 1) { hy0 = Math.min(hy0, P.getY(i)); hy1 = Math.max(hy1, P.getY(i)); hz1 = Math.max(hz1, P.getZ(i)); }
  const hh = hy1 - hy0;
  // wetsuit: everything but head and hands (feet get neoprene booties: cold Atlantic), tiny offset to read as a separate layer
  const suit = shell(g, (i) => cls[i] === 0 || (cls[i] === 1 && P.getY(i) < hy0 + hh * 0.18), (i) => (P.getY(i) < H * 0.06 ? 0.009 : 0.003));
  const skin = shell(g, (i) => cls[i] !== 0, () => 0, 0, false);
  // impact vest: torso between hips and shoulders (no arms), smoothed, 2.2 cm thick
  const vest = shell(g, (i) => { if (cls[i] !== 0) return false; const y = P.getY(i), x = Math.abs(P.getX(i)); return y > H * 0.54 && y < H * 0.80 && x < 0.2; }, () => 0.032, 24);
  // helmet: skull above the brow, open face (front-facing verts below the brow are excluded), 1.6 cm thick
  const brow = hy0 + hh * 0.74, ear = hy0 + hh * 0.5;
  const helmet = shell(g, (i) => { if (cls[i] !== 1) return false; const y = P.getY(i); if (y > brow) return true; return y > ear && (N.getZ(i) < 0.2 || P.getZ(i) < hz1 - 0.11); }, () => 0.016, 6);
  const out = {suit, skin, vest, helmet}; GEAR.set(key, out); return out;
};

// ---------------------------------------------------------------- materials
const M: Record<string, THREE.Material> = {};
const mats = () => {
  if (!M.suit) {
    M.suit = new THREE.MeshPhysicalMaterial({color: '#14171c', roughness: 0.5, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.18, sheen: 0.7, sheenRoughness: 0.35, sheenColor: new THREE.Color('#8aa2b8'), specularIntensity: 0.8}); // wet neoprene (v3: water film = sharp clearcoat + cool sheen at grazing angles)
    M.skin = new THREE.MeshPhysicalMaterial({color: '#9a7058', roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4, sheen: 0.2, sheenColor: new THREE.Color('#ffb090')});
    M.vest = new THREE.MeshPhysicalMaterial({color: '#7a1712', roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 0.5, sheenColor: new THREE.Color('#ff8060')});
    M.helmet = new THREE.MeshPhysicalMaterial({color: '#1b1e22', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15});
  }
  return M;
};

// ---------------------------------------------------------------- pose
type PD = {armL: V3; foreL: V3; armR: V3; foreR: V3; thighL: V3; shinL: V3; thighR: V3; shinR: V3; lean: number; twist: number; side: number; neck: number; headYaw: number};
const nz = (s: number, a: number, b: number, c: number) => Math.sin(s * a) * 0.55 + Math.sin(s * b + 1.3) * 0.3 + Math.sin(s * c + 2.1) * 0.15; // smooth pseudo-noise, -1..1
const add = (v: V3, d: V3, k = 1): V3 => [v[0] + d[0] * k, v[1] + d[1] * k, v[2] + d[2] * k];

// s = seconds, carve = -1..1 (backside/frontside lean into the turn), energy = 0..1 amplitude of balance motion
export const surfPose = (pose: SurfPose, s: number, carve = 0, energy = 1, release = 1, lead = carve, absorb = 0): PD => {
  if (pose === 'ride') {
    const b = nz(s, 1.6, 2.7, 4.1) * energy * 0.8; // chop through the seat (lower frequency, v3)
    return {thighL: [0.22, -0.32, 1], shinL: [0.08, -1, -0.12], thighR: [-0.22, -0.32, 1], shinR: [-0.08, -1, -0.12],
      armL: [0.3, -0.7, 0.9], foreL: [0.1, -0.3, 1], armR: [-0.3, -0.7, 0.9], foreR: [-0.1, -0.3, 1],
      lean: 0.42 + 0.04 * b, twist: 0.0 + 0.05 * nz(s, 0.7, 1.3, 2.2) * energy, side: 0.03 * carve, neck: -0.32 - 0.03 * b, headYaw: 0.12 * nz(s, 0.4, 0.9, 1.7)};
  }
  // v3: low-frequency balance only (<= ~0.5 Hz), no fast wobble; knees take the face pressure (absorb), arms counter it
  const w = nz(s, 0.55, 1.1, 1.7) * energy * 0.8;    // weight shift front/back foot
  const d = nz(s + 7, 0.8, 1.4, 2.3) * energy * 0.7; // knee flex
  const a = nz(s + 3, 0.6, 1.2, 1.9) * energy * 0.8; // arm balance
  const flex = 1.0 + 0.1 * d + 0.16 * Math.abs(carve) + 0.22 * Math.max(0, absorb) - 0.08 * Math.max(0, -absorb); // knee bend amount
  const thighL: V3 = [0.5 - 0.08 * w, -1 + flex * 0.45, 0.55 * flex];
  const shinL: V3 = [0.22, -1, -0.5 * flex];
  const thighR: V3 = [-0.42 - 0.08 * w, -1 + flex * 0.5, 0.6 * flex];
  const shinR: V3 = [-0.16, -1, -0.55 * flex];
  let armL: V3 = [1, -0.35 + 0.18 * a, 0.35 + 0.15 * carve];
  let foreL: V3 = [1, -0.15 + 0.2 * a, 0.25];
  let armR: V3 = [-0.75, -0.55 - 0.15 * a, 0.55 - 0.2 * carve];
  let foreR: V3 = [-0.25, -0.45, 0.9];
  // carve: frontside (+) opens the chest to the face, the trailing hand drops toward the water
  armL = add(armL, [0, 0.25, -0.2], Math.max(0, carve)); armR = add(armR, [0, -0.35, 0.1], Math.max(0, carve));
  armL = add(armL, [0, -0.2, 0.35], Math.max(0, -carve)); armR = add(armR, [0, 0.3, -0.2], Math.max(0, -carve));
  armL = add(armL, [0, 0.18, 0], Math.max(0, absorb)); armR = add(armR, [0, 0.14, 0], Math.max(0, absorb)); // arms rise as the knees compress
  let lean = 0.5 + 0.08 * d + 0.06 * Math.abs(carve);
  if (pose === 'tow') {
    const hold = 1 - release; // both hands on the handle in front, leaning back against the rope
    // the rope pulls toward the board's nose (+X = the figure's left): both hands reach that way, arms long
    armL = lv(armL, [0.85, -0.55, 0.3], hold); foreL = lv(foreL, [1, -0.15, 0.05], hold);
    armR = lv(armR, [0.55, -0.6, 0.6], hold); foreR = lv(foreR, [0.95, -0.15, 0.15], hold);
    lean = lean * (1 - hold) + (0.1 + 0.05 * d) * hold;
  }
  return {thighL, shinL, thighR, shinR, armL, foreL, armR, foreR, lean, twist: 0.75 + 0.06 * w + 0.16 * lead, side: 0.1 * lead + 0.03 * w, neck: -0.12, headYaw: 0.75 + 0.05 * a};
};
const lv = (A: V3, B: V3, k: number): V3 => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k];

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _t = new THREE.Vector3();
const aim = (b: THREE.Object3D, tip: THREE.Object3D, d: V3) => {
  b.updateWorldMatrix(true, true); b.getWorldPosition(_a); tip.getWorldPosition(_b);
  const cur = _b.sub(_a).normalize(); _t.set(d[0], d[1], d[2]).normalize();
  _q.setFromUnitVectors(cur, _t); b.parent!.getWorldQuaternion(_pq);
  b.quaternion.premultiply(_pq.clone().invert().multiply(_q).multiply(_pq)); b.updateWorldMatrix(false, true);
};
const rotW = (b: THREE.Object3D | undefined, axis: V3, ang: number) => {
  if (!b || Math.abs(ang) < 1e-5) return; b.parent!.updateWorldMatrix(true, false); b.parent!.getWorldQuaternion(_pq);
  _q.setFromAxisAngle(_t.set(...axis), ang); const inv = _pq.clone().invert();
  b.quaternion.premultiply(inv.multiply(_q).multiply(_pq)); b.updateWorldMatrix(false, true);
};
type Rig = {obj: THREE.Object3D; B: Record<string, THREE.Bone>; rest: [THREE.Bone, THREE.Quaternion][]};
const applyPose = (rig: Rig, p: PD, seated: boolean) => {
  const {obj, B} = rig;
  for (const [b, q] of rig.rest) b.quaternion.copy(q);
  const par = obj.parent; obj.parent = null; obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.updateMatrixWorld(true);
  // torso: twist toward the nose of the board (+X), lean forward over the knees, side-bend into the carve
  rotW(B.spine05, [0, 1, 0], p.twist * 0.25); rotW(B.spine03, [0, 1, 0], p.twist * 0.45); rotW(B.spine01, [0, 1, 0], p.twist * 0.3);
  rotW(B.spine04, [1, 0, 0], p.lean * 0.3); rotW(B.spine03, [1, 0, 0], p.lean * 0.4); rotW(B.spine02, [1, 0, 0], p.lean * 0.3);
  rotW(B.spine03, [0, 0, 1], -p.side);
  const seg: [string, string, V3][] = [['upperarm01L', 'lowerarm01L', p.armL], ['lowerarm01L', 'wristL', p.foreL], ['upperarm01R', 'lowerarm01R', p.armR], ['lowerarm01R', 'wristR', p.foreR],
    ['upperleg01L', 'lowerleg01L', p.thighL], ['lowerleg01L', 'footL', p.shinL], ['upperleg01R', 'lowerleg01R', p.thighR], ['lowerleg01R', 'footR', p.shinR]];
  for (const [a, b, d] of seg) if (B[a] && B[b]) aim(B[a], B[b], d);
  // feet flat on the deck: point toes along +Z (across the board)
  for (const s of ['L', 'R']) { const f = B['foot' + s], toe = B['toe1-1' + s] || B['toe3-1' + s]; if (f && toe) aim(f, toe, [0, -0.25, 1]); }
  rotW(B.neck01, [1, 0, 0], p.neck); rotW(B.head, [0, 1, 0], p.headYaw - p.twist * 0.6); rotW(B.head, [1, 0, 0], -p.lean * 0.5);
  obj.updateMatrixWorld(true);
  // snap: feet to y=0 (standing) or pelvis to y=0 (seated)
  const w = new THREE.Vector3(); let minY = 99;
  if (seated) { B.root.getWorldPosition(w); minY = w.y - 0.09; }
  else for (const nm of ['footL', 'footR']) if (B[nm]) { B[nm].getWorldPosition(w); minY = Math.min(minY, w.y - 0.075); }
  // centre between the feet at x=0 so the board sits under them
  let cx = 0; if (!seated && B.footL && B.footR) { B.footL.getWorldPosition(w); cx = w.x; B.footR.getWorldPosition(w); cx = (cx + w.x) / 2; }
  obj.position.set(-cx, -minY, 0);
  obj.parent = par; obj.updateMatrixWorld(true);
};

export type SurferProps = {pose?: SurfPose; sec: number; carve?: number; energy?: number; release?: number; position?: V3; rotation?: V3; scale?: number; lod?: boolean; vest?: boolean; castShadow?: boolean; seed?: number; lead?: number; absorb?: number};
export const Surfer: React.FC<SurferProps> = ({pose = 'surf', sec, carve = 0, lead, absorb = 0, energy = 1, release = 1, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, lod = false, vest = true, castShadow = false, seed = 0}) => {
  const file = 'm1' + (lod ? '_lod' : '');
  const gltf = useGltf(file);
  const rig = useMemo<Rig | null>(() => {
    if (!gltf) return null;
    const obj = SkeletonUtils.clone(gltf.scene) as THREE.Object3D;
    const B: Record<string, THREE.Bone> = {}; const rest: [THREE.Bone, THREE.Quaternion][] = [];
    obj.traverse((m: any) => { if (m.isBone) { B[sn(m.name)] = m; rest.push([m, m.quaternion.clone()]); } });
    let body: THREE.SkinnedMesh | null = null; obj.traverse((m: any) => { if (m.isSkinnedMesh && (!body || m.geometry.attributes.position.count > body.geometry.attributes.position.count)) body = m; });
    const bd = body as unknown as THREE.SkinnedMesh;
    const others: THREE.Object3D[] = []; obj.traverse((m: any) => { if (m.isMesh && m !== bd) others.push(m); }); others.forEach((m) => m.parent?.remove(m));
    const gear = buildGear(file, bd); const mm = mats();
    bd.geometry = gear.skin; bd.material = mm.skin;
    const mk = (geo: THREE.BufferGeometry, m: THREE.Material) => { const s = new THREE.SkinnedMesh(geo, m); s.position.copy(bd.position); s.quaternion.copy(bd.quaternion); s.scale.copy(bd.scale); bd.parent!.add(s); s.bind(bd.skeleton, bd.bindMatrix); return s; };
    const parts = [mk(gear.suit, mm.suit), mk(gear.helmet, mm.helmet)]; if (vest) parts.push(mk(gear.vest, mm.vest));
    for (const m of [bd, ...parts]) { m.frustumCulled = false; (m as any).castShadow = castShadow; }
    return {obj, B, rest};
  }, [gltf, file, vest, castShadow]);
  if (!rig) return null;
  applyPose(rig, surfPose(pose, sec + seed * 3.7, carve, energy, release, lead ?? carve, absorb), pose === 'ride');
  return <group position={position} rotation={rotation} scale={scale}><primitive object={rig.obj} /></group>;
};
