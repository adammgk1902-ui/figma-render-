import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {Env, Setup, CamRig, useRadialTex} from '../c/three';
import {ramp, clamp, lerp, rng, track} from '../util';
import {S, T, TOTAL, inS} from '../timeline';

const Canvas: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{position: 'absolute', inset: 0}}>
    <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 30, position: [0, 0, 5]}}>{children}</ThreeCanvas>
  </div>
);
const Motes: React.FC<{u: number; n?: number; spread?: number; y0?: number; color?: string; o?: number}> = ({u, n = 50, spread = 2.2, y0 = 0, color = 'rgba(255,214,150,1)', o = 1}) => {
  const tex = useRadialTex(color, 'rgba(255,200,120,0)');
  const pts = useMemo(() => { const r = rng(5); return Array.from({length: n}, () => ({x: (r() - 0.5) * spread * 2, y: r() * 2.6, z: (r() - 0.5) * spread, s: 0.02 + r() * 0.04, ph: r() * 6.28, v: 0.05 + r() * 0.08})); }, [n, spread]);
  return (<group>{pts.map((p, i) => {
    const y = y0 - 0.9 + (((p.y + u * p.v) % 2.6) + 2.6) % 2.6; const x = p.x + Math.sin(u * 0.5 + p.ph) * 0.08;
    return <sprite key={i} position={[x, y, p.z]} scale={[p.s * 3, p.s * 3, 1]}><spriteMaterial map={tex} transparent opacity={o * 0.55 * (0.6 + 0.4 * Math.sin(u * 2 + p.ph))} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>;
  })}</group>);
};
// lighting rig reused from the sunnah lantern scenes: warm key spot, blue rim, cyan fill, low ambient
const Rig: React.FC<{key_?: number}> = ({key_ = 22}) => (<>
  <spotLight position={[-2.2, 3.8, 2.4]} angle={0.55} penumbra={0.9} intensity={key_} distance={14} decay={1.6} color="#FFE8CC" />
  <pointLight position={[2.4, 1.4, -2.2]} intensity={12} color="#3B82F6" distance={10} decay={1.6} />
  <pointLight position={[-2.4, 0.4, -2]} intensity={5} color="#38BDF8" distance={8} decay={1.6} />
  <ambientLight intensity={0.07} />
</>);

// ---------------- EARTH (hook, trumpet, rise, loop) ----------------
const earthTex = () => {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!;
  const im = x.createImageData(W, H); const r = rng(77); const G = 48, g = Array.from({length: G * G}, () => r());
  const vn = (u: number, v: number) => { const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j; const s = (a: number) => a * a * (3 - 2 * a);
    const at = (a: number, b: number) => g[((b % G) + G) % G * G + ((a % G) + G) % G];
    return lerp(lerp(at(i, j), at(i + 1, j), s(fu)), lerp(at(i, j + 1), at(i + 1, j + 1), s(fu)), s(fv)); };
  const em = x.createImageData(W, H);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const u = (px / W) * 12, v = (py / H) * 6; let n = 0, a = 0.5, f = 1;
    for (let o = 0; o < 5; o++) { n += a * vn(u * f, v * f); a *= 0.5; f *= 2; }
    const lat = Math.abs(py / H - 0.5) * 2; const land = n > 0.52 && lat < 0.86; const i = (py * W + px) * 4;
    if (land) { const k = (n - 0.52) * 3; im.data[i] = 34 + k * 40; im.data[i + 1] = 46 + k * 36; im.data[i + 2] = 58 + k * 20; }
    else { im.data[i] = 8; im.data[i + 1] = 22 + n * 18; im.data[i + 2] = 48 + n * 40; }
    if (lat > 0.9) { im.data[i] = im.data[i + 1] = im.data[i + 2] = 160; }
    im.data[i + 3] = 255;
    const lt = land && r() < 0.012 ? 255 : 0; em.data[i] = lt; em.data[i + 1] = lt * 0.75; em.data[i + 2] = lt * 0.4; em.data[i + 3] = 255;
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; c2.getContext('2d')!.putImageData(em, 0, 0);
  const e = new THREE.CanvasTexture(c2); e.colorSpace = THREE.SRGBColorSpace; return [t, e];
};
const atmoMat = (color: string) => new THREE.ShaderMaterial({
  uniforms: {c: {value: new THREE.Color(color)}, k: {value: 1}},
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.0-abs(dot(vN,vV)),2.6); gl_FragColor=vec4(c*f*k*1.6, f*k); }',
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
});
const NP = 700;
export const Earth3D: React.FC<{t: number}> = ({t}) => (inS(t, 'hook') || inS(t, 'loop') || inS(t, 'trumpet') || inS(t, 'rise') ? <Earth3DI t={t} /> : null);
const Earth3DI: React.FC<{t: number}> = ({t}) => {
  const [tex, emi] = useMemo(earthTex, []);
  const atmo = useMemo(() => atmoMat('#5AA8FF'), []);
  const glowTex = useRadialTex('rgba(255,236,190,1)', 'rgba(255,220,160,0)');
  const mode = inS(t, 'trumpet') ? 'trumpet' : inS(t, 'rise') ? 'rise' : 'hook';
  const u = inS(t, 'loop') ? t - TOTAL : t; // hook/loop continuous through the seam
  const ER = 1.7, EC: [number, number, number] = [0, -1.55, 0];
  // camera
  let cam: [number, number, number] = [0, 0.25, 7.2], look: [number, number, number] = [0, 0.35, 0];
  if (mode === 'hook') { cam = [Math.sin(u * 0.03) * 0.5, 0.25 + u * 0.01, 7.2 - u * 0.04]; }
  if (mode === 'trumpet') { const k = ramp(t, S.trumpet[0], S.trumpet[1]); cam = [lerp(0.4, -0.2, k), lerp(0.4, 0.2, k), lerp(7.6, 7.0, k)]; }
  if (mode === 'rise') { const k = ramp(t, S.rise[0], S.rise[1]); cam = [lerp(-0.3, 0.3, k), lerp(0.3, 0.7, k), lerp(7.4, 8.2, k)]; look = [0, lerp(0.35, 0.6, k), 0]; }
  const dead = mode === 'trumpet' ? ramp(t, T.dead, T.dead + 1.2) : 0;
  const lights = mode === 'hook' ? 1 : mode === 'trumpet' ? 1 - dead : ramp(t, T.standing - 0.2, T.standing + 1.0);
  // sound / light waves: rings expanding from above (never a horn object)
  const waveT0 = mode === 'trumpet' ? T.horn : mode === 'rise' ? T.again - 0.1 : -99;
  const rings = mode === 'hook' ? [] : Array.from({length: 6}, (_, i) => { const a = t - waveT0 - i * 0.55; if (a < 0 || a > 3.4) return null; return a; });
  // particles of light (rise + gather)
  const P = useMemo(() => { const r = rng(91); return Array.from({length: NP}, () => {
    const th = (r() - 0.5) * 2.4, ph = 0.15 + r() * 1.1; const nx = Math.sin(th) * Math.sin(ph), ny = Math.cos(ph), nz = Math.cos(th) * Math.sin(ph) * 0.9 + 0.1;
    const l = Math.hypot(nx, ny, nz); const gx = (r() - 0.5) * 4.6, gz = (r() - 0.5) * 2.0;
    return {n: [nx / l, ny / l, nz / l], d: r() * 0.9, h: 0.5 + r() * 1.3, g: [gx, 1.25 + (r() - 0.5) * 0.12, gz], ph: r() * 6.28};
  }); }, []);
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3)); return g; }, []);
  const riseK = mode === 'rise' ? 1 : 0;
  if (riseK) {
    const arr = geo.attributes.position.array as Float32Array;
    P.forEach((p, i) => {
      const s = EC.map((c, j) => c + p.n[j] * ER) as number[];
      const up = ramp(t, T.standing - 0.4 + p.d, T.standing + 0.8 + p.d);
      const hov = s.map((c, j) => c + p.n[j] * p.h * up + (j === 1 ? Math.sin(t * 1.5 + p.ph) * 0.03 : 0));
      const gk = ramp(t, T.gathering - 1.2 + p.d * 0.5, T.gathering + 0.6 + p.d * 0.5);
      for (let j = 0; j < 3; j++) arr[i * 3 + j] = lerp(hov[j], p.g[j], gk);
    });
    geo.attributes.position.needsUpdate = true;
  }
  const ptsVis = mode === 'rise' ? ramp(t, T.standing - 0.4, T.standing + 0.2) : 0;
  return (
    <Canvas>
      <Setup bg="#0B0E14" fog={[6, 16]} exposure={1.05} />
      <Env intensity={0.15} />
      <CamRig pos={cam} look={look} fov={30} />
      <directionalLight position={[-3, 4, 3]} intensity={lerp(1.6, 0.5, dead)} color="#FFE8CC" />
      <pointLight position={[2.6, 1.0, -2.5]} intensity={18} color="#3B82F6" distance={12} decay={1.4} />
      <ambientLight intensity={0.05} />
      <group position={EC} rotation={[0.25, u * 0.05 + 1.2, 0]}>
        <mesh><sphereGeometry args={[ER, 96, 64]} /><meshPhysicalMaterial map={tex} emissiveMap={emi} emissive="#FFC070" emissiveIntensity={1.6 * lights} roughness={0.55} clearcoat={0.4} clearcoatRoughness={0.4} /></mesh>
      </group>
      <mesh position={EC} material={atmo} scale={1.08}><sphereGeometry args={[ER, 64, 48]} /></mesh>
      {/* dawn glow on the horizon */}
      <sprite position={[0, EC[1] + ER * 0.98, -0.6]} scale={[7, 1.6, 1]}><spriteMaterial map={glowTex} transparent opacity={(mode === 'hook' ? 0.45 : 0.3) * (1 - 0.6 * dead)} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
      {rings.map((a, i) => a === null ? null : (
        <mesh key={i} position={[0, 1.2, -0.5]} rotation={[0, 0, Math.PI]} scale={0.15 + a * 1.25}>
          <torusGeometry args={[1, 0.012, 8, 128, Math.PI]} />
          <meshBasicMaterial color={mode === 'rise' ? '#FFE3A3' : '#BFE3FF'} transparent opacity={Math.max(0, 1 - a / 3.4) * 0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {mode !== 'hook' && <sprite position={[0, 1.2, -0.5]} scale={[0.9, 0.9, 1]}><spriteMaterial map={glowTex} transparent opacity={0.5 * ramp(t, waveT0, waveT0 + 0.3) * (1 - ramp(t, waveT0 + 3.5, waveT0 + 4.5))} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>}
      {riseK > 0 && <points geometry={geo}><pointsMaterial map={glowTex} size={0.07} sizeAttenuation transparent opacity={ptsVis} depthWrite={false} blending={THREE.AdditiveBlending} color="#FFE6B8" /></points>}
      <Motes u={u} n={40} spread={2.6} y0={0.4} o={1 - dead * 0.8} />
    </Canvas>
  );
};

// ---------------- BOOKS (records) ----------------
const pageTex = () => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 700; const x = c.getContext('2d')!;
  x.fillStyle = '#F2E8D2'; x.fillRect(0, 0, 512, 700); x.strokeStyle = '#B88A3E'; x.lineWidth = 6; x.strokeRect(30, 30, 452, 640); x.lineWidth = 2; x.strokeRect(42, 42, 428, 616);
  const r = rng(13); x.fillStyle = 'rgba(60,40,20,0.55)';
  for (let row = 0; row < 15; row++) { let xx = 440; while (xx > 80) { const w = 20 + r() * 50; x.fillRect(xx - w, 80 + row * 38, w, 5); xx -= w + 12; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const pageGeo = (side: number) => {
  const g = new THREE.PlaneGeometry(0.62, 0.86, 24, 1); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 0.31; const z = Math.sin((x / 0.62) * Math.PI * 0.9) * 0.06 + (x / 0.62) * 0.02; p.setXYZ(i, side * x, p.getY(i), z); }
  g.computeVertexNormals(); return g;
};
const Book: React.FC<{page: THREE.Texture; pL: THREE.BufferGeometry; pR: THREE.BufferGeometry; glow: number; col: string; cover: string}> = ({page, pL, pR, glow, col, cover}) => (
  <group>
    <mesh geometry={pL}><meshPhysicalMaterial map={page} roughness={0.7} side={THREE.DoubleSide} emissive={col} emissiveIntensity={0.08 + 0.45 * glow} /></mesh>
    <mesh geometry={pR}><meshPhysicalMaterial map={page} roughness={0.7} side={THREE.DoubleSide} emissive={col} emissiveIntensity={0.08 + 0.45 * glow} /></mesh>
    <mesh position={[0, 0, -0.012]}><boxGeometry args={[1.3, 0.9, 0.02]} /><meshPhysicalMaterial color={cover} roughness={0.45} clearcoat={0.6} /></mesh>
    <pointLight position={[0, 0, 0.5]} intensity={5 * glow} color={col} distance={3} decay={1.6} />
  </group>
);
export const Books3D: React.FC<{t: number}> = ({t}) => (inS(t, 'books') ? <Books3DI t={t} /> : null);
const Books3DI: React.FC<{t: number}> = ({t}) => {
  const u = t - S.books[0];
  const page = useMemo(pageTex, []); const pL = useMemo(() => pageGeo(-1), []), pR = useMemo(() => pageGeo(1), []);
  const gR = ramp(t, T.right - 0.1, T.right + 0.6), gL = ramp(t, T.left - 0.1, T.left + 0.6);
  const camX = track(t, [[S.books[0], 0], [T.right, 0.35], [T.left - 0.3, 0.35], [T.left + 0.4, -0.35], [S.books[1], -0.4]]);
  const fl = (ph: number) => Math.sin(u * 1.2 + ph) * 0.04;
  return (
    <Canvas>
      <Setup bg="#0B0E14" fog={[5, 12]} exposure={1.05} />
      <Env intensity={0.3} />
      <CamRig pos={[camX, 0.6, 7.0]} look={[camX * 0.5, 0.15, 0]} fov={30} />
      <Rig key_={18} />
      <group position={[0.78, 0.2 + fl(0), 0]} rotation={[-0.35, -0.25, 0]} scale={0.95}><Book page={page} pL={pL} pR={pR} glow={gR} col="#F5C76B" cover="#1F3A2E" /></group>
      <group position={[-0.78, 0.1 + fl(2), -0.3]} rotation={[-0.35, 0.25, 0]} scale={0.95}><Book page={page} pL={pL} pR={pR} glow={gL * 0.3} col="#7C8CB0" cover="#2A2F3A" /></group>
      <Motes u={u} n={36} spread={2} y0={-0.2} />
    </Canvas>
  );
};

// ---------------- SCALE (scale + dhikr) ----------------
export const Scale3D: React.FC<{t: number}> = ({t}) => (inS(t, 'scale') || inS(t, 'dhikr') ? <Scale3DI t={t} /> : null);
const Scale3DI: React.FC<{t: number}> = ({t}) => {
  const dh = inS(t, 'dhikr'); const s0 = dh ? S.dhikr[0] : S.scale[0]; const u = t - s0;
  const gold = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#C9A15A', metalness: 1, roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2}), []);
  const dark = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#2A2F3C', metalness: 0.8, roughness: 0.35}), []);
  const orbTex = useRadialTex('rgba(255,240,200,1)', 'rgba(255,210,140,0)');
  // drops: [time, size]
  const drops: [number, number][] = dh ? [[T.subhan1 + 0.1, 0.11], [T.subhan2 + 0.1, 0.11]] : [[T.mustard + 0.2, 0.035]];
  const land = (d: [number, number]) => ramp(t, d[0], d[0] + 0.7, (x) => x * x);
  const tilt = dh ? -0.17 * land(drops[0]) - 0.17 * land(drops[1]) : -0.05 * land(drops[0]) + 0.012 * Math.sin(u * 2) * (1 - ramp(t, T.wronged, T.wronged + 1));
  const PV: [number, number, number] = [0, 0.9, 0], L = 1.15, H = 0.85;
  const end = (s: number) => [PV[0] + Math.cos(tilt) * L * s, PV[1] + Math.sin(tilt) * L * s];
  const [rx, ry] = end(1), [lx, ly] = end(-1);
  const camA = lerp(-0.2, 0.2, ramp(u, 0, dh ? 9.5 : 5.3));
  const rim = ramp(u, 0.1, 0.8);
  const Pan: React.FC<{x: number; y: number}> = ({x, y}) => (
    <group position={[x, y, 0]}>
      {[0, 1, 2].map((i) => { const a = (i * Math.PI * 2) / 3; const px = Math.cos(a) * 0.36, pz = Math.sin(a) * 0.36;
        const len = Math.hypot(px, H, pz); const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), new THREE.Vector3(px, -H, pz), new THREE.Vector3(0, 1, 0));
        const q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)));
        return <mesh key={i} position={[px / 2, -H / 2, pz / 2]} quaternion={q} material={gold}><cylinderGeometry args={[0.006, 0.006, len, 6]} /></mesh>; })}
      <mesh position={[0, -H, 0]} material={gold}><cylinderGeometry args={[0.45, 0.36, 0.06, 48]} /></mesh>
      <mesh position={[0, -H + 0.032, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.45, 0.012, 8, 64]} /><meshBasicMaterial color="#FFE3A3" transparent opacity={0.8 * rim} /></mesh>
    </group>
  );
  return (
    <Canvas>
      <Setup bg="#0B0E14" fog={[5, 13]} exposure={1.05} />
      <Env intensity={0.45} />
      <CamRig pos={[Math.sin(camA) * 10.2, 1.1, Math.cos(camA) * 10.2]} look={[0, 0.15, 0]} fov={30} />
      <Rig key_={24} />
      <pointLight position={[0, 1.6, 1.2]} intensity={4 + (dh ? 6 * land(drops[1]) : 3 * land(drops[0]))} color="#F5C76B" distance={5} decay={1.6} />
      <mesh position={[0, -0.95, 0]} material={dark}><cylinderGeometry args={[0.55, 0.7, 0.14, 48]} /></mesh>
      <mesh position={[0, -0.05, 0]} material={gold}><cylinderGeometry args={[0.04, 0.06, 1.8, 24]} /></mesh>
      <mesh position={[0, 0.98, 0]} material={gold}><sphereGeometry args={[0.07, 24, 16]} /></mesh>
      <mesh position={[0, 1.12, 0]} material={gold}><coneGeometry args={[0.03, 0.22, 16]} /></mesh>
      <group position={PV} rotation={[0, 0, tilt]}>
        <mesh material={gold}><boxGeometry args={[2 * L, 0.045, 0.06]} /></mesh>
        <mesh position={[0, 0, 0.04]}><boxGeometry args={[2 * L * rim, 0.008, 0.005]} /><meshBasicMaterial color="#FFE3A3" transparent opacity={0.85} /></mesh>
      </group>
      <Pan x={rx} y={ry} /><Pan x={lx} y={ly} />
      {drops.map((d, i) => { const k = land(d); if (t < d[0] - 0.4) return null; const y = lerp(ry + 1.6, ry - H + 0.06 + d[1], k);
        return (<group key={i}><mesh position={[rx + (i - 0.5) * 0.12 * (drops.length - 1), y, 0]}><sphereGeometry args={[d[1], 24, 16]} /><meshBasicMaterial color="#FFF1CC" /></mesh>
          <sprite position={[rx + (i - 0.5) * 0.12 * (drops.length - 1), y, 0.05]} scale={[d[1] * 9, d[1] * 9, 1]}><spriteMaterial map={orbTex} transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite></group>); })}
      <Motes u={u} n={30} spread={2} y0={-0.4} />
    </Canvas>
  );
};

// ---------------- BRIDGE (as-Sirat) ----------------
const abyssTex = () => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(256, 256, 10, 256, 256, 256); g.addColorStop(0, 'rgba(150,60,20,0.55)'); g.addColorStop(0.5, 'rgba(70,25,10,0.3)'); g.addColorStop(1, 'rgba(11,14,20,0)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export const Bridge3D: React.FC<{t: number}> = ({t}) => (inS(t, 'bridge') ? <Bridge3DI t={t} /> : null);
const Bridge3DI: React.FC<{t: number}> = ({t}) => {
  const u = t - S.bridge[0];
  const ab = useMemo(abyssTex, []);
  const glowTex = useRadialTex('rgba(255,240,210,1)', 'rgba(255,220,170,0)');
  const draw = ramp(u, 0.1, 1.6);
  const camX = lerp(0.12, 0.0, ramp(u, 0, 5.2)), camY = lerp(0.75, 0.5, ramp(u, 0, 5.2));
  const LEN = 40;
  return (
    <Canvas>
      <Setup bg="#07090E" fog={[4, 26]} exposure={1.05} />
      <CamRig pos={[camX, camY, 4.5]} look={[0, -0.1, -8]} fov={32} />
      <ambientLight intensity={0.05} />
      <pointLight position={[0, -5, -6]} intensity={14} color="#B8501E" distance={20} decay={1.4} />
      <mesh position={[0, 0, 1.5 - (LEN * draw) / 2]}><boxGeometry args={[0.03, 0.02, LEN * draw + 0.001]} /><meshBasicMaterial color="#FFF3DA" /></mesh>
      {Array.from({length: 26}, (_, i) => { const z = 1.5 - i * 1.5; if ((1.5 - z) / LEN > draw) return null;
        return <sprite key={i} position={[0, 0.0, z]} scale={[0.5, 0.18, 1]}><spriteMaterial map={glowTex} transparent opacity={0.5 + 0.2 * Math.sin(u * 3 + i)} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>; })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -6, -10]}><planeGeometry args={[40, 40]} /><meshBasicMaterial map={ab} transparent opacity={0.9} depthWrite={false} /></mesh>
      <Motes u={u} n={50} spread={3} y0={-0.5} color="rgba(255,190,140,1)" o={0.7} />
    </Canvas>
  );
};
