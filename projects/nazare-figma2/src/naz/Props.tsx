// Nazaré props, all built in code (no downloaded assets): tow surfboard with foot straps and fins,
// sit-down rescue jet ski (lofted V-hull, cowl, seat, bars, rescue sled), 8-story apartment block for scale.
// Units are metres. Every object is PBR (MeshPhysicalMaterial) so it takes the scene's environment map.
import React, {useMemo} from 'react';
import * as THREE from 'three';

type V3 = [number, number, number];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- loft: rings of points along X, closed tube
// sec(u) returns the ring (array of [y,z] around the section, counter-clockwise seen from +X) at length fraction u
const loft = (L: number, nU: number, sec: (u: number) => [number, number][], colorAt?: (u: number, j: number, y: number) => THREE.Color, x0 = 0) => {
  const rings = Array.from({length: nU + 1}, (_, i) => sec(i / nU)); const m = rings[0].length;
  const pos: number[] = [], col: number[] = [], ind: number[] = [];
  rings.forEach((r, i) => r.forEach(([y, z], j) => { const u = i / nU; pos.push(x0 + u * L, y, z); if (colorAt) { const c = colorAt(u, j, y); col.push(c.r, c.g, c.b); } }));
  for (let i = 0; i < nU; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; ind.push(a, c, b, b, c, d); }
  // caps (fan to the ring centre)
  for (const i of [0, nU]) { let cy = 0, cz = 0; rings[i].forEach(([y, z]) => { cy += y; cz += z; }); const ci = pos.length / 3; pos.push(x0 + (i / nU) * L, cy / m, cz / m); if (colorAt) { const c = colorAt(i / nU, 0, cy / m); col.push(c.r, c.g, c.b); }
    for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; if (i === 0) ind.push(ci, b, a); else ind.push(ci, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (colorAt) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(ind); g.computeVertexNormals(); return g;
};
const tube = (pts: V3[], r: number, seg = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), Math.max(8, pts.length * 8), r, seg, false);

const MAT: Record<string, THREE.Material> = {};
const pm = (k: string, o: THREE.MeshPhysicalMaterialParameters) => (MAT[k] ??= new THREE.MeshPhysicalMaterial(o));

// ---------------------------------------------------------------- Surfboard (tow board), nose toward +X, deck up
export const BOARD_L = 1.86;
export const Surfboard: React.FC<{position?: V3; rotation?: V3; wet?: number}> = ({position = [0, 0, 0], rotation = [0, 0, 0]}) => {
  const {geo, fins, straps} = useMemo(() => {
    const W = 0.4, T = 0.065, L = BOARD_L;
    const width = (u: number) => { const tail = 0.55 + 0.45 * Math.sin(Math.min(1, u / 0.45) * Math.PI / 2); const nose = Math.pow(Math.max(0, Math.cos(clamp((u - 0.45) / 0.56) * Math.PI / 2)), 0.62); return W * tail * (u < 0.45 ? 1 : nose) * (u < 0.02 ? 0.92 : 1) + 0.004; };
    const rocker = (u: number) => (u > 0.5 ? 0.15 * Math.pow((u - 0.5) / 0.5, 2.2) : 0.035 * Math.pow((0.5 - u) / 0.5, 1.8));
    const thick = (u: number) => T * (0.35 + 0.65 * Math.pow(Math.sin(clamp(u * 1.05) * Math.PI), 0.5));
    const N = 22;
    const white = new THREE.Color('#F3F1EA'), red = new THREE.Color('#C8321E'), rail = new THREE.Color('#1c1c1c');
    const geo = loft(L, 72, (u) => { const w = width(u) / 2, t = thick(u), y0 = rocker(u); const r: [number, number][] = [];
      for (let j = 0; j < N; j++) { const a = (j / N) * Math.PI * 2; const c = Math.cos(a), s = Math.sin(a);
        const z = w * Math.sign(c) * Math.pow(Math.abs(c), 0.55); const y = s > 0 ? t * 0.62 * Math.pow(s, 0.8) : t * 0.38 * -Math.pow(-s, 1.6); r.push([y0 + y, z]); }
      return r; }, (u, j) => { const a = (j / N) * Math.PI * 2; const s = Math.sin(a); return s > 0.12 ? (Math.abs(Math.cos(a)) < 0.06 && u > 0.05 ? rail : white) : s < -0.1 ? red : rail; }, -L / 2);
    // thruster fins near the tail, under the bottom
    const finShape = new THREE.Shape(); finShape.moveTo(0, 0); finShape.lineTo(0.11, 0); finShape.quadraticCurveTo(0.05, -0.05, -0.02, -0.11); finShape.quadraticCurveTo(0.0, -0.05, 0, 0);
    const fg = new THREE.ExtrudeGeometry(finShape, {depth: 0.007, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2}); fg.translate(0, 0, -0.0035);
    const fins = [[-L / 2 + 0.12, 0.13, 0.1], [-L / 2 + 0.12, -0.13, -0.1], [-L / 2 + 0.06, 0, 0]].map(([x, z, ry]) => ({x, z, ry, g: fg}));
    // foot straps: low arcs across the deck (two front, one back)
    const strapAt = (x: number) => { const u = (x + L / 2) / L; const w = width(u) * 0.36, y = rocker(u) + thick(u) * 0.6; return tube([[x, y, -w], [x, y + 0.045, -w * 0.5], [x, y + 0.055, 0], [x, y + 0.045, w * 0.5], [x, y, w]], 0.016, 6); };
    const straps = [strapAt(0.28), strapAt(0.1), strapAt(-0.52)];
    return {geo, fins, straps};
  }, []);
  const deck = pm('board', {vertexColors: true, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.1});
  const finM = pm('fin', {color: '#20242a', roughness: 0.3, clearcoat: 0.8, transmission: 0.0});
  const strapM = pm('strap', {color: '#16181b', roughness: 0.7, sheen: 0.4, sheenColor: new THREE.Color('#556')});
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} material={deck} />
      {fins.map((f, i) => <mesh key={i} geometry={f.g} material={finM} position={[f.x, -0.012, f.z]} rotation={[0, f.ry * 0.08, 0]} />)}
      {straps.map((g, i) => <mesh key={i} geometry={g} material={strapM} />)}
    </group>
  );
};

// ---------------------------------------------------------------- Jet ski (sit-down rescue PWC), bow toward +X, waterline y=0
export const SKI_SEAT: V3 = [-0.02, 0.62, 0];   // where the rider's pelvis sits
export const SKI_TOW: V3 = [-1.55, 0.72, 0];    // tow-rope pylon point (rear of the seat)
export const JetSki: React.FC<{position?: V3; rotation?: V3; throttle?: number}> = ({position = [0, 0, 0], rotation = [0, 0, 0]}) => {
  const parts = useMemo(() => {
    const L = 3.35;
    // hull: deep-V, chines, flared gunwale; bow rises and narrows
    const hullW = (u: number) => 0.6 * (u < 0.62 ? 0.9 + 0.1 * Math.sin((u / 0.62) * Math.PI / 2) : Math.pow(Math.max(0, (1 - u) / 0.38), 0.75) * 0.97 + 0.03);
    const keel = (u: number) => -0.3 + 0.52 * Math.pow(clamp((u - 0.6) / 0.4), 1.7);
    const gun = (u: number) => 0.3 + 0.18 * Math.pow(clamp((u - 0.5) / 0.5), 1.4);
    const white = new THREE.Color('#EDEDEA'), red = new THREE.Color('#B8241A'), dark = new THREE.Color('#25282c');
    const hull = loft(L, 72, (u) => { const w = hullW(u), k = keel(u), g = gun(u);
      return [[k, 0], [k + 0.1, w * 0.4], [k + 0.17, w * 0.84], [k + 0.2, w * 0.95], [0.06, w * 1.0], [g - 0.04, w * 0.98], [g, w * 0.9], [g - 0.06, w * 0.62], [g - 0.06, w * 0.3], [g + 0.02, w * 0.2], [g + 0.02, -w * 0.2], [g - 0.06, -w * 0.3], [g - 0.06, -w * 0.62], [g, -w * 0.9], [g - 0.04, -w * 0.98], [0.06, -w * 1.0], [k + 0.2, -w * 0.95], [k + 0.17, -w * 0.84], [k + 0.1, -w * 0.4]] as [number, number][]; },
      (u, j, y) => (y < -0.02 ? dark : y < 0.13 ? (u > 0.03 ? red : dark) : white), -L / 2);
    // bow cowl (hood): pointed, bulging, from the bars to near the nose
    const cowl = loft(1.25, 30, (u) => { const w = 0.46 * Math.pow(Math.sin(clamp(0.5 + u * 0.5) * Math.PI), 0.8) * (u < 0.1 ? 0.6 + 4 * u : 1), h = 0.22 * Math.pow(Math.sin(clamp(0.08 + u * 0.92) * Math.PI), 0.7) * (1 - 0.5 * u); const r: [number, number][] = [];
      for (let j = 0; j < 16; j++) { const a = (j / 16) * Math.PI * 2; r.push([0.42 + 0.1 * u + (Math.sin(a) > 0 ? h * Math.sin(a) : -0.02), w * Math.cos(a)]); } return r; }, undefined, 0.35);
    // seat: rounded saddle from the cowl back to the stern deck
    const seat = loft(1.45, 24, (u) => { const w = 0.2 + 0.03 * Math.sin(u * Math.PI); const h = 0.15 + 0.04 * Math.sin(u * Math.PI) - 0.04 * u; const r: [number, number][] = [];
      for (let j = 0; j < 18; j++) { const a = (j / 18) * Math.PI * 2; const c = Math.cos(a), s = Math.sin(a); r.push([0.38 + (s > 0 ? h * Math.pow(s, 0.45) : 0), w * Math.sign(c) * Math.pow(Math.abs(c), 0.6)]); } return r; }, undefined, -1.3);
    // handlebar + steering column, grips, mirrors
    const bars = tube([[0.62, 0.78, -0.4], [0.56, 0.84, -0.22], [0.56, 0.86, 0], [0.56, 0.84, 0.22], [0.62, 0.78, 0.4]], 0.018);
    const column = tube([[0.75, 0.6, 0], [0.62, 0.78, 0], [0.56, 0.86, 0]], 0.04);
    return {hull, cowl, seat, bars, column};
  }, []);
  const gel = pm('gel', {vertexColors: true, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06});
  const cowlM = pm('cowl', {color: '#EDEDEA', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05});
  const seatM = pm('seat', {color: '#141517', roughness: 0.62, sheen: 0.5, sheenColor: new THREE.Color('#667')});
  const metal = pm('metal', {color: '#9aa1a8', roughness: 0.25, metalness: 0.9});
  const black = pm('blk', {color: '#121314', roughness: 0.5});
  const sledM = pm('sled', {color: '#E8B21C', roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.2});
  const glass = pm('glass', {color: '#30363c', roughness: 0.05, metalness: 0.2, transmission: 0.0, clearcoat: 1});
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={parts.hull} material={gel} />
      <mesh geometry={parts.cowl} material={cowlM} />
      <mesh geometry={parts.seat} material={seatM} />
      <mesh geometry={parts.column} material={black} />
      <mesh geometry={parts.bars} material={metal} />
      {[-1, 1].map((s) => <mesh key={s} material={black} position={[0.62, 0.78, 0.36 * s]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.024, 0.024, 0.13, 10]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={'m' + s} material={glass} position={[0.82, 0.86, 0.36 * s]} rotation={[0, 0, 0.3]}><boxGeometry args={[0.02, 0.07, 0.13]} /></mesh>)}
      {/* windscreen strip / instrument pod */}
      <mesh material={glass} position={[0.86, 0.73, 0]} rotation={[0, 0, 0.9]}><boxGeometry args={[0.015, 0.14, 0.34]} /></mesh>
      {/* tow pylon */}
      <mesh material={metal} position={[SKI_TOW[0], SKI_TOW[1] - 0.12, 0]}><cylinderGeometry args={[0.03, 0.04, 0.26, 10]} /></mesh>
      {/* jet nozzle */}
      <mesh material={black} position={[-1.72, -0.12, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.12, 0.18, 14]} /></mesh>
      {/* rescue sled towed flat behind the stern */}
      <group position={[-2.55, 0.05, 0]}>
        <mesh material={sledM}><boxGeometry args={[1.5, 0.11, 1.05]} /></mesh>
        <mesh material={black} position={[0, 0.07, 0]}><boxGeometry args={[1.3, 0.02, 0.85]} /></mesh>
        {[-0.45, 0, 0.45].map((x) => [-1, 1].map((s) => <mesh key={x + '' + s} material={black} position={[x, 0.12, 0.47 * s]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.07, 0.014, 6, 12, Math.PI]} /></mesh>))}
        <mesh material={black} position={[0.9, 0.04, 0]}><boxGeometry args={[0.35, 0.05, 0.12]} /></mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- 8-story apartment block (≈26 m), base at y=0, facade facing +Z
export const FLOOR_H = 3.2;
export const Building: React.FC<{position?: V3; rotation?: V3; floors?: number; w?: number; d?: number; litWindows?: number}> = ({position = [0, 0, 0], rotation = [0, 0, 0], floors = 8, w = 18, d = 12, litWindows = 0.12}) => {
  const H = floors * FLOOR_H;
  const tex = useMemo(() => { // weathered render / concrete
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    x.fillStyle = '#c9c3b7'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) { const v = 150 + r() * 70; x.fillStyle = `rgba(${v},${v * 0.97},${v * 0.92},0.18)`; x.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3); }
    for (let i = 0; i < 14; i++) { const gx = r() * 256; const g = x.createLinearGradient(gx, 0, gx, 256); g.addColorStop(0, 'rgba(60,55,50,0.18)'); g.addColorStop(1, 'rgba(60,55,50,0)'); x.fillStyle = g; x.fillRect(gx, 0, 3 + r() * 6, 256); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 6, H / 6); t.colorSpace = THREE.SRGBColorSpace; return t; }, [w, H]);
  const wall = useMemo(() => new THREE.MeshPhysicalMaterial({map: tex, color: '#d8d2c6', roughness: 0.88}), [tex]);
  const slab = pm('slab', {color: '#bdb6aa', roughness: 0.8});
  const glassM = pm('bglass', {color: '#1a232c', roughness: 0.04, metalness: 0.6, clearcoat: 1, envMapIntensity: 1.4});
  const litM = pm('blit', {color: '#2a2418', roughness: 0.2, emissive: new THREE.Color('#ffc67a'), emissiveIntensity: 0.9});
  const rail = pm('brail', {color: '#2b2e31', roughness: 0.4, metalness: 0.7});
  const {win, lit, balc} = useMemo(() => {
    const win: V3[] = [], lit: V3[] = [], balc: V3[] = []; const cols = Math.floor(w / 3); let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) { const x = -w / 2 + (c + 0.5) * (w / cols); const y = f * FLOOR_H + 1.55; (r() < litWindows ? lit : win).push([x, y, d / 2 + 0.02]); if (f > 0 && c % 2 === 0) balc.push([x + w / cols / 2, f * FLOOR_H, d / 2 + 0.6]); }
    // side windows
    for (let f = 0; f < floors; f++) for (let c = 0; c < Math.floor(d / 3); c++) { const z = -d / 2 + (c + 0.5) * (d / Math.floor(d / 3)); (r() < litWindows ? lit : win).push([w / 2 + 0.02, f * FLOOR_H + 1.55, z]); (r() < litWindows ? lit : win).push([-w / 2 - 0.02, f * FLOOR_H + 1.55, z]); }
    return {win, lit, balc};
  }, [floors, w, d, litWindows]);
  const Inst: React.FC<{pts: V3[]; geo: THREE.BufferGeometry; m: THREE.Material; side?: boolean}> = ({pts, geo, m}) => {
    const im = useMemo(() => { const k = new THREE.InstancedMesh(geo, m, Math.max(1, pts.length)); const M4 = new THREE.Matrix4(); const q = new THREE.Quaternion();
      pts.forEach((p, i) => { q.setFromEuler(new THREE.Euler(0, Math.abs(p[0]) > w / 2 ? Math.PI / 2 : 0, 0)); M4.compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1)); k.setMatrixAt(i, M4); }); k.count = pts.length; return k; }, [pts, geo, m]);
    return <primitive object={im} />;
  };
  const winG = useMemo(() => new THREE.BoxGeometry(1.5, 1.7, 0.06), []);
  const balG = useMemo(() => new THREE.BoxGeometry(w / Math.floor(w / 3) * 2 - 0.4, 0.22, 1.2), [w]);
  const balRailG = useMemo(() => new THREE.BoxGeometry(w / Math.floor(w / 3) * 2 - 0.4, 1.0, 0.04), [w]);
  return (
    <group position={position} rotation={rotation}>
      <mesh material={wall} position={[0, H / 2, 0]}><boxGeometry args={[w, H, d]} /></mesh>
      {Array.from({length: floors + 1}, (_, f) => <mesh key={f} material={slab} position={[0, f * FLOOR_H, 0]}><boxGeometry args={[w + 0.3, 0.25, d + 0.3]} /></mesh>)}
      <mesh material={slab} position={[0, H + 0.55, 0]}><boxGeometry args={[w + 0.4, 1.1, d + 0.4]} /></mesh>
      <mesh material={wall} position={[w * 0.2, H + 2.1, -d * 0.15]}><boxGeometry args={[4, 2.6, 4]} /></mesh>
      <Inst pts={win} geo={winG} m={glassM} />
      <Inst pts={lit} geo={winG} m={litM} />
      <Inst pts={balc} geo={balG} m={slab} />
      <Inst pts={balc.map((p) => [p[0], p[1] + 0.6, p[2] + 0.58] as V3)} geo={balRailG} m={rail} />
    </group>
  );
};
