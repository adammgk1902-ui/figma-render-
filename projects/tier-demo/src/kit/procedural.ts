// Procedural mesh builders for detailed hero objects (when no suitable CC0 model exists).
// Detail rules: bevel every hard edge (no knife edges catch light), add secondary parts (bolts, seams, ribs, labels),
// keep real proportions, and give each part its own PBR material. A cylinder + sphere "object" is a placeholder, not a hero.
import * as THREE from 'three';

// spur gear outline: N teeth, module m (pitch dia = N*m), bore, optional lightening holes; extruded with a bevel
export const gearGeometry = (N: number, m: number, width: number, bore: number, holes = 0, bevel = 0.004) => {
  const rp = (N * m) / 2, ra = rp + m, rf = rp - 1.25 * m; const s = new THREE.Shape();
  const steps = 8;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2; const tw = (Math.PI * 2) / N;
    // root -> flank up -> tip -> flank down (flanks narrowed toward the tip, rounded by sampling)
    const pts: [number, number][] = [];
    for (let k = 0; k <= steps; k++) { const u = k / steps; const r = rf + (ra - rf) * u; const half = tw * (0.27 - 0.09 * u * u); pts.push([a0 + tw * 0.5 - half, r]); }
    for (let k = steps; k >= 0; k--) { const u = k / steps; const r = rf + (ra - rf) * u; const half = tw * (0.27 - 0.09 * u * u); pts.push([a0 + tw * 0.5 + half, r]); }
    pts.push([a0 + tw, rf]);
    pts.forEach(([a, r], j) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0 && j === 0) s.moveTo(Math.cos(a0) * rf, Math.sin(a0) * rf); s.lineTo(x, y); });
  }
  const h = new THREE.Path(); h.absarc(0, 0, bore, 0, Math.PI * 2, true); s.holes.push(h);
  for (let i = 0; i < holes; i++) { const a = (i / holes) * Math.PI * 2; const rr = (rf + bore) / 2; const p = new THREE.Path(); p.absarc(Math.cos(a) * rr, Math.sin(a) * rr, (rf - bore) * 0.26, 0, Math.PI * 2, true); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, {depth: width, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 24});
  g.translate(0, 0, -width / 2); g.computeVertexNormals(); return g;
};
// hex bolt head + washer (axis +Y)
export const boltGeometry = (d = 0.012) => {
  const head = new THREE.CylinderGeometry(d * 0.95, d * 0.95, d * 0.65, 6); head.translate(0, d * 0.45, 0);
  const washer = new THREE.CylinderGeometry(d * 1.25, d * 1.25, d * 0.15, 24); washer.translate(0, d * 0.07, 0);
  return [head, washer];
};
// lathe from a 2D profile [radius, height][] (bottles, cups, bearings, plates, vases, bones' shafts...)
export const latheGeometry = (profile: [number, number][], seg = 64) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
// tube along a smooth 3D path (cables, vessels, tendons, pipes)
export const tubeAlong = (pts: [number, number, number][], radius: number, radial = 16, closed = false, tubular = 160) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'centripetal'), tubular, radius, radial, closed);
// rounded box via extrusion (device bodies, phones, panels)
export const roundedBox = (w: number, h: number, d: number, r: number, bevel = 0.004) => {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, {depth: d - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 12}); g.translate(0, 0, -(d - 2 * bevel) / 2); return g;
};
// annulus with N rectangular inward teeth (motor stator lamination, splines)
export const toothedRing = (rOut: number, rIn: number, teeth: number, toothDepth: number, toothFrac: number, depth: number) => {
  const s = new THREE.Shape(); s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
  const h = new THREE.Path(); const n = teeth * 24;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; const ph = ((a / (Math.PI * 2)) * teeth) % 1; const tooth = ph < toothFrac; const r = tooth ? rIn : rIn + toothDepth;
    const x = Math.cos(-a) * r, y = Math.sin(-a) * r; if (i === 0) h.moveTo(x, y); else h.lineTo(x, y); }
  s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: false, curveSegments: 64}); g.translate(0, 0, -depth / 2); return g;
};
