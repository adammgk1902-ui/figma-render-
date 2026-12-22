// The camera of the copper-field demo as a pure function of frame, written ONCE and mirrored by the Blender script
// (pro/scenes/copper_field.py): same Catmull-Rom path, easing, handheld drift, lens breathing and focus pull.
// Blender coords (x, y forward, z up) -> three (x, z, -y).
import * as THREE from 'three';
export const FRAMES = 150, FPS = 60;
type V3 = [number, number, number];
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const eioc = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eios = (t: number) => { t = clamp(t); return -(Math.cos(Math.PI * t) - 1) / 2; };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const catmull = (P: V3[], t: number): V3 => {
  const n = P.length - 1; t = clamp(t) * n; const i = Math.min(Math.floor(t), n - 1); const u = t - i;
  const p0 = P[Math.max(i - 1, 0)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, n)];
  return [0, 1, 2].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u)) as V3;
};
export const bl = (v: V3): V3 => [v[0], v[2], -v[1]];
const CAM: V3[] = [[0.6, -6.0, 6.5], [0.4, -2.0, 3.6], [0.15, 2.2, 1.55], [0.0, 4.2, 1.02]];
const TGT: V3[] = [[0, 14, 0], [0, 13, 0.2], [0, 12, 0.35], [0, 11, 0.45]];
export const camAt = (frame: number, hero: V3) => {
  const f = frame + 1;                              // Blender frames start at 1
  const p = eioc((f - 1) / (FRAMES - 1)); const t = f / FPS;
  const amp = 0.012;
  const c = catmull(CAM, p); const d: V3 = [amp * (Math.sin(t * 1.7 + 0.3) * 0.6 + Math.sin(t * 3.1 + 1.1) * 0.4), 0, amp * (Math.sin(t * 2.3 + 2.0) * 0.6 + Math.sin(t * 4.3) * 0.4)];
  const pos = bl([c[0] + d[0], c[1] + d[1], c[2] + d[2]]); const tgt = bl(catmull(TGT, p));
  const lens = lerp(32, 50, p); const fov = 2 * Math.atan(18 / lens) * 180 / Math.PI;      // 36 mm vertical sensor
  const u = eios(clamp((f - 40) / 100)); const fb: V3 = [lerp(0, hero[0], u), lerp(16, hero[1], u), lerp(0, hero[2], u)];
  const focusPt = bl(fb); const fstop = lerp(2.8, 1.2, p);
  return {pos, tgt, fov, focusPt, fstop, lens};
};
// project a world point to screen px with the same camera (for PinLabel)
export const project = (frame: number, hero: V3, world: V3, W = 1080, H = 1920) => {
  const c = camAt(frame, hero); const cam = new THREE.PerspectiveCamera(c.fov, W / H, 0.02, 500);
  cam.position.set(...c.pos); cam.lookAt(...c.tgt); cam.updateMatrixWorld(); const v = new THREE.Vector3(...world).project(cam);
  return {x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, dist: cam.position.distanceTo(new THREE.Vector3(...world))};
};
