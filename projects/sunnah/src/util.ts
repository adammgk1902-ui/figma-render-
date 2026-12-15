import {interpolate, Easing} from 'remotion';
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = Easing.bezier(0.45, 0, 0.2, 1);
export const ramp = (t: number, a: number, b: number, e = ease) =>
  interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e});
export const win = (t: number, a: number, b: number, fi = 0.35, fo = 0.35) =>
  Math.min(ramp(t, a - fi * 0.5, a + fi * 0.5), 1 - ramp(t, b - fo * 0.5, b + fo * 0.5));
export const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
// keyframe track with eased segments
export type KF = [number, number];
export const track = (t: number, kfs: KF[]) => {
  if (t <= kfs[0][0]) return kfs[0][1];
  for (let i = 0; i < kfs.length - 1; i++) {
    const [t0, v0] = kfs[i], [t1, v1] = kfs[i + 1];
    if (t <= t1) return lerp(v0, v1, ease(clamp((t - t0) / (t1 - t0))));
  }
  return kfs[kfs.length - 1][1];
};
