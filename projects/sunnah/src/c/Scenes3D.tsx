import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {Env, Setup, CamRig, useRadialTex} from './three';
import {LanternModel} from './Lantern';
import {ramp, clamp, lerp, rng, track} from '../util';
import {S, T, TOTAL, inS} from '../timeline';

const Canvas: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{position: 'absolute', inset: 0}}>
    <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 30, position: [0, 0, 5]}}>{children}</ThreeCanvas>
  </div>
);

// floating warm motes (sprites), deterministic in u
const Motes: React.FC<{u: number; n?: number; spread?: number; y0?: number; color?: string}> = ({u, n = 50, spread = 2.2, y0 = 0, color = 'rgba(255,214,150,1)'}) => {
  const tex = useRadialTex(color, 'rgba(255,200,120,0)');
  const pts = useMemo(() => { const r = rng(5); return Array.from({length: n}, () => ({x: (r() - 0.5) * spread * 2, y: r() * 2.6, z: (r() - 0.5) * spread, s: 0.02 + r() * 0.04, ph: r() * 6.28, v: 0.05 + r() * 0.08})); }, [n, spread]);
  return (
    <group>
      {pts.map((p, i) => {
        const y = y0 - 0.9 + (((p.y + u * p.v) % 2.6) + 2.6) % 2.6; const x = p.x + Math.sin(u * 0.5 + p.ph) * 0.08;
        return <sprite key={i} position={[x, y, p.z]} scale={[p.s * 3, p.s * 3, 1]}><spriteMaterial map={tex} transparent opacity={0.55 * (0.6 + 0.4 * Math.sin(u * 2 + p.ph))} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>;
      })}
    </group>
  );
};

const Floor: React.FC<{color?: string; y?: number}> = ({color = '#11151F', y = -1}) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
    <planeGeometry args={[30, 30]} />
    <meshPhysicalMaterial color={color} roughness={0.35} metalness={0.15} clearcoat={0.6} clearcoatRoughness={0.25} />
  </mesh>
);

// ---------------- HOOK + LOOP: the lantern ----------------
export const Hook3D: React.FC<{t: number}> = ({t}) => {
  const hook = inS(t, 'hook'), loop = inS(t, 'loop');
  if (!hook && !loop) return null;
  const u = hook ? t : t - TOTAL; // continuous through 0 -> the last frame equals frame 0
  const ang = 0.35 + u * 0.06;
  const dist = 6.0 - 0.04 * u;
  return (
    <Canvas>
      <Setup bg="#0B0E14" fog={[5, 12]} exposure={1.05} />
      <Env intensity={0.25} />
      <CamRig pos={[Math.sin(ang) * dist, 0.75, Math.cos(ang) * dist]} look={[0, 0.16, 0]} fov={30} />
      <spotLight position={[-2.5, 3.5, 2.5]} angle={0.5} penumbra={0.9} intensity={14} distance={14} decay={1.6} color="#FFE8CC" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <pointLight position={[2.2, 1.4, -2.2]} intensity={14} color="#3B82F6" distance={9} decay={1.6} />
      <pointLight position={[-2.4, 0.4, -2]} intensity={6} color="#38BDF8" distance={8} decay={1.6} />
      <ambientLight intensity={0.06} />
      <group position={[0, -0.28, 0]} rotation={[0, u * 0.12, 0]}><LanternModel t={u} /></group>
      <Floor y={-1.03} />
      <Motes u={u} />
    </Canvas>
  );
};

// ---------------- EAT: table with a bowl of dates and a glass of water ----------------
const woodTex = () => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d')!;
  x.fillStyle = '#4A2E1A'; x.fillRect(0, 0, 1024, 512); const r = rng(3);
  for (let i = 0; i < 260; i++) { const y = r() * 512; x.strokeStyle = `rgba(${r() < 0.5 ? '30,16,8' : '120,80,48'},${0.12 + r() * 0.2})`; x.lineWidth = 1 + r() * 3; x.beginPath(); x.moveTo(0, y);
    for (let k = 0; k <= 16; k++) x.lineTo(k * 64, y + Math.sin(k * 0.7 + i) * 4 + (r() - 0.5) * 3); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
};
const DATES = (() => { const r = rng(21); return Array.from({length: 11}, (_, i) => ({a: (i / 11) * Math.PI * 2 + r() * 0.3, rr: i < 7 ? 0.25 : 0.1, y: i < 7 ? 0.1 : 0.2, ry: r() * 6, rz: (r() - 0.5) * 0.8, s: 0.9 + r() * 0.25})); })();
export const Table3D: React.FC<{t: number}> = ({t}) => (inS(t, 'eat') ? <Table3DI t={t} /> : null);
const Table3DI: React.FC<{t: number}> = ({t}) => {
  const u = t - S.eat[0];
  const wood = useMemo(woodTex, []);
  const bowlGeo = useMemo(() => new THREE.LatheGeometry([[0, 0], [0.22, 0], [0.26, 0.02], [0.4, 0.12], [0.5, 0.26], [0.52, 0.29], [0.5, 0.29], [0.38, 0.15], [0.2, 0.06], [0, 0.06]].map(([a, b]) => new THREE.Vector2(a, b)), 64), []);
  const cupGeo = useMemo(() => new THREE.LatheGeometry([[0, 0], [0.17, 0], [0.18, 0.01], [0.2, 0.6], [0.19, 0.6], [0.17, 0.03], [0, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 64), []);
  const dateMat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#4A1E0C', roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color('#8A4A22')}), []);
  const camZ = lerp(6.3, 5.5, ramp(u, 0, 2.5));
  const camX = lerp(-0.6, 0.1, ramp(u, 0, 2.5));
  return (
    <Canvas>
      <Setup bg="#0B0E14" fog={[4.5, 10]} exposure={1.0} />
      <Env intensity={0.45} />
      <CamRig pos={[camX, 2.3, camZ]} look={[0.05, 0.3, 0]} fov={30} />
      <spotLight position={[-2, 3.4, 2]} angle={0.5} penumbra={0.85} intensity={30} distance={12} decay={1.6} color="#FFE6C8" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.0004} />
      <pointLight position={[2, 1.2, -2]} intensity={10} color="#3B82F6" distance={9} decay={1.6} />
      <ambientLight intensity={0.08} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow><planeGeometry args={[6, 3.2]} /><meshPhysicalMaterial map={wood} roughness={0.45} clearcoat={0.5} clearcoatRoughness={0.3} /></mesh>
      <mesh position={[0, -0.08, 0]} receiveShadow><boxGeometry args={[6, 0.14, 3.2]} /><meshStandardMaterial color="#2E1C10" roughness={0.6} /></mesh>
      {/* bowl (ceramic, glazed) */}
      <group position={[-0.32, 0, -0.05]}>
        <mesh geometry={bowlGeo} castShadow receiveShadow><meshPhysicalMaterial color="#E9E2D3" roughness={0.18} clearcoat={1} clearcoatRoughness={0.05} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 0.285, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.508, 0.012, 8, 64]} /><meshPhysicalMaterial color="#2F5FA8" roughness={0.2} clearcoat={1} /></mesh>
        {DATES.map((d, i) => (
          <mesh key={i} position={[Math.cos(d.a) * d.rr, d.y, Math.sin(d.a) * d.rr]} rotation={[Math.PI / 2 + d.rz, d.ry, 0.3]} scale={[0.085 * d.s, 0.16 * d.s, 0.085 * d.s]} material={dateMat} castShadow>
            <sphereGeometry args={[1, 24, 18]} />
          </mesh>
        ))}
      </group>
      {/* glass of water (on the right) */}
      <group position={[0.5, 0, 0.18]}>
        <mesh geometry={cupGeo} castShadow><meshPhysicalMaterial color="#ffffff" roughness={0.04} transmission={1} thickness={0.05} ior={1.5} clearcoat={1} transparent opacity={0.9} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 0.23, 0]}><cylinderGeometry args={[0.178, 0.17, 0.4, 48]} /><meshPhysicalMaterial color="#BFE3FF" roughness={0.05} transmission={0.9} thickness={0.3} ior={1.33} transparent opacity={0.6} /></mesh>
        <mesh position={[0, 0.432, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.178, 48]} /><meshPhysicalMaterial color="#DFF1FF" roughness={0.02} metalness={0.2} transparent opacity={0.5} /></mesh>
      </group>
    </Canvas>
  );
};

// ---------------- ROAD: a stone lifted off the path ----------------
const pathTex = () => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d')!; const r = rng(9);
  x.fillStyle = '#2A2C33'; x.fillRect(0, 0, 512, 1024);
  for (let row = 0; row < 16; row++) for (let col = 0; col < 5; col++) {
    const w = 96 + r() * 10, h = 60, ox = (row % 2) * 48 - 24; const g = 70 + Math.floor(r() * 30);
    x.fillStyle = `rgb(${g},${g - 2},${g + 6})`; (x as any).beginPath(); (x as any).roundRect(col * 104 + ox + 4, row * 64 + 4, w, h, 10); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.7, 3); return t;
};
const rockGeo = () => {
  const g = new THREE.IcosahedronGeometry(0.28, 3); const p = g.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.18 * Math.sin(v.x * 9 + v.y * 4) * Math.cos(v.z * 7) + 0.08 * Math.sin(v.y * 23 + v.x * 11); v.multiplyScalar(n); v.y *= 0.72; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};
export const Road3D: React.FC<{t: number}> = ({t}) => (inS(t, 'road') ? <Road3DI t={t} /> : null);
const Road3DI: React.FC<{t: number}> = ({t}) => {
  const u = t - S.road[0];
  const tex = useMemo(pathTex, []);
  const rock = useMemo(rockGeo, []);
  const lift = ramp(t, T.move + 0.25, T.move + 1.3);
  const rx = lerp(0, 0.62, lift), ry = Math.sin(lift * Math.PI) * 0.55, rz = lerp(0.2, 0.45, lift);
  const glow = ramp(t, T.charity2 - 0.2, T.charity2 + 0.5);
  const camA = lerp(-0.25, 0.1, ramp(u, 0, 2.9));
  return (
    <Canvas>
      <Setup bg="#0B0E14" fog={[4, 12]} exposure={1.05} />
      <Env intensity={0.3} />
      <CamRig pos={[Math.sin(camA) * 5.4, 2.4, Math.cos(camA) * 5.4]} look={[0.25, 0.0, 0]} fov={30} />
      <spotLight position={[-2, 4, 2]} angle={0.55} penumbra={0.9} intensity={26} distance={14} decay={1.6} color="#FFE8D0" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.0004} />
      <pointLight position={[2.5, 1.5, -2.5]} intensity={12} color="#3B82F6" distance={10} decay={1.6} />
      <pointLight position={[0, 0.6, 0]} intensity={6 * glow} color="#F5C76B" distance={4} decay={1.6} />
      <ambientLight intensity={0.07} />
      <mesh rotation={[-Math.PI / 2, 0, 0.0]} position={[0, -0.25, 0]} receiveShadow><planeGeometry args={[1.05, 14]} /><meshPhysicalMaterial map={tex} roughness={0.7} clearcoat={0.15} /></mesh>
      {/* glowing guide line that runs down the cleared path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.245, 0]}><planeGeometry args={[0.04, 14 * glow + 0.001]} /><meshBasicMaterial color="#F5C76B" transparent opacity={0.8 * glow} /></mesh>
      <Floor y={-0.26} color="#0E1118" />
      <mesh geometry={rock} position={[rx, -0.25 + 0.18 + ry, rz]} rotation={[lift * 2.2, 0.4 + lift * 1.3, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#77716A" roughness={0.82} metalness={0} />
      </mesh>
      <Motes u={u} n={30} spread={1.5} y0={-0.2} />
    </Canvas>
  );
};

// ---------------- BOOK: open book on a stand (rehal), prayer mat, lantern ----------------
const matTex = () => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d')!;
  x.fillStyle = '#5E1620'; x.fillRect(0, 0, 512, 1024);
  x.strokeStyle = '#D6A85A'; x.lineWidth = 10; x.strokeRect(24, 24, 464, 976); x.lineWidth = 4; x.strokeRect(46, 46, 420, 932);
  // arch (mihrab outline, geometric, no figures)
  x.beginPath(); x.moveTo(110, 900); x.lineTo(110, 380); x.quadraticCurveTo(110, 200, 256, 140); x.quadraticCurveTo(402, 200, 402, 380); x.lineTo(402, 900); x.stroke();
  x.fillStyle = '#7A1E2A'; x.fill();
  for (let row = 0; row < 5; row++) for (let col = 0; col < 3; col++) {
    const cx = 170 + col * 86, cy = 420 + row * 100; x.strokeStyle = '#D6A85A'; x.lineWidth = 3;
    for (let q = 0; q < 2; q++) { x.save(); x.translate(cx, cy); x.rotate((q * Math.PI) / 4); x.strokeRect(-22, -22, 44, 44); x.restore(); }
  }
  for (let i = 0; i < 24; i++) { x.fillStyle = '#D6A85A'; x.beginPath(); x.arc(60 + i * 17, 1000 - 6, 3, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const pageTex = () => {
  // abstract text lines only (no fabricated script)
  const c = document.createElement('canvas'); c.width = 512; c.height = 700; const x = c.getContext('2d')!;
  x.fillStyle = '#F2E8D2'; x.fillRect(0, 0, 512, 700); x.strokeStyle = '#B88A3E'; x.lineWidth = 6; x.strokeRect(30, 30, 452, 640); x.lineWidth = 2; x.strokeRect(42, 42, 428, 616);
  const r = rng(13); x.fillStyle = 'rgba(60,40,20,0.55)';
  for (let row = 0; row < 15; row++) { let xx = 440; while (xx > 80) { const w = 20 + r() * 50; x.fillRect(xx - w, 80 + row * 38, w, 5); xx -= w + 12; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const pageGeo = (side: number) => {
  const g = new THREE.PlaneGeometry(0.62, 0.86, 24, 1); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 0.31; const z = Math.sin((x / 0.62) * Math.PI * 0.9) * 0.06 + (x / 0.62) * 0.02; p.setXYZ(i, side * x, p.getY(i), z); }
  g.computeVertexNormals(); return g;
};
export const Book3D: React.FC<{t: number}> = ({t}) => (inS(t, 'book') ? <Book3DI t={t} /> : null);
const Book3DI: React.FC<{t: number}> = ({t}) => {
  const u = t - S.book[0];
  const mat = useMemo(matTex, []); const page = useMemo(pageTex, []);
  const pL = useMemo(() => pageGeo(-1), []), pR = useMemo(() => pageGeo(1), []);
  const wood = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#6B3E1E', roughness: 0.4, clearcoat: 0.6}), []);
  const ang = lerp(-0.35, 0.05, ramp(u, 0, 3.9));
  const d = lerp(6.6, 5.9, ramp(u, 0, 3.9));
  return (
    <Canvas>
      <Setup bg="#0B0E14" fog={[4.5, 11]} exposure={1.05} />
      <Env intensity={0.35} />
      <CamRig pos={[Math.sin(ang) * d, 2.3, Math.cos(ang) * d]} look={[0.1, -0.2, 0]} fov={30} />
      <spotLight position={[-2, 3.8, 2.2]} angle={0.5} penumbra={0.9} intensity={22} distance={13} decay={1.6} color="#FFE6C8" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.0004} />
      <pointLight position={[2.4, 1.4, -2.2]} intensity={12} color="#3B82F6" distance={9} decay={1.6} />
      <ambientLight intensity={0.07} />
      <mesh rotation={[-Math.PI / 2, 0, 0.15]} position={[0, -0.59, 0]} receiveShadow><planeGeometry args={[1.5, 2.9]} /><meshPhysicalMaterial map={mat} roughness={0.85} sheen={0.6} sheenColor={new THREE.Color('#C24050')} /></mesh>
      <Floor y={-0.6} />
      {/* rehal: two crossed boards */}
      <group position={[0, -0.25, 0]}>
        <mesh position={[0, 0, -0.12]} rotation={[0.6, 0, 0]} material={wood} castShadow><boxGeometry args={[0.9, 0.75, 0.03]} /></mesh>
        <mesh position={[0, 0, 0.12]} rotation={[-0.6, 0, 0]} material={wood} castShadow><boxGeometry args={[0.9, 0.75, 0.03]} /></mesh>
      </group>
      {/* open book resting on the upper V */}
      <group position={[0, 0.12, 0.02]} rotation={[-0.75, 0, 0]}>
        <mesh geometry={pL} castShadow><meshPhysicalMaterial map={page} roughness={0.7} side={THREE.DoubleSide} emissive="#3A2A10" emissiveIntensity={0.15} /></mesh>
        <mesh geometry={pR} castShadow><meshPhysicalMaterial map={page} roughness={0.7} side={THREE.DoubleSide} emissive="#3A2A10" emissiveIntensity={0.15} /></mesh>
        <mesh position={[0, 0, -0.012]}><boxGeometry args={[1.3, 0.9, 0.02]} /><meshPhysicalMaterial color="#1F3A2E" roughness={0.5} clearcoat={0.5} /></mesh>
      </group>
      <group position={[-0.78, -0.19, -0.5]}><LanternModel t={t} scale={0.42} /></group>
      <Motes u={u} n={36} spread={1.6} />
    </Canvas>
  );
};
