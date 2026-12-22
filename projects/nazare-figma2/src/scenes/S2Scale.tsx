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
import {smoothOn} from '../kit/motion';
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

const Inner: React.FC<{p: number; sec: number; fps: number; durSec: number}> = ({p, sec}) => {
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

  // ---- surfer on the face
  const sp = surferPath(sec), sp2 = surferPath(sec + 0.05);
  const fp = facePoint(wp, sp.x, sp.f); const fp2 = facePoint({...wp, progress: mix(P0, P1, p + 0.05 / 10)}, sp2.x, sp2.f);
  const fwd = fp2.p.clone().sub(fp.p); if (fwd.lengthSq() < 1e-6) fwd.set(1, 0, 0);
  const n = fp.n.clone();
  const q = basisQuat(fwd, n);
  const rail = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), sp.carve * 0.28); q.multiply(rail);
  const pos = fp.p.clone().add(n.clone().multiplyScalar(0.06)); pos.y -= 0.3; // kit mesh sits ~0.35 m below facePoint

  // ---- spray: board wake on the face + whitewater at the building's base
  const seeds = useMemo(() => { const r = rng(21); return Array.from({length: 160}, () => [r(), r(), r(), r()]); }, []);
  const puffs: Puff[] = [];
  for (let k = 1; k <= 16; k++) {
    const st = sec - k * 0.07; if (st < -1) break; const o = surferPath(st); const f0 = facePoint({...wp, progress: mix(P0, P1, cl(p - (k * 0.07) / 10))}, o.x, o.f);
    const sd = seeds[k];
    puffs.push({x: f0.p.x + (sd[0] - 0.5) * 0.6, y: f0.p.y + 0.3 + k * 0.05, z: f0.p.z + f0.n.z * 0.4, size: 0.7 + k * 0.28, a: 0.55 * (1 - k / 17) * (0.5 + 0.5 * Math.abs(o.carve)), rot: sd[1] * 6, tile: k % 4});
  }
  for (let k = 0; k < 6; k++) { const sd = seeds[30 + k]; const age = ((sec * 1.4 + sd[0]) % 1); // rail spray fan
    puffs.push({x: pos.x - fwd.x * 6 * age, y: pos.y + 0.5 + 2.2 * age * Math.abs(sp.carve) - 2 * age * age, z: pos.z + n.z * (0.5 + 2 * age), size: 0.6 + 2.2 * age, a: 0.5 * (1 - age) * Math.abs(sp.carve), rot: sd[2] * 6, tile: k % 4}); }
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
    <group position={pos} quaternion={q}>
      <Surfboard position={[0, 0, 0]} />
      <Surfer pose="surf" sec={sec} carve={sp.carve} energy={1} position={[0, 0.07, 0]} />
    </group>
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
        <Inner p={p} sec={sec} fps={fps} durSec={dur / fps} />
      </ThreeCanvas>
      <AbsoluteFill style={{pointerEvents: 'none', opacity: cross, background: 'linear-gradient(180deg, rgba(225,240,240,0.0) 0%, rgba(210,236,236,0.75) 38%, rgba(120,190,195,0.85) 52%, rgba(10,60,70,0.6) 70%, rgba(5,30,38,0.0) 100%)', transform: `translateY(${(PCROSS - p) * 4000}px)`}} />
      <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse 90% 75% at 50% 50%, rgba(0,0,0,0) 58%, rgba(5,7,12,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};
