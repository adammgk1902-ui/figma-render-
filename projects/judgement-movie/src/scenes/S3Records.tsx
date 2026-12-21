// S3 "The Records" (Qur'an 69:19, 69:25). Visual only: no text, no audio.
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

// ---------- the book of light ----------
const pageTex = (warm: boolean) => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d')!;
  x.fillStyle = warm ? '#FFF2D2' : '#8C97AE'; x.fillRect(0, 0, 256, 320);
  x.strokeStyle = warm ? 'rgba(190,140,60,0.9)' : 'rgba(60,70,90,0.8)'; x.lineWidth = 5; x.strokeRect(16, 16, 224, 288);
  const r = rng(warm ? 3 : 9); x.fillStyle = warm ? 'rgba(170,120,50,0.55)' : 'rgba(50,58,76,0.6)';
  for (let row = 0; row < 13; row++) { let xx = 222; while (xx > 36) { const w = 10 + r() * 34; x.fillRect(xx - w, 40 + row * 20, w, 3); xx -= w + 8; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const Book: React.FC<{warm: boolean; glow: number; pos: V3; rot: V3; open: number}> = ({warm, glow, pos, rot, open}) => {
  const pt = useMemo(() => pageTex(warm), [warm]);
  const gt = useMemo(() => warm ? radialTex([[0, 'rgba(255,236,190,1)'], [0.25, 'rgba(255,196,110,0.55)'], [1, 'rgba(255,170,80,0)']]) : radialTex([[0, 'rgba(170,190,230,0.8)'], [0.4, 'rgba(110,130,170,0.25)'], [1, 'rgba(80,100,140,0)']]), [warm]);
  const pageM = useMemo(() => new THREE.MeshStandardMaterial({map: pt, emissiveMap: pt, emissive: new THREE.Color(warm ? '#FFD58A' : '#8090B0'), roughness: 0.8}), [pt, warm]);
  pageM.emissiveIntensity = warm ? 0.5 + 1.8 * glow : 0.06 + 0.16 * glow;
  const coverM = useMemo(() => new THREE.MeshStandardMaterial({color: warm ? '#6b4b1f' : '#20252f', roughness: 0.5, metalness: 0.3, emissive: new THREE.Color(warm ? '#B8862E' : '#1c2433')}), [warm]);
  coverM.emissiveIntensity = warm ? 0.25 + 0.8 * glow : 0.2;
  const W = 0.17, H = 0.24;
  return (
    <group position={pos} rotation={rot}>
      {[-1, 1].map((s) => (
        <group key={s} rotation={[0, -s * (1 - open) * 1.25, 0]}>
          <mesh material={coverM} position={[s * W / 2, 0, -0.006]}><boxGeometry args={[W, H, 0.008]} /></mesh>
          <mesh material={pageM} position={[s * W / 2 * 0.96, 0, 0.004]}><boxGeometry args={[W * 0.94, H * 0.94, 0.012]} /></mesh>
        </group>
      ))}
      <sprite scale={[warm ? 1.0 + 1.1 * glow : 0.6, warm ? 1.0 + 1.1 * glow : 0.6, 1]}><spriteMaterial map={gt} transparent opacity={warm ? 0.3 + 0.55 * glow : 0.2 + 0.12 * glow} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
    </group>
  );
};
// light streak trailing a falling book
const Trail: React.FC<{pos: V3; len: number; o: number; warm: boolean}> = ({pos, len, o, warm}) => {
  const t = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 32; c.height = 256; const x = c.getContext('2d')!;
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 256); const gx = x.getImageData(0, 0, 32, 256);
    for (let y = 0; y < 256; y++) for (let i = 0; i < 32; i++) { const k = 1 - Math.abs(i - 15.5) / 16; gx.data[(y * 32 + i) * 4 + 3] *= k * k; }
    x.putImageData(gx, 0, 0); const tt = new THREE.CanvasTexture(c); return tt;
  }, []);
  if (o <= 0.001) return null;
  return <sprite position={[pos[0], pos[1] + len / 2, pos[2]]} scale={[0.12, len, 1]}><spriteMaterial map={t} color={warm ? '#FFD999' : '#9AAAC8'} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>;
};

// ---------- layout ----------
const A_POS: V3 = [0.9, 0, 0];
const A_ROT = Math.PI; // facing -z, away from camera
const B_POS: V3 = [-2.6, 0, -3.6];
const B_ROT = Math.PI + 0.5; // facing away, turned further to the left (away from the light)
// palm positions of the kit's m1 body at holdRight/holdLeft t=1 (wrist measured at (∓0.186, 1.28, 0.408)), model-local, model faces +z
const HAND_R: V3 = [-0.2, 1.33, 0.5];
const HAND_L: V3 = [0.2, 1.33, 0.5];
const NL = 240; // descending lights over the crowd
const TRL = 6;  // trail samples
const ND = 360; // dust motes
const FOV = 34;

const Inner: React.FC<{p: number; sec: number}> = ({p, sec}) => {
  const sky = useMemo(() => skyMat('#03050b', '#1b1a22', '#5a4a3e', '#FFDDA6', [0.05, 0.3, -1]), []);
  const gtex = useMemo(groundTex, []);
  const ground = useMemo(() => new THREE.MeshStandardMaterial({map: gtex, color: '#3a3733', roughness: 1}), [gtex]);
  const poolTex = useMemo(() => radialTex([[0, 'rgba(255,214,150,0.9)'], [0.5, 'rgba(255,190,110,0.25)'], [1, 'rgba(255,170,90,0)']]), []);
  const coolPool = useMemo(() => radialTex([[0, 'rgba(140,160,200,0.5)'], [1, 'rgba(100,120,170,0)']]), []);

  // camera
  const [cpos, clook] = keyPath(p, [
    [0.0, [0.6, 7.5, 17], [0.2, 6.5, -40]],
    [0.3, [1.9, 2.7, 4.8], [0.7, 2.2, -6]],
    [0.5, [1.5, 2.05, 2.6], [0.9, 1.5, -3]],
    [0.63, [1.45, 2.0, 2.3], [0.85, 1.6, -3]],
    [0.82, [-3.5, 2.0, -0.3], [-2.75, 1.3, -4.0]],
    [1.0, [-3.75, 1.85, -0.85], [-2.85, 1.25, -4.1]],
  ]);
  const sway: V3 = [Math.sin(sec * 0.37) * 0.03, Math.sin(sec * 0.29 + 1) * 0.02, 0];

  // book A (right hand, warm)
  const handA = add(A_POS, rotY(HAND_R, A_ROT));
  const kA = eout(clamp((p - 0.27) / 0.23));
  const liftA = ss(0.36, 0.5, p); // the arm rises to receive it
  const bookA: V3 = [lerp(handA[0] + 0.4, handA[0], kA), lerp(handA[1] + 13, handA[1], kA), lerp(handA[2] - 3, handA[2], kA)];
  const flashA = ss(0.47, 0.5, p) * (1 - ss(0.52, 0.66, p));
  const glowA = clamp(0.55 + flashA * 0.9 + 0.25 * ss(0.5, 0.62, p));

  // book B (left hand, cold, dim)
  const handB = add(B_POS, rotY(HAND_L, B_ROT));
  const kB = eout(clamp((p - 0.62) / 0.2));
  const bookB: V3 = [lerp(handB[0] - 0.5, handB[0], kB), lerp(handB[1] + 11, handB[1], kB), lerp(handB[2] - 2, handB[2], kB)];
  const liftB = ss(0.7, 0.82, p);

  // descending lights over the crowd
  const L = useMemo(() => { const r = rng(77); return Array.from({length: NL}, () => ({
    x: (r() - 0.5) * 60, z: -16 - r() * 62, y1: 1.15 + r() * 0.25, y0: 40 + r() * 30, t0: -0.25 + r() * 1.05, d: 0.16 + r() * 0.1, warm: r() < 0.7, s: 0.5 + r() * 0.5,
  })); }, []);
  const lp = usePts(NL * TRL);
  {
    const P = lp.g.attributes.position.array as Float32Array, S = lp.g.attributes.aS.array as Float32Array, C = lp.g.attributes.aC.array as Float32Array;
    L.forEach((l, i) => {
      const k = clamp((p - l.t0) / l.d); const vis = p >= l.t0 ? 1 : 0; const y = lerp(l.y0, l.y1, eout(k)); const v = (1 - eout(k)) * 3.5 + 0.02;
      const col = l.warm ? [1.0, 0.82, 0.52] : [0.55, 0.63, 0.82];
      for (let j = 0; j < TRL; j++) {
        const q = i * TRL + j; P[q * 3] = l.x; P[q * 3 + 1] = y + j * v * 0.9; P[q * 3 + 2] = l.z;
        const landed = k >= 1; const head = j === 0;
        S[q] = (head ? (landed ? 0.9 : 1.3) : 0.9 - j * 0.1) * l.s * (l.warm ? 1 : 0.7);
        const a = vis * (head ? (l.warm ? 1 : 0.5) * (landed ? 0.75 + 0.25 * Math.sin(sec * 2 + i) : 1) : (landed ? 0 : 0.5 * (1 - j / TRL)));
        C[q * 4] = col[0]; C[q * 4 + 1] = col[1]; C[q * 4 + 2] = col[2]; C[q * 4 + 3] = a;
      }
    });
    lp.g.attributes.position.needsUpdate = true; lp.g.attributes.aS.needsUpdate = true; lp.g.attributes.aC.needsUpdate = true;
  }
  // dust motes near the camera's path
  const D = useMemo(() => { const r = rng(5); return Array.from({length: ND}, () => ({x: -9 + r() * 14, y: r() * 6, z: -9 + r() * 15, v: 0.04 + r() * 0.08, ph: r() * 6.28, s: 0.012 + r() * 0.022})); }, []);
  const dp = usePts(ND);
  {
    const P = dp.g.attributes.position.array as Float32Array, S = dp.g.attributes.aS.array as Float32Array, C = dp.g.attributes.aC.array as Float32Array;
    D.forEach((d, i) => {
      const y = ((d.y + sec * d.v) % 6 + 6) % 6; const x = d.x + Math.sin(sec * 0.3 + d.ph) * 0.15;
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = d.z + Math.cos(sec * 0.2 + d.ph) * 0.1;
      const nearA = Math.exp(-((x - A_POS[0]) ** 2 + (d.z - A_POS[2]) ** 2) / 3);
      S[i] = d.s; const w = 0.35 + 0.65 * nearA * (0.5 + glowA);
      C[i * 4] = 1; C[i * 4 + 1] = 0.85; C[i * 4 + 2] = 0.62; C[i * 4 + 3] = w * (0.5 + 0.5 * Math.sin(sec * 1.3 + d.ph)) * 0.8;
    });
    dp.g.attributes.position.needsUpdate = true; dp.g.attributes.aS.needsUpdate = true; dp.g.attributes.aC.needsUpdate = true;
  }

  const coldTone = ss(0.66, 0.85, p);
  return (
    <>
      <Setup fog="#1b1a22" near={18} far={170} />
      <Cam pos={add(cpos, sway)} look={clook} fov={FOV} />
      <PtsScale m={lp.m} fov={FOV} /><PtsScale m={dp.m} fov={FOV} />
      <mesh material={sky} renderOrder={-10}><sphereGeometry args={[900, 32, 16]} /></mesh>
      <hemisphereLight args={['#8d93ad', '#1a1612', 0.55 - 0.2 * coldTone]} />
      <directionalLight position={[2, 9, -14]} intensity={1.4} color="#FFE1B4" />
      <directionalLight position={[-6, 4, 8]} intensity={0.18 + 0.12 * coldTone} color="#8EA3D0" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={ground}><planeGeometry args={[700, 700]} /></mesh>
      {/* warm pool + shaft on A, cold pale shaft on B */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[A_POS[0], 0.01, A_POS[2] - 0.2]}><planeGeometry args={[4, 4]} /><meshBasicMaterial map={poolTex} transparent opacity={0.12 + 0.3 * glowA * ss(0.3, 0.5, p)} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[B_POS[0], 0.01, B_POS[2]]}><planeGeometry args={[3, 3]} /><meshBasicMaterial map={coolPool} transparent opacity={0.35 * ss(0.62, 0.82, p)} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      <Shaft pos={[A_POS[0], 0, A_POS[2] - 0.3]} h={22} r0={0.7} r1={1.8} col="#FFC97A" o={(0.03 + 0.06 * ss(0.25, 0.5, p)) * (1 - 0.6 * ss(0.62, 0.8, p))} />
      <Shaft pos={[B_POS[0], 0, B_POS[2]]} h={20} r0={0.8} r1={2.0} col="#6E83B0" o={0.07 * ss(0.6, 0.82, p)} />
      {/* distant great shafts over the crowd */}
      {[[-14, -38, 3], [9, -52, 4], [26, -30, 3], [-30, -60, 5], [2, -75, 6]].map(([x, z, r], i) => (
        <Shaft key={i} pos={[x, 0, z]} h={90} r0={r} r1={r * 3} col="#D9C2A0" o={0.03 + 0.01 * Math.sin(sec * 0.4 + i)} />
      ))}
      {/* the crowd on the plain */}
      <Crowd count={150} seed={4} area={[60, 62]} pose="lookUp" t={1} facing={Math.PI} position={[0, 0, -47]} />
      <Crowd count={30} seed={9} area={[26, 8]} pose="lookUp" t={0.6} facing={Math.PI} position={[-2, 0, -17]} />
      {/* A: book into the RIGHT hand, seen from behind */}
      <Person model="m1" pose="holdRight" t={liftA} seed={1} position={A_POS} rotation={[0, A_ROT, 0]} />
      {/* B: book into the LEFT hand, turned away */}
      <Person model="m2" pose="holdLeft" t={liftB} seed={2} position={B_POS} rotation={[0, B_ROT, 0]} />
      {p > 0.2 && <Book warm glow={glowA} pos={bookA} rot={[-1.0 * kA - 0.2, 0.3 * (1 - kA), 0.4 * (1 - kA)]} open={0.35 + 0.35 * ss(0.5, 0.62, p)} />}
      {p > 0.2 && <Trail warm pos={bookA} len={4.5 * (1 - kA)} o={0.8 * (1 - kA) * ss(0.25, 0.3, p)} />}
      {p > 0.45 && <pointLight position={add(bookA, [0, 0.25, 0.1])} intensity={1.2 * glowA} distance={3.5} decay={1.8} color="#FFCF85" />}
      {p > 0.55 && <Book warm={false} glow={kB} pos={bookB} rot={[-0.5 - 0.6 * kB, -0.4, 0.2]} open={0.15} />}
      {p > 0.55 && <Trail warm={false} pos={bookB} len={3.5 * (1 - kB)} o={0.45 * (1 - kB)} />}
      <points geometry={lp.g} material={lp.m} />
      <points geometry={dp.g} material={dp.m} />
    </>
  );
};

export const S3Records: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame(); const p = clamp(f / Math.max(1, dur - 1)); const sec = f / 60;
  return (
    <AbsoluteFill style={{backgroundColor: '#05070c'}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: FOV, position: [0, 2, 10], near: 0.05, far: 1200}}>
        <Inner p={p} sec={sec} />
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(2,3,6,0.55) 100%)', pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
