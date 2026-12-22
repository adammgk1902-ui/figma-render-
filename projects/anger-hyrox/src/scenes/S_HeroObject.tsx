// EXAMPLE SCENE 1: hero-object reveal. A detailed PBR gearbox (meshing gears, chrome shaft, ball bearing, cast base,
// bolts) is discovered out of darkness by a light sweep while the camera orbits 140 deg and cranes down to it.
// Copy the grammar, swap the object: the hero can be a GLB (kit/three useGLB) or any procedural build (kit/procedural).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame, useVideoConfig, AbsoluteFill} from 'remotion';
import {Canvas3D} from '../kit/three';
import {Setup, Env, Lights, Floor} from '../kit/Stage';
import {CameraRig, camAt, shot, orbitKeys} from '../kit/CameraRig';
import {MAT} from '../kit/materials';
import {gearGeometry, boltGeometry, latheGeometry, roundedBox} from '../kit/procedural';
import {Particles} from '../kit/Particles';
import {ramp, speedTimer} from '../kit/motion';

const M = 0.02; // gear module (m)
export const Gearbox: React.FC<{angle: number}> = ({angle}) => {
  const g = useMemo(() => ({
    big: gearGeometry(36, M, 0.07, 0.045, 6), small: gearGeometry(18, M, 0.08, 0.03, 0), idle: gearGeometry(24, M, 0.06, 0.035, 4),
    bolt: boltGeometry(0.016), base: roundedBox(2.1, 0.1, 0.9, 0.05, 0.01), wall: roundedBox(2.0, 1.45, 0.08, 0.08, 0.012),
    boss: latheGeometry([[0.03, 0], [0.11, 0], [0.115, 0.01], [0.115, 0.05], [0.105, 0.06], [0.03, 0.06]], 64),
    race: latheGeometry([[0.06, -0.03], [0.095, -0.03], [0.1, -0.025], [0.1, 0.025], [0.095, 0.03], [0.06, 0.03], [0.058, 0], [0.06, -0.03]], 96),
    nut: new THREE.CylinderGeometry(0.045, 0.045, 0.035, 6),
  }), []);
  const rBig = (36 * M) / 2, rSmall = (18 * M) / 2, rIdle = (24 * M) / 2;
  const aSmall = -angle * (36 / 18) + Math.PI / 18, aIdle = -angle * (36 / 24) + Math.PI / 24;
  const balls = useMemo(() => Array.from({length: 14}, (_, i) => (i / 14) * Math.PI * 2), []);
  const Y = 0.78; const WZ = -0.16; // shaft height, wall front face
  const shafts: {x: number; y: number; r: number; len: number}[] = [
    {x: 0, y: Y, r: 0.03, len: 0.36}, {x: rBig + rSmall, y: Y, r: 0.022, len: 0.34}, {x: -(rBig + rIdle) * 0.8, y: Y + (rBig + rIdle) * 0.6, r: 0.02, len: 0.3}];
  return (
    <group position={[-0.05, 0, 0]}>
      {/* cast base + vertical housing wall (every shaft is carried by the wall through a machined boss) */}
      <mesh geometry={g.base} position={[0.05, 0.05, -0.05]} castShadow receiveShadow material={MAT.powderCoat('#232833')} />
      <mesh geometry={g.wall} position={[0.05, 0.82, WZ - 0.04]} castShadow receiveShadow material={MAT.castAluminum('#555B66')} />
      {[[-0.82, 0.2], [0.92, 0.2], [-0.82, 1.42], [0.92, 1.42]].map(([x, y], i) => (
        <group key={i} position={[x, y, WZ]} rotation={[Math.PI / 2, 0, 0]}>{g.bolt.map((b, j) => <mesh key={j} geometry={b} material={MAT.blackSteel()} castShadow />)}</group>
      ))}
      {shafts.map((sh, i) => (
        <group key={i} position={[sh.x, sh.y, WZ]}>
          <mesh geometry={g.boss} rotation={[Math.PI / 2, 0, 0]} material={MAT.brushedSteel('#AEB4BD')} castShadow receiveShadow />
          <mesh position={[0, 0, sh.len / 2]} rotation={[Math.PI / 2, 0, 0]} material={MAT.chrome()} castShadow><cylinderGeometry args={[sh.r, sh.r, sh.len, 40]} /></mesh>
          <mesh geometry={g.nut} position={[0, 0, sh.len - 0.02]} rotation={[Math.PI / 2, 0, angle * (i === 0 ? 1 : i === 1 ? -2 : -1.5)]} material={MAT.blackSteel()} castShadow />
        </group>
      ))}
      {/* gear train (axis Z) */}
      <group position={[0, Y, 0]}>
        <mesh geometry={g.big} rotation={[0, 0, angle]} material={MAT.brass()} castShadow receiveShadow />
        <group position={[0, 0, 0.075]}>
          <mesh geometry={g.race} rotation={[Math.PI / 2, 0, 0]} material={MAT.brushedSteel()} castShadow />
          {balls.map((a, i) => <mesh key={i} position={[Math.cos(a + angle * 0.4) * 0.079, Math.sin(a + angle * 0.4) * 0.079, 0]} material={MAT.chrome()}><sphereGeometry args={[0.012, 20, 14]} /></mesh>)}
        </group>
      </group>
      <mesh geometry={g.small} position={[rBig + rSmall, Y, 0]} rotation={[0, 0, aSmall]} material={MAT.anodized('#2D5BD7')} castShadow receiveShadow />
      <mesh geometry={g.idle} position={[shafts[2].x, shafts[2].y, -0.002]} rotation={[0, 0, aIdle + 0.07]} material={MAT.brushedSteel('#C8CDD5')} castShadow receiveShadow />
    </group>
  );
};

export const S_HeroObject: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps; const p = f / Math.max(1, dur - 1);
  const SHOT = useMemo(() => shot(orbitKeys([0.05, 0.8, 0], 5.6, 4.1, -1.0, 0.7, 0.6, 0.15, [0.05, 0.8, 0]), {fov: (q) => 40 - 5 * q, handheld: 0.6, seed: 1}), []);
  const cam = camAt(SHOT, p, t);
  // gears spin up with a smooth speed profile (velocity never jumps), integrated to an angle
  const spin = useMemo(() => speedTimer((u) => 0.15 + 0.85 * Math.min(1, u * 2.2) ** 2), []);
  const angle = spin(p) * 5.5;
  const sweep = ramp(0.0, 0.75, p, 'power2.inOut');              // key light swings across = the reveal
  const exposure = 0.35 + 0.75 * ramp(0, 0.35, p, 'sine.out');      // out of darkness
  return (
    <AbsoluteFill>
      <Canvas3D>
        <Setup fog={[5, 14]} exposure={exposure} />
        <Env intensity={0.6} />
        <Lights rig="dramatic" target={[0.05, 0.8, 0]} keyPos={[3, 4, 3.5]} sweep={sweep} shadowSize={2.5} />
        <CameraRig state={cam} />
        <Floor size={14} material={MAT.powderCoat('#12151B')} shadowOpacity={0.6} />
        <Gearbox angle={angle} />
        <Particles t={t} count={180} seed={2} box={[[-2, 0.1, -2], [2.4, 2.4, 2]]} opacity={0.45} />
      </Canvas3D>
    </AbsoluteFill>
  );
};
