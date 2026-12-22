// Nazaré kit · BigWave: a towering A-frame breaking wave (CPU-built profile mesh, rebuilt every frame from props),
// translucent pitching lip, face streaks, whitewater explosion + offshore-wind spray "mane" (instanced billboard puffs).
// Axis convention: crest runs along world X, the wave travels toward +Z (the camera side in S1). Shaded with the same
// GLSL as <Ocean>, and the ocean under its footprint is pushed down (pass waveHole(props) to <Ocean hole>), so no seams.
//
// <BigWave preset="storm" t={sec} height={25} progress={p} position={[25,0,-80]} travel={60} rate={0.07} />
//   progress 0..1: 0 swell · 0.4 vertical face · 0.6 lip pitching · 0.78 plunge/impact · 1 collapsed whitewater
//   rate: progress per second as your scene drives it (spray/explosion ages use it); travel: metres moved toward +Z over 0..1
// Helpers: waveHole(props) for <Ocean>, facePoint(props, x, f) = world point + normal on the face (surfer placement),
//          crestPoint(props, x) = world point on the crest top.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {SKY, SkyPreset, WATER_UNIFORMS, setPresetUniforms, COMMON_GLSL, GERSTNER_GLSL, WATER_GLSL, V3, cl, sm, smoother, mix, rng} from './Ocean';

export type WaveProps = {
  preset?: keyof typeof SKY | SkyPreset; t: number; height?: number; progress: number; position?: V3; width?: number;
  travel?: number; rate?: number; spray?: number; explosion?: number; amp?: number; sprayBright?: number;
};
type P2 = [number, number];
// 14 control points per state (sheet order: back far → back slope → crest → lip outer → tip → lip inner → barrel ceiling → face → toe → front far)
const A: P2[] = [[-3.5, 0], [-2.4, 0.05], [-1.5, 0.35], [-0.6, 0.85], [0, 1], [0.3, 0.96], [0.55, 0.88], [0.72, 0.81], [0.84, 0.76], [0.95, 0.7], [1.1, 0.6], [1.5, 0.33], [2.0, 0.08], [2.6, 0]];
const B: P2[] = [[-3.5, 0], [-2.3, 0.06], [-1.3, 0.42], [-0.45, 0.9], [0, 1], [0.17, 0.99], [0.29, 0.95], [0.36, 0.89], [0.39, 0.83], [0.4, 0.76], [0.38, 0.62], [0.43, 0.3], [0.85, 0.02], [2.6, -0.03]];
const C: P2[] = [[-3.5, 0], [-2.2, 0.07], [-1.2, 0.45], [-0.4, 0.92], [0, 1.0], [0.38, 1.03], [0.64, 0.94], [0.78, 0.8], [0.6, 0.82], [0.4, 0.84], [0.19, 0.72], [0.2, 0.36], [0.6, 0.02], [2.6, -0.05]];
const D: P2[] = [[-3.5, 0], [-2.1, 0.08], [-1.1, 0.48], [-0.35, 0.9], [0, 0.98], [0.5, 0.98], [0.92, 0.7], [1.05, 0.22], [0.95, 0.32], [0.84, 0.62], [0.45, 0.82], [0.15, 0.55], [0.3, 0.1], [2.6, -0.05]];
const E: P2[] = [[-3.5, 0], [-2.0, 0.1], [-1.0, 0.5], [-0.3, 0.84], [0.1, 0.9], [0.5, 0.86], [0.88, 0.62], [1.25, 0.3], [1.45, 0.17], [1.65, 0.11], [1.85, 0.07], [2.05, 0.04], [2.35, 0.015], [2.6, 0]];
const ST = [A, B, C, D, E]; const PK = [0, 0.4, 0.6, 0.78, 1];
const NC = 14, SEG = 9, NV = (NC - 1) * SEG + 1, NU = 128;
const ctrlAt = (p: number): P2[] => {
  p = cl(p); let i = 0; while (i < PK.length - 2 && p > PK[i + 1]) i++;
  const k = smoother((p - PK[i]) / (PK[i + 1] - PK[i])); const a = ST[i], b = ST[i + 1];
  return a.map((q, j) => [mix(q[0], b[j][0], k), mix(q[1], b[j][1], k)] as P2);
};
const hScale = (p: number) => (p < 0.4 ? mix(0.5, 1, smoother(p / 0.4)) : p < 0.8 ? 1 : mix(1, 0.62, smoother((p - 0.8) / 0.2)));
// centripetal Catmull-Rom (Barry-Goldman)
const cr = (p0: P2, p1: P2, p2: P2, p3: P2, t: number, out: P2) => {
  const d = (a: P2, b: P2) => Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]) + 1e-6, 0.5);
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3); const tt = mix(t1, t2, t);
  for (let c = 0; c < 2; c++) {
    const A1 = ((t1 - tt) * p0[c] + (tt - t0) * p1[c]) / (t1 - t0), A2 = ((t2 - tt) * p1[c] + (tt - t1) * p2[c]) / (t2 - t1), A3 = ((t3 - tt) * p2[c] + (tt - t2) * p3[c]) / (t3 - t2);
    const B1 = ((t2 - tt) * A1 + (tt - t0) * A2) / (t2 - t0), B2 = ((t3 - tt) * A2 + (tt - t1) * A3) / (t3 - t1);
    out[c] = ((t2 - tt) * B1 + (tt - t1) * B2) / (t2 - t1);
  }
  return out;
};
const sampleProfile = (ctrl: P2[], out: Float32Array) => {
  const tmp: P2 = [0, 0];
  for (let s = 0; s < NC - 1; s++) {
    const p0 = s === 0 ? [2 * ctrl[0][0] - ctrl[1][0], 2 * ctrl[0][1] - ctrl[1][1]] as P2 : ctrl[s - 1];
    const p3 = s === NC - 2 ? [2 * ctrl[NC - 1][0] - ctrl[NC - 2][0], 2 * ctrl[NC - 1][1] - ctrl[NC - 2][1]] as P2 : ctrl[s + 2];
    for (let k = 0; k < SEG + (s === NC - 2 ? 1 : 0); k++) { cr(p0, ctrl[s], ctrl[s + 1], p3, k / SEG, tmp); const j = s * SEG + k; out[j * 2] = tmp[0]; out[j * 2 + 1] = tmp[1]; }
  }
  return out;
};

// ---- geometry of one column (local to the wave origin): x → env, px, scales
export const waveDefaults = (pr: WaveProps) => ({H: pr.height ?? 25, W: pr.width ?? 280, pos: pr.position ?? [0, 0, 0] as V3, travel: pr.travel ?? 0, rate: pr.rate ?? 0.08});
const column = (pr: WaveProps, x: number) => {
  const {H, W} = waveDefaults(pr);
  const env = Math.exp(-Math.pow(x / (0.3 * W), 2));
  const taper = sm(W / 2, W / 2 * 0.74, Math.abs(x));
  const px = cl(pr.progress - 0.2 * (1 - env));
  const Hy = H * (0.26 + 0.74 * env) * taper * hScale(px);
  const Hz = H * (0.75 + 0.25 * env);
  const zOff = -(1 - env) * 0.28 * H;
  return {env, taper, px, Hy, Hz, zOff};
};
const originZ = (pr: WaveProps) => { const d = waveDefaults(pr); return d.pos[2] + d.travel * cl(pr.progress); };
// The wave mesh's flat skirts sit just under the sea surface and the body rises through it, so no hole is needed (kept for API compat).
export const waveHole = (_pr: WaveProps) => null;
const _prof = new Float32Array(NV * 2);
export const crestPoint = (pr: WaveProps, x: number): THREE.Vector3 => {
  const {pos} = waveDefaults(pr); const c = column(pr, x); sampleProfile(ctrlAt(c.px), _prof);
  let best = 0; for (let j = 2 * SEG; j < 8 * SEG; j++) if (_prof[j * 2 + 1] > _prof[best * 2 + 1]) best = j;
  return new THREE.Vector3(pos[0] + x, pos[1] + _prof[best * 2 + 1] * c.Hy, originZ(pr) + c.zOff + _prof[best * 2] * c.Hz);
};
// f: 0 = base of the face, 1 = just under the lip. Returns world position and outward face normal.
export const facePoint = (pr: WaveProps, x: number, f: number) => {
  // CONTINUOUS version (v3): the old one snapped to the nearest of ~18 profile samples, so the surfer jumped ~0.7 m
  // every time the nearest sample changed. Now: walk up from the toe to the first sample interval that brackets the target
  // height and interpolate linearly inside it; the normal is the lerp of the two interval-end tangents (C0, smoothed later).
  const {pos} = waveDefaults(pr); const c = column(pr, x); sampleProfile(ctrlAt(c.px), _prof);
  const j0 = 10 * SEG, j1 = 12 * SEG; // barrel ceiling → toe
  const yT = mix(_prof[j1 * 2 + 1], _prof[j0 * 2 + 1], cl(f));
  let ja = -1, u = 0;
  for (let k = j1; k > j0; k--) { const ya = _prof[k * 2 + 1], yb = _prof[(k - 1) * 2 + 1]; if ((yT - ya) * (yT - yb) <= 0 && Math.abs(yb - ya) > 1e-9) { ja = k; u = (yT - ya) / (yb - ya); break; } }
  if (ja < 0) { ja = j1; let best = 1e9; for (let k = j0 + 1; k <= j1; k++) { const d = Math.abs(_prof[k * 2 + 1] - yT); if (d < best) { best = d; ja = k; } } u = 0; }
  const jb = Math.max(1, ja - 1);
  const tan = (j: number) => { const jj = Math.min(NV - 2, Math.max(1, j)); return [(_prof[(jj + 1) * 2] - _prof[(jj - 1) * 2]) * c.Hz, (_prof[(jj + 1) * 2 + 1] - _prof[(jj - 1) * 2 + 1]) * c.Hy]; };
  const ta = tan(ja), tb = tan(jb); const dz = mix(ta[0], tb[0], u), dy = mix(ta[1], tb[1], u);
  const pz = mix(_prof[ja * 2], _prof[jb * 2], u), py = mix(_prof[ja * 2 + 1], _prof[jb * 2 + 1], u);
  const n = new THREE.Vector3(0, -dz, dy).normalize(); if (n.z < 0) n.negate();
  return {p: new THREE.Vector3(pos[0] + x, pos[1] + py * c.Hy, originZ(pr) + c.zOff + pz * c.Hz), n, slope: Math.atan2(Math.abs(dy), Math.abs(dz))};
};

// ---------------------------------------------------------------- puff texture atlas (2x2 billowy cloud puffs, shade in rgb)
let PUFF: THREE.CanvasTexture | null = null;
export const puffAtlas = () => {
  if (PUFF) return PUFF;
  const S = 256; const c = document.createElement('canvas'); c.width = c.height = S * 2; const x = c.getContext('2d')!; const r = rng(77);
  for (let tile = 0; tile < 4; tile++) {
    const ox = (tile % 2) * S, oy = Math.floor(tile / 2) * S;
    const blob = (cx: number, cy: number, rad: number, col: string, a: number) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.55, `rgba(${col},${a * 0.55})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fill(); };
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.pow(r(), 0.7) * S * 0.27; const cx = ox + S / 2 + Math.cos(a) * d, cy = oy + S / 2 + Math.sin(a) * d * 0.9 + S * 0.03; blob(cx, cy, S * (0.07 + r() * 0.13), '150,156,162', 0.5); }
    for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = Math.pow(r(), 0.8) * S * 0.24; const cx = ox + S / 2 + Math.cos(a) * d - S * 0.03, cy = oy + S / 2 + Math.sin(a) * d * 0.8 - S * 0.04; blob(cx, cy, S * (0.05 + r() * 0.1), '255,255,255', 0.55); }
    for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = r() * S * 0.36; const cx = ox + S / 2 + Math.cos(a) * d, cy = oy + S / 2 + Math.sin(a) * d; blob(cx, cy, S * (0.01 + r() * 0.025), r() < 0.5 ? '255,255,255' : '190,196,200', 0.35); }
  }
  // soft circular edge mask
  const img = x.getImageData(0, 0, S * 2, S * 2); const d = img.data;
  for (let yy = 0; yy < S * 2; yy++) for (let xx = 0; xx < S * 2; xx++) { const lx = (xx % S) / S - 0.5, ly = (yy % S) / S - 0.5; const m = 1 - sm(0.36, 0.5, Math.hypot(lx, ly)); d[(yy * S * 2 + xx) * 4 + 3] *= m; }
  x.putImageData(img, 0, 0);
  PUFF = new THREE.CanvasTexture(c); PUFF.colorSpace = THREE.SRGBColorSpace; return PUFF;
};

// ---------------------------------------------------------------- instanced billboard puffs (spray, mist, whitewater)
export type Puff = {x: number; y: number; z: number; size: number; a: number; rot: number; tile: number};
export const Puffs: React.FC<{preset?: keyof typeof SKY | SkyPreset; puffs: Puff[]; max?: number; bright?: number}> = ({preset = 'storm', puffs, max = 1400, bright = 1}) => {
  const p = typeof preset === 'string' ? SKY[preset] : preset;
  const {camera} = useThree();
  const geo = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry(); const base = new THREE.PlaneGeometry(1, 1);
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3)); g.setAttribute('iData', new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4));
    g.instanceCount = 0; return g;
  }, [max]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: {...WATER_UNIFORMS(p), uTex: {value: puffAtlas()}, uBright: {value: 1}},
    vertexShader: /* glsl */ `attribute vec3 iPos; attribute vec4 iData; varying vec2 vUv; varying float vA; varying vec3 vW; varying float vTile;
      void main(){ vec4 mv=viewMatrix*vec4(iPos,1.); float c=cos(iData.z), s=sin(iData.z); mv.xy+=mat2(c,s,-s,c)*position.xy*iData.x;
        mv.z+=min(iData.x*0.45, max(0., -mv.z-1.5)); // pull the quad toward the camera so nearby surfaces do not slice it (cheap soft-particle substitute)
        vUv=uv; vA=iData.y; vTile=iData.w; vW=iPos; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: COMMON_GLSL + /* glsl */ `uniform sampler2D uTex; uniform float uBright; varying vec2 vUv; varying float vA; varying vec3 vW; varying float vTile;
      void main(){ vec2 o=vec2(mod(vTile,2.),floor(vTile/2.))*0.5; vec4 tx=texture2D(uTex,o+vUv*0.5); if(tx.a*vA<0.004) discard;
        vec3 V=normalize(vW-uCam); float fw=pow(max(dot(V,uSunDir),0.),5.);
        vec3 sky=mix(uHorizon,uZenith,0.3); float sh=tx.r*(0.55+0.45*vUv.y);
        vec3 lit=mix(sky,vec3(1.),0.62)*(0.62+0.16*uSunI);
        vec3 col=mix(sky*0.5+uDeep, lit, sh)*uBright + uSunCol*fw*uSunI*0.5*(1.-0.5*tx.a);
        col=applyFog(col,length(vW-uCam),V);
        gl_FragColor=vec4(col,tx.a*vA);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), []);
  setPresetUniforms(mat.uniforms, p); mat.uniforms.uCam.value.copy(camera.position); mat.uniforms.uBright.value = bright;
  // back-to-front sort
  const cp = camera.position; const list = puffs.filter((q) => q.a > 0.003).slice(0, max)
    .map((q) => ({q, d: (q.x - cp.x) ** 2 + (q.y - cp.y) ** 2 + (q.z - cp.z) ** 2})).sort((a, b) => b.d - a.d);
  const P = geo.attributes.iPos as THREE.InstancedBufferAttribute, Dd = geo.attributes.iData as THREE.InstancedBufferAttribute;
  list.forEach(({q}, i) => { P.setXYZ(i, q.x, q.y, q.z); Dd.setXYZW(i, q.size, Math.min(1, q.a), q.rot, q.tile); });
  P.needsUpdate = true; Dd.needsUpdate = true; geo.instanceCount = list.length;
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={5} />;
};

// ---------------------------------------------------------------- BigWave
export const BigWave: React.FC<WaveProps> = (pr) => {
  const {preset = 'storm', t, progress, spray = 1, explosion = 1, amp = 1} = pr;
  const p = typeof preset === 'string' ? SKY[preset] : preset;
  const {H, W, pos, rate} = waveDefaults(pr);
  const {camera} = useThree();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(); const n = NU * NV;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); // gerstner weight, thin, foam, sheet param
    const idx: number[] = [];
    for (let i = 0; i < NU - 1; i++) for (let j = 0; j < NV - 1; j++) { const a = i * NV + j, b = a + NV; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setIndex(idx); return g;
  }, []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: {...WATER_UNIFORMS(p), uLen: {value: 150}},
    vertexShader: COMMON_GLSL + GERSTNER_GLSL + /* glsl */ `attribute vec4 aW; varying vec3 vW; varying vec3 vN; varying vec4 vA;
      void main(){ vec3 w=(modelMatrix*vec4(position,1.)).xyz; vec3 gn; float j; vec3 D=gerst(w.xz,uTime,gn,j);
        w+=D*aW.x; vN=normalize(mix(normalize(mat3(modelMatrix)*normal),gn,aW.x*0.8)); vW=w; vA=aW;
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: COMMON_GLSL + WATER_GLSL + /* glsl */ `uniform float uLen; varying vec3 vW; varying vec3 vN; varying vec4 vA;
      void main(){ vec3 V=normalize(uCam-vW); float dist=length(uCam-vW);
        vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; if(dot(N,V)<0.) N=normalize(N+V*(-dot(N,V)+0.05));
        float s=vA.w*uLen; vec2 q=vec2(vW.x, s);
        float foamIn=vA.z;
        float churn=fbm3o(q*0.12+vec2(uTime*0.2,-uTime*0.6));
        float h=fbm3o(q*vec2(0.35,0.18)+vec2(0.,-uTime*0.5))*0.55 + fbm3o(q*vec2(1.2,0.9)+vec2(uTime,-uTime*1.5))*0.14 + churn*foamIn*2.0;
        float df=1.-smoothstep(80.,600.,dist);
        N=normalize(mix(N, perturbN(N,vW,h*0.6), df));
        // streaks of water drawn up the face (long along the profile, thin across)
        float st=smoothstep(0.72,0.97,vnoise(vec2(vW.x*0.8, s*0.012-uTime*0.08)))*smoothstep(0.35,0.7,fbm3o(vec2(vW.x*0.3,s*0.04)));
        float faceZone=smoothstep(0.45,0.6,vA.w)*(1.-smoothstep(0.85,0.95,vA.w));
        float foam=clamp(foamIn*smoothstep(0.25,0.6,churn+foamIn*0.35) ,0.,1.);
        float crest=clamp(vW.y/30.,0.,1.);
        float thin=vA.y*(0.8+0.3*fbm3o(q*vec2(0.05,0.12)+vec2(uTime*0.1,0.)));
        vec3 col=waterShade(N,V,foam,thin,crest,0.055);
        col*=1.+(smoothstep(0.3,0.85,vnoise(vec2(vW.x*0.22, s*0.012-uTime*0.05)))-0.5)*0.35*faceZone*(1.-foam);
        col=applyFog(col,dist,-V);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), []);
  setPresetUniforms(mat.uniforms, p);
  mat.uniforms.uTime.value = t; mat.uniforms.uAmp.value = amp; mat.uniforms.uCam.value.copy(camera.position); mat.uniforms.uLen.value = 6.1 * H;

  // ---- rebuild the mesh for this frame
  const z0 = originZ(pr);
  const Pa = geo.attributes.position as THREE.BufferAttribute, Wa = geo.attributes.aW as THREE.BufferAttribute;
  const prof = new Float32Array(NV * 2);
  const crest: {x: number; y: number; z: number; tipZ: number; env: number; px: number; Hy: number}[] = [];
  for (let i = 0; i < NU; i++) {
    const x = -W / 2 + (W * i) / (NU - 1); const c = column(pr, x); sampleProfile(ctrlAt(c.px), prof);
    const pitch = sm(0.35, 0.62, c.px), impact = sm(0.76, 0.97, c.px);
    const ex = 1 - Math.abs(x) / (W / 2);
    let top = 0;
    for (let j = 0; j < NV; j++) {
      const zz = prof[j * 2] * c.Hz + c.zOff, yy = prof[j * 2 + 1] * c.Hy;
      const b = Math.min(ex / 0.05, Math.min(j, NV - 1 - j) / 5); const yOff = mix(-0.7, -0.35, smoother(b));
      Pa.setXYZ(i * NV + j, x, yy + yOff, zz);
      const sj = j / SEG; const yr = c.Hy > 0.01 ? yy / H : 0;
      let gw = 1 - sm(0.02, 0.28, yr); if (sj < 4) gw = Math.max(gw, 0.4); if (b < 1) gw = 1;
      const lipW = sm(4.4, 5.3, sj) * (1 - sm(8.4, 9.3, sj)) * (0.55 + 0.45 * (1 - sm(5.5, 7.5, sj)));
      const thin = Math.min(1, lipW * pitch * pitch + sm(3.4, 4.2, sj) * (1 - sm(5.0, 5.8, sj)) * 0.45 * sm(0.18, 0.45, c.px) * (1 - impact)) * c.taper;
      let foam = sj < 3.5 ? 0.05 : 0;
      foam += sm(11.6, 12.1, sj) * (1 - sm(12.5, 12.95, sj)) * sm(0.45, 0.7, c.px) * 0.6;
      foam += sm(6.4, 7.0, sj) * (1 - sm(7.6, 8.3, sj)) * sm(0.6, 0.78, c.px) * 0.3;
      foam += impact * (sj >= 5 ? 1 : sj >= 3 ? 0.55 : 0.15);
      foam += sm(0.92, 1.0, c.px) * 0.4;
      Wa.setXYZW(i * NV + j, gw, thin * (1 - impact * 0.8), Math.min(1, foam * (0.35 + 0.65 * c.taper)), j / (NV - 1));
      if (sj >= 2 && sj <= 8 && yy > prof[top * 2 + 1] * c.Hy) top = j;
    }
    crest.push({x, y: prof[top * 2 + 1] * c.Hy, z: prof[top * 2] * c.Hz + c.zOff, tipZ: D[7][0] * c.Hz + c.zOff, env: c.env * c.taper, px: c.px, Hy: c.Hy});
  }
  Pa.needsUpdate = true; Wa.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();

  // ---- spray mane + whitewater explosion (deterministic: seeded params, ages from t / progress)
  const puffs = useMemo(() => {
    const r = rng(1234); const mane = Array.from({length: 900}, () => ({u: r(), ph: r(), r1: r(), r2: r(), r3: r(), rot: r() * 6.28, tile: Math.floor(r() * 4)}));
    const boom = Array.from({length: 560}, () => ({u: r(), b: r(), r1: r(), r2: r(), r3: r(), rot: r() * 6.28, tile: Math.floor(r() * 4)}));
    const bore = Array.from({length: 220}, () => ({u: r(), b: r(), r1: r(), r2: r(), rot: r() * 6.28, tile: Math.floor(r() * 4)}));
    return {mane, boom, bore};
  }, []);
  const out: Puff[] = []; const k = H / 25; const ox = pos[0], oy = pos[1];
  const colAt = (u: number) => crest[Math.min(NU - 1, Math.max(0, Math.round(u * (NU - 1))))];
  if (spray > 0) for (const m of puffs.mane) {
    const uu = 0.5 + (m.u - 0.5) * 0.75; const c = colAt(uu); const Lf = 1.7 + m.r3 * 0.8;
    const e = sm(0.22, 0.42, c.px) * (1 - sm(0.82, 0.95, c.px)) * c.env * spray; if (e < 0.02) continue;
    const age = ((t / Lf + m.ph) % 1) * Lf;
    const vx = (m.r1 - 0.5) * 2.5, vy = (3.5 + 5 * m.r2) * k, vz = -(2.5 + 6 * m.r1) * k;
    out.push({x: ox + c.x + vx * age, y: oy + c.y + 0.5 + vy * age - 1.4 * age * age, z: z0 + c.z + vz * age - 2.6 * age * age,
      size: (3 + age * 7) * k * (0.6 + 0.8 * m.r3), a: e * 0.12 * Math.pow(1 - age / Lf, 1.4) * sm(0, 0.18, age), rot: m.rot + age * 0.3, tile: m.tile});
  }
  if (explosion > 0) {
    for (const m of puffs.boom) {
      const uu = 0.5 + (m.u - 0.5) * 0.72; const c = colAt(uu); const birth = 0.76 + m.b * 0.2; const age = (c.px - birth) / rate; if (age <= 0) continue;
      const hk = Math.sqrt(Math.max(0.05, c.env)) * k; const kd = 0.55;
      const vy = (9 + 15 * m.r2) * hk, vz = (3 + 9 * m.r1) * hk, vx = (m.r3 - 0.5) * 6;
      const g = (1 - Math.exp(-kd * age)) / kd;
      const y = Math.max(1.2 * k, 1 + vy * g - 1.6 * age * age);
      out.push({x: ox + c.x + vx * g, y: oy + y, z: z0 + c.tipZ + vz * g + age * 2, size: (4.5 + 12 * Math.pow(age, 0.7)) * k * (0.7 + 0.6 * m.r3),
        a: 0.55 * sm(0, 0.3, age) * (1 - sm(2.8, 6.5, age)) * explosion, rot: m.rot + age * 0.15 * (m.r1 - 0.5), tile: m.tile});
    }
    for (const m of puffs.bore) {
      const uu = 0.5 + (m.u - 0.5) * 0.85; const c = colAt(uu); const birth = 0.8 + m.b * 0.18; const age = (c.px - birth) / rate; if (age <= 0) continue;
      out.push({x: ox + c.x + (m.r1 - 0.5) * 5, y: oy + (1 + 3 * m.r2) * k + age * 0.4, z: z0 + c.tipZ + (2 + 5 * m.r1) * k + age * (3.5 + 2 * m.r2),
        size: (6 + 7 * m.r2 + age * 2.5) * k, a: 0.6 * sm(0, 0.3, age) * c.env ** 0.5 * explosion, rot: m.rot, tile: m.tile});
    }
  }
  return (<group>
    <mesh geometry={geo} material={mat} position={[pos[0], pos[1], z0]} frustumCulled={false} />
    <Puffs preset={p} puffs={out} bright={pr.sprayBright ?? 1} />
  </group>);
};
