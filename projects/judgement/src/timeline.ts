export const FPS = 60;
export const NFRAMES = 4296;
export const TOTAL = NFRAMES / 60;
// word onsets (s) from audio/words.json (final voice incl. 0.15 s lead)
export const T = {"soul": 0.68, "witness": 1.6, "unfolds": 3.56, "order": 4.52, "five0": 5.28, "yawm": 6.42, "quran": 8.52, "sunnah": 9.26, "one": 10.04, "trumpet": 10.66, "horn": 11.52, "blown": 12.06, "heavens": 13.92, "earth": 14.52, "dead": 15.26, "except": 16.02, "two": 17.84, "again": 18.98, "once": 20.26, "standing": 20.98, "looking": 21.8, "resurrection": 22.8, "gathering": 24.04, "three": 25.0, "records": 25.88, "right": 27.1, "here": 27.92, "left": 29.74, "wish": 30.42, "four": 32.68, "scale": 33.5, "wronged": 35.18, "mustard": 37.28, "brought": 38.68, "five": 39.6, "bridge": 40.54, "sirat": 41.3, "laid": 42.12, "hell": 42.82, "prophet": 43.6, "peace": 44.34, "pass": 46.56, "lightning": 47.36, "wind": 48.3, "bird": 49.24, "deeds": 50.66, "stands": 51.72, "mylord": 53.18, "save1": 54.18, "save2": 54.86, "also": 55.64, "easy": 57.76, "heavy": 59.28, "balance": 59.86, "subhan1": 61.08, "subhan2": 63.12, "your": 65.04, "written": 66.38, "send": 67.36, "beside": 68.64, "thatday": 69.2, "because": 70.26};
// hard-cut scene windows [start, end) in seconds. No two scenes ever overlap.
export const S = {"hook": [0, 3.4], "intro": [3.4, 10.0], "a1": [10.0, 11.45], "trumpet": [11.45, 17.75], "a2": [17.75, 18.9], "rise": [18.9, 24.9], "a3": [24.9, 26.8], "books": [26.8, 32.55], "a4": [32.55, 34.1], "scale": [34.1, 39.45], "a5": [39.45, 41.2], "bridge": [41.2, 46.4], "pass": [46.4, 51.4], "save": [51.4, 55.45], "dhikr": [55.45, 64.95], "today": [64.95, 67.25], "cta": [67.25, 70.55], "loop": [70.55, 71.6]} as const;
export type SK = keyof typeof S;
export const inS = (t: number, k: SK) => t >= S[k][0] && t < S[k][1];
export const C = {
  bg: '#0B0E14', blue: '#3B82F6', cyan: '#38BDF8', teal: '#2DD4BF', gold: '#F5C76B', amber: '#F59E0B', red: '#EF4444',
  grey: '#8B93A7', dim: '#4B5263', white: '#F5F7FB', green: '#34D399', violet: '#A78BFA', warm: '#FFB866', ember: '#FF7A3D', cream: '#F3E9D2',
};
