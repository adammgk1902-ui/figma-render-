// GSAP-driven, frame-deterministic motion helpers (no ticker: everything is a pure function of frame/fps).
// - ease(name): gsap.parseEase, for the starts and stops of every camera move
// - speedTimer: progress from an integrated speed profile, so velocity never jumps
// - smoothOn: kernel-averaged curve sampling, removes the speed/direction kink at spline control points
// - timedArcTrack: keyed spline tracks timed by arc length (C1 speed through every key)
import gsap from 'gsap';
import * as THREE from 'three';

export type EaseFn = (x: number) => number;
const _e = new Map<string, EaseFn>();
export const ease = (name: string): EaseFn => { let f = _e.get(name); if (!f) { f = gsap.parseEase(name) as EaseFn; _e.set(name, f); } return f; };
export const clamp01 = gsap.utils.clamp(0, 1) as (x: number) => number;
export const ramp = (a: number, b: number, x: number, name = 'sine.inOut') => ease(name)(clamp01((x - a) / (b - a)));

// cumulative progress 0..1 from a speed profile v(u) >= 0 (trapezoid-integrated table, linear lookup)
export const speedTimer = (v: (u: number) => number, n = 600) => {
  const acc = new Float64Array(n + 1); for (let i = 1; i <= n; i++) acc[i] = acc[i - 1] + 0.5 * (v((i - 1) / n) + v(i / n));
  const tot = acc[n] || 1;
  return (u: number) => { const x = clamp01(u) * n; const i = Math.min(n - 1, Math.floor(x)); return (acc[i] + (acc[i + 1] - acc[i]) * (x - i)) / tot; };
};

// smoothed point on a curve at parameter s: a raised-cosine kernel over +-w around s (clamped at the ends)
const KN = 11; const KW = Array.from({length: KN}, (_, i) => { const x = (i / (KN - 1)) * 2 - 1; return 0.5 + 0.5 * Math.cos(Math.PI * x); });
const KS = KW.reduce((a, b) => a + b, 0);
export const smoothOn = (c: THREE.Curve<THREE.Vector3>, s: number, w: number, arc = false) => {
  const out = new THREE.Vector3(); const tmp = new THREE.Vector3();
  for (let i = 0; i < KN; i++) { const si = clamp01(s + ((i / (KN - 1)) * 2 - 1) * w); (arc ? c.getPointAt(si, tmp) : c.getPoint(si, tmp)); out.addScaledVector(tmp, KW[i] / KS); }
  // pin the exact endpoints so scene starts/ends (match cut, whip) land where they always did
  const pin = Math.min(1, Math.min(s, 1 - s) / Math.max(1e-6, w));
  if (pin < 1) { const exact = arc ? c.getPointAt(clamp01(s)) : c.getPoint(clamp01(s)); out.lerp(exact, 1 - ease('sine.out')(pin)); }
  return out;
};

// time-domain smoothing of any vector-valued motion f(t): raised-cosine kernel over +-w seconds, t clamped to [t0, t1]
export const smoothT = (f: (t: number) => THREE.Vector3, t: number, w: number, t0: number, t1: number, taps = 9) => {
  const out = new THREE.Vector3(); let ws = 0;
  for (let i = 0; i < taps; i++) { const x = (i / (taps - 1)) * 2 - 1; const k = 0.5 + 0.5 * Math.cos(Math.PI * x); const ti = Math.min(t1, Math.max(t0, t + x * w)); out.addScaledVector(f(ti), k); ws += k; }
  return out.multiplyScalar(1 / ws);
};

// arc-length table of a curve, and the arc fraction at each control point
const arcAtKnots = (c: THREE.CatmullRomCurve3) => {
  const n = c.points.length; const div = (n - 1) * 60; const L = c.getLengths(div); const tot = L[div] || 1;
  return Array.from({length: n}, (_, i) => L[i * 60] / tot);
};
// monotone C1 cubic (Fritsch-Carlson) through (ts, vs); optional zero slope at the ends
export const mono = (ts: number[], vs: number[], z0: boolean, z1: boolean) => {
  const n = ts.length; const d: number[] = []; const m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((vs[i + 1] - vs[i]) / (ts[i + 1] - ts[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  if (z0) m[0] = 0; if (z1) m[n - 1] = 0;
  return (t: number) => {
    if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1];
    let i = 0; while (t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], k = (t - ts[i]) / h, k2 = k * k, k3 = k2 * k;
    return (2 * k3 - 3 * k2 + 1) * vs[i] + (k3 - 2 * k2 + k) * h * m[i] + (-2 * k3 + 3 * k2) * vs[i + 1] + (k3 - k2) * h * m[i + 1];
  };
};
// keyed camera track: each key reached at its time, speed continuous through the keys (arc-length timing + light kernel)
export const timedArcTrack = (keys: {t: number; pos: [number, number, number]; look: [number, number, number]}[], easeIn = false, easeOut = true) => {
  const pc = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.pos)), false, 'centripetal');
  const lc = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.look)), false, 'centripetal');
  const ts = keys.map((k) => k.t);
  const mp = mono(ts, arcAtKnots(pc), easeIn, easeOut), ml = mono(ts, arcAtKnots(lc), easeIn, easeOut);
  return (p: number) => ({pos: smoothOn(pc, clamp01(mp(p)), 0.012, true), look: smoothOn(lc, clamp01(ml(p)), 0.02, true)});
};

// ---- precomputed, kernel-smoothed motion paths (v3 jitter fix)
// A path is sampled ONCE per scene setup at `hz` over [0, T] (deterministic, cached by key), then any frame reads a
// Gaussian-weighted average around its time: position/normal stay C-infinity-smooth even where the raw source
// (a wave profile rebuilt each frame, piecewise keys, max() against the swell) has kinks.
export type PathTab = {T: number; hz: number; n: number; P: Float32Array; N: Float32Array};
const _tabs = new Map<string, PathTab>();
export const pathTab = (key: string, T: number, fn: (s: number) => {p: THREE.Vector3; n: THREE.Vector3}, hz = 120): PathTab => {
  let tb = _tabs.get(key); if (tb) return tb;
  const n = Math.ceil(T * hz) + 1; const P = new Float32Array(n * 3), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const o = fn(Math.min(T, i / hz)); P.set([o.p.x, o.p.y, o.p.z], i * 3); N.set([o.n.x, o.n.y, o.n.z], i * 3); }
  tb = {T, hz, n, P, N}; _tabs.set(key, tb); return tb;
};
const _gk = (tb: PathTab, arr: Float32Array, s: number, sigma: number, out: THREE.Vector3) => {
  out.set(0, 0, 0); const c = s * tb.hz; const r = Math.max(1, Math.ceil(3 * sigma * tb.hz)); let ws = 0;
  for (let i = Math.floor(c) - r; i <= Math.ceil(c) + r; i++) {
    const d = (i - c) / (sigma * tb.hz); const w = Math.exp(-0.5 * d * d); const j = Math.min(tb.n - 1, Math.max(0, i));
    // beyond the ends: linear extrapolation from the end slope (keeps velocity instead of freezing at the clamp)
    let x = arr[j * 3], y = arr[j * 3 + 1], z = arr[j * 3 + 2];
    if (i !== j) { const e = i < 0 ? 0 : tb.n - 1, e2 = i < 0 ? 1 : tb.n - 2; const k = Math.abs(i - j); x += (arr[e * 3] - arr[e2 * 3]) * k; y += (arr[e * 3 + 1] - arr[e2 * 3 + 1]) * k; z += (arr[e * 3 + 2] - arr[e2 * 3 + 2]) * k; }
    out.x += x * w; out.y += y * w; out.z += z * w; ws += w;
  }
  return out.multiplyScalar(1 / ws);
};
export const tabP = (tb: PathTab, s: number, sigma = 0.07) => _gk(tb, tb.P, s, sigma, new THREE.Vector3());
export const tabN = (tb: PathTab, s: number, sigma = 0.15) => _gk(tb, tb.N, s, sigma, new THREE.Vector3()).normalize();
// smoothed velocity (units per second of the table's clock) and acceleration
export const tabV = (tb: PathTab, s: number, sigma = 0.07, h = 0.04) => tabP(tb, s + h, sigma).sub(tabP(tb, s - h, sigma)).multiplyScalar(1 / (2 * h));
export const tabA = (tb: PathTab, s: number, sigma = 0.12, h = 0.08) => tabP(tb, s + h, sigma).add(tabP(tb, s - h, sigma)).sub(tabP(tb, s, sigma).multiplyScalar(2)).multiplyScalar(1 / (h * h));

// ---- scalar helpers used by every scene ------------------------------------------------------------------------
// time-domain raised-cosine smoothing of a scalar signal f(t) (seconds). Use on ANY pose/camera driver that is built
// from piecewise keys, so the 1st and 2nd derivatives stay continuous (no visible "ticks" at key boundaries).
export const smoothS = (f: (t: number) => number, t: number, w: number, t0 = -1e9, t1 = 1e9, taps = 9) => {
  let o = 0, ws = 0;
  for (let i = 0; i < taps; i++) { const x = (i / (taps - 1)) * 2 - 1; const k = 0.5 + 0.5 * Math.cos(Math.PI * x); o += f(Math.min(t1, Math.max(t0, t + x * w))) * k; ws += k; }
  return o / ws;
};
// keyed scalar track: [[t, v], ...] joined with a GSAP ease per segment (default sine.inOut = zero velocity at keys)
export const keys = (k: [number, number][], name = 'sine.inOut') => (t: number) => {
  if (t <= k[0][0]) return k[0][1]; const n = k.length; if (t >= k[n - 1][0]) return k[n - 1][1];
  let i = 0; while (t > k[i + 1][0]) i++;
  return k[i][1] + (k[i + 1][1] - k[i][1]) * ease(name)((t - k[i][0]) / (k[i + 1][0] - k[i][0]));
};
// physical easing: critically/under-damped spring step response (closed form, deterministic). zeta<1 overshoots.
export const springStep = (t: number, freq = 2.2, zeta = 0.55) => {
  if (t <= 0) return 0; const w = 2 * Math.PI * freq;
  if (zeta >= 1) return 1 - (1 + w * t) * Math.exp(-w * t);
  const wd = w * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t));
};
// ballistic arc (gravity) from p0 with velocity v0 (m/s), g = 9.81 m/s^2 down -Y
export const ballistic = (p0: THREE.Vector3, v0: THREE.Vector3, t: number, g = 9.81) =>
  new THREE.Vector3(p0.x + v0.x * t, p0.y + v0.y * t - 0.5 * g * t * t, p0.z + v0.z * t);
// smooth value noise (deterministic) for handheld drift, breathing, idle sway. Sum of incommensurate sines.
export const noise1 = (t: number, seed = 0) =>
  (Math.sin(t * 1.13 + seed * 1.7) * 0.5 + Math.sin(t * 0.71 + seed * 3.1 + 1.3) * 0.33 + Math.sin(t * 2.31 + seed * 0.37 + 2.1) * 0.17);
// envelope that fades a particle in and out over its life (never pop a sprite at full alpha)
export const lifeFade = (age: number, life: number, fin = 0.18, fout = 0.3) =>
  Math.max(0, Math.min(1, age / (life * fin))) * Math.max(0, Math.min(1, (life - age) / (life * fout)));
