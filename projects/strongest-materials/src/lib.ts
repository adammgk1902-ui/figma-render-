import {Easing} from 'remotion';

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);

export type Word = {text: string; start: number; end: number};

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const prog = (t: number, t0: number, t1: number) =>
  EASE_OUT(clamp01((t - t0) / (t1 - t0)));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export const pop = (t: number, t0: number, dur = 0.35) => {
  const p = clamp01((t - t0) / dur);
  if (p <= 0) return 0;
  const e = EASE_OUT(p);
  return e + Math.sin(p * Math.PI) * 0.04 * (1 - p);
};

export const COLORS = {
  bg: '#0F0F0F',
  grid: '#161616',
  card: '#171717',
  border: 'rgba(255,255,255,0.12)',
  text: '#FFFFFF',
  dim: '#9CA3AF',
  select: '#4A72B0',
  blue: '#3B82F6',
  blueLight: '#60A5FA',
  green: '#22C55E',
  red: '#EF4444',
  gold: '#E3B341',
};

/** Scene boundaries + key word triggers (seconds, from word_timestamps.json). */
export const SCENES = {
  hook: {start: 0, end: 8.02, steel: 1.38, laugh: 4.44, ranked: 6.16},
  dyneema: {start: 8.02, end: 16.86, name: 9.0, gpa: 12.98, bullets: 14.92, ships: 15.96},
  bnnt: {start: 16.86, end: 24.98, name: 18.28, white: 20.16, heat: 23.08, burn: 23.72},
  cnt: {start: 24.98, end: 33.5, name: 26.3, rolled: 27.82, atom: 29.42, gpa: 31.38},
  graphene: {start: 33.5, end: 42.8, name: 34.76, honeycomb: 37.46, gpa: 38.46, strongest: 40.62},
  carbyne: {start: 42.8, end: 56.1, name: 44.04, chain: 45.8, gpa: 47.64, twice: 49.9, limit: 51.52, tiny: 53.86},
  cta: {start: 56.1, end: 60.6, carbon: 56.1, follow: 58.48},
};

export type Rank = {
  n: number;
  name: string;
  sub: string;
  gpa: number | null;
  gpaLabel: string;
  color: string;
  scene: {start: number; end: number};
  gpaAt: number;
};

export const RANKS: Rank[] = [
  {n: 5, name: 'DYNEEMA', sub: 'UHMWPE fibre', gpa: 6, gpaLabel: '6 GPa', color: '#22D3EE', scene: SCENES.dyneema, gpaAt: SCENES.dyneema.gpa},
  {n: 4, name: 'BORON NITRIDE NANOTUBES', sub: 'white tubes · heat-proof', gpa: null, gpaLabel: '≈ carbon-class', color: '#E2E8F0', scene: SCENES.bnnt, gpaAt: SCENES.bnnt.heat},
  {n: 3, name: 'CARBON NANOTUBES', sub: 'rolled carbon sheet', gpa: 120, gpaLabel: '120 GPa', color: '#60A5FA', scene: SCENES.cnt, gpaAt: SCENES.cnt.gpa},
  {n: 2, name: 'GRAPHENE', sub: 'one-atom honeycomb', gpa: 130, gpaLabel: '130 GPa', color: '#D946EF', scene: SCENES.graphene, gpaAt: SCENES.graphene.gpa},
  {n: 1, name: 'CARBYNE', sub: 'single atom chain', gpa: 270, gpaLabel: '270+ GPa', color: '#E3B341', scene: SCENES.carbyne, gpaAt: SCENES.carbyne.gpa},
];

/** log-ish bar height so 2 GPa steel vs 270 GPa carbyne both read. */
export const barH = (gpa: number) => 0.32 + Math.log10(Math.max(gpa, 1)) * 1.15;

/** Counter that settles EXACT on the trigger frame (§5.1): counts up in the
 *  0.55 s before the spoken number, exact at/after it. */
export const counterAt = (t: number, trigger: number, target: number) => {
  if (t >= trigger) return target;
  const p = clamp01((t - (trigger - 0.55)) / 0.55);
  return Math.floor(EASE_OUT(p) * target * 0.999);
};
