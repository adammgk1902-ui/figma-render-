import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {ZD, ZH, ZM, A1, A2, VX, VR, VZ, CELL, CELL_R, NC,
  sched, rng, frac, lerp, ss, clamp} from './core';

const BLUE = '#3B82F6';
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, repeat = 1) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  return t;
};
const noiseTex = (seed: number, n: number, rmin: number, rmax: number, repeat: number) =>
  canvasTex(512, 512, (x) => {
    const r = rng(seed); x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < n; i++) {
      const px = r() * 512, py = r() * 512, rad = rmin + r() * (rmax - rmin), v = 90 + r() * 80;
      const g = x.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, `rgba(${v},${v},${v},0.55)`); g.addColorStop(1, 'rgba(128,128,128,0)');
      x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
  }, repeat);
const radialTex = (stops: [number, string][]) => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// cold receptors: 5 nerve tubes + glow + pulses + bulbs
export const Nerves: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const res = useMemo(() => {
    const r = rng(31); const curves: THREE.CatmullRomCurve3[] = [];
    for (let i = 0; i < 5; i++) {
      const y0 = -1.35 + i * 0.66 + (r() - 0.5) * 0.15;
      const pts: THREE.Vector3[] = [
        new THREE.Vector3(A2 + 0.014, y0 + 0.12, ZH + 0.18),
        new THREE.Vector3(A2 + 0.014, y0 + 0.04, ZD - 0.35),
        new THREE.Vector3(A2 + 0.014, y0, ZD - 0.03),
        new THREE.Vector3(A2 - 0.05, y0 - 0.02, ZD + 0.014)];
      for (let k = 1; k <= 5; k++) {
        const x = lerp(A2 - 0.1, A1 + 0.08, k / 5);
        pts.push(new THREE.Vector3(x, y0 + Math.sin(k * 1.7 + i) * 0.12 + (r() - 0.5) * 0.06, ZD + 0.014));
      }
      const ye = pts[pts.length - 1].y;
      pts.push(new THREE.Vector3(A1 + 0.016, ye + 0.03, ZD + 0.06),
        new THREE.Vector3(A1 + 0.016, ye + 0.05, ZD + 0.15));
      curves.push(new THREE.CatmullRomCurve3(pts, false, 'centripetal'));
    }
    const core = new THREE.MeshStandardMaterial({color: '#cfe2ff', emissive: BLUE,
      emissiveIntensity: 1.6, roughness: 0.4, transparent: true});
    const glow = new THREE.MeshBasicMaterial({color: BLUE, transparent: true, opacity: 0.25,
      blending: THREE.AdditiveBlending, depthWrite: false});
    const tubes = curves.map((c) => new THREE.TubeGeometry(c, 90, 0.007, 6, false));
    const glows = curves.map((c) => new THREE.TubeGeometry(c, 90, 0.02, 6, false));
    const ends = curves.map((c) => c.getPoint(1));
    const bulbMat = new THREE.MeshStandardMaterial({color: '#e6f0ff', emissive: '#6fb0ff',
      emissiveIntensity: 2, transparent: true});
    const NP = curves.length * 3;
    const pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 3);
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
    const pm = new THREE.PointsMaterial({size: 0.11, vertexColors: true, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false,
      map: radialTex([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(140,190,255,0.9)'],
        [1, 'rgba(59,130,246,0)']])});
    const pulses = new THREE.Points(pg, pm); pulses.frustumCulled = false;
    return {curves, core, glow, tubes, glows, ends, bulbMat, pulses, pp, pc, pm};
  }, []);
  const a = s.nerves; if (a < 0.005) return null;
  res.core.opacity = a; res.glow.opacity = 0.28 * a; res.pm.opacity = a;
  const fade = 1 - 0.55 * ss(0.62, 0.75, p);
  res.curves.forEach((c, i) => { for (let k = 0; k < 3; k++) {
    const j = i * 3 + k; const u = frac(t * 0.5 + i * 0.37 + k / 3);
    const pos = c.getPoint(1 - u);
    res.pp[j * 3] = pos.x; res.pp[j * 3 + 1] = pos.y; res.pp[j * 3 + 2] = pos.z + 0.01;
    const b = Math.sin(Math.PI * clamp(u * 1.2)) * a * fade;
    res.pc[j * 3] = b; res.pc[j * 3 + 1] = b; res.pc[j * 3 + 2] = b;
  } });
  (res.pulses.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  (res.pulses.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  res.bulbMat.emissiveIntensity = 1.5 + 2.5 * Math.abs(Math.sin(t * 3.1));
  res.bulbMat.opacity = a;
  return (<>
    {res.tubes.map((g, i) => <mesh key={'t' + i} geometry={g} material={res.core} />)}
    {res.glows.map((g, i) => <mesh key={'g' + i} geometry={g} material={res.glow} />)}
    {res.ends.map((e, i) => <mesh key={'e' + i} position={e} material={res.bulbMat}
      scale={0.022 + 0.008 * Math.sin(t * 4 + i)}>
      <sphereGeometry args={[1, 12, 10]} /></mesh>)}
    <primitive object={res.pulses} />
  </>);
};

// vessel: lathe rebuilt per frame, localised narrowing, 90 RBCs
const rbcGeo = () => new THREE.LatheGeometry(
  [[0, 0.09], [0.35, 0.12], [0.7, 0.2], [0.92, 0.17], [1, 0],
   [0.92, -0.17], [0.7, -0.2], [0.35, -0.12], [0, -0.09]]
    .map(([x, y]) => new THREE.Vector2(x, y)), 20);
const vesR = (y: number, c: number) => VR * (1 - 0.42 * c * Math.exp(-Math.pow(y / 0.62, 2)));
export const Vessel: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const res = useMemo(() => {
    const toCam = new THREE.Vector3(0.45, 0, 1).normalize();
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(
      toCam.clone().negate(), new THREE.Vector3(VX, 0, VZ + 0.02));
    const wall = new THREE.MeshPhysicalMaterial({color: '#b83a44', roughness: 0.35,
      clearcoat: 0.7, clearcoatRoughness: 0.2, side: THREE.DoubleSide,
      clippingPlanes: [plane], bumpMap: noiseTex(41, 700, 3, 10, 2), bumpScale: 0.8});
    const ringMat = new THREE.MeshStandardMaterial({color: '#d9606b', emissive: '#5a1018',
      emissiveIntensity: 0.3, roughness: 0.4, clippingPlanes: [plane]});
    const ringGeo = new THREE.TorusGeometry(1, 0.018, 8, 48);
    const r = rng(51); const N = 90;
    const cells = new THREE.InstancedMesh(rbcGeo(),
      new THREE.MeshPhysicalMaterial({color: '#c0202c', roughness: 0.42, clearcoat: 0.4,
        emissive: '#3a0306', emissiveIntensity: 0.5}), N);
    cells.frustumCulled = false;
    const cd = Array.from({length: N}, () => ({ph: r(), ang: r() * Math.PI * 2,
      f: Math.sqrt(r()) * 0.75, e: [r() * 6, r() * 6, r() * 6],
      w: [(r() - 0.5) * 1.2, (r() - 0.5) * 1.2]}));
    const geo = new THREE.LatheGeometry(
      [new THREE.Vector2(VR, -2), new THREE.Vector2(VR, 2)], 48);
    return {wall, ringMat, ringGeo, cells, cd, geo, lastC: -1};
  }, []);
  if (!(s.a2 < 1.95 && s.win > 1)) return null;
  const c = s.constrict;
  if (res.lastC !== c) {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 60; i++) { const y = -2 + (4 * i) / 60;
      pts.push(new THREE.Vector2(vesR(y, c), y)); }
    res.geo.dispose(); res.geo = new THREE.LatheGeometry(pts, 48); res.lastC = c;
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(),
    S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
  res.cd.forEach((d, i) => {
    const y = 2 - frac(d.ph + t * 0.55 / 4) * 4;
    const rr = Math.max(0, vesR(y, c) - 0.085) * d.f;
    P.set(VX + Math.cos(d.ang) * rr, y, VZ + Math.sin(d.ang) * rr);
    E.set(d.e[0] + t * d.w[0], d.e[1] + t * d.w[1], d.e[2]); Q.setFromEuler(E);
    const sq = 1 - 0.25 * c * Math.exp(-Math.pow(y / 0.62, 2));
    S.set(0.075 * sq, 0.075, 0.075 * sq); M.compose(P, Q, S);
    res.cells.setMatrixAt(i, M);
  });
  res.cells.instanceMatrix.needsUpdate = true;
  return (<group>
    <mesh geometry={res.geo} material={res.wall} position={[VX, 0, VZ]} />
    {[-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05].map((y, i) => {
      const rr = vesR(y, c) * 1.03;
      return <mesh key={i} geometry={res.ringGeo} material={res.ringMat}
        position={[VX, y, VZ]} rotation={[Math.PI / 2, 0, 0]}
        scale={[rr, rr, 1 + c * 0.6]} />; })}
    <primitive object={res.cells} />
  </group>);
};

// brown fat: noise-displaced blobs, hero opens, mito/lipid/nucleus/heat
const blobGeo = (seed: number, rad: number) => {
  const g0 = new THREE.IcosahedronGeometry(rad, 5);
  g0.deleteAttribute('normal'); g0.deleteAttribute('uv');
  const g = mergeVertices(g0); const r = rng(seed);
  const a = [r() * 6, r() * 6, r() * 6];
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const dd = 1 + 0.05 * Math.sin(n.x * 3 + a[0]) * Math.sin(n.y * 3 + a[1])
      + 0.035 * Math.sin(n.z * 5 + a[2]);
    v.copy(n.multiplyScalar(rad * dd)); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
};
export const FatCells: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const res = useMemo(() => {
    const r = rng(61); const C = new THREE.Vector3(...CELL);
    const plane = new THREE.Plane(NC.clone().negate(), 0);
    const cb = noiseTex(71, 1200, 3, 12, 3);
    const memb = new THREE.MeshPhysicalMaterial({bumpMap: cb, bumpScale: 2, color: '#a8653a',
      roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide,
      clippingPlanes: [plane], sheen: 0.6, sheenColor: new THREE.Color('#ffb37a'),
      emissive: '#ff6a1a', emissiveIntensity: 0});
    const hero = new THREE.Mesh(blobGeo(3, CELL_R), memb); hero.position.copy(C);
    const other = new THREE.MeshPhysicalMaterial({bumpMap: cb, bumpScale: 2, color: '#9c5c36',
      roughness: 0.4, clearcoat: 0.5, sheen: 0.5, sheenColor: new THREE.Color('#ffb37a'),
      emissive: '#ff6a1a', emissiveIntensity: 0});
    const neigh: THREE.Mesh[] = [];
    [[1.42, 0.87, 0.4], [1.5, -0.86, 0.41], [1.38, 1.72, 0.39], [1.52, -1.72, 0.4],
     [1.12, 0.45, 0.28], [1.78, -0.42, 0.3], [1.15, -1.3, 0.3], [1.8, 1.3, 0.3],
     [2.3, 0.35, 0.42], [2.35, -1.2, 0.42], [2.25, 1.45, 0.38], [3.05, -0.3, 0.42],
     [3.1, 1.0, 0.4], [3.0, -1.6, 0.4], [2.7, 2.3, 0.35]].forEach(([x, y, rr], i) => {
      const m = new THREE.Mesh(blobGeo(10 + i, rr), other);
      m.position.set(x, y, ZM + rr * 0.95 - (rr < 0.35 ? 0.05 : 0));
      m.scale.set(1, 1, 0.92); neigh.push(m); });
    const lipMat = new THREE.MeshPhysicalMaterial({color: '#e9c96a', roughness: 0.12,
      clearcoat: 1, transparent: true, opacity: 0.8,
      emissive: '#5a3a08', emissiveIntensity: 0.25});
    const lip: [THREE.Vector3, number][] = [
      [new THREE.Vector3(-0.13, 0.12, -0.05), 0.1], [new THREE.Vector3(0.14, 0.15, -0.08), 0.085],
      [new THREE.Vector3(0.16, -0.12, -0.02), 0.095], [new THREE.Vector3(-0.15, -0.14, -0.1), 0.08],
      [new THREE.Vector3(0, 0.25, -0.15), 0.07], [new THREE.Vector3(-0.24, 0, -0.12), 0.07],
      [new THREE.Vector3(0.02, -0.26, -0.14), 0.065]];
    const nuc = new THREE.MeshPhysicalMaterial({color: '#6c5aa8', roughness: 0.35,
      clearcoat: 0.6, emissive: '#1d1440', emissiveIntensity: 0.4});
    const cristae = canvasTex(64, 256, (x) => { x.fillStyle = '#ffffff';
      x.fillRect(0, 0, 64, 256); x.fillStyle = '#8a8a8a';
      for (let i = 0; i < 256; i += 26) x.fillRect(0, i, 64, 7); });
    cristae.colorSpace = THREE.SRGBColorSpace;
    const mitoMat = new THREE.MeshStandardMaterial({color: '#e8651a', emissive: '#ff5a08',
      emissiveMap: cristae, emissiveIntensity: 1.2, roughness: 0.4});
    const NMI = 26;
    const mito = new THREE.InstancedMesh(
      new THREE.CapsuleGeometry(0.024, 0.075, 4, 12), mitoMat, NMI);
    mito.frustumCulled = false;
    const mpos: THREE.Vector3[] = [];
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1);
    while (mpos.length < NMI) {
      const v = new THREE.Vector3((r() - 0.5) * 0.62, (r() - 0.5) * 0.62, (r() - 0.5) * 0.5 - 0.04);
      if (v.length() > 0.32 || v.length() < 0.06) continue;
      if (lip.some(([c, rr]) => c.distanceTo(v) < rr * 0.8 + 0.035)) continue;
      if (v.distanceTo(new THREE.Vector3(0.02, -0.01, -0.2)) < 0.14) continue;
      mpos.push(v);
    }
    mpos.forEach((v, i) => {
      Q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6));
      M.compose(v.clone().add(C), Q, S); mito.setMatrixAt(i, M); });
    const NH = 220;
    const hp = new Float32Array(NH * 3), hc = new Float32Array(NH * 3);
    const hd = Array.from({length: NH}, () => {
      const o = mpos[Math.floor(r() * NMI)];
      const dd = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
      dd.addScaledVector(NC, 0.6).normalize();
      return {o, d: dd, ph: r(), sp: 0.25 + r() * 0.25}; });
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.BufferAttribute(hp, 3));
    hg.setAttribute('color', new THREE.BufferAttribute(hc, 3));
    const hm = new THREE.PointsMaterial({size: 0.045, vertexColors: true, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false,
      map: radialTex([[0, 'rgba(255,240,210,1)'], [0.3, 'rgba(255,150,60,0.8)'],
        [1, 'rgba(255,100,30,0)']])});
    const heat = new THREE.Points(hg, hm); heat.frustumCulled = false;
    const lineMat = new THREE.MeshBasicMaterial({color: '#ff9a4a', transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false});
    const lines: THREE.TubeGeometry[] = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
      const p0 = C.clone().addScaledVector(dir, CELL_R * 0.98).addScaledVector(NC, 0.06);
      const p1 = C.clone().addScaledVector(dir, 0.75).addScaledVector(NC, 0.25);
      const p2 = C.clone().addScaledVector(dir, 1.05).addScaledVector(NC, 0.7);
      lines.push(new THREE.TubeGeometry(
        new THREE.QuadraticBezierCurve3(p0, p1, p2), 40, 0.0045, 5, false));
    }
    const rimMat = new THREE.MeshBasicMaterial({color: '#ffb070', transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false});
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 6, 80), rimMat);
    rim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), NC);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false,
      map: radialTex([[0, 'rgba(255,170,90,0.55)'], [0.45, 'rgba(255,120,40,0.18)'],
        [1, 'rgba(255,100,30,0)']])}));
    halo.position.copy(C).addScaledVector(NC, 0.05); halo.scale.set(1.9, 1.9, 1);
    return {halo, C, plane, memb, other, hero, neigh, lipMat, lip, nuc, mito, mitoMat,
      heat, hd, hp, hc, lineMat, lines, rim, rimMat};
  }, []);
  if (s.a3 > 1.95 || s.win < 1) return null;
  const k = lerp(CELL_R * 1.15, 0.02, s.open);
  res.plane.constant = res.C.dot(NC) + k;
  const rho = Math.sqrt(Math.max(0, CELL_R * CELL_R - k * k)) * 0.98;
  res.rim.visible = s.open > 0.02;
  res.rim.position.copy(res.C).addScaledVector(NC, k);
  res.rim.scale.set(rho, rho, 1);
  res.rimMat.opacity = 0.9 * ss(0, 0.3, s.open);
  const h = s.heat; const pulse = 0.85 + 0.15 * Math.sin(t * 5);
  res.mitoMat.emissiveIntensity = (0.35 + 1.35 * h) * pulse;
  res.memb.emissiveIntensity = 0.05 + 0.12 * h;
  res.other.emissiveIntensity = 0.08 * h;
  const inside = s.open > 0.01;
  res.heat.visible = h > 0.01;
  if (res.heat.visible) {
    res.hd.forEach((d, i) => {
      const u = frac(d.ph + t * d.sp);
      const pos = d.o.clone().add(res.C).addScaledVector(d.d, u * 1.2);
      res.hp[i * 3] = pos.x; res.hp[i * 3 + 1] = pos.y; res.hp[i * 3 + 2] = pos.z;
      const b = h * Math.sin(Math.PI * u) * 0.9;
      res.hc[i * 3] = b; res.hc[i * 3 + 1] = b; res.hc[i * 3 + 2] = b; });
    (res.heat.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (res.heat.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }
  (res.halo.material as THREE.SpriteMaterial).opacity = 0.5 * h;
  res.lineMat.opacity = 0.32 * h * (0.7 + 0.3 * Math.sin(t * 3)) * (1 - 0.5 * ss(0.88, 1, p));
  return (<group>
    <primitive object={res.hero} />
    {res.neigh.map((m, i) => <primitive key={i} object={m} />)}
    {inside && res.lip.map(([c, rr], i) => (
      <mesh key={'l' + i} material={res.lipMat}
        position={[c.x + CELL[0], c.y + CELL[1], c.z + CELL[2]]}>
        <sphereGeometry args={[rr * 0.8, 20, 14]} /></mesh>))}
    {inside && <mesh material={res.nuc} position={[CELL[0] + 0.02, CELL[1] - 0.01, CELL[2] - 0.2]}>
      <sphereGeometry args={[0.11, 24, 16]} /></mesh>}
    {inside && <primitive object={res.mito} />}
    {res.lines.map((g, i) => <mesh key={'ln' + i} geometry={g} material={res.lineMat} />)}
    <primitive object={res.heat} /><primitive object={res.halo} />
    <primitive object={res.rim} />
    <pointLight position={[CELL[0], CELL[1], CELL[2] + 0.05]} color="#ff8a3d"
      intensity={h * 2.2} distance={2.2} decay={2} />
    <pointLight position={[CELL[0] + 0.1, CELL[1] + 0.3, CELL[2] + 1.2]} color="#ffd2a8"
      intensity={0.6 + 0.6 * s.open} distance={4} decay={2} />
  </group>);
};
