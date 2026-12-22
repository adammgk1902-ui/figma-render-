// EXAMPLE SCENE 3: clipping-plane cutaway into a layered mechanism (an electric motor: housing -> laminated stator ->
// copper windings -> magnet rotor -> shaft). A quarter-wedge opens layer by layer (outer layers first), cut faces get
// solid section colours (BackSide cap trick), the camera pushes in through the opening, labels ride the 3D anchors.
// Swap the layers for any topic: skin/fat/muscle/bone, crust/mantle/core, case/board/chip, wall/insulation/pipe...
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame, useVideoConfig, AbsoluteFill, interpolate} from 'remotion';
import {Canvas3D} from '../kit/three';
import {Setup, Env, Lights, Floor} from '../kit/Stage';
import {CameraRig, camAt, shot, project, V3} from '../kit/CameraRig';
import {MAT, own} from '../kit/materials';
import {toothedRing, latheGeometry, tubeAlong} from '../kit/procedural';
import {Particles} from '../kit/Particles';
import {ramp, speedTimer} from '../kit/motion';
import {Callout} from '../ov/Callout';

const CY = 1.0; // motor axis height; axis along Z
// a clipped layer: the solid (PBR, front faces) + its cap (flat section colour, back faces) share the same planes
const Layer: React.FC<{geo: THREE.BufferGeometry; mat: THREE.Material; cap: string; planes: THREE.Plane[] | null; position?: V3; rotation?: V3}> = ({geo, mat, cap, planes, position, rotation}) => {
  const m = useMemo(() => planes ? own(mat as THREE.MeshPhysicalMaterial, {clippingPlanes: planes, clipIntersection: true, clipShadows: true} as any) : mat, [mat, planes]);
  const c = useMemo(() => planes ? own(MAT.cap(cap), {clippingPlanes: planes, clipIntersection: true} as any) : null, [cap, planes]);
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} material={m} castShadow receiveShadow />
      {c && <mesh geometry={geo} material={c} />}
    </group>
  );
};

export const S_Cutaway: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps; const p = f / Math.max(1, dur - 1);
  // one plane pair per layer depth -> stepped "textbook" cut; constants animated below
  const P = useMemo(() => Array.from({length: 3}, () => [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 9), new THREE.Plane(new THREE.Vector3(0, -1, 0), 9)]), []);
  const G = useMemo(() => {
    const housing = latheGeometry([[0.36, -0.45], [0.42, -0.45], [0.425, -0.44], [0.425, 0.44], [0.42, 0.45], [0.36, 0.45], [0.36, -0.45]], 96); housing.rotateX(Math.PI / 2);
    const fin = new THREE.BoxGeometry(0.012, 0.07, 0.86);
    const lam = toothedRing(0.355, 0.205, 12, 0.07, 0.42, 0.0105);
    const coils: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 12; i++) { const a = ((i + 0.21) / 12) * Math.PI * 2; const rr = 0.245; const hw = 0.055; const L = 0.36;
      for (let k = 0; k < 3; k++) { const w = hw + k * 0.014, r = rr + k * 0.022; const c = Math.cos(a), s = Math.sin(a), tx = -s, ty = c;
        const pts: V3[] = [[r * c + tx * w, r * s + ty * w, -L - k * 0.01], [r * c + tx * w, r * s + ty * w, L + k * 0.01], [r * c - tx * w, r * s - ty * w, L + k * 0.01], [r * c - tx * w, r * s - ty * w, -L - k * 0.01]];
        coils.push(tubeAlong(pts, 0.011, 10, true, 120)); } }
    const rotor = latheGeometry([[0.0, -0.36], [0.18, -0.36], [0.18, 0.36], [0.0, 0.36]], 96); rotor.rotateX(Math.PI / 2);
    const magnet = new THREE.CylinderGeometry(0.197, 0.197, 0.7, 24, 1, false, 0, (Math.PI * 2) / 8 - 0.06); magnet.rotateX(Math.PI / 2);
    const shaft = new THREE.CylinderGeometry(0.04, 0.04, 1.6, 48); shaft.rotateX(Math.PI / 2);
    const cap = latheGeometry([[0.05, -0.03], [0.43, -0.03], [0.43, 0.03], [0.12, 0.05], [0.05, 0.05]], 96); cap.rotateX(Math.PI / 2);
    return {housing, fin, lam, coils, rotor, magnet, shaft, cap};
  }, []);
  // timeline (scene progress p): cut opens outer -> inner, camera pushes in, rotor spins up
  const open = [ramp(0.08, 0.38, p, 'power2.inOut'), ramp(0.22, 0.52, p, 'power2.inOut'), ramp(0.34, 0.64, p, 'power2.inOut')];
  P.forEach(([a, b], i) => { const k = open[i]; const d = 0.7 - 0.7 * k; a.constant = d; b.constant = CY + d; });
  const spin = useMemo(() => speedTimer((u) => 0.1 + Math.min(1, u * 1.6)), []); const ang = spin(p) * 9;
  const capOut = ramp(0.1, 0.45, p, 'power3.inOut');
  const SHOT = useMemo(() => shot([
    {t: 0, pos: [3.1, 2.2, 3.4], look: [0, CY, 0]},
    {t: 0.45, pos: [2.35, 2.05, 2.45], look: [0.05, CY, 0.02]},
    {t: 1, pos: [1.75, 1.8, 1.85], look: [0.12, CY - 0.02, 0.05]},
  ], {fov: (q) => 32 - 2 * q, handheld: 0.5, seed: 5}), []);
  const cam = camAt(SHOT, p, t);
  const labels: {at: V3; a: number; title: string; sub: string; dx: number; dy: number}[] = [
    {at: [0.4, CY, 0.3], a: 0.3, title: 'Housing', sub: 'cast aluminium · fins', dx: 60, dy: 260},
    {at: [0.3, CY, 0.05], a: 0.45, title: 'Stator', sub: 'laminated steel stack', dx: 160, dy: -300},
    {at: [0.27, CY - 0.09, 0.39], a: 0.58, title: 'Copper windings', sub: 'make the magnetic field', dx: -120, dy: 330},
    {at: [0.139, CY + 0.139, -0.1], a: 0.7, title: 'Rotor magnets', sub: 'N / S alternating', dx: -260, dy: -330},
  ];
  return (
    <AbsoluteFill>
      <Canvas3D>
        <Setup fog={[4, 12]} exposure={1.05} />
        <Env intensity={0.7} />
        <Lights rig="studio" target={[0, CY, 0]} keyPos={[2.5, 3.5, 3.2]} rimPos={[-2.8, 2.4, -3.2]} shadowSize={2} />
        <CameraRig state={cam} near={0.02} />
        <Floor size={12} />
        {/* stand */}
        {[-0.3, 0.3].map((z) => <mesh key={z} position={[0, 0.3, z]} castShadow receiveShadow material={MAT.powderCoat('#1B2029')}><boxGeometry args={[0.5, 0.6, 0.06]} /></mesh>)}
        <group position={[0, CY, 0]}>
          {/* layer 0: housing + fins + end caps */}
          <Layer geo={G.housing} mat={MAT.castAluminum()} cap="#A9B2BF" planes={P[0]} />
          {Array.from({length: 28}, (_, i) => { const a = (i / 28) * Math.PI * 2; return <Layer key={i} geo={G.fin} mat={MAT.castAluminum()} cap="#A9B2BF" planes={P[0]} position={[Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0]} rotation={[0, 0, a + Math.PI / 2]} />; })}
          <Layer geo={G.cap} mat={MAT.castAluminum()} cap="#A9B2BF" planes={P[0]} position={[0, 0, 0.48 + capOut * 0.55]} />
          <Layer geo={G.cap} mat={MAT.castAluminum()} cap="#A9B2BF" planes={P[0]} position={[0, 0, -0.48]} rotation={[0, Math.PI, 0]} />
          {/* layer 1: stator lamination stack (66 thin sheets = the real construction, and it reads as real) */}
          {Array.from({length: 66}, (_, i) => <Layer key={i} geo={G.lam} mat={i % 2 ? MAT.brushedSteel('#8E96A3') : MAT.brushedSteel('#7D8592')} cap="#6F86A8" planes={P[1]} position={[0, 0, -0.35 + i * 0.0107]} />)}
          {/* layer 2: copper windings */}
          {G.coils.map((g, i) => <Layer key={i} geo={g} mat={MAT.copper()} cap="#D98A55" planes={P[2]} />)}
          {/* rotor (uncut, spinning) */}
          <group rotation={[0, 0, ang]}>
            <mesh geometry={G.rotor} material={MAT.blackSteel()} castShadow />
            {Array.from({length: 8}, (_, i) => <mesh key={i} geometry={G.magnet} rotation={[0, 0, (i / 8) * Math.PI * 2]} material={i % 2 ? MAT.anodized('#C2413A') : MAT.anodized('#2D5BD7')} castShadow />)}
            <mesh geometry={G.shaft} material={MAT.chrome()} castShadow />
          </group>
        </group>
        <Particles t={t} count={120} seed={4} box={[[-1.5, 0.3, -1.5], [1.5, 2.2, 1.5]]} opacity={0.35} />
      </Canvas3D>
      {labels.map((l, i) => {
        const s = project(cam, l.at); const o = interpolate(p, [l.a, l.a + 0.06, 0.97, 1], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return !s.behind && o > 0 ? <Callout key={i} x={s.x} y={s.y} dx={l.dx} dy={l.dy} title={l.title} sub={l.sub} o={o} /> : null;
      })}
    </AbsoluteFill>
  );
};
