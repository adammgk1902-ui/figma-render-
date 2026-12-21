// DeepDive 3D parts (React Three Fiber, rendered by @remotion/three). All motion from p (progress) and t (seconds).
import React, {useMemo, useLayoutEffect} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {R, ZE, ZD, ZH, ZM, ZB, A1, A2, VX, VR, VZ, CELL, CELL_R, NC, camAt, sched, rng, frac, lerp, ss, clamp} from './ddcore';

const BG = '#0B0E14';
const BLUE = '#3B82F6';

// ---------- procedural textures ----------
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, repeat = 1) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4; return t;
};
const noiseTex = (seed: number, n: number, rmin: number, rmax: number, repeat: number) => canvasTex(512, 512, (x) => {
  const r = rng(seed); x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) { const px = r() * 512, py = r() * 512, rad = rmin + r() * (rmax - rmin), v = 90 + r() * 80;
    const g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, `rgba(${v},${v},${v},0.55)`); g.addColorStop(1, 'rgba(128,128,128,0)'); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
}, repeat);
const radialTex = (stops: [number, string][]) => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// water: fresnel droplet shader (clear centre, bright rim, a sharp highlight), works with InstancedMesh and clipping
const waterMat = (planes?: THREE.Plane[]) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, clipping: !!planes, clippingPlanes: planes ?? [], clipIntersection: true,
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
  float hl = pow(max(dot(n, normalize(vec3(-0.45, 0.6, 0.65))), 0.0), 60.0) + 0.5 * pow(max(dot(n, normalize(vec3(0.6, -0.2, 0.75))), 0.0), 30.0);
  vec3 col = uC * (0.25 + 0.9 * rim) + vec3(hl) + vec3(0.23, 0.51, 0.96) * rim * 0.35;
  gl_FragColor = vec4(col, uA * clamp(0.06 + 0.75 * rim + hl, 0.0, 1.0));
}`,
});

// ---------- renderer setup, environment, camera ----------
export const Setup: React.FC<{p: number}> = ({p}) => {
  const {gl, scene, camera} = useThree();
  useMemo(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.localClippingEnabled = true; gl.shadowMap.enabled = false;
    scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(BG, 10, 100);
  }, [gl, scene]);
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl); const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = tex; (scene as any).environmentIntensity = 0.26;
    return () => { tex.dispose(); pm.dispose(); };
  }, [gl, scene]);
  const c = camAt(p); const cam = camera as THREE.PerspectiveCamera;
  cam.position.copy(c.pos); cam.up.copy(c.up); cam.lookAt(c.look);
  cam.fov = c.fov; cam.near = c.near; cam.far = c.far; cam.updateProjectionMatrix();
  const ins = sched(p).inside; const fog = scene.fog as THREE.Fog; fog.near = c.dist * lerp(1.1, 0.75, ins); fog.far = c.dist * lerp(4.5, 2.3, ins) + 2;
  gl.toneMappingExposure = 1.05;
  return null;
};

export const Lights: React.FC<{p: number}> = ({p}) => {
  const s = sched(p);
  return (<>
    <hemisphereLight args={[s.inside > 0.5 ? '#e6dcd6' : '#9fb8e8', '#1a1012', lerp(0.55, 0.22, s.inside)]} />
    <directionalLight position={[-6, 9, 14]} intensity={lerp(2.1, 2.5, s.inside)} color={'#fff3e6'} />
    {/* blue rim from behind-right: catches the arm silhouette and the cut faces */}
    <directionalLight position={[12, 7, -5]} intensity={lerp(4.2, 0.45, s.inside) * lerp(1, 0.7, s.warm)} color={BLUE} />
    <directionalLight position={[3, -4, 6]} intensity={0.5} color={'#7fa8ff'} />
    {/* neutral fill from +x so the cut faces show their true layer colours */}
    <directionalLight position={[8, 3, 6]} intensity={lerp(0.2, 1.3, s.inside)} color={'#fff6ee'} />
  </>);
};

// ---------- the forearm (huge, so the skin window is nearly flat) ----------
const winPlanes = () => [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0),
  new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), R - 5)];
const setWin = (pl: THREE.Plane[], w: number, wR: number) => { pl[0].constant = -wR; pl[1].constant = -w; pl[2].constant = -w; pl[3].constant = -w; };
const armR = (y: number) => R * (1 + 0.15 * Math.pow(Math.tanh(y / 55), 3) - 0.02 * Math.pow(Math.tanh(y / 30), 2) * 0);

export const Arm: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const res = useMemo(() => {
    const pts: THREE.Vector2[] = []; for (let i = 0; i <= 90; i++) { const y = -95 + (190 * i) / 90; pts.push(new THREE.Vector2(armR(y), y)); }
    const geo = new THREE.LatheGeometry(pts, 160);
    const planes = winPlanes();
    const bump = noiseTex(7, 2600, 1.5, 5, 16);
    const mott = canvasTex(512, 512, (x) => { const q = rng(9); x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) { const px = q() * 512, py = q() * 512, rad = 6 + q() * 40, v = 205 + q() * 50; const g = x.createRadialGradient(px, py, 0, px, py, rad);
        g.addColorStop(0, `rgba(${v},${v - 8},${v - 14},0.35)`); g.addColorStop(1, 'rgba(240,240,240,0)'); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); } }, 6);
    mott.colorSpace = THREE.SRGBColorSpace;
    const skin = new THREE.MeshPhysicalMaterial({map: mott, color: '#bf8064', roughness: 0.42, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.18,
      sheen: 0.25, sheenColor: new THREE.Color('#9cc0ff'), sheenRoughness: 0.5, bumpMap: bump, bumpScale: 3, clippingPlanes: planes, clipIntersection: true});
    const inner = new THREE.MeshStandardMaterial({color: '#3a1418', roughness: 0.9, side: THREE.BackSide, clippingPlanes: planes, clipIntersection: true});
    // water beads on the skin
    const r = rng(11); const N = 700; const hemi = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const beadMat = waterMat(planes);
    const beads = new THREE.InstancedMesh(hemi, beadMat, N); beads.frustumCulled = false;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < N; i++) {
      const near = i < 420; let y = near ? (r() - 0.5) * 14 : (r() - 0.5) * 150;
      const th = near ? (r() - 0.5) * 0.5 : (r() - 0.5) * 1.6; if (!near && Math.abs(y) < 14 && Math.abs(th) < 0.4) y += Math.sign(y || 1) * 16; const rr = armR(y);
      const rad = near ? 0.03 + Math.pow(r(), 2.2) * 0.22 : 0.15 + Math.pow(r(), 2) * 0.9;
      const nrm = new THREE.Vector3(Math.sin(th), 0, Math.cos(th));
      P.set(Math.sin(th) * rr, y, Math.cos(th) * rr); Q.setFromUnitVectors(up, nrm); S.set(rad, rad * 0.55, rad * (0.8 + r() * 0.5)); M.compose(P, Q, S); beads.setMatrixAt(i, M);
    }
    // glowing rim around the peeled window (unit square, scaled by win)
    const sq = new THREE.CurvePath<THREE.Vector3>(); const c4: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]];
    for (let i = 0; i < 4; i++) sq.add(new THREE.LineCurve3(new THREE.Vector3(c4[i][0], c4[i][1], 0), new THREE.Vector3(c4[i + 1][0], c4[i + 1][1], 0)));
    const rim = new THREE.Mesh(new THREE.TubeGeometry(sq as any, 64, 0.006, 6, true), new THREE.MeshBasicMaterial({color: '#8fc0ff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false}));
    const bm0: THREE.Matrix4[] = []; for (let i = 0; i < N; i++) { const m = new THREE.Matrix4(); beads.getMatrixAt(i, m); bm0.push(m); }
    return {geo, skin, inner, beads, beadMat, planes, rim, bm0, lastK: -1};
  }, []);
  setWin(res.planes, Math.max(1e-4, s.win), Math.max(1e-4, s.winR));
  res.beadMat.uniforms.uA.value = 0.9 * (0.35 + 0.65 * s.water);
  const kN = ss(0.04, 0.13, p);
  if (kN !== res.lastK) { const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4();
    for (let i = 0; i < 420; i++) { res.bm0[i].decompose(P, Q, S); S.multiplyScalar(Math.max(1e-4, kN)); M.compose(P, Q, S); res.beads.setMatrixAt(i, M); }
    res.beads.instanceMatrix.needsUpdate = true; res.lastK = kN; }
  const rimOn = s.win > 0.01 ? (1 - ss(0.4, 0.55, p)) : 0;
  res.rim.visible = rimOn > 0.01; res.rim.scale.set((s.win + s.winR) / 2, s.win, 1); res.rim.position.set((s.winR - s.win) / 2, 0, ZE + 0.01);
  (res.rim.material as THREE.MeshBasicMaterial).opacity = rimOn * 0.9;
  return (<>
    <mesh geometry={res.geo} material={res.skin} />
    <mesh geometry={res.geo} material={res.inner} />
    <primitive object={res.beads} />
    <primitive object={res.rim} />
  </>);
};

// ---------- shower water: falling streaks, fine spray, frost-blue mist ----------
export const Water: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const res = useMemo(() => {
    const r = rng(5);
    const drop = new THREE.SphereGeometry(1, 10, 8);
    const mat = waterMat();
    const NR = 420, NS = 260;
    const rain = new THREE.InstancedMesh(drop, mat, NR); rain.frustumCulled = false;
    const spray = new THREE.InstancedMesh(drop, mat, NS); spray.frustumCulled = false;
    const rd = Array.from({length: NR}, () => ({x: (r() - 0.5) * 60, z: R + 2 + r() * 40, y0: r(), sp: 0.55 + r() * 0.5, sz: 0.12 + r() * 0.22}));
    const sd = Array.from({length: NS}, () => ({x: (r() - 0.5) * 10, z: R + 0.15 + Math.pow(r(), 1.5) * 6, y0: r(), sp: 0.18 + r() * 0.3, sz: 0.025 + r() * 0.07, dx: (r() - 0.5) * 0.6}));
    // mist sprites
    const NM = 160; const mp = new Float32Array(NM * 3); const md = Array.from({length: NM}, () => ({x: (r() - 0.5) * 70, y: (r() - 0.5) * 120, z: R - 2 + r() * 26, v: 0.3 + r()}));
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    const mm = new THREE.PointsMaterial({size: 13, map: radialTex([[0, 'rgba(170,205,255,0.55)'], [0.5, 'rgba(120,170,255,0.14)'], [1, 'rgba(120,170,255,0)']]), transparent: true, depthWrite: false, opacity: 0.5, sizeAttenuation: true});
    const mist = new THREE.Points(mg, mm); mist.frustumCulled = false;
    const NM2 = 90; const mp2 = new Float32Array(NM2 * 3); const md2 = Array.from({length: NM2}, () => ({x: (r() - 0.5) * 9, y: (r() - 0.5) * 14, z: R + 0.3 + r() * 5, v: 0.1 + r() * 0.3}));
    const mg2 = new THREE.BufferGeometry(); mg2.setAttribute('position', new THREE.BufferAttribute(mp2, 3));
    const mm2 = mm.clone(); mm2.size = 2.2; const mist2 = new THREE.Points(mg2, mm2); mist2.frustumCulled = false;
    return {rain, spray, rd, sd, mat, mist, mp, md, mm, mist2, mp2, md2, mm2};
  }, []);
  const vis = s.water > 0.005;
  res.rain.visible = res.spray.visible = res.mist.visible = res.mist2.visible = vis;
  if (vis) {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
    res.rd.forEach((d, i) => { const y = 75 - frac(d.y0 + t * d.sp) * 150; P.set(d.x, y, d.z); S.set(d.sz, d.sz * 9, d.sz); M.compose(P, Q, S); res.rain.setMatrixAt(i, M); });
    res.sd.forEach((d, i) => { const k = frac(d.y0 + t * d.sp); const y = 7 - k * 14; P.set(d.x + d.dx * k, y, d.z); S.set(d.sz, d.sz * 3.2, d.sz); M.compose(P, Q, S); res.spray.setMatrixAt(i, M); });
    res.rain.instanceMatrix.needsUpdate = true; res.spray.instanceMatrix.needsUpdate = true;
    res.md.forEach((d, i) => { res.mp[i * 3] = d.x + Math.sin(t * 0.3 + i) * 2; res.mp[i * 3 + 1] = d.y - t * d.v; res.mp[i * 3 + 2] = d.z; });
    res.md2.forEach((d, i) => { res.mp2[i * 3] = d.x + Math.sin(t * 0.4 + i) * 0.3; res.mp2[i * 3 + 1] = d.y - t * d.v; res.mp2[i * 3 + 2] = d.z; });
    (res.mist.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true; (res.mist2.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    res.mat.uniforms.uA.value = s.water; res.mm.opacity = 0.38 * s.water; res.mm2.opacity = 0.45 * s.water;
  }
  return (<><primitive object={res.rain} /><primitive object={res.spray} /><primitive object={res.mist} /><primitive object={res.mist2} /></>);
};

// ---------- the skin layers: a stepped cutaway block that grows with the peeled window ----------
const bandTex = () => canvasTex(64, 512, (x) => {
  // vertical bands bottom->top: muscle, hypodermis, dermis, epidermis (heights match ZB..ZE)
  const H = ZE - ZB; const yAt = (z: number) => 512 - ((z - ZB) / H) * 512;
  const band = (z0: number, z1: number, c: string) => { x.fillStyle = c; x.fillRect(0, yAt(z1), 64, yAt(z0) - yAt(z1)); };
  band(ZB, ZM, '#6e1f2a'); band(ZM, ZH, '#d9b866'); band(ZH, ZD, '#c9797a'); band(ZD, ZE, '#ecc7ae');
  x.fillStyle = 'rgba(255,255,255,0.25)'; [ZM, ZH, ZD].forEach((z) => x.fillRect(0, yAt(z) - 1, 64, 2));
});
export const Layers: React.FC<{p: number}> = ({p}) => {
  const s = sched(p);
  const res = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const n1 = noiseTex(21, 900, 4, 14, 3), n2 = noiseTex(22, 500, 10, 30, 2), n3 = noiseTex(23, 1400, 3, 9, 3);
    const skinTop = new THREE.MeshPhysicalMaterial({color: '#b97b60', roughness: 0.42, clearcoat: 0.85, clearcoatRoughness: 0.18, bumpMap: noiseTex(7, 2600, 1.5, 5, 4), bumpScale: 1.2});
    const epiSide = new THREE.MeshStandardMaterial({color: '#f0cfb6', roughness: 0.55, bumpMap: n1, bumpScale: 0.6});
    const epi = new THREE.Mesh(box, [epiSide, epiSide, epiSide, epiSide, skinTop, epiSide]);
    const derm = new THREE.Mesh(box, new THREE.MeshPhysicalMaterial({color: '#d4726f', roughness: 0.5, clearcoat: 0.3, bumpMap: n3, bumpScale: 3.0}));
    const lob = canvasTex(512, 512, (x) => { const q = rng(77); x.fillStyle = '#f6e7c0'; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 260; i++) { const px = q() * 512, py = q() * 512, rr = 14 + q() * 18; const g = x.createRadialGradient(px, py, rr * 0.2, px, py, rr);
        g.addColorStop(0, 'rgba(255,250,225,0.9)'); g.addColorStop(0.8, 'rgba(240,215,150,0.6)'); g.addColorStop(1, 'rgba(190,150,80,0.9)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill(); } }, 1);
    lob.colorSpace = THREE.SRGBColorSpace; lob.repeat.set(1.4, 3.5);
    const hypo = new THREE.Mesh(box, new THREE.MeshPhysicalMaterial({map: lob, color: '#e8c56e', roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25, bumpMap: n2, bumpScale: 2.5}));
    const musc = new THREE.Mesh(box, new THREE.MeshStandardMaterial({color: '#7a2532', roughness: 0.6, bumpMap: canvasTex(256, 256, (x) => { x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 256; i += 6) { x.fillStyle = i % 12 ? '#9a9a9a' : '#606060'; x.fillRect(0, i, 256, 3); } }, 4), bumpScale: 1.5}));
    const band = bandTex();
    const shellCut = new THREE.Plane(new THREE.Vector3(-0.112, 0, -1).normalize(), (R - 0.07 + 0.224) / Math.hypot(0.112, 1)); // ≈ the arm surface for x > 2
    const wallMat = new THREE.MeshStandardMaterial({map: band, roughness: 0.6, side: THREE.DoubleSide, clippingPlanes: [shellCut]});
    band.colorSpace = THREE.SRGBColorSpace; band.wrapS = band.wrapT = THREE.ClampToEdgeWrapping; band.repeat.set(1, 1);
    const wallGeo = new THREE.PlaneGeometry(1, 1);
    const wN = new THREE.Mesh(wallGeo, wallMat), wS = new THREE.Mesh(wallGeo, wallMat), wE = new THREE.Mesh(wallGeo, wallMat);
    const edgeMat = new THREE.MeshBasicMaterial({color: '#cfe1ff', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false});
    const edgeGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 6);
    const edges = [0, 1, 2].map(() => new THREE.Mesh(edgeGeo, edgeMat));
    return {epi, derm, hypo, musc, wN, wS, wE, edges, edgeMat};
  }, []);
  const w = s.win, wR = s.winR; const on = w > 0.01;
  const place = (m: THREE.Mesh, x0: number, x1: number, z0: number, z1: number) => {
    const wd = x1 - x0; m.visible = on && wd > 0.002;
    m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.scale.set(Math.max(wd, 1e-3), 2 * w, z1 - z0);
  };
  place(res.epi, -w, s.a1, ZD, ZE); place(res.derm, -w, s.a2, ZH, ZD); place(res.hypo, -w, s.a3, ZM, ZH); place(res.musc, -w, wR, ZB, ZM);
  // pit walls (banded cross-section faces) at the window edges
  const H = ZE - ZB, zc = (ZE + ZB) / 2;
  [res.wN, res.wS].forEach((m, i) => { m.visible = on; m.position.set((wR - w) / 2, i ? -w : w, zc); m.rotation.set(Math.PI / 2, 0, 0); m.scale.set(w + wR, H, 1); });
  res.wE.visible = on; res.wE.position.set(wR, 0, zc); res.wE.rotation.set(0, -Math.PI / 2, -Math.PI / 2); res.wE.scale.set(2 * w, H, 1);
  // glowing step edges (top outer edge of each layer)
  const eA = 1 - ss(0.5, 0.62, p);
  [[s.a1, ZE], [s.a2, ZD], [s.a3, ZH]].forEach(([x, z], i) => { const m = res.edges[i]; m.visible = on && x < w - 0.05 && eA > 0.01; m.position.set(x, 0, z); m.scale.set(1, 2 * w, 1); });
  res.edgeMat.opacity = 0.85 * eA;
  return (<>{res.edges.map((m, i) => <primitive key={'e' + i} object={m} />)}<primitive object={res.epi} /><primitive object={res.derm} /><primitive object={res.hypo} /><primitive object={res.musc} />
    <primitive object={res.wN} /><primitive object={res.wS} /><primitive object={res.wE} /></>);
};

// ---------- cold receptors: nerve fibres over the dermis, blue pulses running from the endings inward ----------
export const Nerves: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const res = useMemo(() => {
    const r = rng(31); const curves: THREE.CatmullRomCurve3[] = [];
    for (let i = 0; i < 5; i++) {
      const y0 = -1.35 + i * 0.66 + (r() - 0.5) * 0.15; const pts: THREE.Vector3[] = [];
      pts.push(new THREE.Vector3(A2 + 0.014, y0 + 0.12, ZH + 0.18), new THREE.Vector3(A2 + 0.014, y0 + 0.04, ZD - 0.35), new THREE.Vector3(A2 + 0.014, y0, ZD - 0.03), new THREE.Vector3(A2 - 0.05, y0 - 0.02, ZD + 0.014));
      const n = 5; for (let k = 1; k <= n; k++) { const x = lerp(A2 - 0.1, A1 + 0.08, k / n); pts.push(new THREE.Vector3(x, y0 + Math.sin(k * 1.7 + i) * 0.12 + (r() - 0.5) * 0.06, ZD + 0.014)); }
      const ye = pts[pts.length - 1].y; pts.push(new THREE.Vector3(A1 + 0.016, ye + 0.03, ZD + 0.06), new THREE.Vector3(A1 + 0.016, ye + 0.05, ZD + 0.15));
      curves.push(new THREE.CatmullRomCurve3(pts, false, 'centripetal'));
    }
    const core = new THREE.MeshStandardMaterial({color: '#cfe2ff', emissive: BLUE, emissiveIntensity: 1.6, roughness: 0.4, transparent: true});
    const glow = new THREE.MeshBasicMaterial({color: BLUE, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false});
    const tubes = curves.map((c) => new THREE.TubeGeometry(c, 90, 0.007, 6, false));
    const glows = curves.map((c) => new THREE.TubeGeometry(c, 90, 0.02, 6, false));
    const ends = curves.map((c) => c.getPoint(1));
    const bulbMat = new THREE.MeshStandardMaterial({color: '#e6f0ff', emissive: '#6fb0ff', emissiveIntensity: 2, transparent: true});
    const NP = curves.length * 3; const pp = new Float32Array(NP * 3); const pc = new Float32Array(NP * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
    const pm = new THREE.PointsMaterial({size: 0.11, map: radialTex([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(140,190,255,0.9)'], [1, 'rgba(59,130,246,0)']]), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false});
    const pulses = new THREE.Points(pg, pm); pulses.frustumCulled = false;
    return {curves, core, glow, tubes, glows, ends, bulbMat, pulses, pp, pc, pm};
  }, []);
  const a = s.nerves; if (a < 0.005) return null;
  res.core.opacity = a; res.glow.opacity = 0.28 * a; res.pm.opacity = a;
  const fade = 1 - 0.55 * ss(0.62, 0.75, p);
  let flash = 0;
  res.curves.forEach((c, i) => { for (let k = 0; k < 3; k++) {
    const j = i * 3 + k; const u = frac(t * 0.5 + i * 0.37 + k / 3); const pos = c.getPoint(1 - u);
    res.pp[j * 3] = pos.x; res.pp[j * 3 + 1] = pos.y; res.pp[j * 3 + 2] = pos.z + 0.01;
    const b = Math.sin(Math.PI * clamp(u * 1.2)) * a * fade; res.pc[j * 3] = b; res.pc[j * 3 + 1] = b; res.pc[j * 3 + 2] = b;
    if (u < 0.12) flash = Math.max(flash, 1 - u / 0.12);
  } });
  (res.pulses.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true; (res.pulses.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  res.bulbMat.emissiveIntensity = 1.5 + 2.5 * Math.abs(Math.sin(t * 3.1)); res.bulbMat.opacity = a;
  return (<>
    {res.tubes.map((g, i) => <mesh key={'t' + i} geometry={g} material={res.core} />)}
    {res.glows.map((g, i) => <mesh key={'g' + i} geometry={g} material={res.glow} />)}
    {res.ends.map((e, i) => <mesh key={'e' + i} position={e} material={res.bulbMat} scale={0.022 + 0.008 * Math.sin(t * 4 + i)}><sphereGeometry args={[1, 12, 10]} /></mesh>)}
    <primitive object={res.pulses} />
  </>);
};

// ---------- the blood vessel: wall cut open toward the camera, narrows; red cells stream ----------
const rbcGeo = () => {
  const pts = [[0, 0.09], [0.35, 0.12], [0.7, 0.2], [0.92, 0.17], [1, 0], [0.92, -0.17], [0.7, -0.2], [0.35, -0.12], [0, -0.09]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 20);
};
const vesR = (y: number, c: number) => VR * (1 - 0.42 * c * Math.exp(-Math.pow(y / 0.62, 2)));
export const Vessel: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const res = useMemo(() => {
    const toCam = new THREE.Vector3(0.45, 0.0, 1).normalize();
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(toCam.clone().negate(), new THREE.Vector3(VX, 0, VZ + 0.02));
    const wall = new THREE.MeshPhysicalMaterial({color: '#b83a44', roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.2, side: THREE.DoubleSide, clippingPlanes: [plane], bumpMap: noiseTex(41, 700, 3, 10, 2), bumpScale: 0.8});
    const ringMat = new THREE.MeshStandardMaterial({color: '#d9606b', emissive: '#5a1018', emissiveIntensity: 0.3, roughness: 0.4, clippingPlanes: [plane]});
    const ringGeo = new THREE.TorusGeometry(1, 0.018, 8, 48);
    const r = rng(51); const N = 90;
    const cells = new THREE.InstancedMesh(rbcGeo(), new THREE.MeshPhysicalMaterial({color: '#c0202c', roughness: 0.42, clearcoat: 0.4, emissive: '#3a0306', emissiveIntensity: 0.5}), N);
    cells.frustumCulled = false;
    const cd = Array.from({length: N}, () => ({ph: r(), ang: r() * Math.PI * 2, f: Math.sqrt(r()) * 0.75, e: [r() * 6, r() * 6, r() * 6], w: [(r() - 0.5) * 1.2, (r() - 0.5) * 1.2]}));
    const geo = new THREE.LatheGeometry([new THREE.Vector2(VR, -2), new THREE.Vector2(VR, 2)], 48);
    return {wall, ringMat, ringGeo, cells, cd, geo, lastC: -1};
  }, []);
  const vis = s.a2 < 1.95 && s.win > 1;
  if (!vis) return null;
  const c = s.constrict;
  if (res.lastC !== c) {
    const pts: THREE.Vector2[] = []; for (let i = 0; i <= 60; i++) { const y = -2 + (4 * i) / 60; pts.push(new THREE.Vector2(vesR(y, c), y)); }
    res.geo.dispose(); res.geo = new THREE.LatheGeometry(pts, 48); res.lastC = c;
  }
  const geo = res.geo;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
  res.cd.forEach((d, i) => {
    const v = 0.55; const y = 2 - frac(d.ph + t * v / 4) * 4; const rr = Math.max(0, vesR(y, c) - 0.085) * d.f;
    P.set(VX + Math.cos(d.ang) * rr, y, VZ + Math.sin(d.ang) * rr);
    E.set(d.e[0] + t * d.w[0], d.e[1] + t * d.w[1], d.e[2]); Q.setFromEuler(E);
    const sq = 1 - 0.25 * c * Math.exp(-Math.pow(y / 0.62, 2)); S.set(0.075 * sq, 0.075, 0.075 * sq); M.compose(P, Q, S); res.cells.setMatrixAt(i, M);
  });
  res.cells.instanceMatrix.needsUpdate = true;
  const rings = [-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05];
  return (<group>
    <mesh geometry={geo} material={res.wall} position={[VX, 0, VZ]} />
    {rings.map((y, i) => { const rr = vesR(y, c) * 1.03; return <mesh key={i} geometry={res.ringGeo} material={res.ringMat} position={[VX, y, VZ]} rotation={[Math.PI / 2, 0, 0]} scale={[rr, rr, 1 + c * 0.6]} />; })}
    <primitive object={res.cells} />
  </group>);
};

// ---------- brown fat cells; the hero cell opens: lipid droplets, nucleus, glowing mitochondria, heat drifting out ----------
const blobGeo = (seed: number, rad: number) => {
  const g0 = new THREE.IcosahedronGeometry(rad, 5); g0.deleteAttribute('normal'); g0.deleteAttribute('uv'); const g = mergeVertices(g0); const r = rng(seed); const a = [r() * 6, r() * 6, r() * 6];
  const p = g.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const d = 1 + 0.05 * Math.sin(n.x * 3 + a[0]) * Math.sin(n.y * 3 + a[1]) + 0.035 * Math.sin(n.z * 5 + a[2]); v.copy(n.multiplyScalar(rad * d)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};
export const FatCells: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const res = useMemo(() => {
    const r = rng(61); const C = new THREE.Vector3(...CELL);
    const plane = new THREE.Plane(NC.clone().negate(), 0);
    const cb = noiseTex(71, 1200, 3, 12, 3);
    const memb = new THREE.MeshPhysicalMaterial({bumpMap: cb, bumpScale: 2, color: '#a8653a', roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide, clippingPlanes: [plane],
      sheen: 0.6, sheenColor: new THREE.Color('#ffb37a'), emissive: '#ff6a1a', emissiveIntensity: 0});
    const hero = new THREE.Mesh(blobGeo(3, CELL_R), memb); hero.position.copy(C);
    const other = new THREE.MeshPhysicalMaterial({bumpMap: cb, bumpScale: 2, color: '#9c5c36', roughness: 0.4, clearcoat: 0.5, sheen: 0.5, sheenColor: new THREE.Color('#ffb37a'), emissive: '#ff6a1a', emissiveIntensity: 0});
    const neigh: THREE.Mesh[] = [];
    [[1.42, 0.87, 0.4], [1.5, -0.86, 0.41], [1.38, 1.72, 0.39], [1.52, -1.72, 0.4], [1.12, 0.45, 0.28], [1.78, -0.42, 0.3], [1.15, -1.3, 0.3], [1.8, 1.3, 0.3], [2.3, 0.35, 0.42], [2.35, -1.2, 0.42], [2.25, 1.45, 0.38], [3.05, -0.3, 0.42], [3.1, 1.0, 0.4], [3.0, -1.6, 0.4], [2.7, 2.3, 0.35]].forEach(([x, y, rr], i) => {
      const m = new THREE.Mesh(blobGeo(10 + i, rr), other); m.position.set(x, y, ZM + rr * 0.95 - (rr < 0.35 ? 0.05 : 0)); m.scale.set(1, 1, 0.92); neigh.push(m); });
    // interior
    const lipMat = new THREE.MeshPhysicalMaterial({color: '#e9c96a', roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.8, emissive: '#5a3a08', emissiveIntensity: 0.25});
    const lip: [THREE.Vector3, number][] = [[new THREE.Vector3(-0.13, 0.12, -0.05), 0.1], [new THREE.Vector3(0.14, 0.15, -0.08), 0.085], [new THREE.Vector3(0.16, -0.12, -0.02), 0.095], [new THREE.Vector3(-0.15, -0.14, -0.1), 0.08], [new THREE.Vector3(0.0, 0.25, -0.15), 0.07], [new THREE.Vector3(-0.24, 0.0, -0.12), 0.07], [new THREE.Vector3(0.02, -0.26, -0.14), 0.065]];
    const nuc = new THREE.MeshPhysicalMaterial({color: '#6c5aa8', roughness: 0.35, clearcoat: 0.6, emissive: '#1d1440', emissiveIntensity: 0.4});
    const cristae = canvasTex(64, 256, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#8a8a8a'; for (let i = 0; i < 256; i += 26) x.fillRect(0, i, 64, 7); });
    cristae.colorSpace = THREE.SRGBColorSpace;
    const mitoMat = new THREE.MeshStandardMaterial({color: '#e8651a', emissive: '#ff5a08', emissiveMap: cristae, emissiveIntensity: 1.2, roughness: 0.4});
    const NMI = 26; const mito = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.024, 0.075, 4, 12), mitoMat, NMI); mito.frustumCulled = false;
    const mpos: THREE.Vector3[] = []; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1);
    while (mpos.length < NMI) { const v = new THREE.Vector3((r() - 0.5) * 0.62, (r() - 0.5) * 0.62, (r() - 0.5) * 0.5 - 0.04);
      if (v.length() > 0.32 || v.length() < 0.06) continue; if (lip.some(([c, rr]) => c.distanceTo(v) < rr * 0.8 + 0.035)) continue; if (v.distanceTo(new THREE.Vector3(0.02, -0.01, -0.2)) < 0.14) continue; mpos.push(v); }
    mpos.forEach((v, i) => { Q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)); M.compose(v.clone().add(C), Q, S); mito.setMatrixAt(i, M); });
    // heat particles
    const NH = 220; const hp = new Float32Array(NH * 3), hc = new Float32Array(NH * 3);
    const hd = Array.from({length: NH}, () => { const o = mpos[Math.floor(r() * NMI)]; const d = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); d.addScaledVector(NC, 0.6).normalize(); return {o, d, ph: r(), sp: 0.25 + r() * 0.25}; });
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.BufferAttribute(hc, 3));
    const hm = new THREE.PointsMaterial({size: 0.045, map: radialTex([[0, 'rgba(255,240,210,1)'], [0.3, 'rgba(255,150,60,0.8)'], [1, 'rgba(255,100,30,0)']]), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false});
    const heat = new THREE.Points(hg, hm); heat.frustumCulled = false;
    // warm energy lines leaving the cell
    const lineMat = new THREE.MeshBasicMaterial({color: '#ff9a4a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false});
    const lines: THREE.TubeGeometry[] = [];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.3; const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
      const p0 = C.clone().addScaledVector(dir, CELL_R * 0.98).addScaledVector(NC, 0.06), p1 = C.clone().addScaledVector(dir, 0.75).addScaledVector(NC, 0.25), p2 = C.clone().addScaledVector(dir, 1.05).addScaledVector(NC, 0.7);
      lines.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, p1, p2), 40, 0.0045, 5, false)); }
    // cut rim ring
    const rimMat = new THREE.MeshBasicMaterial({color: '#ffb070', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false});
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 6, 80), rimMat); rim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), NC);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: radialTex([[0, 'rgba(255,170,90,0.55)'], [0.45, 'rgba(255,120,40,0.18)'], [1, 'rgba(255,100,30,0)']]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false}));
    halo.position.copy(C).addScaledVector(NC, 0.05); halo.scale.set(1.9, 1.9, 1);
    return {halo, C, plane, memb, other, hero, neigh, lipMat, lip, nuc, mito, mitoMat, mpos, heat, hd, hp, hc, hm, lineMat, lines, rim, rimMat};
  }, []);
  if (s.a3 > 1.95 || s.win < 1) return null;
  // opening: clip everything nearer the camera than k (k shrinks from beyond the cell to just in front of centre)
  const k = lerp(CELL_R * 1.15, 0.02, s.open);
  res.plane.constant = res.C.dot(NC) + k;
  const rho = Math.sqrt(Math.max(0, CELL_R * CELL_R - k * k)) * 0.98;
  res.rim.visible = s.open > 0.02; res.rim.position.copy(res.C).addScaledVector(NC, k); res.rim.scale.set(rho, rho, 1); res.rimMat.opacity = 0.9 * ss(0.0, 0.3, s.open);
  const h = s.heat; const pulse = 0.85 + 0.15 * Math.sin(t * 5);
  res.mitoMat.emissiveIntensity = (0.35 + 1.35 * h) * pulse;
  res.memb.emissiveIntensity = 0.05 + 0.12 * h; res.other.emissiveIntensity = 0.08 * h;
  const inside = s.open > 0.01;
  res.heat.visible = h > 0.01;
  if (res.heat.visible) {
    res.hd.forEach((d, i) => { const u = frac(d.ph + t * d.sp); const pos = d.o.clone().add(res.C).addScaledVector(d.d, u * 1.2);
      res.hp[i * 3] = pos.x; res.hp[i * 3 + 1] = pos.y; res.hp[i * 3 + 2] = pos.z; const b = h * Math.sin(Math.PI * u) * 0.9; res.hc[i * 3] = b; res.hc[i * 3 + 1] = b; res.hc[i * 3 + 2] = b; });
    (res.heat.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true; (res.heat.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }
  (res.halo.material as THREE.SpriteMaterial).opacity = 0.5 * h; res.lineMat.opacity = 0.32 * h * (0.7 + 0.3 * Math.sin(t * 3)) * (1 - 0.5 * ss(0.88, 1, p));
  return (<group>
    <primitive object={res.hero} />
    {res.neigh.map((m, i) => <primitive key={i} object={m} />)}
    {inside && res.lip.map(([c, rr], i) => <mesh key={'l' + i} material={res.lipMat} position={[c.x + CELL[0], c.y + CELL[1], c.z + CELL[2]]}><sphereGeometry args={[rr * 0.8, 20, 14]} /></mesh>)}
    {inside && <mesh material={res.nuc} position={[CELL[0] + 0.02, CELL[1] - 0.01, CELL[2] - 0.2]}><sphereGeometry args={[0.11, 24, 16]} /></mesh>}
    {inside && <primitive object={res.mito} />}
    <primitive object={res.heat} />
    <primitive object={res.halo} />
    <primitive object={res.rim} />
    <pointLight position={[CELL[0], CELL[1], CELL[2] + 0.05]} color={'#ff8a3d'} intensity={h * 2.2} distance={2.2} decay={2} />
    <pointLight position={[CELL[0] + 0.1, CELL[1] + 0.3, CELL[2] + 1.2]} color={'#ffd2a8'} intensity={0.6 + 0.6 * s.open} distance={4} decay={2} />
  </group>);
};
