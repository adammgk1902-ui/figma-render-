// S1 "Stillness and the Trumpet" — visuals only (no text, no audio).
// A dusk market street seen from medium-long distance; a vast wave of pale light and low sound-rings pass
// across the sky (the Trumpet is shown ONLY as light/sound rings); people stop and look up; then the world
// falls still: people lie motionless, dust hangs. Duration-agnostic: everything keys off u = frame/dur.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame, interpolate, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Person, Crowd, ModelKey} from '../humans/Humans';

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rng = (s: number) => () => { s = (s * 16807 + 11) % 2147483647; return (s % 100000) / 100000; };

// beats (fractions of dur)
const B = {wave1: 0.44, look: 0.48, wave2: 0.6, fall: 0.68, still: 0.84}; // retimed by lead to narration

const Setup: React.FC<{fog: string; near: number; far: number; exposure: number}> = ({fog, near, far, exposure}) => {
  const {gl, scene} = useThree();
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = exposure; gl.outputColorSpace = THREE.SRGBColorSpace;
  if (!scene.fog) scene.fog = new THREE.Fog(fog, near, far); else { (scene.fog as THREE.Fog).color.set(fog); (scene.fog as THREE.Fog).near = near; (scene.fog as THREE.Fog).far = far; }
  scene.background = null; return null;
};
const Cam: React.FC<{pos: [number, number, number]; look: [number, number, number]; fov: number}> = ({pos, look, fov}) => {
  const {camera} = useThree(); const c = camera as THREE.PerspectiveCamera;
  c.position.set(...pos); c.lookAt(...look); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } c.far = 600; c.updateProjectionMatrix(); return null;
};

// sky dome: dusk gradient + a band of pale light sweeping from the far horizon over the zenith (wave)
const Sky: React.FC<{wave: number; waveAmp: number; still: number; flash: number}> = ({wave, waveAmp, still, flash}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {wave: {value: 0}, amp: {value: 0}, still: {value: 0}, flash: {value: 0}},
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vD; uniform float wave, amp, still, flash;
      void main(){ float h = clamp(vD.y, -0.2, 1.0);
        vec3 top = mix(vec3(0.05,0.07,0.16), vec3(0.06,0.07,0.09), still);
        vec3 mid = mix(vec3(0.36,0.22,0.30), vec3(0.18,0.19,0.22), still);
        vec3 hor = mix(vec3(1.0,0.56,0.30), vec3(0.42,0.43,0.46), still);
        vec3 c = h < 0.12 ? mix(hor, mid, smoothstep(-0.02, 0.12, h)) : mix(mid, top, smoothstep(0.12, 0.7, h));
        float s = atan(vD.y, -vD.z); // 0 far horizon -> 1.57 zenith -> 3.14 behind
        float band = exp(-pow((s - wave) / 0.28, 2.0)) * amp;
        float trail = smoothstep(wave, wave - 1.2, s) * amp * 0.25 * step(s, wave);
        c += vec3(0.80, 0.86, 1.0) * (band * 0.95 + trail);
        c = mix(c, vec3(0.92,0.95,1.0), flash);
        gl_FragColor = vec4(c, 1.0); }`}), []);
  mat.uniforms.wave.value = wave; mat.uniforms.amp.value = waveAmp; mat.uniforms.still.value = still; mat.uniforms.flash.value = flash;
  return <mesh material={mat} scale={400}><sphereGeometry args={[1, 48, 24]} /></mesh>;
};

const radialTex = (stops: [number, string][]) => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [o, col] of stops) g.addColorStop(o, col); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// sound rings: thin concentric rings expanding high above the city (light/sound only)
const Rings: React.FC<{u0: number; u: number; n: number; strength: number}> = ({u0, u, n, strength}) => {
  const tex = useMemo(() => radialTex([[0, 'rgba(255,255,255,0)'], [0.86, 'rgba(255,255,255,0)'], [0.94, 'rgba(235,242,255,1)'], [0.97, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]), []);
  return (<group position={[0, 34, -110]} rotation={[-0.45, 0, 0]}>
    {Array.from({length: n}, (_, i) => {
      const k = (u - u0) * 6 - i * 0.22; if (k <= 0 || k > 1.6) return null;
      const r = 4 + k * 120; const o = strength * Math.sin(Math.PI * cl(k / 1.6)) * (1 - i * 0.12);
      return <mesh key={i} scale={[r, r, 1]}><planeGeometry args={[2, 2]} /><meshBasicMaterial map={tex} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></mesh>;
    })}
  </group>);
};

const facadeTex = (seed: number) => {
  const W = 256, H = 512; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!; const r = rng(seed);
  x.fillStyle = '#9b7f63'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${60 + r() * 60},${45 + r() * 40},${30 + r() * 30},${0.08 + r() * 0.1})`; x.fillRect(r() * W, r() * H, 2 + r() * 10, 2 + r() * 10); }
  return new THREE.CanvasTexture(c);
};
const winTex = (seed: number) => { // emissive windows
  const W = 256, H = 512; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!; const r = rng(seed);
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  for (let row = 0; row < 6; row++) for (let col = 0; col < 3; col++) { if (r() < 0.45) continue; const wx = 30 + col * 75, wy = 40 + row * 80; x.fillStyle = `rgb(${220 + r() * 35},${140 + r() * 60},${60 + r() * 40})`; x.beginPath(); x.moveTo(wx, wy + 40); x.lineTo(wx, wy + 14); x.arc(wx + 14, wy + 14, 14, Math.PI, 0); x.lineTo(wx + 28, wy + 40); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const awningTex = (a: string, b: string) => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d')!; for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(i * 16, 0, 16, 32); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

const Street: React.FC<{lamp: number}> = ({lamp}) => {
  const data = useMemo(() => {
    const r = rng(11); const b: {x: number; z: number; w: number; h: number; d: number; s: number}[] = [];
    for (const side of [-1, 1]) { let z = 8; while (z > -90) { const w = 4 + r() * 4; b.push({x: side * (6.2 + r() * 0.8 + 2.5), z: z - w / 2, w, h: 6 + r() * 9, d: 5, s: Math.floor(r() * 3)}); z -= w + 0.15; } }
    const stalls: {x: number; z: number; rot: number; c: number}[] = []; for (let i = 0; i < 9; i++) { const side = i % 2 ? 1 : -1; stalls.push({x: side * (5.1 - r() * 0.4), z: 4 - i * 6.5 - r() * 2, rot: side > 0 ? -Math.PI / 2 : Math.PI / 2, c: Math.floor(r() * 3)}); }
    const lan: [number, number, number][] = []; for (let i = 0; i < 26; i++) { const z = 6 - i * 3.6; lan.push([Math.sin(i * 1.7) * 3.5, 4.6 + Math.sin(i * 0.9) * 0.3, z]); }
    return {b, stalls, lan};
  }, []);
  const mats = useMemo(() => [0, 1, 2].map((s) => new THREE.MeshStandardMaterial({map: facadeTex(5 + s), emissiveMap: winTex(9 + s), emissive: new THREE.Color('#ffb36b'), roughness: 0.95, color: ['#b39276', '#a98a70', '#c2a585'][s]})), []);
  mats.forEach((m) => (m.emissiveIntensity = 1.6 * lamp));
  const aw = useMemo(() => [awningTex('#7d2a20', '#d8c3a0'), awningTex('#244a6b', '#e2d6bf'), awningTex('#6b5a1e', '#efe2c4')], []);
  const glow = useMemo(() => radialTex([[0, 'rgba(255,220,160,1)'], [0.25, 'rgba(255,170,90,0.6)'], [1, 'rgba(255,140,60,0)']]), []);
  const ground = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!; x.fillStyle = '#6d5c4b'; x.fillRect(0, 0, 512, 512); const r = rng(3);
    for (let j = 0; j < 32; j++) for (let i = 0; i < 16; i++) { const o = j % 2 ? 16 : 0; x.fillStyle = `rgb(${95 + r() * 30},${80 + r() * 24},${64 + r() * 20})`; x.fillRect(i * 32 + o + 1, j * 16 + 1, 30, 14); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 40); t.colorSpace = THREE.SRGBColorSpace; return t; }, []);
  return (<group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -40]}><planeGeometry args={[40, 140]} /><meshStandardMaterial map={ground} roughness={0.95} /></mesh>
    {data.b.map((b, i) => (<mesh key={i} position={[b.x, b.h / 2, b.z]} material={mats[b.s]}><boxGeometry args={[5, b.h, b.w]} /></mesh>))}
    {/* a distant minaret silhouette closing the street */}
    <group position={[2, 0, -95]}><mesh position={[0, 14, 0]}><boxGeometry args={[3, 28, 3]} /><meshStandardMaterial color="#5b4a3c" roughness={1} /></mesh><mesh position={[0, 29.5, 0]}><boxGeometry args={[3.6, 3, 3.6]} /><meshStandardMaterial color="#5b4a3c" /></mesh><mesh position={[0, 32.2, 0]}><coneGeometry args={[1.6, 3, 4]} /><meshStandardMaterial color="#4a3c31" /></mesh></group>
    <mesh position={[-8, 9, -92]}><sphereGeometry args={[7, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#5e4e40" roughness={1} /></mesh>
    <mesh position={[-8, 4.5, -92]}><boxGeometry args={[16, 9, 14]} /><meshStandardMaterial color="#5e4e40" roughness={1} /></mesh>
    {data.stalls.map((s, i) => (<group key={i} position={[s.x, 0, s.z]} rotation={[0, s.rot, 0]}>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[2.2, 1, 0.9]} /><meshStandardMaterial color="#5a4030" roughness={0.9} /></mesh>
      <mesh position={[0, 1.15, 0.1]}><boxGeometry args={[2.0, 0.3, 0.7]} /><meshStandardMaterial color={['#c4722e', '#8a9a3a', '#b8452f'][s.c]} roughness={0.8} /></mesh>
      <mesh position={[0, 2.2, 0.55]} rotation={[-Math.PI / 2 + 0.4, 0, 0]}><planeGeometry args={[2.6, 1.5]} /><meshStandardMaterial map={aw[s.c]} side={THREE.DoubleSide} roughness={0.9} /></mesh>
    </group>))}
    {data.lan.map((p, i) => (<group key={i} position={p}>
      <mesh><sphereGeometry args={[0.12, 8, 6]} /><meshBasicMaterial color={new THREE.Color('#ffcf8a').multiplyScalar(0.3 + lamp)} /></mesh>
      <sprite scale={[0.75, 0.75, 1]}><spriteMaterial map={glow} transparent opacity={0.85 * lamp} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
    </group>))}
  </group>);
};

// dust motes / particles: drift while life goes on, hang motionless after the stillness
const Dust: React.FC<{sec: number; freezeSec: number; amount: number; color: string}> = ({sec, freezeSec, amount, color}) => {
  const tex = useMemo(() => radialTex([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]), []);
  const geo = useMemo(() => { const r = rng(21); const n = 900; const p = new Float32Array(n * 3); const ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { p[i * 3] = (r() - 0.5) * 16; p[i * 3 + 1] = r() * 7; p[i * 3 + 2] = 6 - r() * 60; ph[i] = r() * 6.28; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); (g as any).base = p.slice(); (g as any).ph = ph; return g; }, []);
  const tt = Math.min(sec, freezeSec); const base = (geo as any).base as Float32Array, ph = (geo as any).ph as Float32Array; const P = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) P.setXYZ(i, base[i * 3] + Math.sin(tt * 0.3 + ph[i]) * 0.4 + tt * 0.12, base[i * 3 + 1] + Math.sin(tt * 0.5 + ph[i] * 2) * 0.25, base[i * 3 + 2]);
  P.needsUpdate = true;
  return <points geometry={geo}><pointsMaterial map={tex} size={0.09} color={color} transparent opacity={amount} depthWrite={false} sizeAttenuation blending={THREE.AdditiveBlending} /></points>;
};

type Walker = {m: ModelKey; x0: number; z0: number; dir: number; speed: number; stop: number; ph: number; delay: number; idle: boolean};

export const S1Trumpet: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame(); const u = cl(f / Math.max(1, dur - 1)); const sec = f / 60; const S = (x: number) => x * (dur / 60); // fraction -> seconds
  const walkers = useMemo<Walker[]>(() => {
    const r = rng(7); const M: ModelKey[] = ['m1', 'f1', 'm2', 'f2', 'm3', 'f3'];
    return Array.from({length: 16}, (_, i) => {
      const idle = i % 5 === 0; const along = r() < 0.6;
      return {m: M[i % 6], x0: along ? (r() - 0.5) * 7 : (r() < 0.5 ? -4.2 : 4.2), z0: -2 - r() * 26, dir: along ? (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.3 : (r() < 0.5 ? Math.PI / 2 : -Math.PI / 2), speed: idle ? 0 : 0.9 + r() * 0.5, stop: B.look - 0.02 + r() * 0.05, ph: r(), delay: r() * 0.08, idle};
    });
  }, []);
  // camera: slow dolly forward at ~2.4 m, then a slow crane up and back over the still street
  const camZ = mix(12, 6.5, sm(0, B.still, u)) + sm(B.still, 1, u) * 2.5;
  const camY = mix(2.3, 2.0, sm(0, B.look, u)) + sm(B.still - 0.04, 1, u) * 6.5;
  const lookY = mix(2.0, 10, sm(B.wave1 - 0.03, B.look + 0.08, u) * (1 - sm(B.fall, B.still, u))) - sm(B.still, 1, u) * 1.2;
  const lookZ = mix(-30, -22, sm(B.still, 1, u));
  // light beats
  const waveA = sm(B.wave1 - 0.02, B.wave1 + 0.02, u) * (1 - sm(B.wave1 + 0.16, B.wave1 + 0.26, u));
  const wavePos = mix(-0.3, 3.4, sm(B.wave1 - 0.02, B.wave1 + 0.26, u));
  const wave2A = sm(B.wave2 - 0.02, B.wave2, u) * (1 - sm(B.wave2 + 0.1, B.wave2 + 0.18, u));
  const wave2Pos = mix(-0.3, 3.4, sm(B.wave2 - 0.02, B.wave2 + 0.18, u));
  const flash = 0.75 * Math.exp(-Math.pow((u - (B.wave2 + 0.035)) / 0.025, 2));
  const still = sm(B.fall + 0.02, B.still + 0.04, u);
  const lamp = (1 - 0.5 * sm(B.wave1, B.look + 0.1, u)) * (1 - sm(B.wave2, B.still, u)) + 0.08;
  const pale = waveA * 1.2 + wave2A * 1.8 + flash * 2;
  // vignette / grade overlay
  const shake = (Math.sin(f * 1.7) * 0.5 + Math.sin(f * 2.9)) * 0.004 * (waveA + wave2A * 1.5);
  return (
    <AbsoluteFill style={{background: '#0B0E14'}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 42, position: [0, 2, 12]}}>
        <Setup fog={still > 0.5 ? '#3a3d45' : '#5a4048'} near={mix(18, 8, still)} far={mix(95, 70, still)} exposure={1.0 + pale * 0.35} />
        <Cam pos={[0.6 + Math.sin(u * 2) * 0.3, camY, camZ]} look={[shake * 40, lookY + shake * 30, lookZ]} fov={42} />
        <Sky wave={Math.max(wavePos * (waveA > 0.001 ? 1 : 0), wave2Pos * (wave2A > 0.001 ? 1 : 0))} waveAmp={Math.max(waveA, wave2A * 1.3)} still={still} flash={flash} />
        <hemisphereLight args={[still > 0.5 ? '#9aa3b5' : '#ffb98a', '#2b2220', 0.35 + pale * 0.6]} />
        <directionalLight position={[2, 6, -40]} intensity={mix(2.4, 0.5, still) + pale} color={still > 0.5 ? '#c7d2e6' : '#ffb27a'} />
        <directionalLight position={[-6, 9, 10]} intensity={mix(0.35, 0.55, still)} color="#8ea6d8" />
        <Rings u0={B.wave1 - 0.03} u={u} n={5} strength={0.9} />
        <Rings u0={B.wave2 - 0.02} u={u} n={6} strength={1.2} />
        <Street lamp={lamp} />
        {walkers.map((w, i) => {
          const uStop = w.stop; const walkSec = Math.min(sec, S(uStop)); const moving = !w.idle && u < uStop;
          const x = w.x0 + Math.sin(w.dir) * w.speed * walkSec * 0.6, z = w.z0 + Math.cos(w.dir) * w.speed * walkSec * 0.6;
          const turn = sm(uStop, uStop + 0.05, u); // stop and turn a little toward the far sky
          const yaw = mix(w.dir, Math.PI + (w.x0 > 0 ? 0.2 : -0.2), turn * 0.85);
          let pose: any = 'walk', t = (sec * 0.9 + w.ph) % 1;
          if (w.idle && u < B.look) { pose = 'stand'; t = 0; }
          if (!moving && u >= B.look - 0.03) { pose = 'lookUp'; t = sm(B.look + w.delay, B.look + 0.1 + w.delay, u); }
          if (u >= B.fall + w.delay * 0.6) { pose = 'fallen'; t = sm(B.fall + w.delay * 0.6, B.still - 0.02 + w.delay * 0.4, u); }
          return <Person key={i} model={w.m} lod={i > 5} pose={pose} t={t} seed={i} position={[x, 0, z]} rotation={[0, yaw, 0]} />;
        })}
        {/* far crowd (instanced silhouettes) deeper down the street */}
        <Crowd count={70} seed={4} area={[8, 30]} position={[0, 0, -50]} facing={Math.PI} mode="instanced" stagger={0.35}
          pose={u < B.look ? 'stand' : u < B.fall ? 'lookUp' : 'fallen'} t={u < B.look ? 0 : u < B.fall ? sm(B.look, B.look + 0.12, u) : sm(B.fall, B.still + 0.05, u)} />
        <Dust sec={sec} freezeSec={S(B.still)} amount={mix(0.35, 0.75, still)} color={still > 0.5 ? '#dfe6f2' : '#ffd9a8'} />
      </ThreeCanvas>
      {/* cinematic grade: vignette + pale wash on the flash */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(5,6,10,0.65) 100%)'}} />
      <AbsoluteFill style={{background: '#EEF3FF', opacity: flash * 0.55}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(11,14,20,0.55) 0%, rgba(11,14,20,0) 22%, rgba(11,14,20,0) 78%, rgba(11,14,20,0.7) 100%)'}} />
    </AbsoluteFill>
  );
};
