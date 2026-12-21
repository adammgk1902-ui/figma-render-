// S4 "The Scale (al-Mizan)" (Qur'an 21:47). Visual only: no text, no audio.
// Duration-agnostic: all motion keyed to p = frame / dur.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Person, Crowd} from '../humans/Humans';

type V3 = [number, number, number];
// ---------- small helpers (self-contained) ----------
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const eio = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const eout = (k: number) => 1 - Math.pow(1 - k, 3);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const keyPath = (p: number, ks: [number, V3, V3][]): [V3, V3] => {
  if (p <= ks[0][0]) return [ks[0][1], ks[0][2]];
  for (let i = 0; i < ks.length - 1; i++) {
    const [p0, a0, b0] = ks[i], [p1, a1, b1] = ks[i + 1];
    if (p <= p1) { const k = eio(clamp((p - p0) / (p1 - p0))); return [lerp3(a0, a1, k), lerp3(b0, b1, k)]; }
  }
  const l = ks[ks.length - 1]; return [l[1], l[2]];
};
const rotY = (v: V3, a: number): V3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const radialTex = (stops: [number, string][]) => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const Cam: React.FC<{pos: V3; look: V3; fov: number}> = ({pos, look, fov}) => {
  const {camera} = useThree(); const c = camera as THREE.PerspectiveCamera;
  c.position.set(...pos); c.lookAt(...look); if (c.fov !== fov || c.far < 900) { c.fov = fov; c.far = 1200; c.near = 0.05; c.updateProjectionMatrix(); }
  return null;
};
const Setup: React.FC<{fog: string; near: number; far: number}> = ({fog, near, far}) => {
  const {gl, scene} = useThree();
  useMemo(() => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.0; gl.outputColorSpace = THREE.SRGBColorSpace; gl.shadowMap.enabled = false;
    scene.background = new THREE.Color('#05070c'); scene.fog = new THREE.Fog(fog, near, far); }, [gl, scene, fog, near, far]);
  return null;
};
// ---------- sky dome: deep night above, pale dawn band at horizon, soft source of light high ahead ----------
const skyMat = (top: string, hor: string, band: string, src: string, srcDir: V3) => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {cT: {value: new THREE.Color(top)}, cH: {value: new THREE.Color(hor)}, cB: {value: new THREE.Color(band)}, cS: {value: new THREE.Color(src)}, sD: {value: new THREE.Vector3(...srcDir).normalize()}},
  vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z=gl_Position.w; }',
  fragmentShader: `uniform vec3 cT,cH,cB,cS,sD; varying vec3 vW;
  float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  void main(){ vec3 d=normalize(vW); float h=d.y;
    vec3 c=mix(cH,cT,smoothstep(-0.02,0.55,h));
    c+=cB*exp(-abs(h-0.01)*22.0)*0.55;
    float s=max(dot(d,sD),0.0); c+=cS*(pow(s,60.0)*0.5+pow(s,10.0)*0.07);
    float n=h21(floor(d.xz*900.0+d.y*300.0)); c+=vec3(n*0.012);
    gl_FragColor=vec4(c,1.0); }`,
});
const groundTex = () => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; const r = rng(31);
  x.fillStyle = '#7d7468'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const v = 90 + r() * 70; x.fillStyle = `rgba(${v},${v * 0.93},${v * 0.84},0.35)`; const s = 1 + r() * 4; x.fillRect(r() * 256, r() * 256, s, s * (0.4 + r())); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(140, 140); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
// volumetric-feel shaft: open cone, additive, fades to top and at silhouette edges
const shaftMat = (col: string) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: {c: {value: new THREE.Color(col)}, o: {value: 1}},
  vertexShader: 'varying vec2 vU; varying float vF; void main(){ vU=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vec3 n=normalize(normalMatrix*normal); vF=abs(dot(n,normalize(-mv.xyz))); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 c; uniform float o; varying vec2 vU; varying float vF; void main(){ float a=pow(vF,2.2)*(1.0-smoothstep(0.55,1.0,vU.y))*smoothstep(0.0,0.08,vU.y); gl_FragColor=vec4(c*a*o,1.0); }',
});
const Shaft: React.FC<{pos: V3; h: number; r0: number; r1: number; col: string; o: number}> = ({pos, h, r0, r1, col, o}) => {
  const m = useMemo(() => shaftMat(col), [col]); m.uniforms.o.value = o;
  return <mesh position={[pos[0], pos[1] + h / 2, pos[2]]} material={m}><cylinderGeometry args={[r1, r0, h, 40, 1, true]} /></mesh>;
};
// glow points with per-point size/colour (sizes in world units)
const ptsMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: {uS: {value: 1000}},
  vertexShader: 'attribute float aS; attribute vec4 aC; varying vec4 vC; uniform float uS; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=max(1.5,aS*uS/-mv.z); float f=1.0-smoothstep(60.0,160.0,-mv.z); vC=vec4(aC.rgb,aC.a*f); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-0.5)*2.0; float a=1.0-smoothstep(0.0,1.0,d); a=a*a; gl_FragColor=vec4(vC.rgb*vC.a*a,1.0); }',
});
const usePts = (n: number) => useMemo(() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
  return {g, m: ptsMat()};
}, [n]);
const PtsScale: React.FC<{m: THREE.ShaderMaterial; fov: number}> = ({m, fov}) => {
  const {gl} = useThree(); const v = new THREE.Vector2(); gl.getDrawingBufferSize(v);
  m.uniforms.uS.value = (v.y / 2) / Math.tan((fov * Math.PI) / 360); return null;
};

// ---------- the balance ----------
// Proportions chosen so both pans stay well inside the 9:16 frame for the whole camera path.
const PIV_Y = 36;   // pivot height
const BL = 10;      // half-beam length
const HANG = 12;    // pan hang below beam end
const PR = 3.4;     // pan radius
const MAXT = 0.11;  // final tilt (rad)
const FOV = 42;
const NP = 520;     // deed particles
const NDUST = 420;

const stoneTex = () => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; const r = rng(17);
  x.fillStyle = '#6e665c'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) { const v = 70 + r() * 80; x.fillStyle = `rgba(${v},${v * 0.95},${v * 0.88},0.25)`; x.fillRect(r() * 256, r() * 256, 1 + r() * 6, 1 + r() * 3); }
  x.strokeStyle = 'rgba(30,26,22,0.35)'; x.lineWidth = 1.5; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, i * 43 + 10); x.lineTo(256, i * 43 + 10 + (r() - 0.5) * 6); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
};
const dishGeo = () => {
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 14; i++) { const k = i / 14; pts.push(new THREE.Vector2(k * PR, Math.pow(k, 2.2) * 0.9)); }
  pts.push(new THREE.Vector2(PR * 1.0, 0.98)); return new THREE.LatheGeometry(pts, 48);
};
const Glow: React.FC<{tex: THREE.Texture; pos: V3; s: number; o: number; col?: string}> = ({tex, pos, s, o, col = '#ffffff'}) => (
  <sprite position={pos} scale={[s, s, 1]}><spriteMaterial map={tex} color={col} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></sprite>
);
const Line3: React.FC<{a: V3; b: V3; r: number; mat: THREE.Material}> = ({a, b, r, mat}) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b); const mid = va.clone().add(vb).multiplyScalar(0.5); const len = va.distanceTo(vb);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return <mesh position={mid} quaternion={q} material={mat}><cylinderGeometry args={[r, r, len, 6, 1, true]} /></mesh>;
};

const Inner: React.FC<{p: number; sec: number}> = ({p, sec}) => {
  const sky = useMemo(() => skyMat('#03050b', '#18161c', '#4e4136', '#FFE0B0', [0, 0.62, -1]), []);
  const gtex = useMemo(groundTex, []);
  const ground = useMemo(() => new THREE.MeshStandardMaterial({map: gtex, color: '#383430', roughness: 1}), [gtex]);
  const st = useMemo(stoneTex, []);
  const stone = useMemo(() => { const t = st.clone(); t.repeat.set(3, 8); t.needsUpdate = true; return new THREE.MeshStandardMaterial({map: t, color: '#8a8070', roughness: 0.85, metalness: 0.1}); }, [st]);
  const stoneStep = useMemo(() => { const t = st.clone(); t.repeat.set(6, 1); t.needsUpdate = true; return new THREE.MeshStandardMaterial({map: t, color: '#6f675c', roughness: 0.9}); }, [st]);
  const goldM = useMemo(() => new THREE.MeshStandardMaterial({color: '#7a5a28', metalness: 0.9, roughness: 0.35, emissive: new THREE.Color('#C8963E'), emissiveIntensity: 0.35}), []);
  const lightM = useMemo(() => new THREE.MeshBasicMaterial({color: new THREE.Color('#FFE2A8').multiplyScalar(1.4), fog: false, toneMapped: false}), []);
  const coolLineM = useMemo(() => new THREE.MeshBasicMaterial({color: '#E9D3A6', transparent: true, opacity: 0.75, fog: false}), []);
  const dish = useMemo(dishGeo, []);
  const dishM = useMemo(() => new THREE.MeshStandardMaterial({color: '#4a3c26', metalness: 0.85, roughness: 0.4, emissive: new THREE.Color('#A87A35'), emissiveIntensity: 0.25, side: THREE.DoubleSide}), []);
  const gTex = useMemo(() => radialTex([[0, 'rgba(255,240,205,1)'], [0.22, 'rgba(255,205,130,0.45)'], [1, 'rgba(255,180,100,0)']]), []);
  const poolTex = useMemo(() => radialTex([[0, 'rgba(255,214,150,0.8)'], [0.5, 'rgba(255,190,110,0.2)'], [1, 'rgba(255,170,90,0)']]), []);

  // camera: start low among the people looking up, slow rise + gentle arc; always far enough that both pans stay in frame
  const [cpos, clook] = keyPath(p, [
    [0.0, [4.5, 1.7, 96], [0, 22, 0]],
    [0.45, [1.0, 4.5, 90], [0, 24, 0]],
    [1.0, [-2.0, 9.0, 85], [1.2, 26.5, 0]],
  ]);
  const sway: V3 = [Math.sin(sec * 0.31) * 0.06, Math.sin(sec * 0.23 + 1) * 0.04, 0];

  // deeds settle in the RIGHT pan (+x); the beam tips gently that way, with a soft damped sway
  const fill = ss(0.12, 0.86, p);
  const tilt = -MAXT * eio(clamp((p - 0.18) / 0.7)) + 0.008 * Math.sin(sec * 1.1) * (1 - fill) + 0.004 * Math.sin(sec * 0.7) * fill;
  const end = (s: number): V3 => [Math.cos(tilt) * BL * s, PIV_Y + Math.sin(tilt) * BL * s, 0];
  const eR = end(1), eL = end(-1);
  const panR: V3 = [eR[0], eR[1] - HANG, 0], panL: V3 = [eL[0], eL[1] - HANG, 0];

  // deed particles
  const D = useMemo(() => { const r = rng(101); return Array.from({length: NP}, () => {
    const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * PR * 0.82;
    return {sx: (r() - 0.5) * 70, sy: 2 + r() * 10, sz: 10 + r() * 55, t0: 0.02 + r() * 0.72, d: 0.16 + r() * 0.12, lx: Math.cos(a) * rr, lz: Math.sin(a) * rr, ly: 0.25 + Math.pow(rr / PR, 2.2) * 0.85 + r() * 0.35 * (1 - rr / PR), s: 0.3 + r() * 0.3, ph: r() * 6.28, arc: 6 + r() * 14};
  }); }, []);
  const pp = usePts(NP);
  let settled = 0;
  {
    const P = pp.g.attributes.position.array as Float32Array, S = pp.g.attributes.aS.array as Float32Array, C = pp.g.attributes.aC.array as Float32Array;
    D.forEach((d, i) => {
      const k = clamp((p - d.t0) / d.d); const e = eio(k);
      const tgt: V3 = [panR[0] + d.lx, panR[1] + d.ly, panR[2] + d.lz];
      const st: V3 = [d.sx, d.sy, d.sz];
      const mid: V3 = [lerp(st[0], tgt[0], 0.5), Math.max(st[1], tgt[1]) + d.arc, lerp(st[2], tgt[2], 0.5)];
      const b = (j: number) => (1 - e) * (1 - e) * st[j] + 2 * (1 - e) * e * mid[j] + e * e * tgt[j];
      P[i * 3] = b(0) + Math.sin(sec * 1.7 + d.ph) * 0.15 * (1 - k); P[i * 3 + 1] = b(1); P[i * 3 + 2] = b(2);
      const vis = p < d.t0 ? 0 : ss(0, 0.08, k);
      if (k >= 1) settled++;
      S[i] = d.s * (k >= 1 ? 0.9 : 1.2);
      C[i * 4] = 1; C[i * 4 + 1] = 0.86 - 0.1 * (i % 3) / 2; C[i * 4 + 2] = 0.58; C[i * 4 + 3] = vis * (k >= 1 ? 0.6 + 0.25 * Math.sin(sec * 2.3 + d.ph) : 0.95);
    });
    pp.g.attributes.position.needsUpdate = true; pp.g.attributes.aS.needsUpdate = true; pp.g.attributes.aC.needsUpdate = true;
  }
  const heap = settled / NP;
  // dust
  const DU = useMemo(() => { const r = rng(9); return Array.from({length: NDUST}, () => ({x: (r() - 0.5) * 70, y: r() * 50, z: -10 + r() * 100, v: 0.08 + r() * 0.2, ph: r() * 6.28, s: 0.05 + r() * 0.09})); }, []);
  const dp = usePts(NDUST);
  {
    const P = dp.g.attributes.position.array as Float32Array, S = dp.g.attributes.aS.array as Float32Array, C = dp.g.attributes.aC.array as Float32Array;
    DU.forEach((d, i) => {
      P[i * 3] = d.x + Math.sin(sec * 0.2 + d.ph) * 0.6; P[i * 3 + 1] = ((d.y + sec * d.v) % 50 + 50) % 50; P[i * 3 + 2] = d.z;
      S[i] = d.s; C[i * 4] = 1; C[i * 4 + 1] = 0.88; C[i * 4 + 2] = 0.7; C[i * 4 + 3] = 0.35 * (0.5 + 0.5 * Math.sin(sec * 0.9 + d.ph));
    });
    dp.g.attributes.position.needsUpdate = true; dp.g.attributes.aS.needsUpdate = true; dp.g.attributes.aC.needsUpdate = true;
  }

  const pulse = 0.5 + 0.5 * Math.sin(sec * 1.2);
  const Pan: React.FC<{pos: V3; e: V3; glow: number}> = ({pos, e, glow}) => (
    <group>
      {[0, 1, 2].map((i) => { const a = (i * Math.PI * 2) / 3 + 0.5; const rim: V3 = [pos[0] + Math.cos(a) * PR * 0.98, pos[1] + 0.98, pos[2] + Math.sin(a) * PR * 0.98];
        return <Line3 key={i} a={[e[0], e[1] - 0.4, e[2]]} b={rim} r={0.045} mat={coolLineM} />; })}
      <mesh geometry={dish} material={dishM} position={pos} />
      <mesh position={[pos[0], pos[1] + 0.98, pos[2]]} rotation={[Math.PI / 2, 0, 0]} material={lightM}><torusGeometry args={[PR, 0.07, 6, 72]} /></mesh>
      <Glow tex={gTex} pos={[pos[0], pos[1] + 1.0, pos[2] + 0.5]} s={9 + 10 * glow} o={0.18 + 0.6 * glow} />
      <Glow tex={gTex} pos={[e[0], e[1], e[2] + 0.4]} s={3.2} o={0.5} />
    </group>
  );
  return (
    <>
      <Setup fog="#18161c" near={60} far={260} />
      <Cam pos={add(cpos, sway)} look={clook} fov={FOV} />
      <PtsScale m={pp.m} fov={FOV} /><PtsScale m={dp.m} fov={FOV} />
      <mesh material={sky} renderOrder={-10}><sphereGeometry args={[900, 32, 16]} /></mesh>
      <hemisphereLight args={['#8d93ad', '#1a1612', 0.5]} />
      <directionalLight position={[-20, 60, 40]} intensity={0.9} color="#FFE6C0" />
      <directionalLight position={[30, 20, -40]} intensity={0.6} color="#9FB2E0" />
      <pointLight position={[0, PIV_Y + 2, 6]} intensity={300} distance={60} decay={1.6} color="#FFD69A" />
      <pointLight position={[panR[0], panR[1] + 3, 4]} intensity={60 + 260 * heap} distance={30} decay={1.6} color="#FFCB80" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={ground}><planeGeometry args={[900, 900]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 4]}><planeGeometry args={[60, 60]} /><meshBasicMaterial map={poolTex} transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      {/* great faint shaft from above onto the balance */}
      <Shaft pos={[0, 0, 0]} h={140} r0={9} r1={26} col="#E8CFA2" o={0.05 + 0.015 * pulse} />
      {/* plinth: three ancient steps with glowing seams */}
      {[[22, 0], [16, 1.4], [11, 2.8]].map(([w, y], i) => (
        <group key={i}>
          <mesh position={[0, y + 0.7, 0]} material={stoneStep}><boxGeometry args={[w, 1.4, w * 0.7]} /></mesh>
          <mesh position={[0, y + 1.38, w * 0.35 + 0.01]} material={lightM}><boxGeometry args={[w, 0.06, 0.02]} /></mesh>
        </group>
      ))}
      {/* pillar with inlaid light */}
      <mesh position={[0, 4.2 + 15.5, 0]} material={stone}><cylinderGeometry args={[1.25, 2.0, 31, 14]} /></mesh>
      {[-0.35, 0.35].map((x, i) => <mesh key={i} position={[x * 2.6, 19.7, 1.68]} rotation={[0, 0, x * 0.02]} material={lightM}><boxGeometry args={[0.05, 29, 0.05]} /></mesh>)}
      {[8, 16, 24, 31].map((y, i) => <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldM}><torusGeometry args={[2.0 - (y / 35) * 0.72, 0.16, 8, 40]} /></mesh>)}
      <mesh position={[0, 35.3, 0]} material={goldM}><cylinderGeometry args={[1.5, 1.2, 1.0, 24]} /></mesh>
      {/* pivot of light */}
      <mesh position={[0, PIV_Y, 0.2]} material={lightM}><sphereGeometry args={[0.75, 24, 16]} /></mesh>
      <Glow tex={gTex} pos={[0, PIV_Y, 1]} s={16 + 2 * pulse} o={0.75} />
      <mesh position={[0, PIV_Y + 1.6, 0]} material={goldM}><coneGeometry args={[0.35, 2.4, 16]} /></mesh>
      {/* beam */}
      <group position={[0, PIV_Y, 0]} rotation={[0, 0, tilt]}>
        <mesh material={goldM}><boxGeometry args={[BL * 2 + 0.6, 0.55, 0.6]} /></mesh>
        <mesh position={[0, 0, 0.31]} material={lightM}><boxGeometry args={[BL * 2, 0.07, 0.02]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * BL, 0, 0]} material={goldM}><sphereGeometry args={[0.55, 16, 12]} /></mesh>)}
      </group>
      {Pan({pos: panR, e: eR, glow: 0.25 + 0.75 * heap})}
      {Pan({pos: panL, e: eL, glow: 0.15})}
      {/* the people, tiny before it: a crowd at the base and a few near the camera, seen from behind */}
      <Crowd count={260} seed={21} area={[70, 56]} pose="lookUp" t={1} facing={Math.PI} position={[0, 0, 44]} />
      <Person model="f1" pose="lookUp" t={ss(0.0, 0.4, p)} seed={1} position={[3.2, 0, 87]} rotation={[0, Math.PI, 0]} />
      <Person model="m3" pose="lookUp" t={0.7} seed={2} position={[5.6, 0, 84.5]} rotation={[0, Math.PI - 0.15, 0]} />
      <Person model="f2" pose="stand" t={0} seed={3} position={[1.2, 0, 82]} rotation={[0, Math.PI + 0.1, 0]} />
      <points geometry={pp.g} material={pp.m} />
      <points geometry={dp.g} material={dp.m} />
    </>
  );
};

export const S4Scale: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame(); const p = clamp(f / Math.max(1, dur - 1)); const sec = f / 60;
  return (
    <AbsoluteFill style={{backgroundColor: '#05070c'}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: FOV, position: [0, 2, 90], near: 0.1, far: 1200}}>
        <Inner p={p} sec={sec} />
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(2,3,6,0.55) 100%)', pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
