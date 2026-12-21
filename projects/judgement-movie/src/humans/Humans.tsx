// @ts-nocheck
// Shared humans kit for "Judgement Day" (Remotion 4 + @remotion/three / R3F).
// CC0 MakeHuman-based rigged bodies (Innerscene) dressed IN CODE in long, loose garments:
// every figure wears a full-length robe/abaya with long sleeves; women (f*) and m3 wear a head covering.
// Poses are procedural (bone aiming), driven by a 0..1 progress `t`. No faces in close-up, please.
// Usage: <Person model="f1" pose="lookUp" t={0.6} position={[0,0,0]} rotation={[0,Math.PI,0]} />
//        <Crowd count={40} seed={3} area={[12,8]} pose="walk" t={frame/60} />
import React, {useLayoutEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {createPortal} from '@react-three/fiber';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {staticFile, delayRender, continueRender, useCurrentFrame} from 'remotion';

export type ModelKey = 'm1' | 'm2' | 'm3' | 'f1' | 'f2' | 'f3';
export type PoseName = 'stand' | 'lookUp' | 'fallen' | 'rise' | 'walk' | 'run' | 'holdRight' | 'holdLeft' | 'kneel';
type V3 = [number, number, number];

// ---------------------------------------------------------------- models / wardrobe
type Spec = {file: 'm1' | 'f1'; female: boolean; robe: string; head: 'none' | 'cap' | 'wrap'; headColor: string; skin: string; height: number; width: number};
export const MODELS: Record<ModelKey, Spec> = {
  m1: {file: 'm1', female: false, robe: '#E9E4D8', head: 'cap', headColor: '#F3F0E8', skin: '#8C6A52', height: 1.0, width: 1.0},   // white thobe + kufi
  m2: {file: 'm1', female: false, robe: '#6E5B48', head: 'none', headColor: '#000', skin: '#6E4F3B', height: 0.97, width: 1.06},     // brown jellaba
  m3: {file: 'm1', female: false, robe: '#D8CDB6', head: 'wrap', headColor: '#ECE6D9', skin: '#9A765C', height: 1.03, width: 0.98},  // beige robe + head wrap
  f1: {file: 'f1', female: true, robe: '#26252B', head: 'wrap', headColor: '#2E2C33', skin: '#9B7660', height: 1.0, width: 1.0},     // black abaya + hijab
  f2: {file: 'f1', female: true, robe: '#BFA98C', head: 'wrap', headColor: '#E7DDCC', skin: '#7A5844', height: 0.98, width: 1.04},   // sand abaya, cream hijab
  f3: {file: 'f1', female: true, robe: '#3D4A5A', head: 'wrap', headColor: '#596779', skin: '#A88468', height: 1.02, width: 0.97},   // slate abaya + hijab
};
export const MODEL_KEYS = Object.keys(MODELS) as ModelKey[];

// ---------------------------------------------------------------- loading
const CACHE: Record<string, Promise<any>> = {};
const loadFile = (f: string) => (CACHE[f] ??= new Promise((res, rej) => new GLTFLoader().load(staticFile('models/' + f + '.glb'), res, undefined, rej)));
export const preloadHumans = (lod = false) => Promise.all(['m1', 'f1'].map((f) => loadFile(lod ? f + '_lod' : f)));
const useGltf = (f: string) => {
  const [g, setG] = useState<any>(null);
  const [h] = useState(() => delayRender('human ' + f, {timeoutInMilliseconds: 90000}));
  useLayoutEffect(() => {
    loadFile(f).then((x) => { setG(x); continueRender(h); }).catch((e) => { console.error('Humans load failed', f, e); continueRender(h); });
  }, [f, h]);
  return g;
};

// ---------------------------------------------------------------- garments built from the body mesh (skinned to the same skeleton)
const sn = (n: string) => n.replace(/[.]/g, '');
const HEADRE = /^(head|neck|jaw|oris|tongue|levator|special|eye|orbicularis|oculi|temporalis|risorius)/;
const HANDRE = /^(wrist|finger|metacarpal)/;
const FOOTRE = /^(foot|toe)/;
const LEGRE = /^(upperleg|lowerleg|pelvis)/;

type Garments = {top: THREE.BufferGeometry; skirt: THREE.BufferGeometry; head: THREE.BufferGeometry | null; skin: THREE.BufferGeometry};
const GCACHE = new Map<string, Garments>();

const findBody = (root: THREE.Object3D) => { let b: THREE.SkinnedMesh | null = null; root.traverse((m: any) => { if (m.isSkinnedMesh && (!b || m.geometry.attributes.position.count > b.geometry.attributes.position.count)) b = m; }); return b as THREE.SkinnedMesh | null; };

// keep faces whose 3 verts pass `keep`, push them out along normal by off(i)
const shell = (g: THREE.BufferGeometry, keep: (i: number) => boolean, off: (i: number) => number, smooth = 0, reinflate = 0, fill = false) => {
  const P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; const idx = g.index!;
  const map = new Int32Array(P.count).fill(-1); const pos: number[] = [], nor: number[] = [], si: number[] = [], sw: number[] = [], ind: number[] = [];
  const use = (i: number) => { if (map[i] < 0) { map[i] = pos.length / 3; const o = off(i); pos.push(P.getX(i) + N.getX(i) * o, P.getY(i) + N.getY(i) * o, P.getZ(i) + N.getZ(i) * o); nor.push(N.getX(i), N.getY(i), N.getZ(i)); si.push(SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)); sw.push(SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)); } return map[i]; };
  for (let f = 0; f < idx.count; f += 3) { const a = idx.getX(f), b = idx.getX(f + 1), c = idx.getX(f + 2); if (keep(a) && keep(b) && keep(c)) ind.push(use(a), use(b), use(c)); }
  if (fill) { // close small topology holes (e.g. where the source mesh had separate details) with a fan
    const E = new Map<string, number>(); const nxt = new Map<number, number>();
    for (let f = 0; f < ind.length; f += 3) for (let k = 0; k < 3; k++) { const a = ind[f + k], b = ind[f + (k + 1) % 3]; const key = a < b ? a + '_' + b : b + '_' + a; E.set(key, (E.get(key) || 0) + 1); }
    for (let f = 0; f < ind.length; f += 3) for (let k = 0; k < 3; k++) { const a = ind[f + k], b = ind[f + (k + 1) % 3]; const key = a < b ? a + '_' + b : b + '_' + a; if (E.get(key) === 1) nxt.set(b, a); }
    const seen = new Set<number>();
    for (const st of nxt.keys()) { if (seen.has(st)) continue; const loop: number[] = []; let v: number | undefined = st; while (v !== undefined && !seen.has(v) && loop.length < 200) { seen.add(v); loop.push(v); v = nxt.get(v); }
      if (loop.length < 3 || loop.length > 48 || v !== st) continue;
      let x = 0, y = 0, z = 0; for (const q of loop) { x += pos[q * 3]; y += pos[q * 3 + 1]; z += pos[q * 3 + 2]; }
      { const cx0 = x / loop.length, cy0 = y / loop.length, cz0 = z / loop.length; let rmax = 0; for (const q of loop) rmax = Math.max(rmax, Math.hypot(pos[q * 3] - cx0, pos[q * 3 + 1] - cy0, pos[q * 3 + 2] - cz0)); if (rmax > 0.025) continue; }
      const ci = pos.length / 3; pos.push(x / loop.length, y / loop.length, z / loop.length); nor.push(nor[loop[0] * 3], nor[loop[0] * 3 + 1], nor[loop[0] * 3 + 2]);
      for (let k = 0; k < 4; k++) { si.push(si[loop[0] * 4 + k]); sw.push(sw[loop[0] * 4 + k]); }
      for (let k = 0; k < loop.length; k++) ind.push(loop[k], loop[(k + 1) % loop.length], ci);
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  o.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); o.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); o.setIndex(ind);
  o.computeVertexNormals();
  if (smooth > 0) { // Laplacian smoothing removes body detail (loose cloth), then re-inflate along the new normals
    const nv = pos.length / 3; const nb: number[][] = Array.from({length: nv}, () => []);
    for (let f = 0; f < ind.length; f += 3) for (let k = 0; k < 3; k++) { const a = ind[f + k], b = ind[f + (k + 1) % 3]; nb[a].push(b); nb[b].push(a); }
    const A = o.attributes.position as THREE.BufferAttribute; let cur = Float32Array.from(A.array as Float32Array);
    for (let it = 0; it < smooth; it++) { const nx = new Float32Array(cur.length);
      for (let i = 0; i < nv; i++) { const L = nb[i]; if (!L.length) { nx.set(cur.subarray(i * 3, i * 3 + 3), i * 3); continue; } let x = 0, y = 0, z = 0; for (const j of L) { x += cur[j * 3]; y += cur[j * 3 + 1]; z += cur[j * 3 + 2]; } const m = L.length;
        nx[i * 3] = cur[i * 3] * 0.4 + 0.6 * x / m; nx[i * 3 + 1] = cur[i * 3 + 1] * 0.4 + 0.6 * y / m; nx[i * 3 + 2] = cur[i * 3 + 2] * 0.4 + 0.6 * z / m; }
      cur = nx; }
    const orig = Float32Array.from(A.array as Float32Array);
    A.array.set(cur); o.computeVertexNormals(); const Nn = o.attributes.normal;
    // envelope: how far the smoothed surface sank below the original, dilated + blurred so bumps are covered smoothly
    let d = new Float32Array(nv);
    for (let i = 0; i < nv; i++) d[i] = Math.max(0, (orig[i * 3] - cur[i * 3]) * Nn.getX(i) + (orig[i * 3 + 1] - cur[i * 3 + 1]) * Nn.getY(i) + (orig[i * 3 + 2] - cur[i * 3 + 2]) * Nn.getZ(i));
    for (let it = 0; it < 8; it++) { const e = new Float32Array(nv); for (let i = 0; i < nv; i++) { let m = d[i]; for (const j of nb[i]) m = Math.max(m, d[j]); e[i] = m; } d = e; }
    for (let it = 0; it < 10; it++) { const e = new Float32Array(nv); for (let i = 0; i < nv; i++) { let m = d[i]; for (const j of nb[i]) m += d[j]; e[i] = m / (nb[i].length + 1); } d = e; }
    for (let i = 0; i < nv; i++) { const k = d[i] + reinflate; A.setXYZ(i, A.getX(i) + Nn.getX(i) * k, A.getY(i) + Nn.getY(i) * k, A.getZ(i) + Nn.getZ(i) * k); }
    o.computeVertexNormals();
  }
  return o;
};

const buildGarments = (key: string, body: THREE.SkinnedMesh, spec: Spec): Garments => {
  const ck = key + (spec.head);
  if (GCACHE.has(ck)) return GCACHE.get(ck)!;
  const g = body.geometry; const P = g.attributes.position; const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const names = body.skeleton.bones.map((b) => sn(b.name)); const bi = (n: string) => names.indexOf(n);
  const n = P.count; const cls = new Uint8Array(n); // 0 torso/arm 1 head 2 hand 3 foot 4 leg
  for (let i = 0; i < n; i++) {
    let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; best = SI.getComponent(i, k); } }
    const nm = names[best] || ''; cls[i] = HEADRE.test(nm) ? 1 : HANDRE.test(nm) ? 2 : FOOTRE.test(nm) ? 3 : LEGRE.test(nm) ? 4 : /^lowerarm02/.test(nm) ? 5 : 0;
  }
  // body measurements (bind pose, model space)
  let H = 0; for (let i = 0; i < n; i++) H = Math.max(H, P.getY(i));
  const yTop = H * 0.545, yHem = H * 0.035;
  let headMinY = 9, headMaxY = -9, headMaxZ = -9; for (let i = 0; i < n; i++) if (cls[i] === 1) { headMinY = Math.min(headMinY, P.getY(i)); headMaxY = Math.max(headMaxY, P.getY(i)); headMaxZ = Math.max(headMaxZ, P.getZ(i)); }
  // TOP: tunic + long sleeves (torso/arms + upper thighs), loose
  const top = shell(g, (i) => cls[i] === 0 || cls[i] === 5 || (cls[i] === 4 && P.getY(i) > yTop - 0.12) || (cls[i] === 1 && P.getY(i) < headMinY + 0.06),
    (i) => (cls[i] === 0 || cls[i] === 5 ? 0.02 : 0.03), 40, 0.02, true);
  // HEAD covering
  let head: THREE.BufferGeometry | null = null;
  const N = g.attributes.normal;
  const chinY = headMinY + (headMaxY - headMinY) * 0.36, browY = headMinY + (headMaxY - headMinY) * 0.80;
  if (spec.head === 'wrap') {
    // hijab / head wrap: whole head + neck, leaving an oval opening for the face
    const isFace = (i: number) => { const y = P.getY(i), x = P.getX(i); if (y < chinY || y > browY) return false; const cy = (chinY + browY) / 2, ry = (browY - chinY) / 2; const e = (x / 0.062) ** 2 + ((y - cy) / ry) ** 2; return e < 1 && N.getZ(i) > 0.25 && P.getZ(i) > headMaxZ - 0.09; };
    head = shell(g, (i) => (cls[i] === 1 && !isFace(i)) || (cls[i] === 0 && P.getY(i) > H * 0.78), (i) => (cls[i] === 1 ? (P.getY(i) < chinY ? 0.03 : 0.022) : 0.05), 12, 0.018);
  } else if (spec.head === 'cap') {
    const capY = headMinY + (headMaxY - headMinY) * 0.84;
    head = shell(g, (i) => cls[i] === 1 && P.getY(i) > capY, () => 0.012);
  }
  // SKIRT: skinned lathe from hips to ankles, half-following the thighs so legs stay inside
  let cx = 0, cz = 0, rx = 0, rz = 0, c = 0;
  for (let i = 0; i < n; i++) if (Math.abs(P.getY(i) - yTop) < 0.03 && (cls[i] === 0 || cls[i] === 4)) { cx += P.getX(i); cz += P.getZ(i); c++; }
  cx /= Math.max(c, 1); cz /= Math.max(c, 1);
  for (let i = 0; i < n; i++) if (Math.abs(P.getY(i) - yTop) < 0.03 && (cls[i] === 0 || cls[i] === 4)) { rx = Math.max(rx, Math.abs(P.getX(i) - cx)); rz = Math.max(rz, Math.abs(P.getZ(i) - cz)); }
  rx += 0.05; rz += 0.06;
  const SEG = 32, RING = 12; const pos: number[] = [], si: number[] = [], sw: number[] = [], ind: number[] = [];
  const bS = bi('spine05') >= 0 ? bi('spine05') : 0, tL = bi('upperleg01L'), tR = bi('upperleg01R'), kL = bi('lowerleg01L'), kR = bi('lowerleg01R');
  for (let r = 0; r < RING; r++) {
    const h = r / (RING - 1); const y = yTop + (yHem - yTop) * h; const grow = 1 + 0.6 * Math.pow(h, 0.85);
    for (let s = 0; s <= SEG; s++) {
      const a = (s / SEG) * Math.PI * 2; const sx = Math.sin(a), szz = Math.cos(a);
      const fold = 1 + 0.035 * Math.sin(a * 9 + h * 2) * h; // soft vertical folds
      pos.push(cx + sx * rx * grow * fold, y, cz + szz * rz * grow * fold - 0.02 * h);
      const left = Math.min(1, Math.max(0, 0.5 + sx * 0.75));
      const front = Math.max(0, szz); const wp = 1 - (0.55 + 0.4 * front) * Math.pow(h, 0.75 - 0.2 * front); const wl = 1 - wp; const wk = wl * 0.35 * h; const wt = wl - wk;
      const side = left > 0.5 ? kL : kR;
      si.push(bS, tL, tR, side); sw.push(wp, wt * left, wt * (1 - left), wk);
    }
  }
  for (let r = 0; r < RING - 1; r++) for (let s = 0; s < SEG; s++) { const a = r * (SEG + 1) + s, b = a + SEG + 1; ind.push(a, b, a + 1, a + 1, b, b + 1); }
  const skirt = new THREE.BufferGeometry();
  skirt.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); skirt.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); skirt.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  skirt.setIndex(ind); skirt.computeVertexNormals();
  // visible skin = only head/neck, hands, feet (+ the lower shin inside the hem); the covered body is not drawn at all
  const skin = shell(g, (i) => cls[i] === 1 || cls[i] === 2 || cls[i] === 5 || cls[i] === 3 || (cls[i] === 4 && P.getY(i) < H * 0.12) || (cls[i] === 0 && P.getY(i) > headMinY - 0.02), () => 0);
  const out = {top, skirt, head, skin}; GCACHE.set(ck, out); return out;
};

const MATS = new Map<string, THREE.Material>();
const mat = (color: string, rough = 0.88, sheen = 0.5) => {
  const k = color + rough + sheen; if (!MATS.has(k)) MATS.set(k, new THREE.MeshPhysicalMaterial({color, roughness: rough, metalness: 0, sheen, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide}));
  return MATS.get(k)!;
};

// ---------------------------------------------------------------- poses
// Directions are in the figure's own space: it faces +Z, its left is +X, up is +Y.
type PoseData = {armL: V3; foreL: V3; armR: V3; foreR: V3; thighL: V3; shinL: V3; thighR: V3; shinR: V3; spine: number; neck: number; head: number; tip: number; bob: number};
const mir = (v: V3): V3 => [-v[0], v[1], v[2]];
const STAND: PoseData = {armL: [0.13, -1, 0.02], foreL: [0.06, -1, 0.1], armR: [-0.13, -1, 0.02], foreR: [-0.06, -1, 0.1], thighL: [0.04, -1, 0], shinL: [0.0, -1, -0.02], thighR: [-0.04, -1, 0], shinR: [0, -1, -0.02], spine: 0, neck: 0.04, head: 0.04, tip: 0, bob: 0};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lv = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const blend = (A: PoseData, B: PoseData, k: number): PoseData => {
  const o: any = {}; for (const key of Object.keys(A) as (keyof PoseData)[]) { const a: any = A[key], b: any = B[key]; o[key] = Array.isArray(a) ? lv(a, b, k) : lerp(a, b, k); } return o;
};
const ease = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const KNEEL: PoseData = {...STAND, thighL: [0.12, -0.25, 1], shinL: [0.03, -0.12, -1], thighR: [-0.12, -0.25, 1], shinR: [-0.03, -0.12, -1], armL: [0.1, -1, 0.25], foreL: [-0.15, -0.6, 1], armR: [-0.1, -1, 0.25], foreR: [0.15, -0.6, 1], spine: 0.08, neck: 0.15, head: 0.1};
const LOOKUP: PoseData = {...STAND, armL: [0.2, -1, 0.12], foreL: [0.2, -0.8, 0.45], armR: [-0.2, -1, 0.12], foreR: [-0.2, -0.8, 0.45], spine: -0.14, neck: -0.35, head: -0.3};
const PRONE: PoseData = {...STAND, armL: [0.25, -1, -0.05], foreL: [0.15, -1, -0.05], armR: [-0.25, -1, -0.05], foreR: [-0.15, -1, -0.05], thighL: [0.06, -1, 0.02], shinL: [0.03, -1, -0.05], thighR: [-0.06, -1, 0.02], shinR: [-0.03, -1, -0.05], neck: -0.25, head: 0.2, tip: Math.PI / 2};
const HOLDR: PoseData = {...STAND, armR: [-0.18, -0.85, 0.5], foreR: [0.25, 0.25, 1], neck: 0.25, head: 0.15};

const walkPose = (ph: number, run: boolean): PoseData => {
  const a = ph * Math.PI * 2; const s = Math.sin(a); const A = run ? 0.7 : 0.34;
  const kL = (run ? 0.25 : 0.08) + (run ? 1.0 : 0.55) * Math.max(0, Math.cos(a)); const kR = (run ? 0.25 : 0.08) + (run ? 1.0 : 0.55) * Math.max(0, -Math.cos(a));
  const thL: V3 = [0.04, -1, A * s], thR: V3 = [-0.04, -1, -A * s];
  const armSw = run ? 0.7 : 0.32;
  const armL: V3 = [0.12, -1, -armSw * s], armR: V3 = [-0.12, -1, armSw * s];
  return {...STAND, thighL: thL, thighR: thR, shinL: [0.02, -1, A * s - kL], shinR: [-0.02, -1, -A * s - kR],
    armL, armR, foreL: run ? [0.05, 0.1, 1] : [0.06, -1, -armSw * s + 0.35], foreR: run ? [-0.05, 0.1, 1] : [-0.06, -1, armSw * s + 0.35],
    spine: run ? 0.22 : 0.04, neck: run ? -0.1 : 0.02, bob: (run ? 0.05 : 0.025) * Math.abs(Math.cos(a))};
};
// fallen: 0 standing -> 0.4 knees buckle -> 1 lying face-down, still.
const fallenPose = (t: number): PoseData => {
  if (t < 0.4) return blend(STAND, KNEEL, ease(t / 0.4));
  return blend(KNEEL, PRONE, ease((t - 0.4) / 0.6));
};
export const poseAt = (pose: PoseName, t: number): PoseData => {
  t = Math.min(1, Math.max(0, t));
  switch (pose) {
    case 'stand': return STAND;
    case 'lookUp': return blend(STAND, LOOKUP, ease(t));
    case 'kneel': return blend(STAND, KNEEL, ease(t));
    case 'fallen': return fallenPose(t);
    case 'rise': return fallenPose(1 - t);
    case 'walk': return walkPose(t, false);
    case 'run': return walkPose(t, true);
    case 'holdRight': return blend(STAND, HOLDR, ease(t));
    case 'holdLeft': { const h: PoseData = {...STAND, armL: mir(HOLDR.armR), foreL: mir(HOLDR.foreR), neck: HOLDR.neck, head: HOLDR.head}; return blend(STAND, h, ease(t)); }
  }
  return STAND;
};
export const CYCLIC: Record<PoseName, boolean> = {walk: true, run: true, stand: false, lookUp: false, fallen: false, rise: false, holdRight: false, holdLeft: false, kneel: false};

// --- bone helpers
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _t = new THREE.Vector3();
const aim = (b: THREE.Object3D, tip: THREE.Object3D, d: V3) => {
  b.updateWorldMatrix(true, true); b.getWorldPosition(_a); tip.getWorldPosition(_b);
  const cur = _b.sub(_a).normalize(); _t.set(d[0], d[1], d[2]).normalize();
  _q.setFromUnitVectors(cur, _t); b.parent!.getWorldQuaternion(_pq);
  b.quaternion.premultiply(_pq.clone().invert().multiply(_q).multiply(_pq)); b.updateWorldMatrix(false, true);
};
const rotW = (b: THREE.Object3D, ang: number) => { // rotate about world X (pitch: + = forward)
  b.parent!.updateWorldMatrix(true, false); b.parent!.getWorldQuaternion(_pq);
  _q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), ang); const inv = _pq.clone().invert();
  b.quaternion.premultiply(inv.multiply(_q).multiply(_pq)); b.updateWorldMatrix(false, true);
};
const GROUND: [string, number][] = [['footL', 0.075], ['footR', 0.075], ['toe1-1L', 0.02], ['toe1-1R', 0.02], ['lowerleg01L', 0.07], ['lowerleg01R', 0.07], ['root', 0.13], ['spine03', 0.15], ['spine01', 0.14], ['head', 0.11], ['wristL', 0.04], ['wristR', 0.04], ['lowerarm01L', 0.05], ['lowerarm01R', 0.05]];

type Rig = {obj: THREE.Object3D; bones: Record<string, THREE.Bone>; rest: [THREE.Bone, THREE.Quaternion][]};
const applyPose = (rig: Rig, p: PoseData, sway: number) => {
  const {obj, bones: B} = rig;
  for (const [b, q] of rig.rest) b.quaternion.copy(q);
  const par = obj.parent; obj.parent = null; obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.updateMatrixWorld(true);
  if (B.spine03) rotW(B.spine03, p.spine * 0.6 + sway); if (B.spine01) rotW(B.spine01, p.spine * 0.4);
  const seg: [string, string, V3][] = [['upperarm01L', 'lowerarm01L', p.armL], ['lowerarm01L', 'wristL', p.foreL], ['upperarm01R', 'lowerarm01R', p.armR], ['lowerarm01R', 'wristR', p.foreR],
    ['upperleg01L', 'lowerleg01L', p.thighL], ['lowerleg01L', 'footL', p.shinL], ['upperleg01R', 'lowerleg01R', p.thighR], ['lowerleg01R', 'footR', p.shinR]];
  for (const [a, b, d] of seg) if (B[a] && B[b]) aim(B[a], B[b], d);
  if (B.neck01) rotW(B.neck01, p.neck); if (B.head) rotW(B.head, p.head);
  // tip the whole body forward about the knees (for fallen / rise)
  if (p.tip > 0.0001 && B.lowerleg01L) {
    obj.updateMatrixWorld(true); const pv = new THREE.Vector3(); B.lowerleg01L.getWorldPosition(pv);
    const rq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), p.tip);
    obj.quaternion.copy(rq); obj.position.copy(pv.clone().sub(pv.clone().applyQuaternion(rq)));
  }
  obj.updateMatrixWorld(true);
  let minY = 99; const w = new THREE.Vector3();
  for (const [nm, r] of GROUND) if (B[nm]) { B[nm].getWorldPosition(w); minY = Math.min(minY, w.y - r); }
  obj.position.y += -minY + p.bob * 0;
  obj.parent = par; obj.updateMatrixWorld(true);
};

// ---------------------------------------------------------------- Person
export type PersonProps = {
  model?: ModelKey; pose?: PoseName; t?: number;
  position?: V3; rotation?: V3; scale?: number;
  lod?: boolean;            // low-poly body (crowds / far shots)
  castShadow?: boolean;     // directional-light shadows only (never point-light shadows on skinned meshes)
  robeColor?: string;       // override garment colour
  emissive?: string; emissiveIntensity?: number; // e.g. a faint glow during light waves
  hold?: React.ReactNode;   // object parented to the holding hand (holdRight/holdLeft)
  seed?: number;            // tiny idle sway variation
};
export const Person: React.FC<PersonProps> = ({model = 'm1', pose = 'stand', t = 0, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, lod = false, castShadow = false, robeColor, emissive, emissiveIntensity = 0, hold, seed = 0}) => {
  const spec = MODELS[model];
  const gltf = useGltf(spec.file + (lod ? '_lod' : ''));
  const frame = useCurrentFrame();
  const rig = useMemo<Rig | null>(() => {
    if (!gltf) return null;
    const obj = SkeletonUtils.clone(gltf.scene) as THREE.Object3D;
    const bones: Record<string, THREE.Bone> = {}; const rest: [THREE.Bone, THREE.Quaternion][] = [];
    obj.traverse((m: any) => { if (m.isBone) { bones[sn(m.name)] = m; rest.push([m, m.quaternion.clone()]); } });
    const body = findBody(obj)!;
    // drop any other meshes (eyes etc. were removed in the LOD/decimation step anyway)
    const others: THREE.Object3D[] = []; obj.traverse((m: any) => { if (m.isMesh && m !== body) others.push(m); }); others.forEach((m) => m.parent?.remove(m));
    const gar = buildGarments(spec.file + (lod ? '_lod' : ''), body, spec);
    const robeM = mat(robeColor || spec.robe); const skinM = new THREE.MeshStandardMaterial({color: spec.skin, roughness: 0.62});
    body.geometry = gar.skin; body.material = skinM;
    const mk = (geo: THREE.BufferGeometry, m: THREE.Material) => { const s = new THREE.SkinnedMesh(geo, m); s.position.copy(body.position); s.quaternion.copy(body.quaternion); s.scale.copy(body.scale); body.parent!.add(s); s.bind(body.skeleton, body.bindMatrix); return s; };
    const parts = [mk(gar.top, robeM), mk(gar.skirt, robeM)]; if (gar.head) parts.push(mk(gar.head, mat(spec.headColor, 0.85, 0.6)));
    const eyeG = new THREE.SphereGeometry(0.0125, 10, 8); const eyeM = new THREE.MeshStandardMaterial({color: '#2a1d16', roughness: 0.35});
    for (const e of ['eyeL', 'eyeR']) if (bones[e]) { const s = new THREE.Mesh(eyeG, eyeM); const ws = new THREE.Vector3(); bones[e].getWorldScale(ws); s.scale.setScalar(1 / Math.max(ws.x, 1e-3)); bones[e].add(s); }
    for (const m of [body, ...parts]) { m.frustumCulled = false; (m as any).castShadow = castShadow; (m as any).receiveShadow = false; }
    // body proportions variation
    obj.scale.set(spec.width, spec.height, spec.width);
    (obj as any).userData.mats = {skinM, robe: parts.map((p) => p.material)};
    return {obj, bones, rest};
  }, [gltf, model, lod, robeColor, castShadow]);
  if (!rig) return null;
  const sway = 0.012 * Math.sin(frame / 60 * 1.3 + seed * 2.1);
  applyPose(rig, poseAt(pose, t), pose === 'fallen' && t > 0.95 ? 0 : pose === 'rise' && t < 0.05 ? 0 : sway);
  if (emissive) for (const m of (rig.obj as any).userData.mats.robe) { m.emissive?.set?.(emissive); m.emissiveIntensity = emissiveIntensity; }
  const handBone = pose === 'holdLeft' ? rig.bones.wristL : rig.bones.wristR;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={rig.obj} />
      {hold && handBone ? createPortal(<group>{hold}</group>, handBone) : null}
    </group>
  );
};

// ---------------------------------------------------------------- Crowd
const rng = (s: number) => () => { s = (s * 16807 + 11) % 2147483647; return (s % 100000) / 100000; };
export type CrowdProps = {
  count: number; seed?: number; area?: [number, number]; pose?: PoseName; t?: number; models?: ModelKey[];
  position?: V3; rotation?: V3; facing?: number; // facing = yaw for everyone (default 0 = toward +Z); small random jitter is added
  mode?: 'auto' | 'skinned' | 'instanced'; // auto: skinned LOD people if count<=28, else cheap instanced robed silhouettes
  stagger?: number; // transitional poses: max per-person delay (0..0.5) so they don't move in unison
  walkSpeed?: number; // metres per unit of t for walk/run (instanced & skinned); 0 = walk in place
  robeTint?: string; castShadow?: boolean;
};
export const Crowd: React.FC<CrowdProps> = ({count, seed = 1, area = [10, 10], pose = 'stand', t = 0, models = MODEL_KEYS, position = [0, 0, 0], rotation = [0, 0, 0], facing = 0, mode = 'auto', stagger = 0.3, walkSpeed = 0, robeTint, castShadow = false}) => {
  const people = useMemo(() => {
    const r = rng(seed * 7919 + 13); const out: {x: number; z: number; yaw: number; m: ModelKey; off: number; delay: number; sc: number}[] = [];
    const cols = Math.ceil(Math.sqrt(count * area[0] / area[1]));
    for (let i = 0; i < count; i++) {
      const cx = (i % cols + 0.5) / cols, cz = (Math.floor(i / cols) + 0.5) / Math.ceil(count / cols);
      out.push({x: (cx - 0.5 + (r() - 0.5) * 0.8 / cols) * area[0], z: (cz - 0.5 + (r() - 0.5) * 0.8 / Math.ceil(count / cols)) * area[1], yaw: facing + (r() - 0.5) * 0.5, m: models[Math.floor(r() * models.length)], off: r(), delay: r() * stagger, sc: 0.95 + r() * 0.1});
    }
    return out;
  }, [count, seed, area[0], area[1], models.join(','), facing, stagger]);
  const useInst = mode === 'instanced' || (mode === 'auto' && count > 28);
  const localT = (p: typeof people[0]) => CYCLIC[pose] ? (t * (pose === 'run' ? 1.4 : 1) + p.off) % 1 : Math.min(1, Math.max(0, (t - p.delay) / Math.max(0.01, 1 - stagger)));
  if (useInst) return <InstancedCrowd people={people} pose={pose} t={t} localT={localT} position={position} rotation={rotation} walkSpeed={walkSpeed} tint={robeTint} castShadow={castShadow} />;
  return (
    <group position={position} rotation={rotation}>
      {people.map((p, i) => {
        const adv = walkSpeed * t;
        return <Person key={i} model={p.m} lod pose={pose} t={localT(p)} seed={i} position={[p.x + Math.sin(p.yaw) * adv, 0, p.z + Math.cos(p.yaw) * adv]} rotation={[0, p.yaw, 0]} scale={p.sc} robeColor={robeTint} castShadow={castShadow} />;
      })}
    </group>
  );
};

// cheap far-crowd silhouettes: robe cone + shoulders + covered head, one InstancedMesh per part
const InstancedCrowd: React.FC<{people: any[]; pose: PoseName; t: number; localT: (p: any) => number; position: V3; rotation: V3; walkSpeed: number; tint?: string; castShadow: boolean}> = ({people, pose, t, localT, position, rotation, walkSpeed, tint, castShadow}) => {
  const geo = useMemo(() => {
    const robe = new THREE.LatheGeometry([[0, 0], [0.27, 0.0], [0.24, 0.35], [0.2, 0.8], [0.19, 1.1], [0.22, 1.3], [0.2, 1.42], [0.09, 1.48], [0, 1.49]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
    robe.scale(1, 1, 0.72);
    const head = new THREE.SphereGeometry(0.105, 10, 8); head.scale(0.9, 1.1, 1); head.translate(0, 1.6, 0.01);
    return {robe, head};
  }, []);
  const colors = useMemo(() => people.map((p: any) => new THREE.Color(tint || MODELS[p.m as ModelKey].robe)), [people, tint]);
  const hcolors = useMemo(() => people.map((p: any) => { const s = MODELS[p.m as ModelKey]; return new THREE.Color(s.head === 'wrap' ? s.headColor : s.skin); }), [people]);
  const refs = useMemo(() => {
    const m1 = new THREE.InstancedMesh(geo.robe, new THREE.MeshStandardMaterial({roughness: 0.9}), people.length);
    const m2 = new THREE.InstancedMesh(geo.head, new THREE.MeshStandardMaterial({roughness: 0.8}), people.length);
    people.forEach((_: any, i: number) => { m1.setColorAt(i, colors[i]); m2.setColorAt(i, hcolors[i]); });
    m1.castShadow = m2.castShadow = castShadow; m1.frustumCulled = m2.frustumCulled = false; return [m1, m2];
  }, [geo, people, colors, hcolors, castShadow]);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), Pv = new THREE.Vector3();
  people.forEach((p: any, i: number) => {
    const lt = localT(p); const adv = walkSpeed * t;
    let lie = 0, squash = 1, bob = 0, lean = 0;
    if (pose === 'walk' || pose === 'run') { bob = Math.abs(Math.sin(lt * Math.PI * 2)) * (pose === 'run' ? 0.06 : 0.03); lean = (pose === 'run' ? 0.15 : 0.03) + Math.sin(lt * Math.PI * 4) * 0.015; }
    if (pose === 'lookUp') lean = -0.08 * ease(lt);
    if (pose === 'kneel') squash = 1 - 0.38 * ease(lt);
    if (pose === 'fallen' || pose === 'rise') { const k = pose === 'fallen' ? lt : 1 - lt; squash = 1 - 0.35 * ease(k / 0.4); lie = ease((k - 0.4) / 0.6) * Math.PI / 2; }
    E.set(lean + lie, p.yaw, 0, 'YXZ'); Q.setFromEuler(E); S.set(p.sc, p.sc * squash, p.sc);
    Pv.set(p.x + Math.sin(p.yaw) * adv, bob + (lie > 0 ? Math.sin(lie) * 0.2 : 0), p.z + Math.cos(p.yaw) * adv);
    M.compose(Pv, Q, S); refs[0].setMatrixAt(i, M); refs[1].setMatrixAt(i, M);
  });
  refs[0].instanceMatrix.needsUpdate = true; refs[1].instanceMatrix.needsUpdate = true;
  return <group position={position} rotation={rotation}><primitive object={refs[0]} /><primitive object={refs[1]} /></group>;
};

// ---------------------------------------------------------------- lights helper (key + rim, no shadows by default)
export const HumanLights: React.FC<{key_?: V3; rim?: V3; keyColor?: string; rimColor?: string; keyI?: number; rimI?: number; amb?: number; shadow?: boolean}> = ({key_ = [4, 6, 6], rim = [-3, 4, -6], keyColor = '#FFE2BC', rimColor = '#BFD4FF', keyI = 1.6, rimI = 3.2, amb = 0.12, shadow = false}) => (
  <>
    <ambientLight intensity={amb} />
    <directionalLight position={key_} intensity={keyI} color={keyColor} castShadow={shadow} shadow-mapSize={[1024, 1024]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} />
    <directionalLight position={rim} intensity={rimI} color={rimColor} />
  </>
);
