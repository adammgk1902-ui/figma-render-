// Detailed PBR barbell (IWF men's bar proportions): knurled shaft, chrome sleeves, collars, bumper plates with
// steel hubs and printed faces, spring clamps. Built along X, centred at the origin. ~1.4k triangles per plate.
// `whip` (metres, + = ends lag downward) bends the sleeves for secondary motion on the turnaround.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {MAT, ringLabelTex} from './materials';

const PLATE_R = 0.225, PLATE_T = 0.056;
const plateGeo = () => {
  const pts: [number, number][] = [[0.026, -0.03], [0.07, -0.03], [0.072, -0.026], [0.19, -0.024], [0.214, -0.0275], [0.222, -0.0275], [PLATE_R, -0.024], [PLATE_R, 0.024], [0.222, 0.0275], [0.214, 0.0275], [0.19, 0.024], [0.072, 0.026], [0.07, 0.03], [0.026, 0.03]];
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 72); g.rotateZ(Math.PI / 2); return g; // axis -> X
};
const Plate: React.FC<{x: number; side: 1 | -1; label: string; band: string}> = ({x, side, label, band}) => {
  const g = useMemo(plateGeo, []); const face = useMemo(() => new THREE.RingGeometry(0.072, 0.214, 96, 1), []);
  const faceMat = useMemo(() => new THREE.MeshPhysicalMaterial({map: ringLabelTex(label, band), roughness: 0.6, clearcoat: 0.25, transparent: true, polygonOffset: true, polygonOffsetFactor: -2}), [label, band]);
  const hub = useMemo(() => new THREE.CylinderGeometry(0.07, 0.07, 0.062, 48, 1, true).rotateZ(Math.PI / 2), []);
  const hubFace = useMemo(() => new THREE.RingGeometry(0.0258, 0.07, 48), []);
  return (
    <group position={[x, 0, 0]}>
      <mesh geometry={g} material={MAT.rubber('#15171B')} castShadow receiveShadow />
      <mesh geometry={hub} material={MAT.chrome()} castShadow />
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh geometry={face} material={faceMat} position={[s * 0.0277, 0, 0]} rotation={[0, (s * Math.PI) / 2, 0]} />
          <mesh geometry={hubFace} material={MAT.brushedSteel()} position={[s * 0.031, 0, 0]} rotation={[0, (s * Math.PI) / 2, 0]} />
        </group>
      ))}
      {side && null}
    </group>
  );
};
const Clamp: React.FC<{x: number; side: 1 | -1}> = ({x, side}) => (
  <group position={[x, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]} material={MAT.chrome('#D8DDE6')} castShadow><cylinderGeometry args={[0.034, 0.034, 0.022, 40]} /></mesh>
    <mesh position={[0, 0.045, 0]} rotation={[0, 0, side * 0.3]} material={MAT.rubber('#C63B3B')} castShadow><boxGeometry args={[0.014, 0.05, 0.016]} /></mesh>
  </group>
);

export const Barbell: React.FC<{plates?: {label: string; band: string}[]; whip?: number; position?: [number, number, number]; rotation?: [number, number, number]}> =
({plates = [{label: '20 KG', band: '#2F6FE0'}, {label: '20 KG', band: '#2F6FE0'}], whip = 0, position, rotation}) => {
  const shaft = useMemo(() => new THREE.CylinderGeometry(0.014, 0.014, 1.31, 40, 1).rotateZ(Math.PI / 2), []);
  const knurl = useMemo(() => new THREE.CylinderGeometry(0.01405, 0.01405, 0.41, 40, 1).rotateZ(Math.PI / 2), []);
  const sleeve = useMemo(() => new THREE.CylinderGeometry(0.025, 0.025, 0.415, 48, 1).rotateZ(Math.PI / 2), []);
  const collar = useMemo(() => new THREE.CylinderGeometry(0.039, 0.039, 0.03, 48).rotateZ(Math.PI / 2), []);
  const knMat = useMemo(() => MAT.knurledSteel([10, 2]), []);
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={shaft} material={MAT.brushedSteel('#BFC4CC', [6, 1])} castShadow />
      {[1, -1].map((s) => <mesh key={s} geometry={knurl} material={knMat} position={[s * 0.415, 0, 0]} castShadow />)}
      {[1, -1].map((s) => {
        const side = s as 1 | -1;
        return (
          <group key={s} position={[side * 0.655, 0, 0]} rotation={[0, 0, side * -whip * 1.6]}>
            <mesh geometry={collar} material={MAT.chrome()} position={[side * 0.015, 0, 0]} castShadow />
            <mesh geometry={sleeve} material={MAT.chrome('#E4E8EE')} position={[side * (0.03 + 0.2075), 0, 0]} castShadow />
            {plates.map((p, i) => <Plate key={i} x={side * (0.06 + PLATE_T / 2 + i * (PLATE_T + 0.002))} side={side} label={p.label} band={p.band} />)}
            <Clamp x={side * (0.06 + plates.length * (PLATE_T + 0.002) + 0.014)} side={side} />
          </group>
        );
      })}
    </group>
  );
};
