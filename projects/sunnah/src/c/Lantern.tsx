import React, {useMemo} from 'react';
import * as THREE from 'three';

// A fanous (lantern) built from primitives: hexagonal brass frame, glass panes with a geometric lattice (canvas texture, emissive),
// pierced dome, finial and hanging ring, base. Inner flame = emissive core + warm point light.
const paneTex = () => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#5A2A08'); g.addColorStop(0.5, '#FFB04A'); g.addColorStop(1, '#6A3410');
  x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  const r = x.createRadialGradient(128, 300, 10, 128, 300, 260); r.addColorStop(0, 'rgba(255,240,200,0.95)'); r.addColorStop(1, 'rgba(255,160,60,0)');
  x.fillStyle = r; x.fillRect(0, 0, 256, 512);
  // lattice: 8-point stars and connecting lines (opaque brass-dark lines)
  x.strokeStyle = '#2A1A08'; x.lineWidth = 9; x.lineJoin = 'round';
  const star = (cx: number, cy: number, s: number) => {
    for (let q = 0; q < 2; q++) { x.save(); x.translate(cx, cy); x.rotate((q * Math.PI) / 4); x.strokeRect(-s, -s, 2 * s, 2 * s); x.restore(); }
  };
  for (let row = 0; row < 4; row++) for (let col = 0; col < 2; col++) star(64 + col * 128, 64 + row * 128, 34);
  x.lineWidth = 6; for (let row = 0; row <= 4; row++) { x.beginPath(); x.moveTo(0, row * 128); x.lineTo(256, row * 128); x.stroke(); }
  x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 512); x.stroke();
  x.lineWidth = 14; x.strokeRect(0, 0, 256, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); t.anisotropy = 8; return t;
};
const domeTex = () => {
  // alpha map: pierced holes in the dome (white = metal, black = hole)
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d')!;
  x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#000';
  for (let row = 0; row < 3; row++) for (let col = 0; col < 12; col++) {
    const cx = col * 42.7 + (row % 2) * 21 + 10, cy = 70 + row * 52, s = 12 - row * 2;
    x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, rr = i % 2 ? s * 0.55 : s; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill();
  }
  const t = new THREE.CanvasTexture(c); return t;
};

export const LanternModel: React.FC<{t: number; glow?: number; scale?: number}> = ({t, glow = 1, scale = 1}) => {
  const pane = useMemo(paneTex, []);
  const dome = useMemo(domeTex, []);
  const brass = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#B8873A', metalness: 1, roughness: 0.28, clearcoat: 0.5, clearcoatRoughness: 0.2}), []);
  const darkBrass = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#6E4E22', metalness: 1, roughness: 0.38}), []);
  const flick = 0.88 + 0.07 * Math.sin(t * 13.1) + 0.05 * Math.sin(t * 7.3 + 1.2) + 0.03 * Math.sin(t * 23.7);
  const R = 0.42, H = 0.95;
  const posts = Array.from({length: 6}, (_, i) => { const a = (i * Math.PI) / 3; return [Math.cos(a) * R, Math.sin(a) * R]; });
  return (
    <group scale={scale}>
      {/* glass body: open hex cylinder with lattice texture */}
      <mesh>
        <cylinderGeometry args={[R * 0.985, R * 0.985, H, 6, 1, true]} />
        <meshPhysicalMaterial map={pane} emissiveMap={pane} emissive="#FFA040" emissiveIntensity={1.15 * glow * flick} roughness={0.25} metalness={0} clearcoat={1} side={THREE.DoubleSide} transparent opacity={0.97} />
      </mesh>
      {/* vertical posts */}
      {posts.map(([x, z], i) => (
        <mesh key={i} position={[x, 0, z]} material={brass}><cylinderGeometry args={[0.022, 0.022, H + 0.02, 10]} /></mesh>
      ))}
      {/* top + bottom rims */}
      {[H / 2, -H / 2].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} material={brass} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[R, 0.03, 10, 6]} /></mesh>
      ))}
      {/* dome: pierced (alpha map) with an inner glow shell */}
      <mesh position={[0, H / 2, 0]} material={brass}><cylinderGeometry args={[R * 0.55, R * 1.04, 0.12, 6]} /></mesh>
      <mesh position={[0, H / 2 + 0.06, 0]}>
        <sphereGeometry args={[R * 0.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#B8873A" metalness={1} roughness={0.3} alphaMap={dome} alphaTest={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, H / 2 + 0.07, 0]}><sphereGeometry args={[R * 0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshBasicMaterial color="#FFB860" transparent opacity={0.55 * glow * flick} /></mesh>
      <mesh position={[0, H / 2 + 0.36, 0]} material={brass}><coneGeometry args={[0.06, 0.22, 12]} /></mesh>
      <mesh position={[0, H / 2 + 0.5, 0]} material={brass}><sphereGeometry args={[0.04, 16, 12]} /></mesh>
      <mesh position={[0, H / 2 + 0.62, 0]} material={brass}><torusGeometry args={[0.08, 0.016, 10, 28]} /></mesh>
      {/* base */}
      <mesh position={[0, -H / 2 - 0.07, 0]} material={brass}><cylinderGeometry args={[R * 1.04, R * 0.7, 0.14, 6]} /></mesh>
      <mesh position={[0, -H / 2 - 0.18, 0]} material={darkBrass}><cylinderGeometry args={[R * 0.72, R * 0.8, 0.08, 24]} /></mesh>
      {/* flame core */}
      <mesh position={[0, -0.12, 0]}><sphereGeometry args={[0.07, 20, 16]} /><meshBasicMaterial color="#FFF3D6" /></mesh>
      <mesh position={[0, -0.04, 0]} scale={[1, 1.8, 1]}><sphereGeometry args={[0.05, 16, 12]} /><meshBasicMaterial color="#FFE2A0" transparent opacity={0.85} /></mesh>
      <pointLight position={[0, -0.05, 0]} intensity={6 * glow * flick} color="#FFB45C" distance={6} decay={1.8} />
    </group>
  );
};
