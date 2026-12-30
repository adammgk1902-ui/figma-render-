// Pure, frame-deterministic world model shared by the 3D scene and the 2D overlays (projection of pins / selection box).
import * as THREE from 'three';
import {keys, ramp, springStep, mono, smoothS, noise1, clamp01} from '../kit/motion';

export const FPS = 60;
export const NFRAMES = 927;
export const TOTAL = NFRAMES / FPS; // 15.45 s
// beat boundaries (s), snapped to the voice
export const B1 = 5.66, B2 = 8.7, B3 = 11.78;

// ---------------------------------------------------------------- receiver geometry (metres)
export const D = new THREE.Vector3(0, 2.35, 0);      // dish vertex / pivot (yoke)
export const R_DISH = 1.5, DEPTH = 0.45, FOCAL = (R_DISH * R_DISH) / (4 * DEPTH); // 1.25
export const dishY = (r: number) => (r * r) / (4 * FOCAL);
export const CORE_LOCAL = new THREE.Vector3(0, 0.07, 0), CORE_R = 0.3;
// stream comes from the sky, from behind the receiver, 20 deg off vertical
export const STREAM_DIR = new THREE.Vector3(0, Math.cos(0.26), -Math.sin(0.26)).normalize();
export const STREAM_TOP = 30;

// dish attitude: starts turned away (yaw + pitch toward camera), springs round into the stream on "fix" (6.15 s)
const ALIGN_T = 6.2;
export const dishAtt = (t: number) => {
  const k = springStep(t - ALIGN_T, 0.85, 0.62); // overshoot then settle
  const pitch0 = 0.6, yaw0 = 0.55, pitchA = -0.26, yawA = 0;
  // tiny idle hunt before alignment (it is searching), none after
  const hunt = (1 - clamp01(k)) * 0.03 * Math.sin(t * 1.3);
  return {pitch: pitch0 + (pitchA - pitch0) * k + hunt, yaw: yaw0 + (yawA - yaw0) * k, k};
};
export const dishMatrix = (t: number) => {
  const {pitch, yaw} = dishAtt(t);
  const m = new THREE.Matrix4().makeTranslation(D.x, D.y, D.z);
  m.multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeRotationX(pitch));
  return m;
};
// aligned dish frame (static from ~8 s on) for camera keys in shots 3-4
const M_AL = new THREE.Matrix4().makeTranslation(D.x, D.y, D.z).multiply(new THREE.Matrix4().makeRotationX(-0.26));
export const al = (x: number, y: number, z: number): [number, number, number] => { const v = new THREE.Vector3(x, y, z).applyMatrix4(M_AL); return [v.x, v.y, v.z]; };
export const coreWorld = (t: number) => CORE_LOCAL.clone().applyMatrix4(dishMatrix(t));

// ---------------------------------------------------------------- story signals
// how much of the golden stream is present (0..1), and how far down it reaches (1 = into the core)
export const density = (t: number) => keys([[0, 0.38], [3.3, 0.42], [4.2, 0.6], [6.4, 0.62], [7.6, 0.78], [12.6, 0.8], [13.6, 1.0]])(t);
export const reach = (t: number) => 0.86 + 0.14 * clamp01(dishAtt(t).k);
// physical cleaning sweep (shot 3): angle of the light-wiper around the dish axis
export const SWEEP0 = -0.55 * Math.PI, SWEEP_T0 = 10.05, SWEEP_T1 = 11.55;
export const sweepAng = (t: number) => SWEEP0 + 2 * Math.PI * ramp(SWEEP_T0, SWEEP_T1, t, 'power2.inOut');
export const sweepOn = (t: number) => ramp(SWEEP_T0 - 0.25, SWEEP_T0 + 0.1, t) * (1 - ramp(SWEEP_T1 - 0.05, SWEEP_T1 + 0.35, t));
export const grime = (t: number) => 1 - ramp(SWEEP_T0, SWEEP_T1, t, 'power2.inOut'); // fraction still dirty
// inner impurity (shot 4): static smoke and a noisy waveform that clear to a clean signal
export const innerClear = (t: number) => ramp(12.35, 13.75, t, 'power2.inOut');
// core glow
export const coreGlow = (t: number) => {
  const a = 0.22 + 0.38 * clamp01(dishAtt(t).k);         // aligned
  const c = 0.25 * (1 - grime(t));                       // surface cleaned
  const i = 0.9 * innerClear(t);                         // inner cleared
  return a + c + i;
};
// signal bars on the pedestal (5)
export const barLevel = (t: number, i: number) => clamp01(springStep(t - (6.75 + i * 0.2), 1.6, 0.55)) * (i < 3 ? 1 : 0.45) + (i >= 3 ? 0.55 * ramp(12.9 + (i - 3) * 0.25, 13.5 + (i - 3) * 0.25, t) : 0);

// ---------------------------------------------------------------- camera
type K = {t: number; pos: [number, number, number]; look: [number, number, number]};
const KEYS: K[] = [
  {t: 0.0, pos: [8.0, 25.0, 17.0], look: [0, 27.0, -9.0]},
  {t: 2.6, pos: [8.2, 16.5, 16.0], look: [0, 13.5, -4.0]},
  {t: 5.0, pos: [6.6, 8.8, 14.0], look: [0, 3.6, -0.6]},
  {t: 7.2, pos: [4.0, 5.8, 10.6], look: [0, 2.9, 0]},
  {t: 8.55, pos: [1.9, 5.3, 6.2], look: [0, 2.75, -0.2]},
  {t: 9.7, pos: al(0.36, 0.56, 1.3), look: al(0.2, 0.17, 0.84)},
  {t: 11.25, pos: al(0.17, 0.4, 0.76), look: al(0.07, 0.09, 0.34)},
  {t: 12.4, pos: al(0.0, 0.11, 0.27), look: al(0, 0.075, -0.2)},
  {t: 13.75, pos: al(0.0, 0.1, 0.235), look: al(0, 0.075, -0.25)},
  {t: 14.8, pos: [2.4, 6.0, 7.6], look: [0, 2.6, -0.3]},
  {t: TOTAL, pos: [3.2, 7.2, 10.4], look: [0, 2.6, -0.4]},
];
// camera channels: look target (xyz) + spherical offset (azimuth, elevation, log distance), each a monotone C1 cubic
// through its keys, then raised-cosine time smoothing. Log-distance keeps a 20 m crane and a 0.3 m macro equally smooth.
const CH = (() => {
  const ts = KEYS.map((k) => k.t); let prevAz = 0;
  const rows = KEYS.map((k, i) => {
    const o = new THREE.Vector3(...k.pos).sub(new THREE.Vector3(...k.look)); const d = o.length();
    let az = Math.atan2(o.x, o.z); if (i > 0) { while (az - prevAz > Math.PI) az -= 2 * Math.PI; while (az - prevAz < -Math.PI) az += 2 * Math.PI; } prevAz = az;
    return [k.look[0], k.look[1], k.look[2], az, Math.asin(o.y / d), Math.log(d)];
  });
  return [0, 1, 2, 3, 4, 5].map((c) => mono(ts, rows.map((r) => r[c]), true, true));
})();
const rawCam = (t: number, c: number) => CH[c](t);
const chan = (t: number, c: number) => smoothS((x) => rawCam(x, c), t, 0.22, 0, TOTAL);
export const fovAt = keys([[0, 44], [5.0, 38], [8.4, 36], [9.7, 46], [11.25, 48], [12.4, 54], [13.75, 54], [14.8, 38], [TOTAL, 36]]);
export const camAt = (t: number) => {
  const look = new THREE.Vector3(chan(t, 0), chan(t, 1), chan(t, 2));
  const az = chan(t, 3), el = chan(t, 4), dist = Math.exp(chan(t, 5));
  const pos = look.clone().add(new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist));
  const hh = Math.min(0.05, dist * 0.004); // handheld drift, scaled down in macro
  pos.x += hh * noise1(t * 0.9, 1); pos.y += hh * noise1(t * 0.8, 2); look.x += hh * 0.5 * noise1(t * 0.7, 3);
  return {pos, look, fov: fovAt(t), dist};
};
export const makeCam = (t: number) => {
  const c = camAt(t); const cam = new THREE.PerspectiveCamera(c.fov, 1080 / 1920, 0.004, 900);
  cam.position.copy(c.pos); cam.lookAt(c.look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  return cam;
};
export const project = (t: number, p: THREE.Vector3) => {
  const v = p.clone().project(makeCam(t)); return {x: (v.x * 0.5 + 0.5) * 1080, y: (-v.y * 0.5 + 0.5) * 1920, z: v.z};
};
// receiver silhouette sample points (for the Figma selection box)
export const receiverPoints = (t: number) => {
  const m = dishMatrix(t); const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; pts.push(new THREE.Vector3(Math.sin(a) * R_DISH, dishY(R_DISH), Math.cos(a) * R_DISH).applyMatrix4(m)); }
  pts.push(new THREE.Vector3(0, FOCAL + 0.1, 0).applyMatrix4(m));
  for (const [x, z] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]]) pts.push(new THREE.Vector3(x, 0, z));
  return pts;
};
