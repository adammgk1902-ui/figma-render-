// Human kit: CC0 rigged bodies (Innerscene / MakeHuman, see public/models/LICENSES.md), dressed in code,
// posed by analytic two-bone IK + bone aiming, driven by SMOOTH signals of time. Deterministic per frame.
//
//   const rig = useHumanRig({model: 'm1', outfit: ATHLETE});
//   if (rig) applyPose(rig, squatPose(depth));          // every frame, before returning JSX
//   return rig && <primitive object={rig.obj} />;
//
// Figure space: the body faces +Z, its left is +X, up is +Y, units are metres, feet on y = 0.
// Rules (SYSTEM.md section 9): never build people from primitives; never drive a pose from a raw piecewise signal
// (smooth it with kit/motion smoothS); feet planted = IK targets fixed in world space; check close-up stills.
import React, {useLayoutEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {staticFile, delayRender, continueRender} from 'remotion';
import {MAT} from './materials';

export type V3 = [number, number, number];
export type ModelKey = 'm1' | 'f1' | 'm1_lod' | 'f1_lod';

// ------------------------------------------------------------------------------------------------ loading
const CACHE: Record<string, Promise<any>> = {};
export const loadHumanFile = (f: string) => (CACHE[f] ??= new Promise((res, rej) => new GLTFLoader().load(staticFile('models/' + f + '.glb'), res, undefined, rej)));

// ------------------------------------------------------------------------------------------------ outfit (built from the body mesh)
export type Outfit = {skin: string; top: string | null; sleeves: 'none' | 'short' | 'long'; bottom: string; bottomLen: 'short' | 'long'; shoes: string; hair: string | null};
export const ATHLETE: Outfit = {skin: '#B58A70', top: '#2B2F38', sleeves: 'short', bottom: '#1C2433', bottomLen: 'short', shoes: '#3A404C', hair: '#1E1612'};
export const CASUAL: Outfit = {skin: '#8E6450', top: '#6C7A8C', sleeves: 'long', bottom: '#2A3242', bottomLen: 'long', shoes: '#3A3030', hair: '#14100E'};
export const CLINIC: Outfit = {skin: '#D2A68C', top: null, sleeves: 'none', bottom: '#1C2433', bottomLen: 'short', shoes: '#2C2C2C', hair: '#3B2A20'}; // anatomy shots: bare torso

const sn = (n: string) => n.replace(/[.]/g, '');
const HEADRE = /^(head|neck0[23]|jaw|oris|tongue|levator|special|eye|orbicularis|oculi|temporalis|risorius)/;
type Cls = 'head' | 'neck' | 'torso' | 'uarm' | 'larm' | 'hand' | 'pelvis' | 'thigh' | 'shin' | 'foot';
const classify = (nm: string): Cls => {
  if (HEADRE.test(nm)) return 'head';
  if (/^neck01/.test(nm)) return 'neck';
  if (/^(wrist|finger|metacarpal)/.test(nm)) return 'hand';
  if (/^(foot|toe)/.test(nm)) return 'foot';
  if (/^lowerleg/.test(nm)) return 'shin';
  if (/^upperleg/.test(nm)) return 'thigh';
  if (/^(pelvis|root)/.test(nm)) return 'pelvis';
  if (/^lowerarm/.test(nm)) return 'larm';
  if (/^upperarm/.test(nm)) return 'uarm';
  return 'torso';
};

// A garment = the body triangles of some bone classes, SLICED by hem planes (exact cuts, not triangle staircases),
// offset along the normal, lightly smoothed (cloth drape) with the hem pinned, then pushed out so it covers the body.
type Plane = {n: V3; d: number}; // keep where n.p + d >= 0 (bind-pose model space)
type Vtx = {p: THREE.Vector3; n: THREE.Vector3; si: number[]; sw: number[]};
const shell = (g: THREE.BufferGeometry, keep: (i: number) => boolean, planes: Plane[], off: number, smooth = 0, cover = 0.004, recomputeNormals = true, dilate = 0, pinMinY = -9) => {
  const P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; const idx = g.index!;
  const V: Vtx[] = []; const map = new Map<number, number>();
  const src = (i: number) => { let k = map.get(i); if (k === undefined) { k = V.length; map.set(i, k); V.push({p: new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)), n: new THREE.Vector3(N.getX(i), N.getY(i), N.getZ(i)), si: [SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)], sw: [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)]}); } return k; };
  const edgeCache = new Map<string, number>();
  const cut = (a: number, b: number, pl: Plane, k: number) => { // vertex on edge a-b where the plane crosses (cached per plane+edge)
    const key = (a < b ? a + '_' + b : b + '_' + a) + '|' + k; const c = edgeCache.get(key); if (c !== undefined) return c;
    const A = V[a], B = V[b]; const da = A.p.x * pl.n[0] + A.p.y * pl.n[1] + A.p.z * pl.n[2] + pl.d, db = B.p.x * pl.n[0] + B.p.y * pl.n[1] + B.p.z * pl.n[2] + pl.d;
    const t = da / (da - db); const near = t < 0.5 ? A : B;
    V.push({p: A.p.clone().lerp(B.p, t), n: A.n.clone().lerp(B.n, t).normalize(), si: near.si.slice(), sw: near.sw.slice()}); edgeCache.set(key, V.length - 1); return V.length - 1;
  };
  let tris: number[][] = [];
  for (let f = 0; f < idx.count; f += 3) { const a = idx.getX(f), b = idx.getX(f + 1), c = idx.getX(f + 2); if (keep(a) && keep(b) && keep(c)) tris.push([src(a), src(b), src(c)]); }
  planes.forEach((pl, k) => { // Sutherland-Hodgman per triangle
    const sd = (i: number) => V[i].p.x * pl.n[0] + V[i].p.y * pl.n[1] + V[i].p.z * pl.n[2] + pl.d; const out: number[][] = [];
    for (const t of tris) { const poly: number[] = [];
      for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; const ia = sd(a) >= 0, ib = sd(b) >= 0; if (ia) poly.push(a); if (ia !== ib) poly.push(cut(a, b, pl, k)); }
      for (let q = 1; q + 1 < poly.length; q++) out.push([poly[0], poly[q], poly[q + 1]]); }
    tris = out; });
  // compact
  const used = new Map<number, number>(); const pos: number[] = [], nor: number[] = [], si: number[] = [], sw: number[] = [], ind: number[] = [];
  for (const t of tris) for (const v of t) { let k = used.get(v); if (k === undefined) { k = pos.length / 3; used.set(v, k); const x = V[v]; pos.push(x.p.x + x.n.x * off, x.p.y + x.n.y * off, x.p.z + x.n.z * off); nor.push(x.n.x, x.n.y, x.n.z); si.push(...x.si); sw.push(...x.sw); } ind.push(k); }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  o.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); o.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); o.setIndex(ind);
  if (recomputeNormals) o.computeVertexNormals();
  if (smooth > 0) {
    const nv = pos.length / 3;
    // weld duplicates (the source mesh splits vertices at UV/normal seams): neighbours and boundary are found on welded ids
    const wid = new Int32Array(nv); const hsh = new Map<string, number>();
    for (let i = 0; i < nv; i++) { const k = Math.round(pos[i * 3] * 2e3) + '_' + Math.round(pos[i * 3 + 1] * 2e3) + '_' + Math.round(pos[i * 3 + 2] * 2e3); const e = hsh.get(k); if (e === undefined) { hsh.set(k, i); wid[i] = i; } else wid[i] = e; }
    const nbw: Set<number>[] = Array.from({length: nv}, () => new Set<number>()); const E = new Map<string, number>();
    for (let f = 0; f < ind.length; f += 3) for (let k = 0; k < 3; k++) { const a = wid[ind[f + k]], b = wid[ind[f + (k + 1) % 3]]; if (a === b) continue; nbw[a].add(b); nbw[b].add(a); const key = a < b ? a + '_' + b : b + '_' + a; E.set(key, (E.get(key) || 0) + 1); }
    const pinW = new Uint8Array(nv); for (const [key, c] of E) if (c === 1) { const [a, b] = key.split('_').map(Number); if (pos[a * 3 + 1] > pinMinY) pinW[a] = 1; if (pos[b * 3 + 1] > pinMinY) pinW[b] = 1; } // only hems above pinMinY stay pinned
    const nb: number[][] = Array.from({length: nv}, (_, i) => [...nbw[wid[i]]]); const pin = new Uint8Array(nv); for (let i = 0; i < nv; i++) pin[i] = pinW[wid[i]];
    const A = o.attributes.position as THREE.BufferAttribute; const orig = Float32Array.from(A.array as Float32Array); let cur = Float32Array.from(orig);
    for (let it = 0; it < smooth; it++) { const nx = Float32Array.from(cur);
      for (let i = 0; i < nv; i++) { const L = nb[i]; if (!L.length || pin[i]) continue; let x = 0, y = 0, z = 0; for (const j of L) { x += cur[j * 3]; y += cur[j * 3 + 1]; z += cur[j * 3 + 2]; }
        nx[i * 3] = cur[i * 3] * 0.5 + 0.5 * x / L.length; nx[i * 3 + 1] = cur[i * 3 + 1] * 0.5 + 0.5 * y / L.length; nx[i * 3 + 2] = cur[i * 3 + 2] * 0.5 + 0.5 * z / L.length; }
      for (let i = 0; i < nv; i++) if (wid[i] !== i) { nx[i * 3] = nx[wid[i] * 3]; nx[i * 3 + 1] = nx[wid[i] * 3 + 1]; nx[i * 3 + 2] = nx[wid[i] * 3 + 2]; }
      cur = nx; }
    A.array.set(cur); o.computeVertexNormals(); const Nn = o.attributes.normal;
    let d = new Float32Array(nv);
    for (let i = 0; i < nv; i++) d[i] = Math.max(0, (orig[i * 3] - cur[i * 3]) * Nn.getX(i) + (orig[i * 3 + 1] - cur[i * 3 + 1]) * Nn.getY(i) + (orig[i * 3 + 2] - cur[i * 3 + 2]) * Nn.getZ(i));
    for (let it = 0; it < dilate; it++) { const e = new Float32Array(nv); for (let i = 0; i < nv; i++) { let m = d[i]; for (const j of nb[i]) m = Math.max(m, d[j]); e[i] = m; } d = e; } // hull-like (shoes, mitts)
    for (let it = 0; it < 4; it++) { const e = new Float32Array(nv); for (let i = 0; i < nv; i++) { let m = d[i] * 2; for (const j of nb[i]) m += d[j]; e[i] = Math.max(d[i], m / (nb[i].length + 2)); } d = e; }
    for (let i = 0; i < nv; i++) { const k = d[i] + cover; A.setXYZ(i, A.getX(i) + Nn.getX(i) * k, A.getY(i) + Nn.getY(i) * k, A.getZ(i) + Nn.getZ(i) * k); }
    o.computeVertexNormals();
  }
  return o;
};


// parametric trainer: cross-sections along the length (heel at -Z, toe at +Z), flat bottom; `flat` = sole slab
const shoeGeometry = (len: number, wid: number, heelH: number, flat = false) => {
  const NU = 28, NV = 24; const pos: number[] = [], ind: number[] = [];
  for (let i = 0; i <= NU; i++) { const u = i / NU; // 0 heel .. 1 toe
    const z = (u - 0.5) * len; const end = Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.02)) ** 0.45; // rounded ends
    const w = (wid / 2) * (0.78 + 0.22 * Math.sin(Math.PI * Math.min(1, u * 1.25))) * end;
    const h = flat ? heelH * Math.min(1, end * 2.5) : (heelH * (1 - 0.48 * u ** 1.3)) * end;
    for (let j = 0; j <= NV; j++) { const v = (j / NV) * Math.PI; const x = Math.cos(v) * w; const y = Math.sin(v) * h; pos.push(x, Math.max(0, y) + (flat ? 0 : 0.012), z); }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; ind.push(a, a + 1, b, a + 1, b + 1, b); }
  const base = pos.length / 3; pos.push(0, flat ? 0 : 0.012, 0); // bottom cap fan
  for (let i = 0; i < NU; i++) { ind.push(base, i * (NV + 1), (i + 1) * (NV + 1)); ind.push(base, (i + 1) * (NV + 1) + NV, i * (NV + 1) + NV); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); return g;
};

type Parts = {skin: THREE.BufferGeometry; top: THREE.BufferGeometry | null; bottom: THREE.BufferGeometry; shoes: THREE.BufferGeometry; hair: THREE.BufferGeometry | null};
const PCACHE = new Map<string, Parts>();
// Garment regions are cut by BIND-POSE height (straight hems) and by the bone that owns each vertex.
const buildParts = (key: string, body: THREE.SkinnedMesh, o: Outfit): Parts => {
  const ck = key + JSON.stringify([o.top !== null, o.sleeves, o.bottomLen, o.hair !== null]);
  if (PCACHE.has(ck)) return PCACHE.get(ck)!;
  const g = body.geometry; const P = g.attributes.position; const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const names = body.skeleton.bones.map((b) => sn(b.name)); const n = P.count; const cls: Cls[] = new Array(n);
  for (let i = 0; i < n; i++) { let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; best = SI.getComponent(i, k); } } cls[i] = classify(names[best] || ''); }
  let H = 0; for (let i = 0; i < n; i++) H = Math.max(H, P.getY(i));
  let hMin = 9, hMax = -9, hZ = -9; for (let i = 0; i < n; i++) if (cls[i] === 'head') { hMin = Math.min(hMin, P.getY(i)); hMax = Math.max(hMax, P.getY(i)); hZ = Math.max(hZ, P.getZ(i)); }
  let shX = 0; for (let i = 0; i < n; i++) if (cls[i] === 'torso' && P.getY(i) > H * 0.78) shX = Math.max(shX, Math.abs(P.getX(i)));
  const nb = body.skeleton.bones.find((b) => sn(b.name) === 'neck01'); body.updateMatrixWorld(true);
  const neckY = nb ? nb.getWorldPosition(new THREE.Vector3()).y : H * 0.84;
  const waist = H * 0.565, hemShort = H * 0.34, collar = neckY - 0.015;
  const sleeveX = o.sleeves === 'short' ? shX + 0.08 : o.sleeves === 'long' ? 9 : shX - 0.03;
  const Y = (i: number) => P.getY(i), aX = (i: number) => Math.abs(P.getX(i));
  // class filters are generous; the visible hems come from the planes
  const topC = (i: number) => cls[i] === 'torso' || cls[i] === 'neck' || cls[i] === 'pelvis' || cls[i] === 'thigh' || cls[i] === 'uarm' || (o.sleeves === 'long' && cls[i] === 'larm');
  // sleeve hems are perpendicular to the A-pose arm (about 45 deg down-out): hem point = shoulder + L along the arm
  const sl = o.sleeves === 'short' ? 0.17 : -0.015; const qx = shX + 0.71 * sl, qy = H * 0.8 - 0.71 * sl;
  const topPlanes: Plane[] = [{n: [0, 1, 0], d: -(waist - 0.075)}, {n: [0, -1, -0.45], d: collar - 0.45 * 0.02},
    ...(o.sleeves === 'long' ? [] : [{n: [-0.71, 0.71, 0] as V3, d: -(-0.71 * qx + 0.71 * qy)}, {n: [0.71, 0.71, 0] as V3, d: -(0.71 * -qx + 0.71 * qy)}])];
  const botC = (i: number) => cls[i] === 'torso' || cls[i] === 'pelvis' || cls[i] === 'thigh' || (o.bottomLen === 'long' && cls[i] === 'shin');
  const botPlanes: Plane[] = [{n: [0, -1, 0], d: waist + 0.0}, {n: [0, 1, 0], d: -(o.bottomLen === 'long' ? 0.075 : hemShort)}];
  const shoeC = (i: number) => cls[i] === 'foot';
  // body and sleeves are cut separately (a sleeve hem plane must never slice the torso), then merged into one mesh
  const armC = (i: number) => cls[i] === 'uarm' || cls[i] === 'larm';
  const top = o.top !== null ? mergeGeometries([
    shell(g, (i) => topC(i) && (!armC(i) || aX(i) < shX + 0.03) && Y(i) > waist - 0.14, topPlanes.slice(0, 2), 0.03, 3, 0.004),
    ...(o.sleeves === 'none' ? [] : [shell(g, (i) => (armC(i) && topC(i)) || (cls[i] === 'torso' && aX(i) > shX - 0.07 && Y(i) > H * 0.7), topPlanes, 0.032, 3, 0.004)]), // overlaps the body at the shoulder: no seam gap
  ]) : null;
  const bottom = shell(g, (i) => botC(i) && Y(i) < waist + 0.1, botPlanes, 0.009, 2, 0.002);
  // trainers: rigid, skinned 100% to each foot bone, sized from the foot's bind-pose bounds (the base mesh has separate
  // toes, so a cloth shell over them reads as a claw; a modelled shoe reads as a shoe)
  const shoePieces = (['L', 'R'] as const).map((side) => {
    const bi = names.indexOf('foot' + side); const sx = side === 'L' ? 1 : -1; const bb = new THREE.Box3();
    for (let i = 0; i < n; i++) if (shoeC(i) && Y(i) < 0.1 && Math.sign(P.getX(i)) === sx) bb.expandByPoint(new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)));
    const c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
    const upper = shoeGeometry(sz.z + 0.06, sz.x + 0.026, 0.095); upper.translate(c.x, 0, c.z + 0.014);
    const sole = shoeGeometry(sz.z + 0.056, sz.x + 0.032, 0.024, true); sole.translate(c.x, 0, c.z + 0.014);
    return [upper, sole].map((gg) => { const ni = gg.toNonIndexed(); const cnt = ni.attributes.position.count;
      ni.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(cnt * 4).fill(0).map((_, j) => (j % 4 === 0 ? bi : 0)), 4));
      ni.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Array(cnt * 4).fill(0).map((_, j) => (j % 4 === 0 ? 1 : 0)), 4)); return ni; });
  });
  // group 0 = uppers (shoe colour), group 1 = soles (white rubber)
  const shoes = mergeGeometries([mergeGeometries([shoePieces[0][0], shoePieces[1][0]]), mergeGeometries([shoePieces[0][1], shoePieces[1][1]])], true);
  const brow = hMin + (hMax - hMin) * 0.80;
  const hair = o.hair !== null ? shell(g, (i) => cls[i] === 'head', [{n: [0, 1, -0.9], d: -(brow - 0.9 * (hZ - 0.035))}], 0.005, 2, 0.001) : null;
  // skin keeps everything except areas deep under cloth (3 cm margin), so no hole can show at a hem
  const deepTop = (i: number) => o.top !== null && topC(i) && Y(i) > waist + 0.0 && Y(i) < collar - 0.06 && aX(i) < sleeveX - 0.05;
  const deepBot = (i: number) => botC(i) && Y(i) < waist - 0.02 && Y(i) > (o.bottomLen === 'long' ? 0.12 : hemShort + 0.04);
  const skin = shell(g, (i) => !(deepTop(i) || deepBot(i) || (cls[i] === 'foot' && Y(i) < 0.055)), [], 0, 0, 0, false);
  const out = {skin, top, bottom, shoes, hair}; PCACHE.set(ck, out); return out;
};

// ------------------------------------------------------------------------------------------------ rig
export type Rig = {
  obj: THREE.Object3D; bones: Record<string, THREE.Bone>; rest: [THREE.Bone, THREE.Quaternion, THREE.Vector3][];
  restQ: Record<string, THREE.Quaternion>;  // world quaternions at rest (feet, hands) for keeping them level
  hip0: THREE.Vector3; legTop0: THREE.Vector3; footL0: THREE.Vector3; footR0: THREE.Vector3; shoulderL0: THREE.Vector3; neck0: THREE.Vector3; H: number;
  len: {thigh: number; shin: number; upper: number; fore: number};
};
export const useHumanRig = ({model = 'm1', outfit = ATHLETE}: {model?: ModelKey; outfit?: Outfit}): Rig | null => {
  const [gltf, setG] = useState<any>(null);
  const [h] = useState(() => delayRender('human ' + model, {timeoutInMilliseconds: 90000}));
  useLayoutEffect(() => { loadHumanFile(model).then((x) => { setG(x); continueRender(h); }).catch((e) => { console.error('human load failed', e); continueRender(h); }); }, [model, h]);
  return useMemo(() => {
    if (!gltf) return null;
    const obj = SkeletonUtils.clone(gltf.scene) as THREE.Object3D;
    const bones: Record<string, THREE.Bone> = {}; const rest: Rig['rest'] = [];
    obj.traverse((m: any) => { if (m.isBone) { bones[sn(m.name)] = m; rest.push([m, m.quaternion.clone(), m.position.clone()]); } });
    let body: THREE.SkinnedMesh | null = null;
    obj.traverse((m: any) => { if (m.isSkinnedMesh && (!body || m.geometry.attributes.position.count > body.geometry.attributes.position.count)) body = m; });
    const B = body as unknown as THREE.SkinnedMesh;
    const others: THREE.Object3D[] = []; obj.traverse((m: any) => { if (m.isMesh && m !== B) others.push(m); }); others.forEach((m) => m.parent?.remove(m));
    const parts = buildParts(model, B, outfit);
    B.geometry = parts.skin; B.material = MAT.skin(outfit.skin);
    const mk = (geo: THREE.BufferGeometry | null, m: THREE.Material | THREE.Material[]) => { if (!geo) return null; const s = new THREE.SkinnedMesh(geo, m); s.position.copy(B.position); s.quaternion.copy(B.quaternion); s.scale.copy(B.scale); B.parent!.add(s); s.bind(B.skeleton, B.bindMatrix); return s; };
    const meshes = [B, mk(parts.top, MAT.fabric(outfit.top ?? '#000')), mk(parts.bottom, MAT.fabric(outfit.bottom)), mk(parts.shoes, [MAT.shoe(outfit.shoes), MAT.plasticGloss('#EEF0F3')] as any), mk(parts.hair, MAT.hair(outfit.hair ?? '#000'))].filter(Boolean) as THREE.Mesh[];
    for (const m of meshes) { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; }
    const eyeG = new THREE.SphereGeometry(0.0122, 16, 12);
    for (const e of ['eyeL', 'eyeR']) if (bones[e]) { const s = new THREE.Mesh(eyeG, MAT.eye()); const ws = new THREE.Vector3(); obj.updateMatrixWorld(true); bones[e].getWorldScale(ws); s.scale.setScalar(1 / Math.max(ws.x, 1e-3)); bones[e].add(s); }
    obj.updateMatrixWorld(true);
    const wp = (n: string) => bones[n].getWorldPosition(new THREE.Vector3());
    const restQ: Record<string, THREE.Quaternion> = {};
    for (const n of ['footL', 'footR', 'wristL', 'wristR', 'head']) if (bones[n]) restQ[n] = bones[n].getWorldQuaternion(new THREE.Quaternion());
    let H = 0; { const p = parts.skin.attributes.position; for (let i = 0; i < p.count; i++) H = Math.max(H, p.getY(i)); }
    const rig: Rig = {obj, bones, rest, restQ, hip0: wp('root'), legTop0: wp('upperleg01L'), footL0: wp('footL'), footR0: wp('footR'), shoulderL0: wp('upperarm01L'), neck0: wp('neck01'), H,
      len: {thigh: wp('upperleg01L').distanceTo(wp('lowerleg01L')), shin: wp('lowerleg01L').distanceTo(wp('footL')), upper: wp('upperarm01L').distanceTo(wp('lowerarm01L')), fore: wp('lowerarm01L').distanceTo(wp('wristL'))}};
    return rig;
  }, [gltf, model, outfit]);
};

// ------------------------------------------------------------------------------------------------ bone math
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _t = new THREE.Vector3();
// aim bone so that the segment bone -> tip points along world direction d
export const aimBone = (b: THREE.Object3D, tip: THREE.Object3D, d: THREE.Vector3 | V3) => {
  b.updateWorldMatrix(true, true); b.getWorldPosition(_a); tip.getWorldPosition(_b);
  const cur = _b.sub(_a).normalize(); if (Array.isArray(d)) _t.set(d[0], d[1], d[2]); else _t.copy(d); _t.normalize();
  _q.setFromUnitVectors(cur, _t); b.parent!.getWorldQuaternion(_pq);
  b.quaternion.premultiply(_pq.clone().invert().multiply(_q).multiply(_pq)); b.updateWorldMatrix(false, true);
};
// rotate a bone about a world axis (relative to its current pose)
export const rotWorld = (b: THREE.Object3D, axis: V3, ang: number) => {
  if (Math.abs(ang) < 1e-7) return;
  b.parent!.updateWorldMatrix(true, false); b.parent!.getWorldQuaternion(_pq);
  _q.setFromAxisAngle(_t.set(axis[0], axis[1], axis[2]).normalize(), ang);
  b.quaternion.premultiply(_pq.clone().invert().multiply(_q).multiply(_pq)); b.updateWorldMatrix(false, true);
};
// set a bone's WORLD orientation
const setWorldQ = (b: THREE.Object3D, q: THREE.Quaternion) => { b.parent!.updateWorldMatrix(true, false); b.parent!.getWorldQuaternion(_pq); b.quaternion.copy(_pq.invert().multiply(q)); b.updateWorldMatrix(false, true); };
// analytic two-bone IK: a (root) -> b (mid) -> c (end) reaches target, bending toward `pole` (world direction)
export const twoBoneIK = (a: THREE.Bone, b: THREE.Bone, c: THREE.Bone, l1: number, l2: number, target: THREE.Vector3, pole: THREE.Vector3) => {
  a.updateWorldMatrix(true, false); const A = a.getWorldPosition(new THREE.Vector3());
  const to = target.clone().sub(A); const d = Math.min(Math.max(to.length(), Math.abs(l1 - l2) + 1e-4), l1 + l2 - 1e-4); const dir = to.normalize();
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d); const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const nrm = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (nrm.lengthSq() < 1e-8) nrm.set(0, 0, 1); nrm.normalize();
  const elbow = A.clone().addScaledVector(dir, l1 * cosA).addScaledVector(nrm, l1 * sinA);
  aimBone(a, b, elbow.clone().sub(A));
  b.updateWorldMatrix(true, false); const Bp = b.getWorldPosition(new THREE.Vector3());
  aimBone(b, c, target.clone().sub(Bp));
};

// ------------------------------------------------------------------------------------------------ pose spec
export type HandTarget = V3 | ((rig: Rig) => V3) | null;
export type PoseSpec = {
  hip: V3;                       // world position of the pelvis ('root' bone)
  lean?: number;                 // torso pitch, rad, + = forward (- = reclined), 70% hip hinge + 30% spine
  twist?: number; side?: number; // torso yaw / lateral bend, rad
  neck?: number; head?: number;  // pitch, rad, + = nod forward
  footL: V3; footR: V3;          // ankle (foot bone) targets
  toeOut?: number;               // foot yaw outward, rad
  footPitchL?: number; footPitchR?: number; // + = toes up
  kneePoleL?: V3; kneePoleR?: V3;
  handL?: HandTarget; handR?: HandTarget;   // wrist targets (IK); null -> use aim directions below
  elbowPoleL?: V3; elbowPoleR?: V3;
  armL?: V3; foreL?: V3; armR?: V3; foreR?: V3; // aim directions when no hand target
  handDirL?: V3; handDirR?: V3; palmL?: V3; palmR?: V3; // optional wrist orientation: knuckles point along handDir, palm faces palm
  gripL?: number; gripR?: number;                       // finger curl 0 (open) .. 1 (fist / around a bar)
};


// palm normal of a hand in world space (sign found from the thumb, which sits on the palm side)
const palmFrame = (rig: Rig, s: 'L' | 'R') => {
  const B = rig.bones; const w = boneWorld(rig, 'wrist' + s); const k3 = boneWorld(rig, 'finger3-1' + s); const k2 = boneWorld(rig, 'finger2-1' + s), k5 = boneWorld(rig, 'finger5-1' + s);
  const dir = k3.clone().sub(w).normalize(); const lat = k2.clone().sub(k5).normalize(); const n = new THREE.Vector3().crossVectors(dir, lat).normalize();
  const th = B['finger1-1' + s] ? boneWorld(rig, 'finger1-2' + s).sub(k3.clone().add(w).multiplyScalar(0.5)) : n.clone();
  if (th.dot(n) < 0) n.negate();
  return {w, dir, lat, n};
};
export const orientHand = (rig: Rig, s: 'L' | 'R', dir: V3, palm: V3) => {
  const B = rig.bones; if (!B['wrist' + s] || !B['finger3-1' + s]) return;
  aimBone(B['wrist' + s], B['finger3-1' + s], dir);
  const f = palmFrame(rig, s); const want = new THREE.Vector3(...palm); want.addScaledVector(f.dir, -want.dot(f.dir)).normalize();
  const cur = f.n.clone().addScaledVector(f.dir, -f.n.dot(f.dir)).normalize();
  const ang = Math.atan2(new THREE.Vector3().crossVectors(cur, want).dot(f.dir), cur.dot(want));
  rotWorld(B['wrist' + s], [f.dir.x, f.dir.y, f.dir.z], ang);
};
export const curlFingers = (rig: Rig, s: 'L' | 'R', amt: number) => {
  const B = rig.bones; if (amt <= 0.001 || !B['finger3-1' + s]) return;
  const ANG = [0.95, 1.25, 0.85];
  for (let fi = 1; fi <= 5; fi++) for (let j = 1; j <= 3; j++) {
    const b = B[`finger${fi}-${j}${s}`]; const tip = B[`finger${fi}-${j + 1}${s}`]; if (!b) continue;
    const f = palmFrame(rig, s); b.updateWorldMatrix(true, true);
    const seg = tip ? tip.getWorldPosition(new THREE.Vector3()).sub(b.getWorldPosition(new THREE.Vector3())) : f.dir.clone();
    const sign = Math.sign(new THREE.Vector3().crossVectors(f.lat, seg).dot(f.n)) || 1;
    const a = (fi === 1 ? (j === 1 ? 0 : 0.45) : ANG[j - 1]) * amt * sign;
    rotWorld(b, [f.lat.x, f.lat.y, f.lat.z], a);
  }
};

export const applyPose = (rig: Rig, p: PoseSpec) => {
  const B = rig.bones;
  for (const [b, q, pos] of rig.rest) { b.quaternion.copy(q); b.position.copy(pos); }
  rig.obj.updateMatrixWorld(true);
  // 1 pelvis to target (root bone's parent is identity in figure space)
  B.root.position.add(new THREE.Vector3(...p.hip).sub(rig.hip0)); B.root.updateWorldMatrix(true, true);
  // 2 torso: hip hinge on the pelvis, the rest spread over the spine
  const lean = p.lean ?? 0;
  rotWorld(B.root, [1, 0, 0], lean * 0.7);
  const sp = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01'];
  for (const s of sp) if (B[s]) { rotWorld(B[s], [1, 0, 0], (lean * 0.3) / sp.length); rotWorld(B[s], [0, 1, 0], (p.twist ?? 0) / sp.length); rotWorld(B[s], [0, 0, 1], (p.side ?? 0) / sp.length); }
  if (B.neck01) rotWorld(B.neck01, [1, 0, 0], p.neck ?? 0);
  if (B.head) rotWorld(B.head, [1, 0, 0], p.head ?? 0);
  // 3 legs: IK to planted ankle targets, knees toward the toes, feet kept level (+ toe-out yaw, + pitch)
  const to = p.toeOut ?? 0.18;
  for (const s of ['L', 'R'] as const) {
    const sg = s === 'L' ? 1 : -1; const tgt = new THREE.Vector3(...(s === 'L' ? p.footL : p.footR));
    const pole = new THREE.Vector3(...((s === 'L' ? p.kneePoleL : p.kneePoleR) ?? [sg * Math.sin(to), 0.05, Math.cos(to)]));
    twoBoneIK(B['upperleg01' + s], B['lowerleg01' + s], B['foot' + s], rig.len.thigh, rig.len.shin, tgt, pole);
    const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), sg * to);
    const pitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -((s === 'L' ? p.footPitchL : p.footPitchR) ?? 0));
    setWorldQ(B['foot' + s], yaw.multiply(pitch).multiply(rig.restQ['foot' + s]));
  }
  // 4 arms: IK to hand targets (evaluated after the torso is posed) or aim directions
  for (const s of ['L', 'R'] as const) {
    const sg = s === 'L' ? 1 : -1; const ht = s === 'L' ? p.handL : p.handR;
    const up = B['upperarm01' + s], lo = B['lowerarm01' + s], wr = B['wrist' + s]; if (!up || !lo || !wr) continue;
    if (ht) {
      const t = typeof ht === 'function' ? ht(rig) : ht;
      const pole = new THREE.Vector3(...((s === 'L' ? p.elbowPoleL : p.elbowPoleR) ?? [sg * 0.4, -1, -0.5]));
      twoBoneIK(up, lo, wr, rig.len.upper, rig.len.fore, new THREE.Vector3(...t), pole);
    } else {
      aimBone(up, lo, (s === 'L' ? p.armL : p.armR) ?? [sg * 0.14, -1, 0.02]);
      aimBone(lo, wr, (s === 'L' ? p.foreL : p.foreR) ?? [sg * 0.05, -1, 0.12]);
    }
    const hd = s === 'L' ? p.handDirL : p.handDirR, pm = s === 'L' ? p.palmL : p.palmR;
    if (hd && pm) orientHand(rig, s, hd, pm);
    curlFingers(rig, s, (s === 'L' ? p.gripL : p.gripR) ?? 0.25); // relaxed hands curl slightly; never splayed A-pose fingers
  }
  rig.obj.updateMatrixWorld(true);
};

// world position of a bone (figure space)
export const boneWorld = (rig: Rig, name: string) => rig.bones[name].getWorldPosition(new THREE.Vector3());
// a point on the upper back (where a high-bar squat bar sits): below the neck base, behind the spine line
export const upperBack = (rig: Rig, down = 0.035, back = 0.085) => {
  const n = boneWorld(rig, 'neck01'), s = boneWorld(rig, 'spine03'); const up = n.clone().sub(s).normalize();
  const fwd = new THREE.Vector3(0, -up.z, up.y); // up rotated +90 deg about X
  return n.addScaledVector(up, -down).addScaledVector(fwd, -back);
};

// ------------------------------------------------------------------------------------------------ pose library
// Each takes smooth 0..1 drivers (the caller smooths them in time) and returns a PoseSpec.
const v = (x: THREE.Vector3): V3 => [x.x, x.y, x.z];
export const standPose = (rig: Rig, breathe = 0): PoseSpec => ({
  hip: [rig.hip0.x, rig.hip0.y - 0.012 + 0.004 * breathe, rig.hip0.z], footL: [0.11, rig.footL0.y, rig.footL0.z], footR: [-0.11, rig.footR0.y, rig.footR0.z], toeOut: 0.14,
  neck: 0.02, head: 0.03, armL: [0.16, -1, 0.0], foreL: [0.05, -1, 0.15], armR: [-0.16, -1, 0.0], foreR: [-0.05, -1, 0.15],
});
// back squat, depth 0 (standing) -> 1 (thighs parallel). Bar stays over mid-foot: torso lean is SOLVED for balance.
export const squatPose = (rig: Rig, depth: number, opt: {stance?: number; grip?: number; barOffset?: number} = {}): PoseSpec & {bar: V3} => {
  const d = Math.max(0, Math.min(1, depth)); const stance = opt.stance ?? 0.2; const grip = opt.grip ?? 0.44;
  const drop = (rig.hip0.y - (rig.footL0.y + rig.len.shin * 0.98)) * d * 1.02; // hip comes down to about knee height at parallel
  const back = 0.24 * Math.sin((d * Math.PI) / 2);                             // hips travel back as they descend
  const hip: V3 = [rig.hip0.x, rig.hip0.y - 0.01 - drop, rig.hip0.z - back];
  const mid = rig.footL0.z + 0.055 + (opt.barOffset ?? 0);                   // mid-foot, slightly ahead of the ankle
  const base: PoseSpec = {hip, footL: [stance, rig.footL0.y, rig.footL0.z], footR: [-stance, rig.footR0.y, rig.footR0.z], toeOut: 0.32,
    neck: 0, head: 0, handL: null, handR: null};
  // solve lean so the bar point lands over mid-foot (3 secant steps on the real posed skeleton)
  let lean = 0.15 + 0.55 * d, prevL = 0, prevE = 0;
  for (let it = 0; it < 3; it++) {
    applyPose(rig, {...base, lean});
    const e = upperBack(rig).z - mid;
    const slope = it === 0 ? 0.55 : (e - prevE) / (lean - prevL || 1e-4);
    prevL = lean; prevE = e; lean = Math.max(-0.1, Math.min(1.1, lean - e / (Math.abs(slope) > 0.05 ? slope : 0.55)));
  }
  applyPose(rig, {...base, lean});
  const bar = upperBack(rig);
  return {...base, lean, neck: -0.35 * lean, head: -0.15 * lean, bar: v(bar),
    handL: [bar.x + grip, bar.y - 0.065, bar.z - 0.035], handR: [bar.x - grip, bar.y - 0.065, bar.z - 0.035], elbowPoleL: [0.35, -1, -0.9], elbowPoleR: [-0.35, -1, -0.9],
    handDirL: [0.15, 1, 0.25], handDirR: [-0.15, 1, 0.25], palmL: [0, 0.2, 1], palmR: [0, 0.2, 1], gripL: 0.95, gripR: 0.95};
};
// seated press (leg press / seated machine): pelvis on the seat, back on a pad reclined by `recline`, feet on a sled
// that moves along the machine's axis by `ext` (0 = knees bent, 1 = legs long). Hands on the side handles.
export const seatedPushPose = (rig: Rig, ext: number, opt: {seat?: V3; recline?: number; sledAxis?: V3; sledStart?: number; sledTravel?: number} = {}): PoseSpec & {sled: V3} => {
  const e = Math.max(0, Math.min(1, ext)); const seat = opt.seat ?? [0, 0.55, 0]; const rec = opt.recline ?? 0.95;
  const ax = new THREE.Vector3(...(opt.sledAxis ?? [0, 0.62, 0.78])).normalize();
  const hipV = new THREE.Vector3(...seat);
  const s = (opt.sledStart ?? 0.42) + (opt.sledTravel ?? 0.36) * e;
  const sled = hipV.clone().addScaledVector(ax, s);
  return {hip: seat, lean: -rec, neck: rec * 0.55, head: rec * 0.25, sled: v(sled), toeOut: 0.22,
    footL: [0.15, sled.y + 0.07, sled.z - 0.02], footR: [-0.15, sled.y + 0.07, sled.z - 0.02], footPitchL: 0.85, footPitchR: 0.85,
    kneePoleL: [0.25, 1, 0.1], kneePoleR: [-0.25, 1, 0.1],
    handL: [0.3, seat[1] + 0.02, seat[2] + 0.08], handR: [-0.3, seat[1] + 0.02, seat[2] + 0.08], elbowPoleL: [1, -0.3, -0.6], elbowPoleR: [-1, -0.3, -0.6]};
};
// walk cycle by foot placement (planted feet do not slide): phase 0..1 per stride, travel = metres walked so far
export const walkPose = (rig: Rig, phase: number, travel = 0, stride = 0.56): PoseSpec => {
  const foot = (ph: number, side: number) => {
    const s = ((ph % 1) + 1) % 1; let rel: number, lift = 0, pitch = 0; const stance = s < 0.6;
    if (stance) { rel = stride / 2 - stride * (s / 0.6); pitch = s < 0.08 ? 0.2 * (1 - s / 0.08) : -0.4 * Math.max(0, (s - 0.42) / 0.18) ** 2; } // heel strike, then heel rise
    else { const u = (s - 0.6) / 0.4; const k = 0.5 - 0.5 * Math.cos(Math.PI * u); rel = -stride / 2 + stride * k; lift = 0.075 * Math.sin(Math.PI * u) ** 1.4; pitch = u < 0.5 ? -0.4 * (1 - u * 2) : 0.2 * (u * 2 - 1); }
    return {p: [side * 0.09, rig.footL0.y + lift, rig.footL0.z + travel + rel] as V3, pitch, rel, stance};
  };
  const L = foot(phase, 1), R = foot(phase + 0.5, -1); const a = phase * Math.PI * 2;
  const sw = 0.28 * Math.sin(a);
  // inverted pendulum: the pelvis rides on the stance leg(s), highest at mid-stance, lowest at double support
  const leg = (rig.len.thigh + rig.len.shin) * 0.996; const r2 = Math.min(L.stance ? L.rel * L.rel : 9, R.stance ? R.rel * R.rel : 9);
  const h = Math.sqrt(Math.max(0.5 * leg * leg, leg * leg - Math.min(r2, 0.2)));
  return {hip: [0.012 * Math.sin(a), rig.footL0.y + h + (rig.hip0.y - rig.legTop0.y), rig.hip0.z + travel], lean: 0.05, twist: 0.06 * Math.sin(a), neck: 0.03, head: 0.02,
    footL: L.p, footR: R.p, footPitchL: L.pitch, footPitchR: R.pitch, toeOut: 0.08, kneePoleL: [0.05, 0, 1], kneePoleR: [-0.05, 0, 1],
    armL: [0.12, -1, -sw], foreL: [0.05, -1, -sw + 0.45], armR: [-0.12, -1, sw], foreR: [-0.05, -1, sw + 0.45]};
};
// reach for a world point with the right hand (k 0 -> 1), weight shifts and torso leans toward it
export const reachPose = (rig: Rig, k: number, target: V3): PoseSpec => {
  const st = standPose(rig); const e = Math.max(0, Math.min(1, k));
  const rest = new THREE.Vector3(-0.2, rig.hip0.y - 0.05, rig.hip0.z + 0.05);
  const t = rest.clone().lerp(new THREE.Vector3(...target), e);
  return {...st, lean: 0.18 * e, twist: -0.12 * e, side: -0.05 * e, neck: 0.12 * e, handR: v(t), elbowPoleR: [-1, -0.6, -0.3]};
};

// AnimationMixer playback for GLBs that DO carry clips (mocap/keyframed): deterministic, seeked from the frame.
// const mixer = useClipMixer(rig, gltf.animations); setClip(mixer, 'Walk', frame / fps);
export const makeMixer = (root: THREE.Object3D, clips: THREE.AnimationClip[]) => {
  const mixer = new THREE.AnimationMixer(root); const acts = new Map(clips.map((c) => [c.name, mixer.clipAction(c)]));
  return {mixer, acts};
};
export const setClips = (m: ReturnType<typeof makeMixer>, weights: Record<string, {time: number; weight: number}>) => {
  for (const [name, a] of m.acts) { const w = weights[name]; if (!w) { a.enabled = false; continue; } a.enabled = true; a.play(); a.setEffectiveWeight(w.weight); a.time = w.time; }
  m.mixer.update(0); // apply at the exact times set above (never advance by real time)
};

export const HumanObject: React.FC<{rig: Rig; position?: V3; rotation?: V3; scale?: number}> = ({rig, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1}) => (
  <group position={position} rotation={rotation} scale={scale}><primitive object={rig.obj} /></group>
);
