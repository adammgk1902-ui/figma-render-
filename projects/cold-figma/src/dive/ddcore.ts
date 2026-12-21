// DeepDive core: math helpers, scene constants, the progress schedule and the camera path.
// Everything is a pure function of p (0..1 progress through the scene) so the scene is duration-agnostic.
import * as THREE from 'three';

export type V3 = [number, number, number];
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ss = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const eout = (k: number) => 1 - Math.pow(1 - clamp(k), 3);
export const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
export const frac = (x: number) => x - Math.floor(x);

// ---------- world layout (one unit ≈ "magnified"; the arm is huge so the skin window is nearly flat) ----------
export const R = 30;            // arm radius
export const ZE = R - 0.03;     // epidermis top
export const ZD = R - 0.26;     // dermis top (epidermis exaggerated, not to scale)
export const ZH = R - 1.25;     // hypodermis top (dermis bottom)
export const ZM = R - 2.85;     // muscle top (hypodermis bottom)
export const ZB = R - 3.6;      // floor of the cutaway block
export const A1 = -1.1, A2 = -0.1, A3 = 0.9; // final x of each layer's cut edge (staircase steps)
export const VX = 0.4, VR = 0.28, VZ = ZH + VR;          // blood vessel axis (along y)
export const CELL: V3 = [1.45, 0, ZM + 0.41];             // hero brown-fat cell centre
export const CELL_R = 0.42;
export const NC = new THREE.Vector3(0.1, 0.16, 1).normalize(); // cell cut faces this way (toward the end camera)

// ---------- schedule (progress fractions) ----------
export const sched = (p: number) => {
  const win = 2 * eout(ss(0.15, 0.26, p));                         // skin peels open (window half-size)
  const cut = (a: number, b: number, fin: number) => Math.max(-win, lerp(win, fin, eout(ss(a, b, p))));
  return {
    win, winR: win * 2.2,             // the window reaches further on +x so the camera can look across the steps
    a1: cut(0.215, 0.29, A1),        // epidermis steps back   } cascade: the layers open one after another
    a2: cut(0.245, 0.32, A2),        // dermis steps back      } like a textbook block
    a3: cut(0.275, 0.35, A3),        // hypodermis steps back  }
    water: 1 - ss(0.19, 0.29, p),    // shower fades as we go under the skin
    nerves: ss(0.31, 0.39, p),       // cold receptors fire
    constrict: ss(0.5, 0.62, p),     // vasoconstriction
    open: eout(ss(0.69, 0.8, p)),    // brown-fat cell opens
    heat: ss(0.72, 0.84, p),         // mitochondria burn, heat drifts out
    warm: ss(0.55, 0.85, p),         // cold -> warm colour shift
    inside: ss(0.2, 0.34, p),        // 0 outside the arm, 1 inside the cutaway
  };
};
// SFX beats (also in NOTES.md)
export const BEATS = {whoosh: 0.0, skinPeel: 0.17, receptors: 0.33, vessel: 0.5, brownFat: 0.7, layerClicks: [0.22, 0.25, 0.28]};

// ---------- monotone cubic (Fritsch–Carlson), flat ends: one smooth unbroken move through the keys ----------
const mono = (xs: number[], ys: number[]) => {
  const n = xs.length, d: number[] = [], m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else { const w1 = 2 * (xs[i + 1] - xs[i]) + (xs[i] - xs[i - 1]), w2 = (xs[i + 1] - xs[i]) + 2 * (xs[i] - xs[i - 1]); m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
};

// camera keys: look target, direction from target to camera, distance (interpolated in log space), roll
// end pose: the cell sits at screen x=540, y≈1120 (the lead's 2D anchor centre), so look a little above it
const END_LOOK: V3 = [CELL[0], CELL[1] + 0.17, CELL[2]];
type Key = {p: number; look: V3; dir: V3; dist: number; roll: number};
const KEYS: Key[] = [
  {p: 0.0, look: [0, 2, 8], dir: [0.3, 0.16, 1], dist: 175, roll: 0.3},                    // the forearm under the shower
  {p: 0.16, look: [0.05, 0.2, ZE], dir: [0.34, 0.27, 1], dist: 10.5, roll: 0.15},           // skin + droplets close up, peel starts
  {p: 0.32, look: [-0.15, 0.0, ZH - 0.05], dir: [0.9, 0.35, 0.75], dist: 9.4, roll: 0.05},       // the stepped block: all layers
  {p: 0.43, look: [A1 + 0.12, 0.0, ZD], dir: [0.6, 0.34, 0.95], dist: 1.6, roll: 0.04},     // cold receptors firing
  {p: 0.57, look: [VX - 0.02, 0, VZ], dir: [0.5, 0.32, 1], dist: 1.75, roll: 0.02},        // vessel narrows
  {p: 0.66, look: [1.15, 0, ZM + 0.45], dir: [0.38, 0.34, 1], dist: 3.7, roll: 0.01},          // rise a little: vessel, fat step and the cells together
  {p: 0.76, look: CELL, dir: [0.17, 0.26, 1], dist: 1.6, roll: 0},                          // brown fat cell opening
  {p: 0.9, look: END_LOOK, dir: [0.1, 0.16, 1], dist: 3.0, roll: 0},                        // slow pull-back, cell centred at screen (540, ~1120)
  {p: 1.0, look: END_LOOK, dir: [0.1, 0.16, 1], dist: 3.18, roll: 0},                       // calm hold for the match cut
];
const xs = KEYS.map((k) => k.p);
const f = (sel: (k: Key) => number) => mono(xs, KEYS.map(sel));
const LX = f((k) => k.look[0]), LY = f((k) => k.look[1]), LZ = f((k) => k.look[2]);
const nd = (k: Key) => { const v = new THREE.Vector3(...k.dir).normalize(); return v; };
const DX = f((k) => nd(k).x), DY = f((k) => nd(k).y), DZ = f((k) => nd(k).z);
const LD = f((k) => Math.log(k.dist)), RO = f((k) => k.roll);
export const FOV = 38;

export const camAt = (p: number) => {
  const look = new THREE.Vector3(LX(p), LY(p), LZ(p));
  const dir = new THREE.Vector3(DX(p), DY(p), DZ(p)).normalize();
  const dist = Math.exp(LD(p));
  const pos = look.clone().addScaledVector(dir, dist);
  const fwd = dir.clone().negate();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const up0 = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const roll = RO(p);
  const up = up0.multiplyScalar(Math.cos(roll)).addScaledVector(right, Math.sin(roll));
  return {pos, look, up, dist, fov: FOV, near: Math.max(0.004, dist * 0.004), far: dist * 30 + 60};
};

// a projection camera identical to the render camera, for the HTML callouts
const PC = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 0.01, 1000);
export const project = (p: number, pt: V3) => {
  const c = camAt(p);
  PC.near = c.near; PC.far = c.far; PC.fov = c.fov; PC.updateProjectionMatrix();
  PC.position.copy(c.pos); PC.up.copy(c.up); PC.lookAt(c.look); PC.updateMatrixWorld(true);
  const v = new THREE.Vector3(...pt).project(PC);
  const depth = new THREE.Vector3(...pt).sub(c.pos).dot(c.look.clone().sub(c.pos).normalize());
  // pixels per world unit at that depth
  const ppu = 1920 / (2 * depth * Math.tan((FOV * Math.PI) / 360));
  return {x: (v.x * 0.5 + 0.5) * 1080, y: (-v.y * 0.5 + 0.5) * 1920, inFront: depth > 0, ppu};
};
