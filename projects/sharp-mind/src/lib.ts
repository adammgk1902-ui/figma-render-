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
  bg: '#0F0F0F', grid: '#161616', card: '#171717',
  border: 'rgba(255,255,255,0.12)', text: '#FFFFFF', dim: '#9CA3AF',
  select: '#4A72B0', blue: '#3B82F6', blueLight: '#60A5FA',
  green: '#22C55E', red: '#EF4444', gold: '#E3B341',
};

/** Scene boundaries + triggers (seconds, WhisperX word timestamps). */
export const SCENES = {
  hook:     {start: 0,     end: 8.19,  a: 2.29,  b: 5.69,  c: 6.85,  d: 7.33},
  sleep:    {start: 8.19,  end: 15.8,  a: 8.71,  b: 10.62, c: 13.26, d: 14.04},
  exercise: {start: 15.8,  end: 28.22, a: 17.26, b: 20.06, c: 20.42, d: 26.0},
  learn:    {start: 28.22, end: 35.47, a: 28.96, b: 30.36, c: 32.8,  d: 34.53},
  focus:    {start: 35.47, end: 43.06, a: 36.19, b: 37.67, c: 39.93, d: 41.56},
  food:     {start: 43.06, end: 50.82, a: 44.0,  b: 46.15, c: 48.17, d: 49.28},
  cta:      {start: 50.82, end: 55.82, a: 50.82, b: 53.97, c: 53.97, d: 54.69},
};

/** Counter settles EXACT on trigger frame (§5.1). */
export const counterAt = (t: number, trigger: number, target: number) => {
  if (t >= trigger) return target;
  const p = clamp01((t - (trigger - 0.55)) / 0.55);
  return Math.floor(EASE_OUT(p) * target * 0.999);
};

export type Habit = {
  n: number; name: string; sub: string; color: string;
  scene: {start: number; end: number};
  chips: string[]; chipsAt: number;
  sharpFrom: number; sharpTo: number;
  metric: (t: number) => {value: string; label: string};
};

export const HABITS: Habit[] = [
  {
    n: 1, name: 'SLEEP', sub: 'clear + lock in', color: '#818CF8',
    scene: SCENES.sleep, chips: ['DEEP SLEEP', 'CLEARS WASTE', 'LOCKS MEMORY'],
    chipsAt: 10.62, sharpFrom: 12, sharpTo: 30,
    metric: (t) => ({value: t < 8.68 ? '…' : `${counterAt(t, 9.23, 7)}–${counterAt(t, 9.23, 9)}`, label: 'hours / night'}),
  },
  {
    n: 2, name: 'MOVE', sub: 'aerobic exercise', color: '#22C55E',
    scene: SCENES.exercise, chips: ['AEROBIC', 'LARGE BOOST', 'HIPPOCAMPUS'],
    chipsAt: 21.38, sharpFrom: 30, sharpTo: 47,
    metric: (t) =>
      t < 18.72
        ? {value: t < 17.47 ? '…' : `${counterAt(t, 18.02, 50)}`, label: 'minutes brisk walking'}
        : t < 20.42
          ? {value: `${counterAt(t, 18.72, 4)}×50`, label: 'times a week'}
          : {value: `${counterAt(t, 20.42, 26)}`, label: 'trials · large boost'},
  },
  {
    n: 3, name: 'LEARN HARD', sub: 'struggle = signal', color: '#F59E0B',
    scene: SCENES.learn, chips: ['LANGUAGE', 'INSTRUMENT', 'CODE'],
    chipsAt: 30.36, sharpFrom: 47, sharpTo: 65,
    metric: (t) => ({value: t < 31.46 ? '…' : `${counterAt(t, 32.01, 3)}`, label: 'hard skills to pick from'}),
  },
  {
    n: 4, name: 'SINGLE-TASK', sub: 'protect attention', color: '#38BDF8',
    scene: SCENES.focus, chips: ['ONE TAB', 'ONE TASK', 'PHONE AWAY'],
    chipsAt: 39.93, sharpFrom: 65, sharpTo: 82,
    metric: (t) =>
      t < 39.93
        ? {value: '7', label: 'alerts taxing attention'}
        : {value: '1', label: 'tab · one task'},
  },
  {
    n: 5, name: 'EAT + PEOPLE', sub: 'Mediterranean + social', color: '#FB7185',
    scene: SCENES.food, chips: ['OLIVE OIL', 'FISH', 'VEGETABLES'],
    chipsAt: 46.15, sharpFrom: 82, sharpTo: 100,
    metric: (t) => ({value: t < 44.5 ? '…' : `${counterAt(t, 45.05, 2)}-in-1`, label: 'food + conversation'}),
  },
];
