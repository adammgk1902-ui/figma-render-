export const FPS = 60;
export const NFRAMES = 5640;
export const TOTAL = NFRAMES / 60;
// word onsets (s) from audio/words.json (final voice, 0.4 s lead)
export const T = {"stillness": 1.92, "horn": 8.1, "dead": 13.5, "again": 19.22, "once": 21.24, "raised": 26.6, "gathered": 27.82, "records": 35.16, "right": 37.06, "here": 38.24, "left": 41.1, "wish": 42.2, "scale": 46.88, "wronged": 50.08, "mustard": 52.42, "brought": 54.36, "bridge": 57.08, "sirat": 58.16, "hell": 60.08, "prophet": 61.6, "him1": 63.38, "pass": 64.74, "lightning": 65.66, "wind": 66.88, "bird": 68.16, "deeds": 69.98, "today": 71.54, "written": 74.18, "him2": 76.94, "two": 77.76, "light": 78.96, "heavy": 80.6, "subhan1": 83.02, "subhan2": 85.8, "send": 88.3, "beside": 90.12, "day": 91.76};
// scene windows [start, end) in seconds; neighbours crossfade over XF seconds centred on each boundary
export const S = {"s1": [0, 17.2], "s2": [17.2, 33.8], "s3": [33.8, 45.4], "s4": [45.4, 55.8], "s5": [55.8, 70.7], "s6": [70.7, 94.0]} as const;
export const XF = 0.6;
export type SK = keyof typeof S;
export const inS = (t: number, k: SK) => t >= S[k][0] && t < S[k][1];
export const C = {
  bg: '#0B0E14', blue: '#3B82F6', cyan: '#38BDF8', teal: '#2DD4BF', gold: '#F5C76B', amber: '#F59E0B', red: '#EF4444',
  grey: '#8B93A7', dim: '#4B5263', white: '#F5F7FB', green: '#34D399', violet: '#A78BFA', warm: '#FFB866', ember: '#FF7A3D', cream: '#F3E9D2',
};
