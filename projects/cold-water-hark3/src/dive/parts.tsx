import React, {useMemo, useLayoutEffect} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {R, ZE, ZD, ZH, ZM, ZB, A1, A2, VX, VR, VZ, CELL, CELL_R, NC,
  camAt, sched, rng, frac, lerp, ss, clamp} from './core';

const BG = '#0B0E14', BLUE = '#3B82F6';

// procedural canvas textures
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, repeat = 1) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4;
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
// fresnel water shader (instancing + clipping aware)
const waterMat = (planes?: THREE.Plane[]) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, clipping: !!planes,
  clippingPlanes: planes ?? [], clipIntersection: true,
  uniforms: {uA: {value: 1}, uC: {value: new THREE.Color('#d8ebff')}},
  vertexShader: `#include <common>
#include <clipping_planes_pars_vertex>
varying vec3 vN; varying vec3 vV;
void main(){
  vec4 wp = vec4(position, 1.0);
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp; vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
  #else
    vN = normalize(normalMatrix * normal);
  #endif
  vec4 mvPosition = modelViewMatrix * wp; vV = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`,
  fragmentShader: `#include <common>
#include <clipping_planes_pars_fragment>
uniform float uA; uniform vec3 uC; varying vec3 vN; varying vec3 vV;
void main(){
  #include <clipping_planes_fragment>
  vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, vV));
  float rim = pow(f, 2.2);
  float hl = pow(max(dot(n, normalize(vec3(-0.45, 0.6, 0.65))), 0.0), 60.0)
    + 0.5 * pow(max(dot(n, normalize(vec3(0.6, -0.2, 0.75))), 0.0), 30.0);
  vec3 col = uC * (0.25 + 0.9 * rim) + vec3(hl) + vec3(0.23, 0.51, 0.96) * rim * 0.35;
  gl_FragColor = vec4(col, uA * clamp(0.06 + 0.75 * rim + hl, 0.0, 1.0));
}`,
});

export const Setup: React.FC<{p: number}> = ({p}) => {
  const {gl, scene, camera} = useThree();
  useMemo(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.localClippingEnabled = true; gl.shadowMap.enabled = false;
    scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(BG, 10, 100);
  }, [gl, scene]);
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = tex; (scene as any).environmentIntensity = 0.26;
    return () => { tex.dispose(); pm.dispose(); };
  }, [gl, scene]);
  const c = camAt(p); const cam = camera as THREE.PerspectiveCamera;
  cam.position.copy(c.pos); cam.up.copy(c.up); cam.lookAt(c.look);
  cam.fov = c.fov; cam.near = c.near; cam.far = c.far; cam.updateProjectionMatrix();
  const ins = sched(p).inside; const fog = scene.fog as THREE.Fog;
  fog.near = c.dist * lerp(1.1, 0.75, ins);
  fog.far = c.dist * lerp(4.5, 2.3, ins) + 2;
  gl.toneMappingExposure = 1.05;
  return null;
};

export const Lights: React.FC<{p: number}> = ({p}) => {
  const s = sched(p);
  return (<>
    <hemisphereLight args={[s.inside > 0.5 ? '#e6dcd6' : '#9fb8e8', '#1a1012',
      lerp(0.55, 0.22, s.inside)]} />
    <directionalLight position={[-6, 9, 14]} intensity={lerp(2.1, 2.5, s.inside)} color="#fff3e6" />
    <directionalLight position={[12, 7, -5]}
      intensity={lerp(4.2, 0.45, s.inside) * lerp(1, 0.7, s.warm)} color={BLUE} />
    <directionalLight position={[3, -4, 6]} intensity={0.5} color="#7fa8ff" />
    <directionalLight position={[8, 3, 6]} intensity={lerp(0.2, 1.3, s.inside)} color="#fff6ee" />
  </>);
};

// forearm lathe + window clipping + 700 beads + window rim
const winPlanes = () => [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0),
  new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0),
  new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
  new THREE.Plane(new THREE.Vector3(0, -1, 0), 0),
  new THREE.Plane(new THREE.Vector3(0, 0, -1), R - 5)];
const armR = (y: number) => R * (1 + 0.15 * Math.pow(Math.tanh(y / 55), 3));
export const Arm: React.FC<{p: number}> = ({p}) => {
  const s = sched(p);
  const res = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 90; i++) { const y = -95 + (190 * i) / 90; pts.push(new THREE.Vector2(armR(y), y)); }
    const geo = new THREE.LatheGeometry(pts, 160);
    const planes = winPlanes();
    const mott = canvasTex(512, 512, (x) => { const q = rng(9);
      x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) { const px = q() * 512, py = q() * 512,
        rad = 6 + q() * 40, v = 205 + q() * 50;
        const g = x.createRadialGradient(px, py, 0, px, py, rad);
        g.addColorStop(0, `rgba(${v},${v - 8},${v - 14},0.35)`);
        g.addColorStop(1, 'rgba(240,240,240,0)');
        x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); } }, 6);
    mott.colorSpace = THREE.SRGBColorSpace;
    const skin = new THREE.MeshPhysicalMaterial({map: mott, color: '#bf8064', roughness: 0.42,
      clearcoat: 0.85, clearcoatRoughness: 0.18, sheen: 0.25,
      sheenColor: new THREE.Color('#9cc0ff'), sheenRoughness: 0.5,
      bumpMap: noiseTex(7, 2600, 1.5, 5, 16), bumpScale: 3,
      clippingPlanes: planes, clipIntersection: true});
    const inner = new THREE.MeshStandardMaterial({color: '#3a1418', roughness: 0.9,
      side: THREE.BackSide, clippingPlanes: planes, clipIntersection: true});
    const r = rng(11); const N = 700;
    const hemi = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const beadMat = waterMat(planes);
    const beads = new THREE.InstancedMesh(hemi, beadMat, N); beads.frustumCulled = false;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(),
      S = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < N; i++) {
      const near = i < 420;
      let y = near ? (r() - 0.5) * 14 : (r() - 0.5) * 150;
      const th = near ? (r() - 0.5) * 0.5 : (r() - 0.5) * 1.6;
      if (!near && Math.abs(y) < 14 && Math.abs(th) < 0.4) y += Math.sign(y || 1) * 16;
      const rr = armR(y);
      const rad = near ? 0.03 + Math.pow(r(), 2.2) * 0.22 : 0.15 + Math.pow(r(), 2) * 0.9;
      const nrm = new THREE.Vector3(Math.sin(th), 0, Math.cos(th));
      P.set(Math.sin(th) * rr, y, Math.cos(th) * rr);
      Q.setFromUnitVectors(up, nrm); S.set(rad, rad * 0.55, rad * (0.8 + r() * 0.5));
      M.compose(P, Q, S); beads.setMatrixAt(i, M);
    }
    const sq = new THREE.CurvePath<THREE.Vector3>();
    const c4: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]];
    for (let i = 0; i < 4; i++)
      sq.add(new THREE.LineCurve3(new THREE.Vector3(c4[i][0], c4[i][1], 0),
        new THREE.Vector3(c4[i + 1][0], c4[i + 1][1], 0)));
    const rim = new THREE.Mesh(new THREE.TubeGeometry(sq as any, 64, 0.006, 6, true),
      new THREE.MeshBasicMaterial({color: '#8fc0ff', transparent: true,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false}));
    const bm0: THREE.Matrix4[] = [];
    for (let i = 0; i < N; i++) { const m = new THREE.Matrix4(); beads.getMatrixAt(i, m); bm0.push(m); }
    return {geo, skin, inner, beads, beadMat, planes, rim, bm0, lastK: -1};
  }, []);
  const w = Math.max(1e-4, s.win), wR = Math.max(1e-4, s.winR);
  res.planes[0].constant = -wR; res.planes[1].constant = -w;
  res.planes[2].constant = -w; res.planes[3].constant = -w;
  res.beadMat.uniforms.uA.value = 0.9 * (0.35 + 0.65 * s.water);
  const kN = ss(0.04, 0.13, p);
  if (kN !== res.lastK) {
    const P = new THREE.Vector3(), Q = new THREE.Quaternion(),
      S = new THREE.Vector3(), M = new THREE.Matrix4();
    for (let i = 0; i < 420; i++) { res.bm0[i].decompose(P, Q, S);
      S.multiplyScalar(Math.max(1e-4, kN)); M.compose(P, Q, S); res.beads.setMatrixAt(i, M); }
    res.beads.instanceMatrix.needsUpdate = true; res.lastK = kN;
  }
  const rimOn = s.win > 0.01 ? 1 - ss(0.4, 0.55, p) : 0;
  res.rim.visible = rimOn > 0.01;
  res.rim.scale.set((s.win + s.winR) / 2, s.win, 1);
  res.rim.position.set((s.winR - s.win) / 2, 0, ZE + 0.01);
  (res.rim.material as THREE.MeshBasicMaterial).opacity = rimOn * 0.9;
  return (<>
    <mesh geometry={res.geo} material={res.skin} />
    <mesh geometry={res.geo} material={res.inner} />
    <primitive object={res.beads} /><primitive object={res.rim} />
  </>);
};

// shower water: rain 420, spray 260, mist 160+90
export const Water: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const res = useMemo(() => {
    const r = rng(5);
    const drop = new THREE.SphereGeometry(1, 10, 8);
    const mat = waterMat();
    const NR = 420, NS = 260;
    const rain = new THREE.InstancedMesh(drop, mat, NR); rain.frustumCulled = false;
    const spray = new THREE.InstancedMesh(drop, mat, NS); spray.frustumCulled = false;
    const rd = Array.from({length: NR}, () => ({x: (r() - 0.5) * 60, z: R + 2 + r() * 40,
      y0: r(), sp: 0.55 + r() * 0.5, sz: 0.12 + r() * 0.22}));
    const sd = Array.from({length: NS}, () => ({x: (r() - 0.5) * 10,
      z: R + 0.15 + Math.pow(r(), 1.5) * 6, y0: r(), sp: 0.18 + r() * 0.3,
      sz: 0.025 + r() * 0.07, dx: (r() - 0.5) * 0.6}));
    const mkMist = (n: number, size: number, gen: () => any) => {
      const mp = new Float32Array(n * 3);
      const md = Array.from({length: n}, gen);
      const mg = new THREE.BufferGeometry();
      mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
      const mm = new THREE.PointsMaterial({size, transparent: true, depthWrite: false,
        opacity: 0.5, sizeAttenuation: true,
        map: radialTex([[0, 'rgba(170,205,255,0.55)'], [0.5, 'rgba(120,170,255,0.14)'],
          [1, 'rgba(120,170,255,0)']])});
      const pts = new THREE.Points(mg, mm); pts.frustumCulled = false;
      return {pts, mp, md, mm};
    };
    const mist = mkMist(160, 13, () => ({x: (r() - 0.5) * 70, y: (r() - 0.5) * 120,
      z: R - 2 + r() * 26, v: 0.3 + r()}));
    const mist2 = mkMist(90, 2.2, () => ({x: (r() - 0.5) * 9, y: (r() - 0.5) * 14,
      z: R + 0.3 + r() * 5, v: 0.1 + r() * 0.3}));
    return {rain, spray, rd, sd, mat, mist, mist2};
  }, []);
  const vis = s.water > 0.005;
  res.rain.visible = res.spray.visible = res.mist.pts.visible = res.mist2.pts.visible = vis;
  if (vis) {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(),
      S = new THREE.Vector3(), P = new THREE.Vector3();
    res.rd.forEach((d, i) => { const y = 75 - frac(d.y0 + t * d.sp) * 150;
      P.set(d.x, y, d.z); S.set(d.sz, d.sz * 9, d.sz); M.compose(P, Q, S);
      res.rain.setMatrixAt(i, M); });
    res.sd.forEach((d, i) => { const k = frac(d.y0 + t * d.sp); const y = 7 - k * 14;
      P.set(d.x + d.dx * k, y, d.z); S.set(d.sz, d.sz * 3.2, d.sz); M.compose(P, Q, S);
      res.spray.setMatrixAt(i, M); });
    res.rain.instanceMatrix.needsUpdate = true;
    res.spray.instanceMatrix.needsUpdate = true;
    for (const m of [res.mist, res.mist2]) {
      m.md.forEach((d: any, i: number) => {
        m.mp[i * 3] = d.x + Math.sin(t * 0.3 + i) * 2;
        m.mp[i * 3 + 1] = d.y - t * d.v; m.mp[i * 3 + 2] = d.z; });
      (m.pts.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
    res.mat.uniforms.uA.value = s.water;
    res.mist.mm.opacity = 0.38 * s.water; res.mist2.mm.opacity = 0.45 * s.water;
  }
  return (<><primitive object={res.rain} /><primitive object={res.spray} />
    <primitive object={res.mist.pts} /><primitive object={res.mist2.pts} /></>);
};

// stepped layer block + banded pit walls + glowing step edges
const bandTex = () => canvasTex(64, 512, (x) => {
  const H = ZE - ZB; const yAt = (z: number) => 512 - ((z - ZB) / H) * 512;
  const band = (z0: number, z1: number, c: string) => {
    x.fillStyle = c; x.fillRect(0, yAt(z1), 64, yAt(z0) - yAt(z1)); };
  band(ZB, ZM, '#6e1f2a'); band(ZM, ZH, '#d9b866');
  band(ZH, ZD, '#c9797a'); band(ZD, ZE, '#ecc7ae');
  x.fillStyle = 'rgba(255,255,255,0.25)';
  [ZM, ZH, ZD].forEach((z) => x.fillRect(0, yAt(z) - 1, 64, 2));
});
export const Layers: React.FC<{p: number}> = ({p}) => {
  const s = sched(p);
  const res = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const skinTop = new THREE.MeshPhysicalMaterial({color: '#b97b60', roughness: 0.42,
      clearcoat: 0.85, clearcoatRoughness: 0.18,
      bumpMap: noiseTex(7, 2600, 1.5, 5, 4), bumpScale: 1.2});
    const epiSide = new THREE.MeshStandardMaterial({color: '#f0cfb6', roughness: 0.55,
      bumpMap: noiseTex(21, 900, 4, 14, 3), bumpScale: 0.6});
    const epi = new THREE.Mesh(box, [epiSide, epiSide, epiSide, epiSide, skinTop, epiSide]);
    const derm = new THREE.Mesh(box, new THREE.MeshPhysicalMaterial({color: '#d4726f',
      roughness: 0.5, clearcoat: 0.3, bumpMap: noiseTex(23, 1400, 3, 9, 3), bumpScale: 3.0}));
    const lob = canvasTex(512, 512, (x) => { const q = rng(77);
      x.fillStyle = '#f6e7c0'; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 260; i++) { const px = q() * 512, py = q() * 512, rr = 14 + q() * 18;
        const g = x.createRadialGradient(px, py, rr * 0.2, px, py, rr);
        g.addColorStop(0, 'rgba(255,250,225,0.9)');
        g.addColorStop(0.8, 'rgba(240,215,150,0.6)');
        g.addColorStop(1, 'rgba(190,150,80,0.9)');
        x.fillStyle = g; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill(); } }, 1);
    lob.colorSpace = THREE.SRGBColorSpace; lob.repeat.set(1.4, 3.5);
    const hypo = new THREE.Mesh(box, new THREE.MeshPhysicalMaterial({map: lob, color: '#e8c56e',
      roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25,
      bumpMap: noiseTex(22, 500, 10, 30, 2), bumpScale: 2.5}));
    const musc = new THREE.Mesh(box, new THREE.MeshStandardMaterial({color: '#7a2532',
      roughness: 0.6, bumpScale: 1.5,
      bumpMap: canvasTex(256, 256, (x) => { x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 256; i += 6) { x.fillStyle = i % 12 ? '#9a9a9a' : '#606060';
          x.fillRect(0, i, 256, 3); } }, 4)}));
    const band = bandTex();
    band.colorSpace = THREE.SRGBColorSpace;
    band.wrapS = band.wrapT = THREE.ClampToEdgeWrapping; band.repeat.set(1, 1);
    const shellCut = new THREE.Plane(new THREE.Vector3(-0.112, 0, -1).normalize(),
      (R - 0.07 + 0.224) / Math.hypot(0.112, 1));
    const wallMat = new THREE.MeshStandardMaterial({map: band, roughness: 0.6,
      side: THREE.DoubleSide, clippingPlanes: [shellCut]});
    const wallGeo = new THREE.PlaneGeometry(1, 1);
    const wN = new THREE.Mesh(wallGeo, wallMat), wS = new THREE.Mesh(wallGeo, wallMat),
      wE = new THREE.Mesh(wallGeo, wallMat);
    const edgeMat = new THREE.MeshBasicMaterial({color: '#cfe1ff', transparent: true,
      opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false});
    const edgeGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 6);
    const edges = [0, 1, 2].map(() => new THREE.Mesh(edgeGeo, edgeMat));
    return {epi, derm, hypo, musc, wN, wS, wE, edges, edgeMat};
  }, []);
  const w = s.win, wR = s.winR; const on = w > 0.01;
  const place = (m: THREE.Mesh, x0: number, x1: number, z0: number, z1: number) => {
    const wd = x1 - x0; m.visible = on && wd > 0.002;
    m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    m.scale.set(Math.max(wd, 1e-3), 2 * w, z1 - z0);
  };
  place(res.epi, -w, s.a1, ZD, ZE); place(res.derm, -w, s.a2, ZH, ZD);
  place(res.hypo, -w, s.a3, ZM, ZH); place(res.musc, -w, wR, ZB, ZM);
  const H = ZE - ZB, zc = (ZE + ZB) / 2;
  [res.wN, res.wS].forEach((m, i) => { m.visible = on;
    m.position.set((wR - w) / 2, i ? -w : w, zc);
    m.rotation.set(Math.PI / 2, 0, 0); m.scale.set(w + wR, H, 1); });
  res.wE.visible = on; res.wE.position.set(wR, 0, zc);
  res.wE.rotation.set(0, -Math.PI / 2, -Math.PI / 2); res.wE.scale.set(2 * w, H, 1);
  const eA = 1 - ss(0.5, 0.62, p);
  [[s.a1, ZE], [s.a2, ZD], [s.a3, ZH]].forEach(([x, z], i) => { const m = res.edges[i];
    m.visible = on && x < w - 0.05 && eA > 0.01;
    m.position.set(x, 0, z); m.scale.set(1, 2 * w, 1); });
  res.edgeMat.opacity = 0.85 * eA;
  return (<>{res.edges.map((m, i) => <primitive key={'e' + i} object={m} />)}
    <primitive object={res.epi} /><primitive object={res.derm} />
    <primitive object={res.hypo} /><primitive object={res.musc} />
    <primitive object={res.wN} /><primitive object={res.wS} /><primitive object={res.wE} /></>);
};
