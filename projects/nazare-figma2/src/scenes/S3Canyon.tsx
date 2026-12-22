// S3 "The Canyon" (anchor). Visual only: no text, no audio. Duration-agnostic: motion keyed to p = frame/dur,
// wave energy keyed to seconds (deterministic from frame). Caption band (top ~450 px) kept clean via view offset.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {
  BEACH_Z, Cam, PtScale, Setup, buildDepthTex, buildTerrain, clamp, eio, glowPointsMaterial, handheld, lerp, makePoints, makeTrack,
  rng, seabedMaterial, seabedY, setWaves, skyMaterial, speedColor, ss, touch, waterMaterial, NO_WAVES, depthAt, canyonX,
} from './nazCanyonKit';

const FOV = 40;
const ZC = -20;          // final cutaway plane
const Z0 = 175;          // swell lines enter here
const NXL = 141, X0L = -105, X1L = 105;
const NZT = 490; const DZ = (Z0 - (BEACH_Z + 1.5)) / (NZT - 1);
const K = 6.4;           // c = K * sqrt(depth): shallow-water wave speed (scaled)
const PERIOD = 1.45, NCREST = 18, SOFF = 7;

// travel-time field: T[i][j] = time for a crest to go from Z0 to zs[j] along column x_i
const buildTravel = () => {
  const T: Float32Array[] = [], C: Float32Array[] = [];
  let cMin = 1e9, cMax = 0;
  for (let i = 0; i < NXL; i++) {
    const x = lerp(X0L, X1L, i / (NXL - 1)); const t = new Float32Array(NZT), c = new Float32Array(NZT);
    let acc = 0;
    for (let j = 0; j < NZT; j++) {
      const z = Z0 - j * DZ; const cc = K * Math.sqrt(Math.max(0.6, depthAt(x, z))); c[j] = cc;
      if (j > 0) acc += DZ / ((cc + c[j - 1]) / 2); t[j] = acc; cMin = Math.min(cMin, cc); cMax = Math.max(cMax, cc);
    }
    T.push(t); C.push(c);
  }
  return {T, C, cMin, cMax};
};

const curtainGeo = () => {
  const g = new THREE.BufferGeometry(); const nv = NCREST * NXL * 2;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(nv * 4), 4));
  const idx: number[] = [];
  for (let c = 0; c < NCREST; c++) for (let i = 0; i < NXL - 1; i++) { const a = (c * NXL + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g;
};
const curtainMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, clipping: true,
  vertexShader: `#include <clipping_planes_pars_vertex>
    attribute vec4 aC; varying vec4 vC; void main(){ vec4 mvPosition=modelViewMatrix*vec4(position,1.0); vC=aC; vC.a*=1.0-smoothstep(160.0,420.0,-mvPosition.z); gl_Position=projectionMatrix*mvPosition;
    #include <clipping_planes_vertex>
    }`,
  fragmentShader: `#include <clipping_planes_pars_fragment>
    varying vec4 vC; void main(){
    #include <clipping_planes_fragment>
    gl_FragColor=vec4(vC.rgb*vC.a,1.0); }`,
});
// god-ray quad: soft vertical shaft, fades with depth, shimmers
const shaftMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  uniforms: {uT: {value: 0}, uO: {value: 1}, uSeed: {value: 0}},
  vertexShader: 'varying vec2 vU; varying float vD; void main(){ vU=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vD=-mv.z; gl_Position=projectionMatrix*mv; }',
  fragmentShader: `uniform float uT,uO,uSeed; varying vec2 vU; varying float vD;
    void main(){ float x=vU.x-0.5; float edge=exp(-x*x*18.0); float top=smoothstep(0.0,0.12,vU.y); float fall=pow(vU.y,1.6);
      float st=0.65+0.35*sin(vU.x*23.0+uSeed+uT*0.9)*sin(vU.x*9.0-uT*0.6+uSeed*2.0);
      float a=edge*fall*top*st*uO*(1.0-smoothstep(40.0,200.0,vD))*smoothstep(12.0,45.0,vD);
      gl_FragColor=vec4(vec3(0.62,0.92,1.0)*a,1.0); }`,
});
const strataTex = () => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512; const x = c.getContext('2d')!; const r = rng(77);
  for (let y = 0; y < 512; y++) { const k = y / 512; const b = 0.5 + 0.5 * Math.sin(y * 0.11 + Math.sin(y * 0.031) * 4); const v = 60 + 40 * b * (1 - k * 0.6) + r() * 10;
    x.fillStyle = `rgb(${v * 1.08},${v * 0.98},${v * 0.86})`; x.fillRect(0, y, 64, 1); }
  for (let i = 0; i < 900; i++) { const v = 40 + r() * 90; x.fillStyle = `rgba(${v},${v * 0.95},${v * 0.85},0.35)`; x.fillRect(r() * 64, r() * 512, 1 + r() * 3, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
};

const SHAFTS = (() => { const r = rng(5); return Array.from({length: 16}, () => ({x: -70 + r() * 110, z: -40 + r() * 200, w: 5 + r() * 12, s: r() * 10})); })();
const NSNOW = 1600, NBUB = 260;

// camera path (p in 0..1): above water -> through the surface -> along the canyon -> orbit the head -> pull back to cutaway
export const TRACK = makeTrack([
  {t: 0.0, pos: [40, 22, 188], look: [-4, -14, 112]},
  {t: 0.08, pos: [27, 9.5, 152], look: [-6, -22, 92]},
  {t: 0.155, pos: [14, -1.2, 126], look: [-8, -26, 80]},
  {t: 0.25, pos: [-6, -15, 104], look: [-11, -24, 55]},
  {t: 0.36, pos: [-13, -21, 60], look: [-8, -21, 8]},
  {t: 0.46, pos: [-22, -2.6, 28], look: [-2, -12, 4]},
  {t: 0.54, pos: [-20, -2.6, -6], look: [-2, -13, 8]},
  {t: 0.61, pos: [-9, -2.8, -26], look: [-5, -16, 12]},
  {t: 0.68, pos: [-2, -2.6, -42], look: [-8, -20, 10]},
  {t: 0.82, pos: [2, -3, -88], look: [-8, -16, -18]},
  {t: 1.0, pos: [-4, -2.6, -134], look: [-8, -20, -14]},
], false, true);

const Inner: React.FC<{p: number; sec: number}> = ({p, sec}) => {
  const terrain = useMemo(() => buildTerrain(-220, 220, -180, 230, 300, 280), []);
  const seabed = useMemo(() => seabedMaterial(), []);
  const depthTex = useMemo(() => buildDepthTex(256), []);
  const water = useMemo(() => waterMaterial(depthTex), [depthTex]);
  const sky = useMemo(() => skyMaterial('#3a5f80', '#c4d3da', [0.35, 0.5, -0.8]), []);
  const travel = useMemo(buildTravel, []);
  const cg = useMemo(curtainGeo, []); const cm = useMemo(curtainMat, []);
  const lg = useMemo(() => makePoints(NCREST * NXL * 2), []); const lm = useMemo(() => glowPointsMaterial(170, 420), []);
  const sg = useMemo(() => makePoints(NSNOW), []); const sm = useMemo(() => glowPointsMaterial(8, 70), []);
  const bg = useMemo(() => makePoints(NBUB), []); const bm = useMemo(() => glowPointsMaterial(2, 40), []);
  const pg = useMemo(() => makePoints(260), []); const pm = useMemo(() => glowPointsMaterial(60, 400), []);
  const shafts = useMemo(() => SHAFTS.map(() => shaftMat()), []);
  const stex = useMemo(strataTex, []);
  const capMat = useMemo(() => { const t = stex.clone(); t.repeat.set(0.05, 1 / 130); t.offset.set(0, 0.92); t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({map: t, emissiveMap: t, emissive: new THREE.Color('#8a6f52'), emissiveIntensity: 0.55, roughness: 0.95, side: THREE.DoubleSide, color: '#c9b9a0', fog: false}); }, [stex]);
  const secMat = useMemo(() => new THREE.MeshBasicMaterial({color: '#2aa7c4', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 200), []);

  // ---- camera ----
  const tr = TRACK(p); const hh = handheld(sec, 0.22, 1.3);
  const cpos = tr.pos.clone().add(new THREE.Vector3(...hh)); const clook = tr.look.clone().add(new THREE.Vector3(hh[0] * 0.6, hh[1] * 0.6, hh[2] * 0.6));
  const under = cpos.y < 0; const sub = clamp(-cpos.y / 1.2); // 0 above .. 1 below
  // ---- cut plane sweep: keep z >= zcut ----
  const kc = eio(clamp((p - 0.64) / 0.26)); const zcut = lerp(-210, ZC, kc); plane.constant = -zcut;
  const clip = [plane];
  [seabed, water, cm, lm, sm, bm, pm, capMat].forEach((m) => { m.clippingPlanes = clip; });
  // ---- materials ----
  seabed.nzU.uTime.value = sec; seabed.nzU.uCaus.value = 1; seabed.nzU.uAbs.value = 1;
  setWaves(water, NO_WAVES, sec);
  const fogDenU = lerp(0.0068, 0.0042, ss(0.66, 0.95, p));
  water.uniforms.uFogD.value = 0.0034; water.uniforms.uFogDU.value = fogDenU; water.uniforms.uFogCU.value.set('#0f5163'); water.uniforms.uFogC.value.set('#a8bec9');
  const fogCol = under ? '#0f5163' : '#a8bec9'; const fogDen = under ? fogDenU : 0.0034;

  // ---- swell energy lines ----
  const s = sec + SOFF; const pos = cg.attributes.position.array as Float32Array; const col = cg.attributes.aC.array as Float32Array;
  const lp = lg.attributes.position.array as Float32Array, ls = lg.attributes.aS.array as Float32Array, lc = lg.attributes.aC.array as Float32Array;
  const nMax = Math.floor(s / PERIOD);
  for (let c = 0; c < NCREST; c++) {
    const n = nMax - c; const age = s - n * PERIOD; // crest emitted at n*PERIOD
    for (let i = 0; i < NXL; i++) {
      const x = lerp(X0L, X1L, i / (NXL - 1)); const T = travel.T[i]; const vi = (c * NXL + i) * 2; const pi = vi;
      let vis = 0, z = Z0, ck = 0;
      if (n >= 0 && age >= 0 && age < T[NZT - 1]) {
        let lo = 0, hi = NZT - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= age) lo = m; else hi = m; }
        const f = (age - T[lo]) / Math.max(1e-6, T[hi] - T[lo]); z = Z0 - (lo + f) * DZ;
        const cc = lerp(travel.C[i][lo], travel.C[i][hi], f); ck = Math.pow((cc - travel.cMin) / (travel.cMax - travel.cMin), 0.55);
        vis = ss(Z0, Z0 - 22, z) * ss(BEACH_Z + 1.5, BEACH_Z + 9, z) * ss(X0L, X0L + 25, x) * ss(X1L, X1L - 25, x);
      }
      const yb = seabedY(x, z) + 0.25; const LY = Math.min(-1.2, Math.max(-14, 0.4 * yb)); const sc = speedColor(ck); const br = 0.55 + 0.45 * ck;
      pos[vi * 3] = x; pos[vi * 3 + 1] = LY; pos[vi * 3 + 2] = z; pos[vi * 3 + 3] = x; pos[vi * 3 + 4] = Math.min(LY, yb); pos[vi * 3 + 5] = z;
      col[vi * 4] = sc.r; col[vi * 4 + 1] = sc.g; col[vi * 4 + 2] = sc.b; col[vi * 4 + 3] = 0.2 * vis * br;
      col[vi * 4 + 4] = sc.r; col[vi * 4 + 5] = sc.g; col[vi * 4 + 6] = sc.b; col[vi * 4 + 7] = 0.0;
      // core + halo points
      lp[pi * 3] = x; lp[pi * 3 + 1] = LY; lp[pi * 3 + 2] = z; ls[pi] = 1.5; lc[pi * 4] = lerp(sc.r, 1, 0.35); lc[pi * 4 + 1] = lerp(sc.g, 1, 0.35); lc[pi * 4 + 2] = lerp(sc.b, 1, 0.35); lc[pi * 4 + 3] = 0.85 * vis * br;
      lp[pi * 3 + 3] = x; lp[pi * 3 + 4] = LY; lp[pi * 3 + 5] = z; ls[pi + 1] = 5.5; lc[pi * 4 + 4] = sc.r; lc[pi * 4 + 5] = sc.g; lc[pi * 4 + 6] = sc.b; lc[pi * 4 + 7] = 0.16 * vis * br;
    }
  }
  (cg.attributes.position as THREE.BufferAttribute).needsUpdate = true; (cg.attributes.aC as THREE.BufferAttribute).needsUpdate = true; touch(lg);
  lm.depthTest = under; // from above, let the energy read through the surface

  // ---- marine snow (deterministic drift, wraps around the camera) ----
  {
    const r = rng(9); const a = sg.attributes.position.array as Float32Array, sz = sg.attributes.aS.array as Float32Array, cc = sg.attributes.aC.array as Float32Array;
    const B = 70; const o = sub;
    for (let i = 0; i < NSNOW; i++) {
      const bx = r() * B * 2, by = r() * 40, bz = r() * B * 2, ph = r() * 6.28, sz0 = 0.05 + r() * 0.12;
      const wx = ((bx + Math.sin(sec * 0.3 + ph) * 0.8 - (cpos.x + B)) % (B * 2) + B * 2) % (B * 2) + cpos.x - B;
      const wz = ((bz - (cpos.z + B)) % (B * 2) + B * 2) % (B * 2) + cpos.z - B;
      const wy = Math.min(-0.3, ((by - sec * 0.25 - (cpos.y + 20)) % 40 + 40) % 40 + cpos.y - 20);
      a[i * 3] = wx; a[i * 3 + 1] = wy; a[i * 3 + 2] = wz; sz[i] = sz0;
      cc[i * 4] = 0.75; cc[i * 4 + 1] = 0.95; cc[i * 4 + 2] = 1.0; cc[i * 4 + 3] = 0.55 * o * (wy < seabedY(wx, wz) ? 0 : 1);
    }
    touch(sg);
  }
  // ---- bubbles from the surface entry ----
  {
    const pc = 0.155; const tSince = (p - pc) * 14; // ~seconds scale independent of dur
    const r = rng(3); const a = bg.attributes.position.array as Float32Array, sz = bg.attributes.aS.array as Float32Array, cc = bg.attributes.aC.array as Float32Array;
    const e = TRACK(pc).pos;
    for (let i = 0; i < NBUB; i++) {
      const ox = (r() - 0.5) * 7, oy = -r() * 5.5, oz = (r() - 0.5) * 7 - r() * 6, rs = 0.04 + Math.pow(r(), 3) * 0.32, ph = r() * 6.28, dl = r() * 0.5;
      const tt = Math.max(0, tSince - dl); const rise = (0.9 + rs * 9) * tt; // bigger bubbles rise faster
      const y = e.y + oy + rise; const vis = tSince > dl ? ss(0, 0.15, tt) * (1 - ss(-0.6, 0, y)) * (1 - ss(1.6, 3.2, tt)) : 0;
      a[i * 3] = e.x + ox + Math.sin(tt * 7 + ph) * 0.12; a[i * 3 + 1] = Math.min(-0.05, y); a[i * 3 + 2] = e.z + oz + Math.cos(tt * 6 + ph) * 0.12;
      sz[i] = rs; cc[i * 4] = 0.85; cc[i * 4 + 1] = 0.97; cc[i * 4 + 2] = 1; cc[i * 4 + 3] = 0.9 * vis;
    }
    touch(bg);
  }
  // ---- cutaway cap: section profile at zcut ----
  const showCap = zcut > -125;
  // v3: when the cut plane has just overtaken the lens, the rock section sits a metre in front of it and filled the frame
  // (the dark pop at ~27.42 s). Fade the section cap in as the plane recedes instead of slamming it into the lens.
  { const dz0 = zcut - cpos.z; let pm = -1e9; for (let i = -6; i <= 6; i++) pm = Math.max(pm, seabedY(cpos.x + i * 2.5, zcut));
    // hidden while the plane is close OR while the shore rock at the section still stands above the lens (it would wall off the view)
    const capVis = dz0 < -1 ? 1 : ss(3, 16, dz0) * ss(cpos.y - 0.2, cpos.y - 2.2, pm); capMat.transparent = capVis < 0.999; capMat.opacity = capVis; capMat.depthWrite = capVis > 0.5; }
  const capGeo = useMemo(() => ({g: new THREE.BufferGeometry(), w: new THREE.BufferGeometry()}), []);
  if (showCap) {
    const prof = new THREE.Shape(); const wsh = new THREE.Shape(); const N = 220; const xs0 = -125, xs1 = 125;
    prof.moveTo(xs0, -130);
    const pts: [number, number][] = [];
    // v3: right after the cut plane overtakes the lens (~27.4 s) the shore rock at the section stands above the lens and filled the
    // whole frame for ~10 frames (the dark pop). Keep the section below the lens while the plane is close, rising back as it recedes.
    const dzc = zcut - cpos.z; const lim = cpos.y - 0.9 + Math.max(0, dzc) * 0.32;
    const capLim = (x: number, y: number) => (dzc > -2 && dzc < 30 ? Math.min(y, lim + Math.abs(x - cpos.x) * 0.12) : y);
    for (let i = 0; i <= N; i++) { const x = lerp(xs0, xs1, i / N); const y = capLim(x, seabedY(x, zcut)); pts.push([x, y]); prof.lineTo(x, y); }
    prof.lineTo(xs1, -130); prof.lineTo(xs0, -130);
    wsh.moveTo(xs0, 0); for (let i = 0; i <= N; i++) wsh.lineTo(pts[i][0], Math.min(0, pts[i][1])); wsh.lineTo(xs1, 0); wsh.lineTo(xs0, 0);
    capGeo.g.dispose(); capGeo.w.dispose(); capGeo.g = new THREE.ShapeGeometry(prof); capGeo.w = new THREE.ShapeGeometry(wsh);
    // profile glow line
    const a = pg.attributes.position.array as Float32Array, sz = pg.attributes.aS.array as Float32Array, cc = pg.attributes.aC.array as Float32Array;
    const ko = ss(0.7, 0.86, p);
    for (let i = 0; i < 260; i++) {
      const x = lerp(-110, 110, i / 259); const y = capLim(x, seabedY(x, zcut));
      a[i * 3] = x; a[i * 3 + 1] = y + 0.15; a[i * 3 + 2] = zcut + 0.25; sz[i] = 0.9;
      const deep = ss(12, 30, -y); cc[i * 4] = lerp(1, 0.55, deep); cc[i * 4 + 1] = lerp(0.82, 0.95, deep); cc[i * 4 + 2] = lerp(0.5, 1, deep); cc[i * 4 + 3] = 0.7 * ko * (y < 0 ? 1 : 0.3);
    }
    touch(pg);
  }
  const sunDir = new THREE.Vector3(0.18, 1, 0.32).normalize();
  return (
    <>
      <Setup bg={under ? '#0d4a5b' : '#b9cad3'} fogCol={fogCol} fogDen={fogDen} exposure={1.05} />
      <Cam pos={cpos} look={clook} fov={FOV} shiftPx={150} />
      <PtScale m={[lm, sm, bm, pm]} fov={FOV} />
      {!under && <mesh material={sky} renderOrder={-10}><sphereGeometry args={[1500, 32, 16]} /></mesh>}
      <hemisphereLight args={[under ? '#8fdcf0' : '#dfeaf0', under ? '#0b2a34' : '#5a5040', under ? 0.55 : 0.7]} />
      <directionalLight position={[sunDir.x * 100, sunDir.y * 100, sunDir.z * 100]} intensity={under ? 0.85 : 1.6} color={under ? '#d6f6ff' : '#fff1dc'} />
      <directionalLight position={[-30, 20, -120]} intensity={0.4} color="#7cc6dc" />
      <mesh geometry={terrain} material={seabed} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 40]} material={water} renderOrder={2}><planeGeometry args={[900, 900, 220, 220]} /></mesh>
      <mesh geometry={cg} material={cm} renderOrder={3} />
      <points geometry={lg} material={lm} renderOrder={4} />
      <points geometry={sg} material={sm} renderOrder={5} />
      <points geometry={bg} material={bm} renderOrder={5} />
      {under && SHAFTS.map((sh, i) => {
        if (sh.z < zcut + 3) return null;
        const m = shafts[i]; m.uniforms.uT.value = sec; m.uniforms.uSeed.value = sh.s; m.uniforms.uO.value = 0.16 * sub * (1 - 0.5 * ss(0.7, 0.95, p));
        const H = 70; const yaw = Math.atan2(cpos.x - sh.x, cpos.z - sh.z); const sway = Math.sin(sec * 0.4 + sh.s) * 0.04;
        return <mesh key={i} material={m} position={[sh.x + Math.sin(0.22) * H * 0.5, -H / 2 + 0.2, sh.z + 0.3 * H * 0.5]} rotation={[0.3 + sway, yaw, 0.2, 'YXZ']} renderOrder={6}><planeGeometry args={[sh.w, H, 1, 1]} /></mesh>;
      })}
      {showCap && <>
        <mesh geometry={capGeo.g} material={capMat} position={[0, 0, zcut + 0.05]} />
        <mesh geometry={capGeo.w} material={secMat} position={[0, 0, zcut + 0.08]} renderOrder={7} />
        <points geometry={pg} material={pm} renderOrder={8} />
      </>}
    </>
  );
};

export const S3Canyon: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame(); const p = clamp(f / Math.max(1, dur - 1)); const sec = f / 60;
  // surface-entry wash (motivated by the camera breaking the surface)
  const entry = Math.exp(-Math.pow((p - 0.152) / 0.012, 2));
  return (
    <AbsoluteFill style={{backgroundColor: '#0B0E14'}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: FOV, position: [0, 10, 150], near: 0.1, far: 2000}}>
        <Inner p={p} sec={sec} />
      </ThreeCanvas>
      <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(220,245,255,${0.55 * entry}) 0%, rgba(120,210,235,${0.35 * entry}) 60%, rgba(40,120,150,${0.25 * entry}) 100%)`, pointerEvents: 'none'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 90% 75% at 50% 55%, rgba(0,0,0,0) 55%, rgba(4,8,14,0.6) 100%)', pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
