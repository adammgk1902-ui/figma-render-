import * as THREE from 'three';
import {mono} from '../util';
export type V3 = [number, number, number];
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ss = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const eout = (k: number) => 1 - Math.pow(1 - clamp(k), 3);
export const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
export const frac = (x: number) => x - Math.floor(x);

// world: forearm radius 30 so skin window is nearly flat
export const R = 30;
export const ZE = R - 0.03, ZD = R - 0.26, ZH = R - 1.25, ZM = R - 2.85, ZB = R - 3.6;
export const A1 = -1.1, A2 = -0.1, A3 = 0.9;
export const VX = 0.4, VR = 0.28, VZ = ZH + VR;
export const CELL: V3 = [1.45, 0, ZM + 0.41];
export const CELL_R = 0.42;
export const NC = new THREE.Vector3(0.1, 0.16, 1).normalize();

export const sched = (p: number) => {
  const win = 2 * eout(ss(0.15, 0.26, p));
  const cut = (a: number, b: number, fin: number) =>
    Math.max(-win, lerp(win, fin, eout(ss(a, b, p))));
  return {
    win, winR: win * 2.2,
    a1: cut(0.215, 0.29, A1), a2: cut(0.245, 0.32, A2), a3: cut(0.275, 0.35, A3),
    water: 1 - ss(0.19, 0.29, p),
    nerves: ss(0.31, 0.39, p),
    constrict: ss(0.5, 0.62, p),
    open: eout(ss(0.69, 0.8, p)),
    heat: ss(0.72, 0.84, p),
    warm: ss(0.55, 0.85, p),
    inside: ss(0.2, 0.34, p),
  };
};

const END_LOOK: V3 = [CELL[0], CELL[1] + 0.17, CELL[2]];
type Key = {p: number; look: V3; dir: V3; dist: number; roll: number};
const KEYS: Key[] = [
  {p: 0.0, look: [0, 2, 8], dir: [0.3, 0.16, 1], dist: 175, roll: 0.3},
  {p: 0.16, look: [0.05, 0.2, ZE], dir: [0.34, 0.27, 1], dist: 10.5, roll: 0.15},
  {p: 0.32, look: [-0.15, 0, ZH - 0.05], dir: [0.9, 0.35, 0.75], dist: 9.4, roll: 0.05},
  {p: 0.43, look: [A1 + 0.12, 0, ZD], dir: [0.6, 0.34, 0.95], dist: 1.6, roll: 0.04},
  {p: 0.57, look: [VX - 0.02, 0, VZ], dir: [0.5, 0.32, 1], dist: 1.75, roll: 0.02},
  {p: 0.66, look: [1.15, 0, ZM + 0.45], dir: [0.38, 0.34, 1], dist: 3.7, roll: 0.01},
  {p: 0.76, look: CELL, dir: [0.17, 0.26, 1], dist: 1.6, roll: 0},
  {p: 0.9, look: END_LOOK, dir: [0.1, 0.16, 1], dist: 3.0, roll: 0},
  {p: 1.0, look: END_LOOK, dir: [0.1, 0.16, 1], dist: 3.18, roll: 0},
];
const xs = KEYS.map((k) => k.p);
const f = (sel: (k: Key) => number) => mono(xs, KEYS.map(sel));
const LX = f((k) => k.look[0]), LY = f((k) => k.look[1]), LZ = f((k) => k.look[2]);
const nd = (k: Key) => new THREE.Vector3(...k.dir).normalize();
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
const PC = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 0.01, 1000);
export const project = (p: number, pt: V3) => {
  const c = camAt(p);
  PC.near = c.near; PC.far = c.far; PC.fov = c.fov; PC.updateProjectionMatrix();
  PC.position.copy(c.pos); PC.up.copy(c.up); PC.lookAt(c.look); PC.updateMatrixWorld(true);
  const v = new THREE.Vector3(...pt).project(PC);
  const depth = new THREE.Vector3(...pt).sub(c.pos)
    .dot(c.look.clone().sub(c.pos).normalize());
  const ppu = 1920 / (2 * depth * Math.tan((FOV * Math.PI) / 360));
  return {x: (v.x * 0.5 + 0.5) * 1080, y: (-v.y * 0.5 + 0.5) * 1920, inFront: depth > 0, ppu};
};
