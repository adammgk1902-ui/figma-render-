export const FPS = 60;
export const NFRAMES = 3948;
export const TOTAL = NFRAMES / 60;
// word onsets (s) from audio/words.json (final voice incl. 0.15 s lead)
export const T = {"following": 0.17, "tiny": 4.38, "biggest": 6.58, "allah1": 8.28, "excellent": 9.16, "apattern": 10.6, "copy": 11.59, "heart": 12.88, "deeds": 14.34, "intentions": 15.18, "knowledge": 16.26, "habit": 17.3, "repeated": 18.3, "say": 19.26, "right": 20.78, "smile": 21.82, "charity": 23.14, "move": 24.16, "stone": 24.5, "charity2": 26.12, "athome": 27.08, "served": 27.84, "aisha": 28.72, "continuous": 30.3, "notbig": 32.04, "everyday": 33.24, "learn": 34.26, "practice": 35.42, "week": 36.08, "addnext": 36.86, "but": 38.16, "overdo": 38.54, "three": 39.48, "pray": 40.42, "fast": 41.34, "marry": 42.18, "hesaid": 43.06, "ifast": 43.84, "break": 44.56, "ipray": 45.8, "sleep": 46.5, "whoever": 47.4, "biggest2": 50.09, "character": 51.2, "best": 51.88, "bestin": 52.94, "because": 54.3, "kind": 55.06, "loves": 55.86, "say2": 57.2, "follow": 58.86, "willlove": 59.9, "send": 61.12, "jannah": 63.1, "because2": 63.76};
// hard-cut scene windows [start, end) in seconds. No two scenes ever overlap.
export const S = {"hook": [0, 4.3], "tiny": [4.3, 8.2], "verse": [8.2, 10.55], "pattern": [10.55, 12.8], "anchorHeart": [12.8, 19.2], "eat": [19.2, 21.75], "anchorPeople": [21.75, 24.1], "road": [24.1, 27.0], "home": [27.0, 28.68], "phone": [28.68, 32.0], "bursts": [32.0, 34.2], "method": [34.2, 38.1], "overdo": [38.1, 43.0], "balance": [43.0, 47.3], "away": [47.3, 50.0], "anchorChar": [50.0, 57.1], "book": [57.1, 61.0], "cta": [61.0, 63.7], "loop": [63.7, 65.8]} as const;
export type SK = keyof typeof S;
export const inS = (t: number, k: SK) => t >= S[k][0] && t < S[k][1];
export const C = {
  bg: '#0B0E14', blue: '#3B82F6', cyan: '#38BDF8', teal: '#2DD4BF', gold: '#F5C76B', amber: '#F59E0B', red: '#EF4444',
  grey: '#8B93A7', dim: '#4B5263', white: '#F5F7FB', green: '#34D399', violet: '#A78BFA', warm: '#FFB866', ember: '#FF7A3D', cream: '#F3E9D2',
};
