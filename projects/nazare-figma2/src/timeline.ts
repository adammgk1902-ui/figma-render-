export const FPS = 60;
export const NFRAMES = 3721;
export const TOTAL = NFRAMES / 60;
// word onsets (s) from audio/words.json (Kokoro bm_george voice, faster-whisper small.en)
export const T = {"taller": 0.94, "building": 2.2, "portugal": 5.74, "why": 6.8, "biggest": 8.6, "meters1": 10.32, "feet": 12.12, "secret": 14.02, "underneath": 16.46, "canyon1": 18.8, "seafloor": 19.94, "kilometers": 21.66, "thousand": 23.76, "races": 25.9, "slows": 27.98, "bends": 31.66, "focusing": 33.06, "spot": 34.72, "collide": 37.78, "stack": 38.54, "peak": 39.78, "current": 40.84, "steepens": 42.12, "paddle": 43.7, "towed": 45.5, "ski": 46.56, "october": 47.66, "sebastian": 50.4, "record": 52.26, "point": 53.34, "winter": 55.28, "northwest": 55.98, "cliff": 59.54, "ride": 60.24};
// scene windows [start, end) in seconds
export const S = {"s1": [0, 7.61], "s2": [7.61, 17.14], "s3": [17.14, 30.55], "s4": [30.55, 43.0], "s5": [43.0, 54.42], "s6": [54.42, 62.017]} as const;
export type SK = keyof typeof S;
export const C = {bg: '#0B0E14', blue: '#3B82F6', cyan: '#38BDF8', teal: '#2DD4BF', gold: '#F5C76B', white: '#F5F7FB', grey: '#8B93A7', red: '#EF4444'};
