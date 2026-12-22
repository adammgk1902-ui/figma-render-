// Nazaré kit · Coast: the Sítio headland (ochre limestone cliffs, scrub top, wet dark base, boulders) with the
// Forte de São Miguel Arcanjo on its tip: tapered stone bastion walls + parapet + sentry boxes, whitewashed buildings
// with red-tiled hip roofs, and the square red lighthouse tower with gallery and lantern. A few white houses on the
// high Sítio cliff behind. Procedural, no downloaded textures.
// Local frame: the promontory TIP (seaward end of the fort) is at the origin; the headland runs back toward -X;
// the high Sítio cliff is around x < -300. Fort ground level is FORT_Y.
// <Coast position={[-45,0,40]} lanternGlow={0.4} />
// coastHeight(x,z) (local) returns terrain height, handy for standing people on the cliff top. FORT = useful local points.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {V3, rng, sm} from './Ocean';

// ---- JS value noise / fbm for the terrain
const h2 = (x: number, y: number) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const vn = (x: number, y: number) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return (h2(ix, iy) * (1 - ux) + h2(ix + 1, iy) * ux) * (1 - uy) + (h2(ix, iy + 1) * (1 - ux) + h2(ix + 1, iy + 1) * ux) * uy; };
export const fbmJS = (x: number, y: number, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vn(x * f + i * 17.3, y * f - i * 9.1); f *= 2.03; a *= 0.5; } return s; };

export const FORT_Y = 32;
// signed "inside land" distance (positive on land)
const landSD = (x: number, z: number) => {
  // promontory capsule from the tip (0,0) back to (-330,0), widening inland
  const tx = Math.min(-20, Math.max(-330, x)); const rad = 32 + Math.max(0, -20 - tx) * 0.1;
  const prom = rad - Math.hypot(x - tx, z);
  const main = (-300 - x); // mainland behind x = -300
  const ridged = 1 - Math.abs(fbmJS(x * 0.018 + 3, z * 0.018 - 7, 4) * 2 - 1); // gullies / buttresses along the cliff line
  const fortPad = x > -62 && x < 2 && Math.abs(z) < 24 ? 6 : 0; // keep solid rock under the fort
  return Math.max(prom, main) + (fbmJS(x * 0.025, z * 0.025, 4) - 0.5) * 22 - ridged * ridged * 10 + fortPad;
};
export const coastHeight = (x: number, z: number) => {
  const sd = landSD(x, z);
  const plateau = x > -70 ? FORT_Y : x > -300 ? FORT_Y + (Math.min(1, (-70 - x) / 230) ** 1.6) * 62 : 94 + (fbmJS(x * 0.01, z * 0.01, 3) - 0.5) * 20;
  const beach = sm(140, 260, z) * sm(-300, -380, x); // the mainland drops toward Praia do Norte (+z)
  const top = plateau * (1 - beach * 0.9) + (fbmJS(x * 0.04, z * 0.04, 4) - 0.5) * 5;
  const n = fbmJS(x * 0.08, z * 0.08, 3);
  const cliff = sm(-1, 10 + n * 16, sd);
  const ledges = Math.round(cliff * 7) / 7 * 0.12 + cliff * 0.88;
  let h = -6 + (top + 6) * Math.pow(ledges, 0.6);
  // boulders at the cliff foot
  if (sd < 2 && sd > -22) { const b = fbmJS(x * 0.35, z * 0.35, 2); h = Math.max(h, (b - 0.52) * 14 * sm(-22, -4, sd)); }
  if (sd < -22) h = -6 - Math.min(20, (-22 - sd) * 0.15);
  return h;
};

// ---- terrain mesh (non-uniform grid: denser around the fort tip)
const terrain = () => {
  const NX = 420, NZ = 300; const g = new THREE.PlaneGeometry(1, 1, NX, NZ); g.rotateX(-Math.PI / 2);
  const P = g.attributes.position as THREE.BufferAttribute;
  const wx = (v: number) => { const s = v + 0.5; return -720 + 870 * (s < 0.6 ? 0.55 * Math.pow(s / 0.6, 1.25) : 0.55 + 0.45 * ((s - 0.6) / 0.4)); }; // denser toward +x (tip)
  const wz = (v: number) => Math.sign(v) * 380 * Math.pow(Math.abs(v * 2), 1.5);
  for (let i = 0; i < P.count; i++) { const x = wx(P.getX(i)), z = wz(P.getZ(i)); P.setXYZ(i, x, coastHeight(x, z), z); }
  g.computeVertexNormals();
  const N = g.attributes.normal as THREE.BufferAttribute; const col = new Float32Array(P.count * 3); const c = new THREE.Color();
  const rockA = new THREE.Color('#b0915f'), rockB = new THREE.Color('#857a6b'), rockC = new THREE.Color('#c9b183'), wet = new THREE.Color('#2f2a25'), grass = new THREE.Color('#5d6634'), dry = new THREE.Color('#8e8256'), sand = new THREE.Color('#cdb88f');
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ny = N.getY(i); const n = fbmJS(x * 0.05, z * 0.05 + y * 0.03, 3), n2 = fbmJS(x * 0.3, y * 0.4 + z * 0.3, 2);
    const strata = 0.5 + 0.5 * Math.sin(y * 1.3 + n * 6); c.copy(rockA).lerp(rockB, sm(0.35, 0.7, n)).lerp(rockC, strata * 0.35 * n2);
    const flat = sm(0.72, 0.9, ny); const top = new THREE.Color().copy(grass).lerp(dry, sm(0.4, 0.65, n2));
    c.lerp(top, flat * sm(4, 10, y));
    c.lerp(wet, 1 - sm(1.0, 5.5, y));
    if (y < 3 && flat > 0.5 && z > 150) c.lerp(sand, 0.6);
    c.multiplyScalar(0.85 + 0.3 * n2);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
};
// rock material: vertex colours + procedural bump (3D noise via onBeforeCompile)
const rockMat = () => {
  const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.94, metalness: 0});
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP;
      float h3(vec3 p){ p=fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
        return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float rockH(vec3 p){ return n3(p*0.35)*0.6+n3(p*1.1)*0.3+n3(p*3.3)*0.12 + n3(vec3(p.x*0.2,p.y*2.4,p.z*0.2))*0.35; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float hh=rockH(vWP); vec3 dpx=dFdx(-vViewPosition), dpy=dFdy(-vViewPosition); float dhx=dFdx(hh), dhy=dFdy(hh);
        vec3 r1=cross(dpy,normal), r2=cross(normal,dpx); float det=dot(dpx,r1); vec3 gg=sign(det)*(dhx*r1+dhy*r2);
        normal=normalize(mix(normal, normalize(abs(det)*normal-gg*1.4), 0.85)); }
      diffuseColor.rgb*=0.82+0.36*n3(vWP*0.9);`);
  };
  return m;
};

// ---- stone texture (blocks) with bump, used by the fort
const stoneTex = (base: string, seed: number, blocks = true) => {
  const S = 512; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!; const r = rng(seed);
  x.fillStyle = base; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '60,50,40' : '255,250,235'},${0.04 + r() * 0.06})`; x.fillRect(r() * S, r() * S, 2 + r() * 12, 2 + r() * 8); }
  if (blocks) { x.strokeStyle = 'rgba(70,58,44,0.45)'; x.lineWidth = 3; const rows = 10; for (let j = 0; j < rows; j++) { const y = (j * S) / rows; x.beginPath(); x.moveTo(0, y); x.lineTo(S, y); x.stroke(); let xx = (j % 2) * 30 - r() * 20; while (xx < S) { xx += 50 + r() * 50; x.beginPath(); x.moveTo(xx, y); x.lineTo(xx, y + S / rows); x.stroke(); } } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const tileTex = () => {
  const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!; const r = rng(5);
  x.fillStyle = '#a5402a'; x.fillRect(0, 0, S, S);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 12; i++) { const l = 0.8 + r() * 0.35; x.fillStyle = `rgb(${Math.round(170 * l)},${Math.round(70 * l)},${Math.round(45 * l)})`; x.fillRect(i * (S / 12) + 1, j * (S / 16), S / 12 - 2, S / 16 - 3); x.fillStyle = 'rgba(40,15,8,0.35)'; x.fillRect(i * (S / 12), j * (S / 16) + S / 16 - 3, S / 12, 3); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
};

// fort outline, local to the tip (x,z)
export const FORT_OUTLINE: [number, number][] = [[-2, 0], [-12, 17], [-38, 21], [-53, 12], [-55, -10], [-41, -19], [-14, -17]];
export const FORT = {
  center: [-30, FORT_Y + 8, 0] as V3, lighthouse: [-7, FORT_Y + 8, 1] as V3, lanternTop: [-7, FORT_Y + 8 + 11.5, 1] as V3, wallTop: FORT_Y + 8,
  // points along the seaward (-z/+x facing) parapet, good for standing spectators (local)
  railSouth: [[-14, -16], [-41, -18]] as [number, number][], railNorth: [[-12, 16], [-38, 20]] as [number, number][],
};
const shapeOf = (pts: [number, number][], scale = 1, c: [number, number] = [-30, 0]) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => { const X = c[0] + (x - c[0]) * scale, Z = c[1] + (z - c[1]) * scale; i ? s.lineTo(X, -Z) : s.moveTo(X, -Z); }); s.closePath(); return s; };

const Fort: React.FC<{lanternGlow: number}> = ({lanternGlow}) => {
  const m = useMemo(() => {
    const wallT = stoneTex('#c9b48e', 3); wallT.repeat.set(0.16, 0.16);
    const wall = new THREE.MeshPhysicalMaterial({map: wallT, bumpMap: wallT, bumpScale: 1.2, roughness: 0.9, color: '#ffffff'});
    const capT = stoneTex('#d8c7a4', 4, false); capT.repeat.set(0.2, 0.2);
    const cap = new THREE.MeshPhysicalMaterial({map: capT, bumpMap: capT, bumpScale: 0.6, roughness: 0.85});
    const white = new THREE.MeshPhysicalMaterial({color: '#efe8da', roughness: 0.8, map: (() => { const t = stoneTex('#efe9dc', 8, false); t.repeat.set(0.2, 0.2); return t; })()});
    const roofT = tileTex(); roofT.repeat.set(3, 3);
    const roof = new THREE.MeshPhysicalMaterial({map: roofT, bumpMap: roofT, bumpScale: 0.8, roughness: 0.7, color: '#ffffff'});
    const red = new THREE.MeshPhysicalMaterial({color: '#b3211b', roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25});
    const dark = new THREE.MeshStandardMaterial({color: '#1d2228', roughness: 0.5});
    const metal = new THREE.MeshPhysicalMaterial({color: '#3a1512', roughness: 0.45, metalness: 0.6});
    const glass = new THREE.MeshPhysicalMaterial({color: '#fff3d0', emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 0.4, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85});
    const floorT = stoneTex('#b3a48a', 12); floorT.repeat.set(0.25, 0.25); const floor = new THREE.MeshStandardMaterial({map: floorT, bumpMap: floorT, bumpScale: 0.5, roughness: 0.95});
    // bastion walls: extrude outline, taper bottom outward (scarp)
    const wg = new THREE.ExtrudeGeometry(shapeOf(FORT_OUTLINE), {depth: 16, bevelEnabled: false}); wg.rotateX(-Math.PI / 2);
    const P = wg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const y = P.getY(i); const k = 1 + (1 - y / 16) * 0.07; P.setX(i, -30 + (P.getX(i) + 30) * k); P.setZ(i, P.getZ(i) * k); }
    wg.computeVertexNormals();
    // parapet ring
    const ps = shapeOf(FORT_OUTLINE, 1.0); const hole = new THREE.Path(shapeOf(FORT_OUTLINE, 0.94).getPoints().reverse()); ps.holes.push(hole);
    const pg = new THREE.ExtrudeGeometry(ps, {depth: 1.4, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 2}); pg.rotateX(-Math.PI / 2);
    // embrasure notches: dark boxes along the seaward edges
    const notches: {p: V3; r: number}[] = [];
    for (let e = 0; e < FORT_OUTLINE.length; e++) { const a = FORT_OUTLINE[e], b = FORT_OUTLINE[(e + 1) % FORT_OUTLINE.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.floor(L / 7);
      for (let k = 1; k < n; k++) { const f = k / n; notches.push({p: [a[0] + (b[0] - a[0]) * f, 0, a[1] + (b[1] - a[1]) * f], r: Math.atan2(b[0] - a[0], b[1] - a[1])}); } }
    return {wall, cap, white, roof, red, dark, metal, glass, floor, wg, pg, notches};
  }, []);
  m.glass.emissiveIntensity = 0.3 + lanternGlow * 3;
  const Y = FORT_Y - 8; // walls start well below grade, top at FORT_Y + 8
  const hip = (w: number, d: number, h: number, pos: V3, rot = 0) => (<mesh position={pos} rotation={[0, rot + Math.PI / 4, 0]} scale={[w / Math.SQRT2, h, d / Math.SQRT2]} material={m.roof}><coneGeometry args={[1, 1, 4, 1]} /></mesh>);
  const building = (w: number, h: number, d: number, pos: V3, rot = 0) => (<group position={pos} rotation={[0, rot, 0]}>
    <mesh position={[0, h / 2, 0]} material={m.white}><boxGeometry args={[w, h, d]} /></mesh>
    {hip(w + 1.2, d + 1.2, 3.2, [0, h + 1.6, 0])}
    {Array.from({length: Math.max(1, Math.floor(w / 3.2))}, (_, i) => { const xx = -w / 2 + 1.6 + i * ((w - 3.2) / Math.max(1, Math.floor(w / 3.2) - 1)); return <React.Fragment key={i}>
      <mesh position={[xx, h * 0.62, d / 2 + 0.03]} material={m.dark}><boxGeometry args={[0.9, 1.3, 0.1]} /></mesh>
      <mesh position={[xx, h * 0.62, -d / 2 - 0.03]} material={m.dark}><boxGeometry args={[0.9, 1.3, 0.1]} /></mesh></React.Fragment>; })}
  </group>);
  const LX = FORT.lighthouse[0], LZ = FORT.lighthouse[2], LY = FORT_Y + 8;
  return (<group>
    <mesh geometry={m.wg} material={m.wall} position={[0, Y, 0]} />
    <mesh geometry={m.pg} material={m.cap} position={[0, FORT_Y + 8, 0]} />
    <mesh position={[0, FORT_Y + 8.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.floor}><shapeGeometry args={[shapeOf(FORT_OUTLINE, 0.94)]} /></mesh>
    {m.notches.map((n, i) => <mesh key={i} position={[n.p[0], FORT_Y + 8.9, n.p[2]]} rotation={[0, n.r, 0]} material={m.dark}><boxGeometry args={[0.2, 0.9, 1.0]} /></mesh>)}
    {/* sentry boxes (guaritas) on three salient corners */}
    {[FORT_OUTLINE[1], FORT_OUTLINE[3], FORT_OUTLINE[5]].map(([x, z], i) => (<group key={i} position={[x * 0.985 + (x + 30) * 0.0, FORT_Y + 8, z * 0.985]}>
      <mesh position={[0, 1.5, 0]} material={m.cap}><cylinderGeometry args={[1.0, 1.1, 3, 16]} /></mesh>
      <mesh position={[0, 3.2, 0]} material={m.cap}><sphereGeometry args={[1.05, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0, 1.7, 0]} material={m.dark}><boxGeometry args={[2.12, 0.6, 0.25]} /></mesh>
    </group>))}
    {building(15, 6.5, 9, [-31, FORT_Y + 8, 3])}
    {building(9, 4.8, 6.5, [-44, FORT_Y + 8, -7], 0.12)}
    {building(6, 3.6, 5, [-20, FORT_Y + 8, -9], -0.1)}
    {/* lighthouse: square red tower, gallery, lantern, red cap */}
    <group position={[LX, LY, LZ]}>
      <mesh position={[0, 4, 0]} material={m.red}><boxGeometry args={[3.2, 8, 3.2]} /></mesh>
      <mesh position={[0, 3.5, 1.62]} material={m.dark}><boxGeometry args={[0.8, 1.4, 0.05]} /></mesh>
      <mesh position={[0, 6.4, 1.62]} material={m.dark}><boxGeometry args={[0.6, 0.9, 0.05]} /></mesh>
      <mesh position={[0, 8.15, 0]} material={m.metal}><boxGeometry args={[4.4, 0.3, 4.4]} /></mesh>
      {[[0, 2.15], [0, -2.15], [2.15, 0], [-2.15, 0]].map(([x, z], i) => <mesh key={i} position={[x, 8.75, z]} material={m.metal}><boxGeometry args={[x ? 0.06 : 4.3, 0.9, z ? 0.06 : 4.3]} /></mesh>)}
      <mesh position={[0, 9.4, 0]} material={m.glass}><cylinderGeometry args={[1.1, 1.1, 1.8, 12]} /></mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={[Math.cos(i) * 1.12, 9.4, Math.sin(i) * 1.12]} material={m.metal}><boxGeometry args={[0.07, 1.8, 0.07]} /></mesh>)}
      <mesh position={[0, 10.75, 0]} material={m.red}><coneGeometry args={[1.35, 1.1, 12]} /></mesh>
      <mesh position={[0, 11.5, 0]} material={m.metal}><sphereGeometry args={[0.22, 10, 8]} /></mesh>
      <pointLight position={[0, 9.4, 0]} color="#ffd27a" intensity={lanternGlow * 60} distance={40} decay={2} />
    </group>
  </group>);
};

const Houses: React.FC = () => {
  const d = useMemo(() => {
    const r = rng(41); const out: {p: V3; w: number; h: number; dd: number; r: number}[] = [];
    for (let i = 0; i < 70; i++) { const x = -330 - r() * 220, z = -200 + r() * 330; const y = coastHeight(x, z); if (y < 60) continue; out.push({p: [x, y, z], w: 6 + r() * 7, h: 5 + r() * 6, dd: 6 + r() * 6, r: r() * 0.6}); }
    return out;
  }, []);
  return (<group>{d.map((h, i) => (<group key={i} position={h.p} rotation={[0, h.r, 0]}>
    <mesh position={[0, h.h / 2, 0]}><boxGeometry args={[h.w, h.h, h.dd]} /><meshStandardMaterial color="#e9e3d6" roughness={0.85} /></mesh>
    <mesh position={[0, h.h + 1.2, 0]} rotation={[0, Math.PI / 4, 0]} scale={[h.w / 1.41 + 0.4, 2.4, h.dd / 1.41 + 0.4]}><coneGeometry args={[1, 1, 4]} /><meshStandardMaterial color="#a8452e" roughness={0.75} /></mesh>
  </group>))}</group>);
};

export const Coast: React.FC<{position?: V3; rotation?: V3; lanternGlow?: number; houses?: boolean}> = ({position = [0, 0, 0], rotation = [0, 0, 0], lanternGlow = 0, houses = true}) => {
  const geo = useMemo(terrain, []); const mat = useMemo(rockMat, []);
  return (<group position={position} rotation={rotation}>
    <mesh geometry={geo} material={mat} />
    <Fort lanternGlow={lanternGlow} />
    {houses && <Houses />}
  </group>);
};
