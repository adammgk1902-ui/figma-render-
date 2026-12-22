// S2 SCALE (Helper C). A 26 m Nazaré wave standing beside an 8-story apartment block (8 x 3.2 m = 25.6 m),
// a tow surfer (CC0 Innerscene body in a wetsuit) carving down the face for human scale.
// Camera: settles out of S1's whip pan low on the water, cranes up the face to the crest on an eased spline,
// hangs for a beat at the lip, then dives down in front of the wave and through the water surface (fly-through into S3).
// Full frame, no text, no audio. Duration-agnostic: everything keys off p = frame / dur (dur in frames) and sec = frame / fps.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Atmosphere, Ocean, CamRig, SKY, SkyPreset} from '../kit/Ocean';
// storm sky, but a little more light in the water body so the sea never reads as a black hole when seen from above
const PRE: SkyPreset = {...SKY.storm, deep: '#06222a', scatter: '#147466'};
import {BigWave, waveHole, facePoint, WaveProps, Puffs, Puff} from '../kit/BigWave';
import {Surfer} from '../naz/Surfer';
import {smoothOn, pathTab, tabP, tabN, tabV, tabA} from '../kit/motion';
import {Surfboard, Building} from '../naz/Props';
import {cl, sm, mix, rng, basisQuat, pathTimer, curve, handheld, PresetEnv, Underwater, V3, springK} from '../naz/util';

const H = 26, W = 340, TRAVEL = 10, P0 = 0.3, P1 = 0.52;
const BLD: V3 = [-24, 0, 36]; // building footprint centre (it stands in the water in front of the wave's left shoulder)

// camera spline (z is relative to the moving wave origin)
const CPOS: V3[] = [[42, 3, 106], [36, 8, 92], [27, 17, 76], [17, 27, 60], [10, 32, 47], [6, 22, 43], [3, 7.5, 47], [1.5, -0.8, 50.5], [0.5, -6, 53]];
const CLOOK: V3[] = [[-13, 12, 30], [-10, 14, 26], [-5, 19, 18], [-1, 25, 8], [0, 23, 16], [2, 9, 72], [1, 1, 84], [0, -3.5, 82], [0, -8, 80]];
// p at which the lens breaks the surface (measured from the path; keep in sync if the spline changes)
const timer = pathTimer((p) => 0.32 + 0.68 * sm(0, 0.12, p) - 0.5 * Math.exp(-(((p - 0.6) / 0.07) ** 2)) + 1.7 * Math.pow(sm(0.6, 1, p), 1.4));
const PCROSS = (() => { for (let i = 0; i <= 2000; i++) { const q = i / 2000; if (smoothOn(curve(CPOS), timer(q), 0.045).y < 0) return q; } return 0.94; })(); // measured on the smoothed path

const surferPath = (sec: number) => ({x: -8 + 3.6 * sec, f: 0.42 + 0.3 * Math.cos(0.9 * sec + 0.4), carve: -Math.cos(0.9 * sec + 0.4) * 0.85});
const s2Tab = (durSec: number) => pathTab('s2surf' + durSec.toFixed(4), durSec + 0.5, (sc) => {
  const sp = surferPath(sc); const wp: WaveProps = {preset: PRE, t: 20 + sc, height: H, width: W, progress: mix(P0, P1, cl(sc / durSec)), position: [0, 0, 0], travel: TRAVEL, rate: 0.03};
  const fp = facePoint(wp, sp.x, sp.f); return {p: fp.p.clone().add(fp.n.clone().multiplyScalar(0.06)).add(new THREE.Vector3(0, -0.3, 0)), n: fp.n}; // kit mesh sits ~0.35 m below facePoint
});
export const s2Surfer = (sec: number, durSec: number) => {
  const tb = s2Tab(durSec); const pos = tabP(tb, sec, 0.06); const n = tabN(tb, sec, 0.15); const fwd = tabV(tb, sec, 0.08); if (fwd.lengthSq() < 1e-6) fwd.set(1, 0, 0);
  const acc = tabA(tb, sec, 0.14); return {pos, n, fwd, sp: surferPath(sec), lead: surferPath(sec + 0.22).carve, absorb: cl(acc.dot(n) / 12, -1, 1)};
};


// v3: light for the dark stretch where the camera drops in front of the wave and looks out to the open sea (~14.9-16.5 s):
// soft shafts of light through breaks in the storm clouds onto the water, and wind-blown spray mist drifting past the lens.
const shaftMat = () => new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  uniforms: {uK: {value: 0}, uT: {value: 0}, uS: {value: 0}},
  vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform float uK,uT,uS; varying vec2 vU; varying vec3 vP;
    void main(){ float a=atan(vP.x,vP.z); float st=0.55+0.45*sin(a*5.0+uS*3.0+uT*0.15)*sin(a*3.0-uS+uT*0.11);
      float v=smoothstep(0.0,0.18,vU.y)*(1.0-smoothstep(0.55,1.0,vU.y)); float edge=pow(abs(sin(vU.x*3.14159)),0.6);
      gl_FragColor=vec4(vec3(0.62,0.78,0.80)*uK*st*v*edge*0.11,1.0); }`});
const SHAFTS2: {x: number; z: number; r: number; s: number}[] = [{x: -46, z: 210, r: 24, s: 0.3}, {x: 18, z: 300, r: 34, s: 1.7}, {x: 64, z: 175, r: 18, s: 2.9}, {x: -8, z: 390, r: 40, s: 4.1}];
const SeaLight: React.FC<{k: number; t: number; zw: number}> = ({k, t, zw}) => {
  const mats = useMemo(() => SHAFTS2.map(() => shaftMat()), []);
  if (k <= 0.001) return null;
  return (<group>{SHAFTS2.map((sh, i) => { const m = mats[i]; m.uniforms.uK.value = k; m.uniforms.uT.value = t; m.uniforms.uS.value = sh.s;
    return <mesh key={i} material={m} position={[sh.x, 70, sh.z + zw]} rotation={[0.1, 0, 0.12 * (i - 1.5)]} renderOrder={4} frustumCulled={false}><cylinderGeometry args={[sh.r * 0.35, sh.r, 140, 32, 1, true]} /></mesh>; })}</group>);
};

const Inner: React.FC<{p: number; sec: number; fps: number; durSec: number}> = ({p, sec, durSec}) => {
  const t = 20 + sec;
  const prog = mix(P0, P1, p);
  const wp: WaveProps = {preset: PRE, t, height: H, width: W, progress: prog, position: [0, 0, 0], travel: TRAVEL, rate: 0.03};
  const zw = TRAVEL * prog;

  // ---- camera: eased spline + whip-pan settle (yaw spring) + handheld drift that calms underwater
  const s = timer(p);
  const P = smoothOn(curve(CPOS), s, 0.045); const L = smoothOn(curve(CLOOK), s, 0.06);
  P.z += zw; L.z += zw;
  const shake = 0.22 * (1 - sm(0.85, 0.95, p)) + 0.05;
  P.add(handheld(sec, shake)); L.add(handheld(sec + 3.3, shake * 1.4));
  const yaw = 0.32 * (1 - springK(sec, 1.1, 0.55)); // arriving from S1's whip pan to the right
  const roll = -0.05 * Math.sin(sm(0.55, 0.9, p) * Math.PI) + 0.03 * (1 - springK(sec, 1.1, 0.55));
  const fov = mix(46, 52, sm(0.6, 0.9, p));
  const under = cl(-P.y / 1.2);
  if (0) console.error('CAM', p.toFixed(3), s.toFixed(3), P.toArray().map((v) => v.toFixed(1)).join(','), L.toArray().map((v) => v.toFixed(1)).join(','));

  // ---- surfer on the face (v3: continuous facePoint, sampled once into a smoothed path table; no per-frame snapping)
  const {pos, n, fwd, sp} = s2Surfer(sec, durSec);
  const q = basisQuat(fwd, n);
  const rail = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), sp.carve * 0.28); q.multiply(rail);
  const tb = s2Tab(durSec);

  // ---- spray: board wake on the face (same smoothed path, lagged) + rail fan (fades in and out) + whitewater at the building's base
  const seeds = useMemo(() => { const r = rng(21); return Array.from({length: 160}, () => [r(), r(), r(), r()]); }, []);
  const puffs: Puff[] = [];
  for (let k = 0; k < 28; k++) {
    const lag = 0.05 + k * 0.05; const st = sec - lag; if (st < 0) break; const o = tabP(tb, st, 0.06), on = tabN(tb, st, 0.15); const age = lag / 1.45;
    const sd = seeds[k]; const oc = surferPath(st).carve;
    puffs.push({x: o.x + (sd[0] - 0.5) * (0.4 + 1.6 * age), y: o.y + 0.2 + on.y * (0.2 + 0.6 * age), z: o.z + on.z * (0.4 + 1.0 * age), size: (0.7 + 3.6 * Math.pow(age, 0.8)) * (0.75 + 0.5 * sd[2]), a: 0.5 * sm(0, 0.06, lag) * Math.pow(1 - age, 1.5) * (0.5 + 0.5 * Math.abs(oc)), rot: sd[1] * 6 + age * 0.5, tile: k % 4});
  }
  for (let k = 0; k < 8; k++) { const sd = seeds[30 + k]; const age = ((sec * 1.4 + sd[0]) % 1); // rail spray fan
    puffs.push({x: pos.x - fwd.x * 0.3 * age, y: pos.y + 0.5 + 2.2 * age * Math.abs(sp.carve) - 2 * age * age, z: pos.z + n.z * (0.5 + 2 * age), size: 0.6 + 2.2 * age, a: 0.45 * sm(0, 0.22, age) * Math.pow(1 - age, 1.3) * Math.abs(sp.carve), rot: sd[2] * 6 + age, tile: k % 4}); }
  const mistK = sm(0.66, 0.76, p) * (1 - sm(0.9, 0.95, p)); // open-sea stretch
  if (mistK > 0) for (let k = 0; k < 26; k++) { const sd = seeds[120 + k]; const age = (sec * 0.22 + sd[0]) % 1; // wind-blown spray drifting across the lens
    puffs.push({x: -22 + 44 * ((sd[1] + age * 0.6) % 1), y: 1.2 + sd[2] * 7 + age * 1.5, z: 52 + zw + sd[3] * 30, size: 4 + 6 * sd[2] + 3 * age, a: 0.16 * mistK * Math.sin(Math.PI * age), rot: sd[0] * 6 + age * 0.4, tile: k % 4}); }
  for (let k = 0; k < 60; k++) { const sd = seeds[50 + k]; const a = sd[0] * Math.PI * 2; const ph = (sec * 0.25 + sd[1]) % 1;
    const rx = 10.5 + sd[2] * 2, rz = 7 + sd[2] * 2;
    puffs.push({x: BLD[0] + Math.cos(a) * rx, y: 0.6 + ph * 2.5, z: BLD[2] + Math.sin(a) * rz, size: 3 + ph * 5 + sd[3] * 2, a: 0.42 * Math.sin(ph * Math.PI), rot: sd[3] * 6, tile: k % 4}); }

  return (<>
    <Atmosphere preset={PRE} t={t} />
    <PresetEnv preset={PRE} intensity={0.7} />
    <directionalLight position={[P.x + 10, P.y + 12, P.z + 20]} intensity={0.45} color="#c9d6e0" />
    <CamRig P={P} L={L} fov={fov} roll={roll} yaw={yaw} far={6000} />
    <Ocean preset={PRE} t={t} center={[P.x, P.z]} hole={waveHole(wp)} />
    <BigWave {...wp} />
    {/* building: 8 floors above the water on a submerged plinth */}
    <group position={[BLD[0], 0, BLD[2]]}>
      <mesh position={[0, -7, 0]}><boxGeometry args={[18.6, 14, 12.6]} /><meshPhysicalMaterial color="#8d877b" roughness={0.9} /></mesh>
      <Building position={[0, 0.2, 0]} rotation={[0, 0.18, 0]} floors={8} w={18} d={12} litWindows={0.08} />
    </group>
    <pointLight position={pos.clone().add(pos.clone().sub(P).setY(0).normalize().multiplyScalar(2.6)).add(new THREE.Vector3(0, 2.2, 0)).toArray()} intensity={22} distance={9} decay={2} color="#cfe8ff" />
    <group position={pos} quaternion={q}>
      <Surfboard position={[0, 0, 0]} />
      <Surfer pose="surf" sec={sec} carve={sp.carve} lead={s2Surfer(sec, durSec).lead} absorb={s2Surfer(sec, durSec).absorb} energy={1} position={[0, 0.07, 0]} />
    </group>
    <SeaLight k={sm(0.64, 0.74, p) * (1 - sm(0.9, 0.95, p))} t={t} zw={zw} />
    <Puffs preset={PRE} puffs={puffs} max={300} />
    <Underwater k={under} t={t} burst={cl(-P.y / 8)} cam={P} />
  </>);
};

export const S2Scale: React.FC<{dur: number}> = ({dur}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const p = cl(frame / Math.max(1, dur - 1)); const sec = frame / fps;
  // the moment the lens breaks the surface: a short foam flash with a travelling waterline (pure 2D, over the 3D)
  const cross = Math.exp(-(((p - PCROSS) / 0.016) ** 2));
  return (
    <AbsoluteFill style={{background: '#0B0E14'}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 46, near: 0.3, far: 6000, position: [34, 2.4, 80]}}>
        <Inner p={p} sec={sec} fps={fps} durSec={Math.max(1, dur - 1) / fps} />
      </ThreeCanvas>
      <AbsoluteFill style={{pointerEvents: 'none', opacity: cross, background: 'linear-gradient(180deg, rgba(225,240,240,0.0) 0%, rgba(210,236,236,0.75) 38%, rgba(120,190,195,0.85) 52%, rgba(10,60,70,0.6) 70%, rgba(5,30,38,0.0) 100%)', transform: `translateY(${(PCROSS - p) * 4000}px)`}} />
      <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse 90% 75% at 50% 50%, rgba(0,0,0,0) 58%, rgba(5,7,12,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};
