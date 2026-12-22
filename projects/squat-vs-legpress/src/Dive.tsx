import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {timedArcTrack, speedTimer, ramp} from './kit/motion';
import {rng} from './util';

// 3D deep dive: macro leg -> quadriceps fibers -> knee joint load -> pull back.
// Duration-agnostic: p = frame/dur, camera on timedArcTrack (motion.ts).
const track = timedArcTrack([
  {t: 0, pos: [12.5, 4.0, 18], look: [0, 0.4, 0]},
  {t: 0.32, pos: [9.6, 3.4, 15], look: [0.1, 0.7, 0]},
  {t: 0.58, pos: [7.0, 2.6, 12], look: [0.1, 0.55, 0]},
  {t: 0.8, pos: [-6.4, 2.2, 10.5], look: [0.1, 0.1, 0]},
  {t: 1, pos: [-11.5, 3.8, 17.5], look: [0, 0.4, 0]},
]);
const timer = speedTimer((u) => 0.55 + 1.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 1.5);

const Cam: React.FC<{p: number}> = ({p}) => {
  const {camera} = useThree();
  const u = timer(p);
  const {pos, look} = track(u);
  camera.position.copy(pos);
  camera.lookAt(look);
  if ((camera as THREE.PerspectiveCamera).fov !== 38) {
    (camera as THREE.PerspectiveCamera).fov = 38;
    camera.updateProjectionMatrix();
  }
  return null;
};

const boneMat = new THREE.MeshPhysicalMaterial({color: '#E8E2D4', roughness: 0.42, clearcoat: 0.35});
const muscleMat = new THREE.MeshPhysicalMaterial({color: '#8E2434', roughness: 0.38, clearcoat: 0.6, sheen: 0.7, sheenColor: new THREE.Color('#F97316')});
const darkMat = new THREE.MeshPhysicalMaterial({color: '#5E1622', roughness: 0.5, clearcoat: 0.4});

const Bone: React.FC<{from: [number, number, number]; to: [number, number, number]; r: number}> = ({from, to, r}) => {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const len = a.distanceTo(b);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return (
    <group position={mid} quaternion={quat}>
      <mesh material={boneMat}><cylinderGeometry args={[r * 0.72, r * 0.78, len, 28]} /></mesh>
      <mesh material={boneMat} position={[0, len / 2, 0]}><sphereGeometry args={[r, 28, 22]} /></mesh>
      <mesh material={boneMat} position={[0, -len / 2, 0]}><sphereGeometry args={[r * 1.06, 28, 22]} /></mesh>
    </group>
  );
};

const Fibers: React.FC<{p: number}> = ({p}) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => {
    const r = rng(42); const arr: {x: number; y: number; z: number; len: number; tilt: number}[] = [];
    for (let i = 0; i < 750; i++) {
      const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * 0.52;
      arr.push({x: -0.55 + Math.cos(a) * rad * 0.75, y: 1.35 + (r() - 0.5) * 2.0, z: Math.sin(a) * rad, len: 0.32 + r() * 0.45, tilt: (r() - 0.5) * 0.22});
    }
    return arr;
  }, []);
  React.useLayoutEffect(() => {
    if (!ref.current) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3();
    const pulse = 1 + 0.1 * Math.sin(p * Math.PI * 6);
    data.forEach((d, i) => {
      e.set(d.tilt, 0, 0.32 + d.tilt); q.setFromEuler(e);
      s.set(pulse, d.len, pulse); v.set(d.x, d.y, d.z);
      m.compose(v, q, s); ref.current!.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [data, p]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, data.length]}>
      <cylinderGeometry args={[0.022, 0.022, 1, 6]} />
      <meshStandardMaterial color="#C93B4A" emissive="#7A1622" emissiveIntensity={0.55} roughness={0.45} />
    </instancedMesh>
  );
};

const Particles: React.FC<{p: number}> = ({p}) => {
  const geo = useMemo(() => {
    const r = rng(7); const pos = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      pos[i * 3] = (r() - 0.5) * 11; pos[i * 3 + 1] = (r() - 0.5) * 9; pos[i * 3 + 2] = (r() - 0.5) * 7;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  return (
    <points geometry={geo} rotation={[0, p * 0.5, 0]}>
      <pointsMaterial color="#7DD3FC" size={0.045} transparent opacity={0.55} depthWrite={false} />
    </points>
  );
};

const Arrow: React.FC<{pos: [number, number, number]; rotZ: number; len: number; color: string; o: number}> = ({pos, rotZ, len, color, o}) => (
  <group position={pos} rotation={[0, 0, rotZ]}>
    <mesh position={[0, len / 2, 0]}>
      <cylinderGeometry args={[0.055, 0.055, len, 12]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} transparent opacity={o} />
    </mesh>
    <mesh position={[0, len + 0.22, 0]}>
      <coneGeometry args={[0.19, 0.48, 18]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} transparent opacity={o} />
    </mesh>
  </group>
);

export const Dive: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const p = Math.min(1, f / Math.max(1, dur - 1));
  const loadK = ramp(0.42, 0.62, p, 'power2.out');
  const flex = Math.sin(p * Math.PI * 2) * 0.16;
  return (
    <ThreeCanvas width={width} height={height} gl={{antialias: true, preserveDrawingBuffer: true}}
      camera={{fov: 38, near: 0.1, far: 80, position: [12.5, 4.0, 18]}}
      style={{position: 'absolute', inset: 0}}>
      <color attach="background" args={['#0B0E14']} />
      <fog attach="fog" args={['#0B0E14', 9, 26]} />
      <Cam p={p} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[6, 8, 7]} intensity={2.6} color="#FFF1DE" />
      <directionalLight position={[-7, 3, -5]} intensity={3.2} color="#3B82F6" />
      <pointLight position={[1.6, 0.2, 2.6]} intensity={14} color="#F97316" distance={9} />
      {/* femur + tibia meeting at knee (origin-ish) */}
      <group rotation={[0, 0, flex]}>
        <Bone from={[-1.7, 3.6, 0]} to={[0.25, 0.28, 0]} r={0.52} />
        <Bone from={[0.42, -0.42, 0]} to={[1.15, -3.9, 0]} r={0.46} />
        {/* patella */}
        <mesh material={boneMat} position={[0.78, -0.05, 0.32]} scale={[0.62, 0.85, 0.5]}>
          <sphereGeometry args={[0.42, 28, 22]} />
        </mesh>
        {/* quadriceps mass front of thigh */}
        <mesh material={muscleMat} position={[-0.62, 1.55, 0.18]} rotation={[0, 0, 0.5]} scale={[0.95, 1.85, 0.95]}>
          <sphereGeometry args={[0.78, 40, 30]} />
        </mesh>
        {/* hamstring mass back of thigh */}
        <mesh material={darkMat} position={[-1.35, 1.35, -0.25]} rotation={[0, 0, 0.48]} scale={[0.72, 1.6, 0.72]}>
          <sphereGeometry args={[0.68, 36, 26]} />
        </mesh>
        {/* calf */}
        <mesh material={muscleMat} position={[0.95, -1.9, -0.3]} rotation={[0, 0, -0.18]} scale={[0.62, 1.25, 0.62]}>
          <sphereGeometry args={[0.6, 34, 24]} />
        </mesh>
        {/* tendon quad -> patella -> tibia, glowing */}
        <mesh position={[0.28, 0.62, 0.42]} rotation={[0, 0, -0.55]}>
          <cylinderGeometry args={[0.055, 0.07, 1.5, 12]} />
          <meshStandardMaterial color="#F5F7FB" emissive="#38BDF8" emissiveIntensity={0.35 + loadK} roughness={0.35} />
        </mesh>
        <Fibers p={p} />
        {/* joint load arrows: bigger in squat */}
        <Arrow pos={[0.35, -0.15, 0.9]} rotZ={Math.PI} len={0.45 + 0.75 * loadK} color="#EF4444" o={0.25 + 0.75 * loadK} />
        <Arrow pos={[-0.9, 2.2, 0.9]} rotZ={2.55} len={0.35 + 0.45 * loadK} color="#F59E0B" o={0.2 + 0.7 * loadK} />
        {/* knee glow ring */}
        <mesh position={[0.38, -0.08, 0.55]} rotation={[0.35, 0.2, 0]}>
          <torusGeometry args={[0.72, 0.035, 12, 64]} />
          <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.2 + loadK} transparent opacity={0.85} />
        </mesh>
      </group>
      <Particles p={p} />
    </ThreeCanvas>
  );
};
