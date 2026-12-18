import {Easing} from 'remotion';
export const FPS = 30;
export const W = 720;
export const H = 1280;
export const DURATION_FRAMES = 1805; // 60.14s
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export type Word = {text: string; start: number; end: number};
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const prog = (t: number, t0: number, t1: number) => EASE_OUT(clamp01((t - t0) / (t1 - t0)));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const pop = (t: number, t0: number, dur = 0.35) => {
  const p = clamp01((t - t0) / dur);
  if (p <= 0) return 0;
  return EASE_OUT(p) + Math.sin(p * Math.PI) * 0.13 * (1 - p);
};
export const COLORS = {
  bg: '#000000', text: '#FFFFFF', dim: '#9CA3AF', select: '#4A72B0',
  muscle: '#F87171', heart: '#FB7185', protein: '#38BDF8', brain: '#A5B4FC', food: '#4ADE80',
};
