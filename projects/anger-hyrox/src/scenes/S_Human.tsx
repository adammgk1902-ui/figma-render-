// EXAMPLE SCENE 2: a CC0 rigged human performs a smooth back squat with a detailed PBR barbell, on a lifting platform
// in front of a rack; the camera dollies from a 3/4 front view round to the side profile (the angle that explains a squat).
// What to copy from here: smooth driver -> pose function (IK, balance solved) -> props attached to bones -> secondary
// motion from the driver's acceleration -> camera shot -> 2D callout projected with the same camera.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame, useVideoConfig, AbsoluteFill, interpolate} from 'remotion';
import {Canvas3D} from '../kit/three';
import {Setup, Env, Lights, Floor} from '../kit/Stage';
import {CameraRig, camAt, shot, project} from '../kit/CameraRig';
import {useHumanRig, applyPose, squatPose, ATHLETE} from '../kit/Human';
import {Barbell} from '../kit/Barbell';
import {MAT} from '../kit/materials';
import {Particles} from '../kit/Particles';
import {keys, smoothS} from '../kit/motion';
import {Callout} from '../ov/Callout';
import {trackPoint} from '../kit/track';

// squat tempo (seconds from scene start): stand, 1.5 s eccentric, 0.2 s pause, 1.1 s concentric, repeat
const DEPTH_KEYS: [number, number][] = [[0, 0], [0.7, 0], [2.2, 1], [2.4, 1], [3.5, 0], [4.1, 0], [5.6, 1], [5.8, 1], [6.9, 0]];
const rawDepth = keys(DEPTH_KEYS, 'sine.inOut');
export const depthAt = (t: number) => smoothS(rawDepth, t, 0.12);           // C2-smooth driver for the pose

// lifting platform + rack (background props are PBR too: a flat grey box reads as a placeholder)
const Platform: React.FC = () => (
  <group>
    <mesh position={[0, 0.02, 0]} receiveShadow material={MAT.wood([1, 1])}><boxGeometry args={[1.2, 0.04, 2.4]} /></mesh>
    {[1, -1].map((s) => <mesh key={s} position={[s * 1.2, 0.02, 0]} receiveShadow material={MAT.rubber('#1A1C20')}><boxGeometry args={[1.2, 0.04, 2.4]} /></mesh>)}
  </group>
);
const Rack: React.FC = () => {
  const holes = useMemo(() => { const g = new THREE.CylinderGeometry(0.011, 0.011, 0.082, 12).rotateX(Math.PI / 2); const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({color: '#050608', roughness: 0.9}), 72); const M = new THREE.Matrix4(); let k = 0;
    for (const x of [-0.62, 0.62]) for (let i = 0; i < 36; i++) { M.makeTranslation(x, 0.35 + i * 0.05, -0.95); m.setMatrixAt(k++, M); } return m; }, []);
  return (
    <group>
      {[-0.62, 0.62].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.15, -0.95]} castShadow receiveShadow material={MAT.powderCoat('#1B1F27')}><boxGeometry args={[0.075, 2.3, 0.075]} /></mesh>
          <mesh position={[x, 0.03, -0.95]} castShadow receiveShadow material={MAT.powderCoat('#1B1F27')}><boxGeometry args={[0.09, 0.06, 0.9]} /></mesh>
          <group position={[x - Math.sign(x) * 0.0, 1.38, -0.87]}>
            <mesh castShadow material={MAT.brushedSteel('#9AA1AC')}><boxGeometry args={[0.07, 0.04, 0.12]} /></mesh>
            <mesh position={[0, 0.03, 0.04]} castShadow material={MAT.plasticGloss('#D9DEE6')}><boxGeometry args={[0.072, 0.03, 0.06]} /></mesh>
          </group>
        </group>
      ))}
      <mesh position={[0, 2.28, -0.95]} castShadow material={MAT.powderCoat('#1B1F27')}><boxGeometry args={[1.32, 0.075, 0.075]} /></mesh>
      <primitive object={holes} />
    </group>
  );
};

export const S_Human: React.FC<{dur: number; debugCam?: [number, number, number]}> = ({dur, debugCam}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps; const p = f / Math.max(1, dur - 1);
  const rig = useHumanRig({model: 'm1', outfit: ATHLETE});
  const SHOT = useMemo(() => shot([
    {t: 0, pos: [2.5, 1.15, 3.9], look: [0, 0.92, 0.05]},
    {t: 0.45, pos: [3.9, 1.0, 1.9], look: [0, 0.88, 0.05]},
    {t: 1, pos: [4.0, 1.2, 1.05], look: [0, 0.9, 0.0]},
  ], {fov: (q) => 34 - 3 * q, handheld: 0.8, seed: 3}), []);
  const cam = debugCam ? {pos: new THREE.Vector3(...debugCam), look: new THREE.Vector3(0, 0.95, 0), fov: 34, roll: 0} : camAt(SHOT, p, t);
  // pose + bar from the smooth driver; bar "whip" from the driver's acceleration (secondary motion, lags and settles)
  const d = depthAt(t); const h = 1 / 60; const acc = (depthAt(t + h) - 2 * d + depthAt(t - h)) / (h * h);
  const pose = rig ? squatPose(rig, d) : null;
  if (rig && pose) applyPose(rig, pose);
  const whip = THREE.MathUtils.clamp(-acc * 0.0016, -0.012, 0.012);
  const bar = pose?.bar ?? [0, 1.45, -0.05];
  const scr = project(cam, [bar[0], bar[1], bar[2]]);
  trackPoint(f, 'bar', scr.x, scr.y);
  if (rig) { const w = project(cam, rig.bones.wristR.getWorldPosition(new THREE.Vector3())); trackPoint(f, 'wristR', w.x, w.y); const k = project(cam, rig.bones.lowerleg01L.getWorldPosition(new THREE.Vector3())); trackPoint(f, 'kneeL', k.x, k.y); }
  const labelO = interpolate(t, [1.0, 1.4, dur / fps - 0.6, dur / fps - 0.2], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill>
      <Canvas3D>
        <Setup fog={[6, 16]} exposure={1.05} />
        <Env intensity={0.5} />
        <Lights rig="studio" target={[0, 1, 0]} keyPos={[3.5, 5, 3.8]} rimPos={[-2.6, 3.2, -3.8]} shadowSize={3} />
        <CameraRig state={cam} />
        <Floor size={16} material={MAT.gymFloor([8, 8])} />
        <Platform />
        <Rack />
        {/* far wall light strip: depth cue through fog */}
        <mesh position={[0, 2.2, -4.5]} material={MAT.emissive('#9CC0FF', 1.2)}><boxGeometry args={[6, 0.04, 0.04]} /></mesh>
        {rig && <primitive object={rig.obj} />}
        <Barbell position={bar} whip={whip} />
        <Particles t={t} count={140} seed={7} box={[[-2, 0.2, -2], [2, 2.6, 2]]} color="#DDE6FF" opacity={0.35} size={[0.006, 0.014]} />
      </Canvas3D>
      {!scr.behind && <Callout x={scr.x} y={scr.y} dx={-230} dy={-170} title="Bar over mid-foot" sub="balance solved per frame" o={labelO} />}
    </AbsoluteFill>
  );
};
