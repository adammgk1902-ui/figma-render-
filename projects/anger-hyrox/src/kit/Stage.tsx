// Stage: the renderer setup + lighting rig + environment + fog + floor that every 3D scene sits in.
//   <ThreeCanvas ...><Stage fog={[6, 22]} rig="studio"> ...hero... </Stage></ThreeCanvas>
// Never ship a 3D shot lit only by ambient light: that is the "flat unlit 3D" look the system bans.
import React, {useLayoutEffect} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {MAT} from './materials';

export const BG = '#0B0E14';
type V3 = [number, number, number];

// renderer: ACES filmic, sRGB out, soft shadows, local clipping (for cutaways), background + fog
export const Setup: React.FC<{bg?: string; fog?: [number, number] | number; exposure?: number; clipping?: boolean}> = ({bg = BG, fog, exposure = 1.0, clipping = true}) => {
  const {gl, scene} = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = exposure; gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.localClippingEnabled = clipping;
    scene.background = new THREE.Color(bg);
    scene.fog = fog === undefined ? null : typeof fog === 'number' ? new THREE.FogExp2(bg, fog) : new THREE.Fog(bg, fog[0], fog[1]);
  }, [gl, scene, bg, JSON.stringify(fog), exposure, clipping]);
  return null;
};

// image-based lighting from three's procedural RoomEnvironment (no HDRI download): gives metals real reflections
export const Env: React.FC<{intensity?: number}> = ({intensity = 0.55}) => {
  const {gl, scene} = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl); const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = tex; (scene as any).environmentIntensity = intensity;
    return () => { tex.dispose(); pm.dispose(); };
  }, [gl, scene, intensity]);
  return null;
};

// three-point rig: warm key (casts the shadow), blue #3B82F6 rim from behind, cool low fill, faint hemisphere.
// `sweep` (0..1) swings the key around the subject for light-sweep reveals.
export type RigName = 'studio' | 'dramatic' | 'soft';
const RIGS: Record<RigName, {key: number; rim: number; fill: number; hemi: number}> = {
  studio: {key: 2.6, rim: 4.0, fill: 0.55, hemi: 0.25},
  dramatic: {key: 3.4, rim: 6.0, fill: 0.2, hemi: 0.1},
  soft: {key: 1.8, rim: 2.2, fill: 0.9, hemi: 0.45},
};
export const Lights: React.FC<{rig?: RigName; target?: V3; keyPos?: V3; rimPos?: V3; sweep?: number; keyColor?: string; rimColor?: string; shadowSize?: number; scale?: number}> =
({rig = 'studio', target = [0, 0.8, 0], keyPos = [3.2, 5.5, 4.2], rimPos = [-3.5, 3.2, -4.5], sweep, keyColor = '#FFE6C8', rimColor = '#3B82F6', shadowSize = 4, scale = 1}) => {
  const R = RIGS[rig];
  let kp: V3 = keyPos;
  if (sweep !== undefined) { const a = -1.4 + 2.4 * sweep; const r = Math.hypot(keyPos[0], keyPos[2]); kp = [Math.sin(a) * r, keyPos[1], Math.cos(a) * r]; }
  const t = new THREE.Object3D(); t.position.set(...target); t.updateMatrixWorld();
  return (
    <>
      <hemisphereLight args={['#B8C8FF', '#0B0E14', R.hemi * scale]} />
      <directionalLight position={[kp[0] + target[0], kp[1] + target[1], kp[2] + target[2]]} target={t} intensity={R.key * scale} color={keyColor} castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
        shadow-camera-left={-shadowSize} shadow-camera-right={shadowSize} shadow-camera-top={shadowSize} shadow-camera-bottom={-shadowSize} shadow-camera-near={0.5} shadow-camera-far={30} />
      <directionalLight position={[rimPos[0] + target[0], rimPos[1] + target[1], rimPos[2] + target[2]]} target={t} intensity={R.rim * scale} color={rimColor} />
      <directionalLight position={[-4 + target[0], 1.2 + target[1], 3 + target[2]]} target={t} intensity={R.fill * scale} color="#9DB4FF" />
    </>
  );
};

// floor that receives shadows and fades into the void (radial alpha), optional material (gym floor, wood, concrete)
const fadeTex = (() => { let t: THREE.Texture | null = null; return () => {
  if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#ddd'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  t = new THREE.CanvasTexture(c); return t; }; })();
export const Floor: React.FC<{size?: number; y?: number; material?: THREE.Material; shadowOpacity?: number}> = ({size = 14, y = 0, material, shadowOpacity = 0.55}) => {
  const m = React.useMemo(() => { const base = (material ?? MAT.powderCoat('#14171D')).clone() as THREE.MeshPhysicalMaterial; base.alphaMap = fadeTex(); base.transparent = true; base.depthWrite = true; return base; }, [material]);
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={m}><planeGeometry args={[size, size]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow><planeGeometry args={[size, size]} /><shadowMaterial transparent opacity={shadowOpacity} /></mesh>
    </group>
  );
};

// one-line stage: setup + IBL + lights + floor
export const Stage: React.FC<{children: React.ReactNode; fog?: [number, number] | number; rig?: RigName; target?: V3; sweep?: number; floor?: boolean | THREE.Material; exposure?: number; env?: number; keyPos?: V3; rimPos?: V3; shadowSize?: number}> =
({children, fog = [7, 26], rig = 'studio', target, sweep, floor = true, exposure, env = 0.55, keyPos, rimPos, shadowSize}) => (
  <>
    <Setup fog={fog} exposure={exposure} />
    <Env intensity={env} />
    <Lights rig={rig} target={target} sweep={sweep} keyPos={keyPos} rimPos={rimPos} shadowSize={shadowSize} />
    {floor && <Floor material={floor === true ? undefined : floor} />}
    {children}
  </>
);
