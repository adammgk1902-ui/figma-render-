export const FPS = 60;
export const NFRAMES = 3721;
export const TOTAL = NFRAMES / 60;
// word onsets (s) from audio/words.json (Gemini Charon voice (2.5-flash-preview-tts), faster-whisper small.en)
export const T = {"taller": 1.38, "building": 3.04, "portugal": 6.76, "why": 7.7, "biggest": 9.64, "meters1": 11.44, "feet": 12.98, "secret": 14.92, "underneath": 16.98, "canyon1": 19.84, "seafloor": 21.04, "kilometers": 22.6, "thousand": 24.34, "races": 26.16, "slows": 27.9, "bends": 32.18, "focusing": 33.24, "spot": 34.88, "collide": 37.16, "stack": 38.12, "peak": 39.58, "current": 40.3, "steepens": 41.46, "paddle": 44.18, "towed": 45.96, "ski": 46.88, "october": 47.82, "sebastian": 49.56, "record": 51.34, "point": 52.4, "winter": 54.92, "northwest": 55.8, "cliff": 59.44, "ride": 60.16};
// scene windows [start, end) in seconds
export const S = {"s1": [0, 7.61], "s2": [7.61, 17.14], "s3": [17.14, 30.55], "s4": [30.55, 43.0], "s5": [43.0, 54.42], "s6": [54.42, 62.017]} as const;
export type SK = keyof typeof S;
export const C = {bg: '#0B0E14', blue: '#3B82F6', cyan: '#38BDF8', teal: '#2DD4BF', gold: '#F5C76B', white: '#F5F7FB', grey: '#8B93A7', red: '#EF4444'};
