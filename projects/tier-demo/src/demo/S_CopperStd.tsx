// Standard tier (WebGL) version of the Pro-tier copper-field shot: same camera, same field, same spark motif.
// Uses the new look kit: CC0 HDRI IBL (PMREM), gradient cyclorama, fog haze, instanced field (2 LODs), postprocessing
// (DOF + bloom + CA + vignette + grain).
import React, {useMemo, useLayoutEffect} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {useCurrentFrame} from 'remotion';
import {Canvas3D} from '../kit/three';
import {HdriEnv, GradientSky, Post, hexField, InstancedField, SparkField} from '../kit/Look';
import {camAt, bl, FPS} from './copperCam';
type V3 = [number, number, number];

// Blender-space hex field (x, y forward, z up), same extents as copper_field.py
const R = 0.5;
export const FIELD_BL: V3[] = hexField(R, -16, 140, (y) => 14 + Math.max(0, y) * 0.6, 7, 0.03, 0.07).map(([x, zj, y]) => [x, y, zj] as V3);
const near = (p: V3) => Math.hypot(p[0], p[1] - 6) < 18;
export const HERO_BL: V3 = (() => { const h = FIELD_BL.reduce((b, p) => ((p[0]) ** 2 + (p[1] - 7.1) ** 2 < (b[0]) ** 2 + (b[1] - 7.1) ** 2 ? p : b)); return [h[0], h[1], h[2] + 0.1]; })();

const Rig: React.FC<{frame: number}> = ({frame}) => {
  const {camera, gl, scene} = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0; gl.outputColorSpace = THREE.SRGBColorSpace;
    scene.fog = new THREE.Fog('#8C97A6', 10, 110);
  }, [gl, scene]);
  const c = camAt(frame, HERO_BL);
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...c.pos); cam.fov = c.fov; cam.near = 0.05; cam.far = 600; cam.updateProjectionMatrix(); cam.lookAt(...c.tgt); cam.updateMatrixWorld();
  return null;
};

export const S_CopperStd: React.FC = () => {
  const frame = useCurrentFrame();
  const c = camAt(frame, HERO_BL);
  const focus = new THREE.Vector3(...c.pos).distanceTo(new THREE.Vector3(...c.focusPt));
  const {nearPts, farPts, gHi, gLo, mat} = useMemo(() => {
    const three = FIELD_BL.map(bl);
    return {
      nearPts: three.filter((_, i) => near(FIELD_BL[i])), farPts: three.filter((_, i) => !near(FIELD_BL[i])),
      gHi: new THREE.SphereGeometry(R, 48, 32), gLo: new THREE.SphereGeometry(R, 14, 10),
      mat: new THREE.MeshPhysicalMaterial({color: new THREE.Color(0.98, 0.52, 0.36), metalness: 1, roughness: 0.3, clearcoat: 0.0}),
    };
  }, []);
  return (
    <Canvas3D>
      <Rig frame={frame} />
      <HdriEnv intensity={0.85} rotation={1.2} sky={{top: '#3A4250', horizon: '#A4AEBC', bottom: '#4A3A34', gain: 0.6}} />
      <GradientSky top="#2B323D" horizon="#8C97A6" bottom="#3A2B26" />
      <directionalLight position={[5, 7, 3]} intensity={2.2} color="#FFDCB8" />
      <directionalLight position={[-6, 5, -40]} intensity={3.0} color="#8CB3FF" />
      {/* dark copper underlay so the gaps between spheres read as depth, not sky */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, -40]}><planeGeometry args={[200, 200]} /><meshStandardMaterial color="#2A1610" metalness={0.6} roughness={0.6} /></mesh>
      <InstancedField points={nearPts} geometry={gHi} material={mat} />
      <InstancedField points={farPts} geometry={gLo} material={mat} seed={5} />
      <SparkField t={frame / FPS} strength={3.2} box={[[-2.6, 0.45, -16], [2.6, 0.45, -5]]} />
      <Post focus={focus} range={0.6 + 2.5 * (1 - frame / 150)} bokeh={5} bloom={0.55} threshold={1.3} tone="aces" />
    </Canvas3D>
  );
};
