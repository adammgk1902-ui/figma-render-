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
