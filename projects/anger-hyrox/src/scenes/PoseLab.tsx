// PoseLab: QA comp for the pose library. 1 s per pose: stand, walk, reach, seated push (with a leg-press sled).
// Render stills at 0.5 / 1.5 / 2.5 / 3.5 s and look for: knees bending the right way, feet flat and planted, hands
// closed on what they hold, no stretched skin, cloth covering the body. (squat is checked in Test-Human)
import React from 'react';
import * as THREE from 'three';
import {useCurrentFrame, useVideoConfig, AbsoluteFill} from 'remotion';
import {Canvas3D} from '../kit/three';
import {Setup, Env, Lights, Floor} from '../kit/Stage';
import {CameraRig} from '../kit/CameraRig';
import {useHumanRig, applyPose, standPose, walkPose, reachPose, seatedPushPose, CASUAL, ATHLETE} from '../kit/Human';
import {MAT} from '../kit/materials';
import {INTER} from '../fonts';

const NAMES = ['stand', 'walk', 'reach', 'seated push'];
export const PoseLab: React.FC = () => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps; const k = Math.min(3, Math.floor(t));
  const rig = useHumanRig({model: k === 1 ? 'f1' : 'm1', outfit: k === 1 ? CASUAL : ATHLETE});
  let follow = 0; let sled: [number, number, number] | null = null;
  if (rig) {
    if (k === 0) applyPose(rig, standPose(rig, Math.sin(t * 2)));
    if (k === 1) { const travel = 1.1 * (t - 1); follow = travel; applyPose(rig, walkPose(rig, (t - 1) / 1.05 * 1.6, travel)); }
    if (k === 2) applyPose(rig, reachPose(rig, Math.min(1, (t - 2) * 1.6), [-0.35, 1.45, 0.45]));
    if (k === 3) { const ps = seatedPushPose(rig, 0.5 + 0.5 * Math.sin((t - 3) * 3)); sled = ps.sled; applyPose(rig, ps); }
  }
  const side = k === 3 || k === 1;
  const cam = {pos: new THREE.Vector3(side ? 4.6 : 2.4, 1.1, (side ? 0.2 : 3.6) + follow), look: new THREE.Vector3(0, 0.85, follow + (k === 3 ? 0.25 : 0)), fov: 33, roll: 0};
  return (
    <AbsoluteFill>
      <Canvas3D>
        <Setup fog={[6, 16]} />
        <Env intensity={0.55} />
        <Lights target={[0, 1, follow]} keyPos={[3, 5, 4]} shadowSize={3} />
        <CameraRig state={cam} />
        <Floor size={20} material={MAT.gymFloor([10, 10])} />
        {rig && <primitive object={rig.obj} />}
        {k === 3 && sled && (
          <group>
            {/* seat + reclined back pad (matches seatedPushPose defaults: seat at y 0.55, recline 0.95 rad) */}
            <mesh position={[0, 0.47, -0.02]} material={MAT.rubber('#202530')} castShadow receiveShadow><boxGeometry args={[0.5, 0.08, 0.42]} /></mesh>
            <mesh position={[0, 0.69, -0.4]} rotation={[0.62, 0, 0]} material={MAT.rubber('#202530')} castShadow><boxGeometry args={[0.5, 0.08, 0.8]} /></mesh>
            <mesh position={[0, 0.22, 0]} material={MAT.powderCoat('#1B1F27')} castShadow><boxGeometry args={[0.12, 0.44, 0.3]} /></mesh>
            {/* foot plate on the sled */}
            <mesh position={[sled[0], sled[1] + 0.02, sled[2] + 0.03]} rotation={[0.9, 0, 0]} material={MAT.brushedSteel('#9AA1AC')} castShadow><boxGeometry args={[0.75, 0.55, 0.03]} /></mesh>
          </group>
        )}
      </Canvas3D>
      <div style={{position: 'absolute', top: 160, width: '100%', textAlign: 'center', fontFamily: INTER, fontWeight: 700, fontSize: 54, color: '#fff'}}>PoseLab · {NAMES[k]}</div>
    </AbsoluteFill>
  );
};
