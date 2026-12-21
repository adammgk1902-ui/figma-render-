// S2 "Resurrection and the Gathering" — visuals only (no text, no audio).
// Part A: a dark, silent earth; a second wave of pale light (light/sound rings only); people rise up from the
// ground, seen from behind / in silhouette, and stand. A white bloom carries us to Part B: a vast flat plain
// under a huge white sun, crowds walking toward the horizon, seen from a high crane. Everyone fully clothed.
// Duration-agnostic: everything keys off u = frame/dur.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Person, Crowd, ModelKey} from '../humans/Humans';

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rng = (s: number) => () => { s = (s * 16807 + 11) % 2147483647; return (s % 100000) / 100000; };

// beats (fractions of dur)
const B = {wave: 0.1, rise0: 0.16, rise1: 0.4, cut: 0.47};

const Setup: React.FC<{fog: string; near: number; far: number; exposure: number}> = ({fog, near, far, exposure}) => {
  const {gl, scene} = useThree();
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = exposure; gl.outputColorSpace = THREE.SRGBColorSpace;
  if (!scene.fog) scene.fog = new THREE.Fog(fog, near, far); else { (scene.fog as THREE.Fog).color.set(fog); (scene.fog as THREE.Fog).near = near; (scene.fog as THREE.Fog).far = far; }
  scene.background = null; return null;
};
const Cam: React.FC<{pos: [number, number, number]; look: [number, number, number]; fov: number}> = ({pos, look, fov}) => {
  const {camera} = useThree(); const c = camera as THREE.PerspectiveCamera;
  c.position.set(...pos); c.lookAt(...look); c.fov = fov; c.far = 2500; c.updateProjectionMatrix(); return null;
};
const radialTex = (stops: [number, string][]) => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [o, col] of stops) g.addColorStop(o, col); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// one sky shader for both parts: night (part A) with a sweeping pale band; white-hot day (part B)
const Sky: React.FC<{wave: number; amp: number; day: number}> = ({wave, amp, day}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {wave: {value: 0}, amp: {value: 0}, day: {value: 0}},
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vD; uniform float wave, amp, day;
      void main(){ float h = clamp(vD.y, -0.2, 1.0);
        vec3 nTop = vec3(0.012,0.016,0.03), nHor = vec3(0.07,0.09,0.13);
        vec3 c = mix(nHor, nTop, smoothstep(0.0, 0.5, h));
        float s = atan(vD.y, -vD.z);
        c += vec3(0.75,0.82,1.0) * exp(-pow((s - wave) / 0.3, 2.0)) * amp * 0.9;
        c += vec3(0.25,0.3,0.4) * smoothstep(0.25, 0.0, h) * amp * 0.6;
        // day: white-hot near the sun on the far horizon, pale warm grey overhead
        float sunAng = acos(clamp(dot(vD, normalize(vec3(0.0, 0.08, -1.0))), -1.0, 1.0));
        vec3 dTop = vec3(0.50,0.52,0.55), dHor = vec3(0.80,0.78,0.73);
        vec3 dc = mix(dHor, dTop, smoothstep(0.0, 0.6, h)) + vec3(1.0,0.97,0.9) * exp(-sunAng * 3.0) * 0.35;
        c = mix(c, dc, day);
        gl_FragColor = vec4(c, 1.0); }`}), []);
  mat.uniforms.wave.value = wave; mat.uniforms.amp.value = amp; mat.uniforms.day.value = day;
  return <mesh material={mat} scale={1800}><sphereGeometry args={[1, 48, 24]} /></mesh>;
};

const Rings: React.FC<{u0: number; u: number; n: number; strength: number; pos: [number, number, number]}> = ({u0, u, n, strength, pos}) => {
  const tex = useMemo(() => radialTex([[0, 'rgba(255,255,255,0)'], [0.86, 'rgba(255,255,255,0)'], [0.94, 'rgba(225,236,255,1)'], [0.97, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]), []);
  return (<group position={pos} rotation={[-0.4, 0, 0]}>
    {Array.from({length: n}, (_, i) => {
      const k = (u - u0) * 6 - i * 0.22; if (k <= 0 || k > 1.6) return null;
      const r = 4 + k * 120; const o = strength * Math.sin(Math.PI * cl(k / 1.6)) * (1 - i * 0.12);
      return <mesh key={i} scale={[r, r, 1]}><planeGeometry args={[2, 2]} /><meshBasicMaterial map={tex} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></mesh>;
    })}
  </group>);
};

const groundTex = (dark: boolean) => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!; const r = rng(dark ? 31 : 37);
  x.fillStyle = dark ? '#191a1e' : '#d9d3c6'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { const v = dark ? 20 + r() * 30 : 180 + r() * 60; x.fillStyle = `rgba(${v},${v * 0.97},${v * 0.92},${0.15 + r() * 0.2})`; const s = 1 + r() * 5; x.fillRect(r() * 512, r() * 512, s, s); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};

const Particles: React.FC<{sec: number; n: number; spread: [number, number, number]; center: [number, number, number]; color: string; size: number; o: number; up?: number}> = ({sec, n, spread, center, color, size, o, up = 0.05}) => {
  const tex = useMemo(() => radialTex([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]), []);
  const geo = useMemo(() => { const r = rng(n + 5); const p = new Float32Array(n * 3); const ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { p[i * 3] = (r() - 0.5) * spread[0]; p[i * 3 + 1] = r() * spread[1]; p[i * 3 + 2] = (r() - 0.5) * spread[2]; ph[i] = r() * 6.28; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); (g as any).base = p.slice(); (g as any).ph = ph; return g; }, [n, spread[0], spread[1], spread[2]]);
  const base = (geo as any).base as Float32Array, ph = (geo as any).ph as Float32Array; const P = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) P.setXYZ(i, base[i * 3] + Math.sin(sec * 0.3 + ph[i]) * 0.5, (base[i * 3 + 1] + sec * up * (0.5 + (ph[i] % 1))) % spread[1], base[i * 3 + 2]);
  P.needsUpdate = true;
  return <points geometry={geo} position={center}><pointsMaterial map={tex} size={size} color={color} transparent opacity={o} depthWrite={false} sizeAttenuation blending={THREE.AdditiveBlending} /></points>;
};

// soft dust puff where someone rises out of the ground
const Puff: React.FC<{k: number; pos: [number, number, number]; tex: THREE.Texture}> = ({k, pos, tex}) => {
  if (k <= 0 || k >= 1) return null; const o = Math.sin(Math.PI * k) * 0.55;
  return (<group position={pos}>{[0, 1, 2].map((i) => (
    <sprite key={i} position={[(i - 1) * 0.35, 0.25 + k * 0.6 + i * 0.1, 0]} scale={[1.2 + k * 1.6, 0.8 + k * 1.0, 1]}><spriteMaterial map={tex} color="#9aa6bb" transparent opacity={o * (1 - i * 0.25)} depthWrite={false} /></sprite>))}</group>);
};

type Riser = {m: ModelKey; x: number; z: number; yaw: number; d: number};

const PartA: React.FC<{u: number; sec: number; f: number}> = ({u, sec}) => {
  const risers = useMemo<Riser[]>(() => { const r = rng(17); const M: ModelKey[] = ['m1', 'f1', 'm3', 'f2', 'm2', 'f3'];
    return Array.from({length: 15}, (_, i) => ({m: M[i % 6], x: (r() - 0.5) * 9, z: -2 - r() * 16 - (i < 3 ? 0 : 2), yaw: Math.PI + (r() - 0.5) * 0.4, d: r()})); }, []);
  const ground = useMemo(() => groundTex(true), []);
  const puff = useMemo(() => radialTex([[0, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]), []);
  const waveA = sm(B.wave - 0.03, B.wave + 0.02, u) * (1 - sm(B.wave + 0.22, B.cut, u) * 0.6);
  const wavePos = mix(-0.2, 1.6, sm(B.wave - 0.03, B.wave + 0.25, u));
  const glow = sm(B.wave, B.rise1, u); // pale horizon light that grows: the figures turn to silhouettes against it
  // camera: low, behind the figures, slow push-in and a gentle rise
  const camZ = mix(9, 5.2, sm(0, B.cut, u)), camY = mix(1.0, 1.8, sm(0, B.cut, u));
  return (<>
    <Setup fog="#0b0e14" near={mix(8, 14, glow)} far={mix(45, 90, glow)} exposure={0.95 + waveA * 0.3} />
    <Cam pos={[0.4, camY, camZ]} look={[0, mix(0.6, 2.4, sm(B.wave - 0.05, B.cut, u)), -30]} fov={44} />
    <Sky wave={wavePos} amp={waveA} day={0} />
    <Rings u0={B.wave - 0.03} u={u} n={6} strength={1.0} pos={[0, 30, -140]} />
    <hemisphereLight args={['#6d7b96', '#15161c', 0.35 + glow * 0.25]} />
    <directionalLight position={[0, 6, -40]} intensity={0.3 + glow * 3.2} color="#dfe8ff" />
    <directionalLight position={[5, 3, 8]} intensity={0.12} color="#8090b0" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -60]}><planeGeometry args={[400, 400]} /><meshStandardMaterial map={ground} roughness={1} color="#8a8d96" /></mesh>
    {/* low mounds */}
    {risers.map((p, i) => (<mesh key={'m' + i} position={[p.x + 0.4, -0.55, p.z - 0.7]} scale={[1.5, 0.7, 1.9]}><sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#3a3c42" roughness={1} /></mesh>))}
    {risers.map((p, i) => {
      const r0 = B.rise0 + p.d * 0.1, r1 = r0 + 0.17; const k = sm(r0, r1, u);
      const sink = (1 - sm(r0, r0 + 0.06, u)) * 0.45; // emerges from below the surface first
      return (<React.Fragment key={i}>
        <Person model={p.m} lod={i > 6} pose="rise" t={k} seed={i} position={[p.x, -sink, p.z]} rotation={[0, p.yaw, 0]} />
        <Puff k={cl((u - r0) / 0.14)} pos={[p.x, 0, p.z + 0.6]} tex={puff} />
      </React.Fragment>);
    })}
    <Crowd count={60} seed={9} area={[40, 30]} position={[0, 0, -40]} facing={Math.PI} mode="instanced" stagger={0.45} pose="rise" t={sm(B.rise0 + 0.03, B.rise1 + 0.05, u)} />
    <Particles sec={sec} n={500} spread={[24, 6, 40]} center={[0, 0, -12]} color="#c9d6ff" size={0.07} o={0.25 + glow * 0.4} up={0.06} />
  </>);
};

type Walker = {m: ModelKey; x: number; z: number; ph: number; sp: number};
const PartB: React.FC<{u: number; sec: number}> = ({u, sec}) => {
  const v = sm(B.cut, 1, u); const vs = (u - B.cut) / (1 - B.cut); // 0..1 within part B
  const ground = useMemo(() => groundTex(false), []);
  const sunTex = useMemo(() => radialTex([[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,253,246,1)'], [0.32, 'rgba(255,246,228,0.55)'], [0.6, 'rgba(255,240,215,0.15)'], [1, 'rgba(255,240,215,0)']]), []);
  const walkers = useMemo<Walker[]>(() => { const r = rng(29); const M: ModelKey[] = ['m1', 'f1', 'm3', 'f3', 'm2', 'f2'];
    return Array.from({length: 9}, (_, i) => ({m: M[i % 6], x: (r() - 0.5) * 10, z: -4 - r() * 14, ph: r(), sp: 0.9 + r() * 0.2})); }, []);
  // crane: from mid-height behind the near walkers, rising high and drifting forward
  const camY = mix(4.5, 26, Math.pow(v, 1.2)), camZ = mix(10, 2, v);
  const walkSec = sec;
  return (<>
    <Setup fog="#d8d1c2" near={30} far={mix(260, 330, v)} exposure={0.92} />
    <Cam pos={[mix(2, -3, v), camY, camZ]} look={[0, mix(3, 0, v), mix(-60, -240, v)]} fov={mix(46, 40, v)} />
    <Sky wave={0} amp={0} day={1} />
    {/* the huge white sun, low over the horizon */}
    <sprite position={[0, 70, -700]} scale={[700, 700, 1]}><spriteMaterial map={sunTex} transparent depthWrite={false} fog={false} toneMapped={false} /></sprite>
    <mesh position={[0, 70, -695]}><circleGeometry args={[52, 64]} /><meshBasicMaterial color="#ffffff" fog={false} toneMapped={false} /></mesh>
    <hemisphereLight args={['#fffaf0', '#b9b2a4', 0.9]} />
    <directionalLight position={[0, 40, -200]} intensity={2.6} color="#fff8ea" />
    <directionalLight position={[6, 10, 20]} intensity={0.5} color="#dfe6f0" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -200]}><planeGeometry args={[3000, 3000]} /><meshStandardMaterial map={ground} roughness={1} /></mesh>
    {/* the gathering: thousands of robed figures, all walking toward the horizon */}
    <Crowd count={1400} seed={3} area={[110, 150]} position={[0, 0, -100]} facing={Math.PI} mode="instanced" pose="walk" t={walkSec * 0.85} walkSpeed={1.0} />
    <Crowd count={900} seed={5} area={[220, 160]} position={[0, 0, -260]} facing={Math.PI} mode="instanced" pose="walk" t={walkSec * 0.85} walkSpeed={1.0} />
    {/* near walkers, from behind */}
    {walkers.map((w, i) => (<Person key={i} model={w.m} lod={i > 3} pose="walk" t={(sec * 0.85 * w.sp + w.ph) % 1} seed={i} position={[w.x, 0, w.z - sec * 1.0 * w.sp]} rotation={[0, Math.PI, 0]} />))}
    <Particles sec={sec} n={400} spread={[60, 12, 80]} center={[0, 0, -40]} color="#fff6e0" size={0.12} o={0.35} up={0.12} />
  </>);
};

export const S2Gathering: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame(); const u = cl(f / Math.max(1, dur - 1)); const sec = f / 60;
  const partB = u >= B.cut;
  const flash = Math.exp(-Math.pow((u - B.cut) / 0.035, 2)); // white bloom hides the cut
  return (
    <AbsoluteFill style={{background: '#0B0E14'}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 44, position: [0, 2, 10]}}>
        {partB ? <PartB u={u} sec={sec} /> : <PartA u={u} sec={sec} f={f} />}
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 50%, rgba(6,7,10,0.55) 100%)', opacity: partB ? 0.5 : 1}} />
      <AbsoluteFill style={{background: '#FFFDF6', opacity: flash * 0.95}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(11,14,20,0.45) 0%, rgba(11,14,20,0) 20%, rgba(11,14,20,0) 80%, rgba(11,14,20,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};
