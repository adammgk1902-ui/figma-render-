import React, {useMemo, useRef} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame, useVideoConfig, interpolate, Easing} from 'remotion';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';

// Signature 3D deep dive: duration-agnostic, keyed to progress p (skill §3).
// Beats (p): 0.00 whoosh/start surface, 0.18 skin layer, 0.42 vessels,
// 0.66 brown fat, 0.86 mitochondria/UCP1 heat, 1.00 pull-back hold.
export const DIVE_BEATS = [0, 0.18, 0.42, 0.66, 0.86, 1];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (x: number) => Easing.inOut(Easing.cubic)(clamp01(x));
// deterministic pseudo-random
const rnd = (i: number, s = 0) => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const Scene: React.FC<{p: number}> = ({p}) => {
  const camera = useThree((st) => st.camera);
  const skinRef = useRef<THREE.Group>(null);
  const vesselRef = useRef<THREE.Group>(null);
  const fatRef = useRef<THREE.Group>(null);
  const mitoRef = useRef<THREE.Group>(null);
  const dropsRef = useRef<THREE.InstancedMesh>(null);
  const cellsRef = useRef<THREE.InstancedMesh>(null);
  const fatCellsRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // camera path: z 12.5 -> -1.2 (through layers), slight x/y sway, pull-back at end
  const dive = ease(seg(p, 0, 0.92));
  const pull = ease(seg(p, 0.92, 1));
  const camZ = interpolate(dive, [0, 1], [14.5, 1.4]) + pull * 2.2;
  const camX = Math.sin(p * Math.PI * 1.4) * 0.55;
  const camY = 0.4 + Math.cos(p * Math.PI) * 0.35;

  // layer peel/fade as camera passes
  const skinPeel = ease(seg(p, 0.16, 0.38));
  const vesselPeel = ease(seg(p, 0.44, 0.64));
  const fatPeel = ease(seg(p, 0.68, 0.86));
  const heat = ease(seg(p, 0.78, 0.97));

  // instanced droplets (surface layer, z~7)
  if (dropsRef.current) {
    for (let i = 0; i < 260; i++) {
      const x = (rnd(i, 1) - 0.5) * 9;
      const y = (rnd(i, 2) - 0.5) * 13 - ((p * 6 + rnd(i, 3)) % 1) * 2;
      dummy.position.set(x, y, 7 + (rnd(i, 4) - 0.5) * 1.6);
      dummy.scale.setScalar(0.5 + rnd(i, 5));
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      dropsRef.current.setMatrixAt(i, dummy.matrix);
    }
    dropsRef.current.instanceMatrix.needsUpdate = true;
  }
  // red cells flowing inside vessel (z~1.2)
  if (cellsRef.current) {
    for (let i = 0; i < 90; i++) {
      const t = (rnd(i, 6) + p * 0.9) % 1;
      const ang = rnd(i, 7) * Math.PI * 2;
      const r = 0.28 + rnd(i, 8) * 0.4;
      dummy.position.set(-1.6 + t * 3.2 + Math.cos(ang) * r * 0.4, Math.sin(ang) * r - 0.2, 1.2 + Math.cos(ang) * r * 0.3);
      dummy.scale.set(1, 1, 0.45);
      dummy.rotation.set(ang, t * 4, 0);
      dummy.updateMatrix();
      cellsRef.current.setMatrixAt(i, dummy.matrix);
    }
    cellsRef.current.instanceMatrix.needsUpdate = true;
  }
  // brown fat cells (z~-2.2)
  if (fatCellsRef.current) {
    for (let i = 0; i < 70; i++) {
      const a = rnd(i, 9) * Math.PI * 2;
      const rr = 1.7 + rnd(i, 10) * 2.6;
      dummy.position.set(Math.cos(a) * rr, Math.sin(a) * rr * 1.25, -3.1 + (rnd(i, 11) - 0.5) * 1.2);
      dummy.scale.setScalar(0.45 + rnd(i, 12) * 0.55);
      dummy.rotation.set(rnd(i, 13) * 3, rnd(i, 14) * 3, 0);
      dummy.updateMatrix();
      fatCellsRef.current.setMatrixAt(i, dummy.matrix);
    }
    fatCellsRef.current.instanceMatrix.needsUpdate = true;
  }

  const skinMat = useMemo(
    () => new THREE.MeshPhysicalMaterial({color: '#c98a6b', roughness: 0.55, transparent: true, opacity: 0.96}),
    []
  );
  skinMat.opacity = 0.96 * (1 - skinPeel * 0.97);

  return (
    <>
      {(() => { camera.position.set(camX, camY, camZ); (camera as THREE.PerspectiveCamera).fov = 55; camera.lookAt(0, 0, camZ - 10); camera.updateProjectionMatrix(); return null; })()}
      <fog attach="fog" args={['#0B0E14', 7, 24]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 8]} intensity={2.2} color="#ffffff" />
      <pointLight position={[-5, 2, 2]} intensity={60} color="#3B82F6" />
      <pointLight position={[0, 0, -4.2]} intensity={heat * 45} color="#f97316" />

      {/* surface droplets */}
      <instancedMesh ref={dropsRef} args={[undefined, undefined, 260]}>
        <sphereGeometry args={[0.055, 10, 10]} />
        <meshPhysicalMaterial color="#7dd3fc" roughness={0.1} metalness={0} transparent opacity={0.85} />
      </instancedMesh>
      {/* water surface sheet */}
      <mesh position={[0, 0, 7.6]} rotation={[0, 0, 0]}>
        <planeGeometry args={[11, 16]} />
        <meshPhysicalMaterial color="#2563eb" transparent opacity={0.16 * (1 - seg(p, 0.02, 0.2))} roughness={0.15} side={THREE.DoubleSide} />
      </mesh>

      {/* skin layer z=4.2: slab + sensor dots, peels apart */}
      <group ref={skinRef} position={[0, 0, 4.2]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (3.6 + skinPeel * 4.6), 0, 0]} rotation={[0, s * skinPeel * 0.5, 0]} material={skinMat}>
            <boxGeometry args={[3.8, 13, 0.5]} />
          </mesh>
        ))}
        {Array.from({length: 26}).map((_, i) => {
          const x = (rnd(i, 20) - 0.5) * 6.4;
          const y = (rnd(i, 21) - 0.5) * 10;
          const glow = 0.5 + 0.5 * Math.sin(p * 40 + i);
          return (
            <mesh key={i} position={[x + Math.sign(x) * skinPeel * 3, y, 0.45]}>
              <sphereGeometry args={[0.09 + glow * 0.05, 12, 12]} />
              <meshStandardMaterial color="#3B82F6" emissive="#3B82F6" emissiveIntensity={1.6 + glow * 2} transparent opacity={1 - skinPeel * 0.7} />
            </mesh>
          );
        })}
      </group>

      {/* vessels z=1.2: two tubes clamping (radius shrinks) + red cells */}
      <group ref={vesselRef} position={[0, -0.2, 1.2]} rotation={[0, 0, vesselPeel * 0.12]}>
        {[0.72, -0.88].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1]}>
            <cylinderGeometry args={[0.44 - seg(p, 0.3, 0.55) * 0.16, 0.44 - seg(p, 0.3, 0.55) * 0.16, 9.5, 28, 1, true]} />
            <meshPhysicalMaterial color={i === 0 ? '#dc2626' : '#2563eb'} roughness={0.35} transparent opacity={0.88 * (1 - vesselPeel * 0.75)} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <instancedMesh ref={cellsRef} args={[undefined, undefined, 90]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshStandardMaterial color="#ef4444" roughness={0.4} transparent opacity={1 - vesselPeel * 0.6} />
        </instancedMesh>
      </group>

      {/* brown fat z=-2.2 */}
      <group ref={fatRef} position={[0, 0, 0]}>
        <instancedMesh ref={fatCellsRef} args={[undefined, undefined, 70]}>
          <sphereGeometry args={[0.21, 18, 18]} />
          <meshPhysicalMaterial
            color={new THREE.Color('#92400e').lerp(new THREE.Color('#f97316'), heat * 0.7)}
            roughness={0.45}
            emissive="#f97316"
            emissiveIntensity={heat * 0.55}
            transparent
            opacity={1 - fatPeel * 0.55}
          />
        </instancedMesh>
      </group>

      {/* mitochondria z=-5.2: capsule + inner folds, heat glow */}
      <group ref={mitoRef} position={[0, 0, -7.2]} rotation={[0.2, p * 0.9, 0.15]} scale={1 + heat * 0.12}>
        <mesh>
          <capsuleGeometry args={[0.82, 1.5, 12, 28]} />
          <meshPhysicalMaterial color="#7c2d12" roughness={0.3} transparent opacity={0.92} emissive="#f97316" emissiveIntensity={heat * 0.45} />
        </mesh>
        {[-1.1, -0.55, 0, 0.55, 1.1].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, i * 0.5]}>
            <torusGeometry args={[0.55, 0.10, 12, 36]} />
            <meshStandardMaterial color="#fdba74" emissive="#f97316" emissiveIntensity={0.7 + heat * 2.4} roughness={0.4} />
          </mesh>
        ))}
        {/* energy particles rising */}
        {Array.from({length: 34}).map((_, i) => {
          const t = (rnd(i, 30) + p * 1.6) % 1;
          return (
            <mesh key={i} position={[(rnd(i, 31) - 0.5) * 3, -2 + t * 5.5, (rnd(i, 32) - 0.5) * 1.6]}>
              <sphereGeometry args={[0.05 + heat * 0.05, 8, 8]} />
              <meshBasicMaterial color="#fbbf24" transparent opacity={heat * (1 - t)} />
            </mesh>
          );
        })}
      </group>

      {/* tissue environment filling the dive */}
      {Array.from({length: 46}).map((_, i) => {
        const a = rnd(i, 80) * Math.PI * 2;
        const rr = 3.4 + rnd(i, 81) * 3.2;
        const z = 6 - rnd(i, 82) * 13;
        return (
          <mesh key={i} position={[Math.cos(a) * rr, Math.sin(a) * rr * 1.3, z]}>
            <sphereGeometry args={[0.35 + rnd(i, 83) * 0.75, 16, 16]} />
            <meshPhysicalMaterial color={i % 4 === 0 ? '#7c2d12' : i % 4 === 1 ? '#831843' : '#1e3a5f'} roughness={0.6} transparent opacity={0.82} />
          </mesh>
        );
      })}
      {[-2.2, 2.2].map((x, i) => (
        <mesh key={i} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, x > 0 ? 0.16 : -0.16]}>
          <cylinderGeometry args={[0.045, 0.045, 16, 8]} />
          <meshBasicMaterial color="#3B82F6" transparent opacity={0.65} />
        </mesh>
      ))}
      {/* glowing energy line through layers */}
      <mesh position={[2.9, 0, 1]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 15, 8]} />
        <meshBasicMaterial color="#3B82F6" transparent opacity={0.75} />
      </mesh>
    </>
  );
};

export const DeepDive: React.FC<{dur: number; warp?: (p: number) => number}> = ({dur, warp}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const raw = clamp01(frame / Math.max(1, dur));
  const p = warp ? warp(raw) : raw;
  return (
    <ThreeCanvas width={width} height={height} style={{backgroundColor: '#0B0E14'}} gl={{antialias: true}}>
      <Scene p={p} />
    </ThreeCanvas>
  );
};
