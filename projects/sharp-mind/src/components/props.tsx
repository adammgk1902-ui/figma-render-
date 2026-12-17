import React, {useMemo} from 'react';
import {RoundedBox} from '@react-three/drei';
import * as THREE from 'three';
import {clamp01, lerp} from '../lib';

/* deterministic pseudo-random */
export const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ---------- procedural canvas textures ---------- */
const makeTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

export const woodTex = () => makeTex(256, 256, (g) => {
  g.fillStyle = '#7C4A2D'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    g.strokeStyle = `rgba(${40 + rnd(i) * 60},${22 + rnd(i + 9) * 34},12,${0.25 + rnd(i + 3) * 0.4})`;
    g.lineWidth = 1 + rnd(i + 5) * 3;
    g.beginPath();
    const y = rnd(i + 7) * 256;
    g.moveTo(0, y);
    g.bezierCurveTo(80, y + (rnd(i + 11) - 0.5) * 14, 170, y + (rnd(i + 13) - 0.5) * 14, 256, y);
    g.stroke();
  }
});

export const fabricTex = (base: string, stripe: string) => makeTex(256, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.fillStyle = stripe;
  for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 12, 256);
  g.fillStyle = 'rgba(255,255,255,0.10)';
  for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 256, 1);
});

export const pageTex = () => makeTex(256, 340, (g) => {
  g.fillStyle = '#FFF7E0'; g.fillRect(0, 0, 256, 340);
  g.fillStyle = '#B45309'; g.font = '800 34px Inter, sans-serif';
  g.fillText('LEARN', 26, 52);
  for (let i = 0; i < 11; i++) {
    g.fillStyle = `rgba(60,50,40,${0.55 - (i % 3) * 0.12})`;
    g.fillRect(26, 86 + i * 22, 150 + rnd(i + 31) * 54, 7);
  }
  g.strokeStyle = '#F59E0B'; g.lineWidth = 5;
  g.beginPath(); g.arc(196, 282, 30, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#F59E0B'; g.font = '800 40px Inter, sans-serif';
  g.fillText('?', 186, 296);
});

export const screenTex = (kind: 'phone' | 'code') => makeTex(256, 512, (g) => {
  g.fillStyle = kind === 'phone' ? '#0B1220' : '#0D1117'; g.fillRect(0, 0, 256, 512);
  if (kind === 'phone') {
    g.fillStyle = '#E2E8F0'; g.font = '700 44px Inter, sans-serif';
    g.fillText('9:41', 24, 66);
    const cols = ['#EF4444', '#F59E0B', '#22C55E', '#38BDF8', '#A78BFA', '#FB7185'];
    for (let i = 0; i < 6; i++) {
      g.fillStyle = 'rgba(255,255,255,0.13)';
      g.beginPath(); g.roundRect(18, 104 + i * 64, 220, 52, 14); g.fill();
      g.fillStyle = cols[i];
      g.beginPath(); g.arc(48, 130 + i * 64, 15, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(226,232,240,0.85)'; g.fillRect(76, 118 + i * 64, 120, 9);
      g.fillStyle = 'rgba(148,163,184,0.8)'; g.fillRect(76, 136 + i * 64, 88, 8);
      g.fillStyle = '#EF4444';
      g.beginPath(); g.arc(222, 112 + i * 64, 11, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#FFF'; g.font = '800 15px Inter, sans-serif';
      g.fillText('1', 218, 117 + i * 64);
    }
  } else {
    const cols = ['#F97583', '#79B8FF', '#9ECBFF', '#85E89D', '#FFAB70', '#B392F0'];
    for (let i = 0; i < 16; i++) {
      let x = 18 + (i % 3) * 22;
      for (let j = 0; j < 3; j++) {
        const w = 34 + rnd(i * 7 + j) * 62;
        g.fillStyle = cols[(i + j) % cols.length];
        g.beginPath(); g.roundRect(x, 30 + i * 29, w, 11, 5); g.fill();
        x += w + 14;
        if (x > 220) break;
      }
    }
  }
});

export const labelTex = () => makeTex(256, 256, (g) => {
  g.fillStyle = '#F5EFE0'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#365314'; g.lineWidth = 8; g.strokeRect(14, 14, 228, 228);
  g.fillStyle = '#365314'; g.font = '800 44px Inter, sans-serif'; g.textAlign = 'center';
  g.fillText('OLIVE', 128, 104);
  g.fillText('OIL', 128, 154);
  g.beginPath(); g.ellipse(128, 202, 20, 27, 0.3, 0, Math.PI * 2);
  g.fillStyle = '#65A30D'; g.fill();
});

export const scalesTex = () => makeTex(256, 256, (g) => {
  g.fillStyle = '#F9A8B8'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(190,60,90,0.45)'; g.lineWidth = 3;
  for (let r = 0; r < 9; r++) for (let cix = 0; cix < 9; cix++) {
    g.beginPath();
    g.arc(cix * 32 + (r % 2) * 16, r * 30, 19, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
  }
});

export const textTex = (text: string, fg: string, bg: string) => makeTex(256, 256, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(14, 14, 228, 228);
  g.fillStyle = fg; g.font = '800 150px Inter, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 138);
});

/* ---------- geometry helpers ---------- */
/** Sphere displaced by fold-like noise, ellipsoid-scaled, bottom flattened. */
const brainGeo = (side: number) => {
  const geo = new THREE.SphereGeometry(1, 56, 42);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = Math.sin(v.x * 7.3 + side) * Math.sin(v.y * 6.1 + 1.7) * Math.sin(v.z * 5.4 + 0.6)
      + 0.55 * Math.sin(v.x * 13.7) * Math.sin(v.z * 11.3 + v.y * 4.0);
    const d = 1 + n * 0.045;
    let x = v.x * 0.60 * d;
    let y = v.y * 0.54 * d;
    let z = v.z * 0.84 * d;
    if (y < -0.30) y = -0.30 + (y + 0.30) * 0.38; // flat base
    // taper toward back (occipital), fuller front (frontal)
    x *= 1 - Math.max(0, -z) * 0.16;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
};

/** Winding gyri tube lying on the hemisphere surface. */
const gyrusGeo = (side: number, seed: number) => {
  const pts: THREE.Vector3[] = [];
  const th0 = rnd(seed) * Math.PI * 2;
  const ph0 = 0.35 + rnd(seed + 1) * 1.9;
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const th = th0 + u * (1.5 + rnd(seed + 2) * 1.6) + Math.sin(u * 17 + seed) * 0.24;
    const ph = THREE.MathUtils.clamp(ph0 + Math.sin(u * 13 + seed * 2) * 0.34 + (u - 0.5) * 0.5, 0.12, 2.75);
    const rx = 0.60, ry = 0.54, rz = 0.84;
    let x = side * 0.30 + Math.sin(ph) * Math.cos(th) * rx;
    let y = Math.cos(ph) * ry;
    const z = Math.sin(ph) * Math.sin(th) * rz;
    if (y < -0.30) y = -0.30 + (y + 0.30) * 0.38;
    x *= 1 - Math.max(0, -z) * 0.16;
    // keep gyri off the centre groove
    if (side > 0) x = Math.max(x, 0.10); else x = Math.min(x, -0.10);
    pts.push(new THREE.Vector3(x * 0.995, y * 0.995 + 0.012, z * 0.995));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 64, 0.042, 8, false);
};

export const tubeGeo = (pts: Array<[number, number, number]>, radius: number, seg = 48) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, radius, 10, false);

export const latheGeo = (pts: Array<[number, number]>, seg = 44) =>
  new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);

export const extrudeGeo = (shape: THREE.Shape, depth: number, bevel = 0.03) =>
  new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 3, curveSegments: 24,
  });

/* ---------- THE BRAIN ---------- */
export const Brain: React.FC<{
  t: number; clarity: number; color: string;
  reveal?: number; // 0..1 right hemisphere turns glassy, hippocampus grows
  drain?: number; // 0..1 waste draining through tubes (sleep)
  lockIn?: number; // 0..1 memory orbs locking into slots (sleep)
  wire?: number; // 0..1 surface nodes wiring up (learn)
  beam?: number; // 0..1 focus beam hitting brain (focus)
}> = ({t, clarity, color, reveal = 0, drain = 0, lockIn = 0, wire = 0, beam = 0}) => {
  const geos = useMemo(() => ({
    left: brainGeo(-1), right: brainGeo(1),
    gyriL: Array.from({length: 15}, (_, i) => gyrusGeo(-1, i * 13 + 3)),
    gyriR: Array.from({length: 15}, (_, i) => gyrusGeo(1, i * 17 + 101)),
    groove: tubeGeo([[0, 0.40, 0.78], [0, 0.545, 0.35], [0, 0.55, -0.1], [0, 0.48, -0.5], [0, 0.30, -0.8]], 0.05, 40),
    hippo: tubeGeo(
      [[0, 0, 0.34], [0.10, 0.10, 0.18], [0.06, 0.20, 0.0], [-0.08, 0.22, -0.16],
       [-0.14, 0.10, -0.30], [-0.04, -0.02, -0.38], [0.10, -0.04, -0.30]], 0.085, 56),
    drains: [-0.55, 0, 0.55].map((x) => tubeGeo(
      [[x * 0.7, -0.18, 0.55], [x, -0.55, 0.95], [x * 1.15, -0.95, 1.25], [x * 1.05, -1.28, 1.45]], 0.055, 40)),
    drainCurves: [-0.55, 0, 0.55].map((x) => new THREE.CatmullRomCurve3(
      [[x * 0.7, -0.18, 0.55], [x, -0.55, 0.95], [x * 1.15, -0.95, 1.25], [x * 1.05, -1.28, 1.45]]
        .map((p) => new THREE.Vector3(p[0], p[1], p[2])))),
  }), []);
  const fog = useMemo(() => Array.from({length: 30}, (_, i) => ({
    a: rnd(i + 50) * Math.PI * 2, r: 0.95 + rnd(i + 90) * 0.7,
    y: -0.35 + rnd(i + 130) * 1.2, s: 0.13 + rnd(i + 170) * 0.2, sp: 0.2 + rnd(i + 210) * 0.45,
  })), []);
  const nodes = useMemo(() => Array.from({length: 16}, (_, i) => {
    const th = rnd(i + 700) * Math.PI * 2;
    const ph = 0.4 + rnd(i + 740) * 1.7;
    return new THREE.Vector3(
      Math.sin(ph) * Math.cos(th) * 0.86,
      Math.cos(ph) * 0.56,
      Math.sin(ph) * Math.sin(th) * 0.9);
  }), []);
  const pulse = 1 + Math.sin(t * 2.1) * 0.016;
  const fogAmt = 1 - clarity;
  const base = new THREE.Color('#C4768C').lerp(new THREE.Color('#F0A0B5'), clarity);
  const gyrusCol = new THREE.Color('#A85672').lerp(new THREE.Color('#DE7E9C'), clarity);
  const emis = 0.05 + clarity * 0.34;
  const hippoScale = 0.3 + reveal * 1.45;

  return (
    <group position={[-0.35, 1.66, -0.3]} scale={[pulse, pulse, pulse]}>
      {/* hemispheres */}
      <mesh geometry={geos.left} position={[-0.30, 0, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color={base} roughness={0.42} metalness={0.02}
          clearcoat={0.35} clearcoatRoughness={0.6}
          emissive={color} emissiveIntensity={emis} />
      </mesh>
      <mesh geometry={geos.right} position={[0.30, 0, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color={base} roughness={0.42} metalness={0.02}
          clearcoat={0.35} clearcoatRoughness={0.6}
          emissive={color} emissiveIntensity={emis}
          transparent={reveal > 0.02} opacity={1 - reveal * 0.8} depthWrite={reveal < 0.4} />
      </mesh>
      {/* gyri folds */}
      {geos.gyriL.map((g, i) => (
        <mesh key={`gl${i}`} geometry={g} castShadow>
          <meshStandardMaterial color={gyrusCol} roughness={0.5}
            emissive={color} emissiveIntensity={emis * 0.7} />
        </mesh>
      ))}
      {geos.gyriR.map((g, i) => (
        <mesh key={`gr${i}`} geometry={g}
          material={undefined}>
          <meshStandardMaterial color={gyrusCol} roughness={0.5}
            emissive={color} emissiveIntensity={emis * 0.7}
            transparent={reveal > 0.02} opacity={1 - reveal * 0.75} />
        </mesh>
      ))}
      {/* centre groove */}
      <mesh geometry={geos.groove}>
        <meshStandardMaterial color="#8A5568" roughness={0.65}
          emissive={color} emissiveIntensity={emis * 0.4} />
      </mesh>
      {/* cerebellum: ribbed half-dome at back-bottom */}
      <group position={[0, -0.34, -0.72]} rotation={[0.5, 0, 0]}>
        <mesh scale={[0.52, 0.34, 0.4]} castShadow>
          <sphereGeometry args={[1, 36, 26]} />
          <meshPhysicalMaterial color={base} roughness={0.48} clearcoat={0.25}
            emissive={color} emissiveIntensity={emis * 0.8} />
        </mesh>
        {[-0.24, -0.12, 0, 0.12, 0.24].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}
            scale={[1, 0.78, 1]}>
            <torusGeometry args={[0.5 - Math.abs(y) * 0.55, 0.028, 8, 40]} />
            <meshStandardMaterial color={gyrusCol} roughness={0.55} />
          </mesh>
        ))}
      </group>
      {/* brainstem */}
      <mesh position={[0, -0.56, -0.58]} rotation={[0.42, 0, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.19, 0.55, 20]} />
        <meshPhysicalMaterial color={base} roughness={0.5} clearcoat={0.2}
          emissive={color} emissiveIntensity={emis * 0.7} />
      </mesh>
      {/* hippocampus: seahorse tube revealed inside right hemisphere */}
      {reveal > 0.02 && (
        <group position={[0.36, -0.1, 0.28]} rotation={[0.15, -0.5, 0.25]}
          scale={[hippoScale, hippoScale, hippoScale]}>
          <mesh geometry={geos.hippo}>
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B"
              emissiveIntensity={0.9 + reveal * 2.2} roughness={0.25} />
          </mesh>
          <mesh position={[0.02, 0.02, 0.4]}>
            <sphereGeometry args={[0.13, 20, 16]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B"
              emissiveIntensity={0.9 + reveal * 2.2} roughness={0.25} />
          </mesh>
          <pointLight intensity={9 * reveal} color="#F59E0B" distance={5.5} />
        </group>
      )}
      {/* sleep: waste draining through tubes into basin */}
      {drain > 0 && (
        <group>
          {geos.drains.map((g, i) => (
            <mesh key={`d${i}`} geometry={g}>
              <meshPhysicalMaterial color="#A5B4FC" roughness={0.15} transparent
                opacity={0.4} emissive="#6366F1" emissiveIntensity={0.5} />
            </mesh>
          ))}
          {Array.from({length: 21}).map((_, i) => {
            const curve = geos.drainCurves[i % 3];
            const u = (drain * 1.6 + i / 21) % 1;
            const p = curve.getPointAt(u);
            const s = (1 - u * 0.5) * clamp01(drain * 3) * (drain > 0.92 ? (1 - drain) * 12 : 1);
            if (s <= 0.02) return null;
            return (
              <mesh key={`w${i}`} position={[p.x, p.y, p.z]} scale={[s, s, s]}>
                <sphereGeometry args={[0.062, 12, 10]} />
                <meshStandardMaterial color="#9AA3B2" roughness={0.85}
                  emissive="#818CF8" emissiveIntensity={0.55} />
              </mesh>
            );
          })}
          {/* basin catching the waste */}
          <mesh position={[0, -1.34, 1.45]} castShadow receiveShadow>
            <latheGeometry args={[[
              new THREE.Vector2(0.02, 0), new THREE.Vector2(0.52, 0.02),
              new THREE.Vector2(0.78, 0.16), new THREE.Vector2(0.84, 0.3),
              new THREE.Vector2(0.78, 0.32), new THREE.Vector2(0.6, 0.2),
              new THREE.Vector2(0.1, 0.14)], 40]} />
            <meshStandardMaterial color="#2A2F3A" roughness={0.35} metalness={0.55} />
          </mesh>
          <mesh position={[0, -1.34 + 0.13 + drain * 0.1, 1.45]}>
            <cylinderGeometry args={[0.62, 0.62, 0.05, 36]} />
            <meshStandardMaterial color="#6B7280" roughness={0.9}
              emissive="#6366F1" emissiveIntensity={0.25} />
          </mesh>
        </group>
      )}
      {/* sleep: memory orbs locking into slots */}
      {lockIn > 0 && Array.from({length: 4}).map((_, i) => {
        const slot = new THREE.Vector3(-0.75 + i * 0.5, 0.62, 0.42 - Math.abs(i - 1.5) * 0.14);
        const p = clamp01(lockIn * 1.5 - i * 0.16);
        const e = 1 - Math.pow(1 - p, 3);
        const from = new THREE.Vector3(slot.x * 1.7, slot.y + 1.15, slot.z + 0.9);
        const pos = from.lerp(slot, e);
        const locked = p >= 1;
        return (
          <group key={`m${i}`}>
            <mesh position={[slot.x, slot.y, slot.z]} rotation={[Math.PI / 2.4, 0, 0]}>
              <torusGeometry args={[0.13, 0.028, 10, 32]} />
              <meshStandardMaterial color="#C7D2FE" emissive="#818CF8"
                emissiveIntensity={locked ? 2.0 : 0.7} roughness={0.3} metalness={0.4} />
            </mesh>
            <mesh position={[pos.x, pos.y, pos.z]}>
              <sphereGeometry args={[0.105, 22, 18]} />
              <meshStandardMaterial color="#EEF2FF" emissive="#818CF8"
                emissiveIntensity={locked ? 2.4 : 1.5} roughness={0.2} />
            </mesh>
            {locked && (
              <pointLight position={[slot.x, slot.y, slot.z + 0.25]}
                intensity={2.4} color="#818CF8" distance={2.6} />
            )}
          </group>
        );
      })}
      {/* learn: surface nodes wiring up with arcs */}
      {wire > 0 && nodes.map((n, i) => {
        const on = clamp01(wire * 1.35 - i / nodes.length);
        if (on <= 0) return null;
        const next = nodes[(i + 5) % nodes.length];
        const mid = n.clone().add(next).multiplyScalar(0.5);
        mid.y += 0.34; mid.multiplyScalar(1.06);
        const arc = new THREE.CatmullRomCurve3([n, mid, next]);
        const sparkU = (t * 0.55 + i * 0.37) % 1;
        const sp = arc.getPointAt(sparkU);
        const settled = wire > 0.82;
        return (
          <group key={`wn${i}`}>
            <mesh position={[n.x, n.y, n.z]} scale={[on, on, on]}>
              <sphereGeometry args={[0.062, 16, 14]} />
              <meshStandardMaterial color="#FFF7E0" emissive="#F59E0B"
                emissiveIntensity={settled ? 2.0 : 1.3 + Math.sin(t * 16 + i * 3) * 0.9}
                roughness={0.2} />
            </mesh>
            <mesh geometry={new THREE.TubeGeometry(arc, 28, 0.016, 6, false)}>
              <meshStandardMaterial color="#FBBF24" emissive="#F59E0B"
                emissiveIntensity={settled ? 1.1 : 0.65} transparent opacity={on * 0.9} />
            </mesh>
            {!settled && (
              <mesh position={[sp.x, sp.y, sp.z]}>
                <sphereGeometry args={[0.045, 10, 10]} />
                <meshStandardMaterial color="#FFFFFF" emissive="#FDE68A" emissiveIntensity={3} />
              </mesh>
            )}
          </group>
        );
      })}
      {/* synapse sparkles with clarity */}
      {Array.from({length: 14}).map((_, i) => {
        const on = clamp01(clarity * 14 - i);
        if (on <= 0) return null;
        const a = rnd(i + 300) * Math.PI * 2;
        const tw = 0.75 + Math.sin(t * 3.4 + i * 2.2) * 0.35;
        return (
          <mesh key={`s${i}`}
            position={[Math.cos(a) * 0.92, -0.3 + rnd(i + 340) * 1.05, Math.sin(a) * 0.98]}
            scale={[on * tw, on * tw, on * tw]}>
            <octahedronGeometry args={[0.06]} />
            <meshStandardMaterial color="#FFFFFF" emissive={color} emissiveIntensity={2.2} roughness={0.2} />
          </mesh>
        );
      })}
      {/* fog choking the brain, thinning with clarity */}
      {fogAmt > 0.03 && fog.map((f, i) => {
        const a = f.a + t * f.sp * 0.3;
        const rr = f.r + (1 - fogAmt) * 1.1;
        const sc = f.s * (0.3 + fogAmt * 0.7);
        return (
          <mesh key={`f${i}`}
            position={[Math.cos(a) * rr, f.y + Math.sin(t * 0.8 + i) * 0.09, Math.sin(a) * rr]}
            scale={[sc * 1.45, sc * 0.85, sc * 1.2]} rotation={[0, a, 0]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#7E8794" roughness={1} transparent
              opacity={0.24 * fogAmt} depthWrite={false} />
          </mesh>
        );
      })}
      <pointLight position={[0, 0.5, 1.3]} intensity={2.5 + clarity * 8 + beam * 7}
        color={color} distance={8.5} />
    </group>
  );
};

/* ---------- assemblies ---------- */
export const Bed: React.FC<{t: number}> = ({t}) => {
  const wood = useMemo(woodTex, []);
  const blanket = useMemo(() => fabricTex('#4F46E5', '#6366F1'), []);
  const sheet = useMemo(() => fabricTex('#E0E7FF', '#C7D2FE'), []);
  return (
    <group>
      {/* frame + legs + headboard */}
      <RoundedBox args={[1.85, 0.22, 1.05]} radius={0.05} position={[0, 0.3, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={wood} roughness={0.62} />
      </RoundedBox>
      {[[-0.82, -0.42], [0.82, -0.42], [-0.82, 0.42], [0.82, 0.42]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.1, z]} castShadow>
          <cylinderGeometry args={[0.05, 0.04, 0.22, 12]} />
          <meshStandardMaterial map={wood} roughness={0.6} />
        </mesh>
      ))}
      <RoundedBox args={[0.14, 0.95, 1.05]} radius={0.05} position={[-0.95, 0.62, 0]} castShadow>
        <meshStandardMaterial map={wood} roughness={0.58} />
      </RoundedBox>
      {[-0.3, 0, 0.3].map((z, i) => (
        <RoundedBox key={i} args={[0.06, 0.7, 0.12]} radius={0.03} position={[-0.86, 0.66, z]}>
          <meshStandardMaterial map={wood} roughness={0.55} />
        </RoundedBox>
      ))}
      {/* mattress + pillow + blanket with fold */}
      <RoundedBox args={[1.78, 0.26, 0.98]} radius={0.09} position={[0, 0.52, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={sheet} roughness={0.85} />
      </RoundedBox>
      <RoundedBox args={[0.52, 0.2, 0.72]} radius={0.09} position={[-0.55, 0.72, 0]}
        rotation={[0, 0, 0.1]} castShadow>
        <meshStandardMaterial color="#F5F7FF" roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[1.12, 0.17, 1.0]} radius={0.07} position={[0.3, 0.68, 0]} castShadow>
        <meshStandardMaterial map={blanket} roughness={0.82}
          emissive="#4F46E5" emissiveIntensity={0.22} />
      </RoundedBox>
      <mesh position={[-0.26, 0.76, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.085, 0.085, 1.0, 18]} />
        <meshStandardMaterial map={blanket} roughness={0.82}
          emissive="#6366F1" emissiveIntensity={0.3} />
      </mesh>
      {/* rising Zzz */}
      {[0, 1, 2].map((i) => {
        const u = (t * 0.22 + i / 3) % 1;
        const tex = textTex('Z', '#C7D2FE', 'rgba(0,0,0,0)');
        return (
          <mesh key={i} position={[-0.55 + u * 0.4, 0.95 + u * 0.85, 0.15]}
            scale={[0.32 + u * 0.3, 0.32 + u * 0.3, 1]} rotation={[0, 0.7, 0]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={tex} transparent opacity={(1 - u) * 0.95} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

export const MoonLamp: React.FC<{t: number}> = ({t}) => {
  const craters = useMemo(() => Array.from({length: 9}, (_, i) => ({
    p: [Math.cos(i * 2.4) * 0.24, Math.sin(i * 1.9) * 0.26, 0.34 - rnd(i + 5) * 0.1] as [number, number, number],
    r: 0.045 + rnd(i + 8) * 0.05,
  })), []);
  return (
    <group rotation={[0, 0.55, -0.32]}>
      <mesh castShadow>
        <sphereGeometry args={[0.44, 40, 30]} />
        <meshStandardMaterial color="#FDE68A" emissive="#FACC15" emissiveIntensity={0.8} roughness={0.42} />
      </mesh>
      <mesh position={[0.21, 0.11, 0.15]}>
        <sphereGeometry args={[0.39, 40, 30]} />
        <meshStandardMaterial color="#10131A" roughness={0.95} />
      </mesh>
      {craters.map((c, i) => (
        <mesh key={i} position={c.p}>
          <sphereGeometry args={[c.r, 14, 10]} />
          <meshStandardMaterial color="#EAB308" emissive="#FACC15" emissiveIntensity={0.45} roughness={0.6} />
        </mesh>
      ))}
      <pointLight intensity={7 + Math.sin(t * 1.6) * 1.2} color="#FACC15" distance={7.5} />
    </group>
  );
};

export const Shoe: React.FC = () => {
  const upper = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.34, 0); s.lineTo(0.34, 0);
    s.quadraticCurveTo(0.4, 0.02, 0.36, 0.13);
    s.quadraticCurveTo(0.18, 0.2, 0.02, 0.24);
    s.quadraticCurveTo(-0.14, 0.34, -0.26, 0.33);
    s.quadraticCurveTo(-0.36, 0.3, -0.34, 0);
    return extrudeGeo(s, 0.26, 0.045);
  }, []);
  return (
    <group>
      <mesh geometry={upper} position={[0, -0.02, -0.13]} castShadow>
        <meshStandardMaterial color="#F1F5F9" roughness={0.5} />
      </mesh>
      <RoundedBox args={[0.8, 0.11, 0.36]} radius={0.05} position={[0, -0.08, 0]} castShadow>
        <meshStandardMaterial color="#22C55E" emissive="#22C55E" emissiveIntensity={0.45} roughness={0.4} />
      </RoundedBox>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0.05 - i * 0.11, 0.24 - i * 0.015, 0]} rotation={[0, 0, 0.5]}>
          <boxGeometry args={[0.05, 0.03, 0.3]} />
          <meshStandardMaterial color="#16A34A" roughness={0.55} />
        </mesh>
      ))}
      <mesh position={[-0.3, 0.16, 0]} rotation={[0, 0, -0.25]}>
        <boxGeometry args={[0.1, 0.3, 0.3]} />
        <meshStandardMaterial color="#16A34A" roughness={0.5} emissive="#22C55E" emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
};

export const Book: React.FC<{open: number}> = ({open}) => {
  const page = useMemo(pageTex, []);
  const cover = useMemo(() => fabricTex('#92400E', '#B45309'), []);
  return (
    <group>
      <RoundedBox args={[1.34, 0.09, 0.96]} radius={0.035} position={[0, -0.02, 0]} castShadow>
        <meshStandardMaterial map={cover} roughness={0.55}
          emissive="#F59E0B" emissiveIntensity={0.18} />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0.05, 0]} rotation={[0, 0, s * -0.16 * open]}>
          <RoundedBox args={[0.62, 0.07, 0.88]} radius={0.025}
            position={[s * 0.31, 0.03, 0]} castShadow>
            <meshStandardMaterial color="#FFF3D6" roughness={0.8} />
          </RoundedBox>
          <mesh position={[s * 0.31, 0.075, 0]} rotation={[-Math.PI / 2, 0, s > 0 ? 0 : Math.PI]}>
            <planeGeometry args={[0.56, 0.8]} />
            <meshStandardMaterial map={page} roughness={0.85} />
          </mesh>
        </group>
      ))}
      {/* flipping page */}
      <group position={[0, 0.09, 0]} rotation={[0, 0, lerp(0.5, -2.6, open)]}>
        <mesh position={[0.3, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.58, 0.84]} />
          <meshStandardMaterial map={page} roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* spine + bookmark ribbon */}
      <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.94, 14]} />
        <meshStandardMaterial color="#78350F" roughness={0.55} />
      </mesh>
      <mesh position={[0.42, 0.0, 0.55]} rotation={[0.5, 0, 0.15]}>
        <boxGeometry args={[0.09, 0.02, 0.42]} />
        <meshStandardMaterial color="#DC2626" roughness={0.6} emissive="#DC2626" emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
};

export const Phone: React.FC<{lit: number}> = ({lit}) => {
  const screen = useMemo(() => screenTex('phone'), []);
  return (
    <group>
      <RoundedBox args={[0.46, 0.92, 0.07]} radius={0.07} castShadow>
        <meshStandardMaterial color="#111827" roughness={0.28} metalness={0.65} />
      </RoundedBox>
      <mesh position={[0, 0, 0.038]}>
        <planeGeometry args={[0.4, 0.85]} />
        <meshStandardMaterial map={screen} roughness={0.25}
          emissive="#FFFFFF" emissiveMap={screen} emissiveIntensity={0.25 + lit * 0.85} />
      </mesh>
      <RoundedBox args={[0.16, 0.035, 0.012]} radius={0.015} position={[0, 0.4, 0.042]}>
        <meshStandardMaterial color="#000000" roughness={0.4} />
      </RoundedBox>
      {[0.22, 0.08].map((y, i) => (
        <mesh key={i} position={[0.245, y, 0]}>
          <boxGeometry args={[0.025, 0.11, 0.035]} />
          <meshStandardMaterial color="#374151" roughness={0.35} metalness={0.7} />
        </mesh>
      ))}
      <mesh position={[-0.13, 0.32, -0.042]}>
        <cylinderGeometry args={[0.055, 0.055, 0.02, 20]} />
        <meshStandardMaterial color="#1F2937" roughness={0.2} metalness={0.8} />
      </mesh>
    </group>
  );
};

export const Laptop: React.FC = () => {
  const screen = useMemo(() => screenTex('code'), []);
  return (
    <group>
      <RoundedBox args={[0.95, 0.06, 0.66]} radius={0.03} position={[0, 0.03, 0.1]} castShadow>
        <meshStandardMaterial color="#1F2937" roughness={0.35} metalness={0.6} />
      </RoundedBox>
      {Array.from({length: 24}).map((_, i) => (
        <mesh key={i} position={[-0.36 + (i % 8) * 0.103, 0.065, -0.02 + Math.floor(i / 8) * 0.13]}>
          <boxGeometry args={[0.085, 0.015, 0.1]} />
          <meshStandardMaterial color="#111827" roughness={0.5} />
        </mesh>
      ))}
      <group position={[0, 0.06, -0.2]} rotation={[-0.32, 0, 0]}>
        <RoundedBox args={[0.95, 0.66, 0.045]} radius={0.03} position={[0, 0.33, 0]} castShadow>
          <meshStandardMaterial color="#111827" roughness={0.3} metalness={0.6} />
        </RoundedBox>
        <mesh position={[0, 0.33, 0.026]}>
          <planeGeometry args={[0.87, 0.58]} />
          <meshStandardMaterial map={screen} emissive="#FFFFFF" emissiveMap={screen}
            emissiveIntensity={0.75} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
};

export const Guitar: React.FC = () => {
  const wood = useMemo(woodTex, []);
  const body = useMemo(() => {
    const s = new THREE.Shape();
    s.absarc(0, -0.16, 0.3, 0, Math.PI * 2);
    return extrudeGeo(s, 0.16, 0.05);
  }, []);
  const upper = useMemo(() => {
    const s = new THREE.Shape();
    s.absarc(0, 0.14, 0.22, 0, Math.PI * 2);
    return extrudeGeo(s, 0.16, 0.05);
  }, []);
  return (
    <group rotation={[0, 0, -0.5]}>
      <mesh geometry={body} position={[0, 0, -0.08]} castShadow>
        <meshStandardMaterial map={wood} roughness={0.45} emissive="#F59E0B" emissiveIntensity={0.12} />
      </mesh>
      <mesh geometry={upper} position={[0, 0, -0.08]} castShadow>
        <meshStandardMaterial map={wood} roughness={0.45} emissive="#F59E0B" emissiveIntensity={0.12} />
      </mesh>
      <mesh position={[0, 0.1, 0.1]}>
        <cylinderGeometry args={[0.11, 0.11, 0.03, 28]} />
        <meshStandardMaterial color="#1C0F08" roughness={0.8} />
      </mesh>
      <RoundedBox args={[0.13, 0.78, 0.07]} radius={0.03} position={[0, 0.68, 0]} castShadow>
        <meshStandardMaterial color="#4A2C17" roughness={0.5} />
      </RoundedBox>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[0, 0.42 + i * 0.11, 0.045]}>
          <boxGeometry args={[0.14, 0.012, 0.012]} />
          <meshStandardMaterial color="#D6C7A8" roughness={0.35} metalness={0.7} />
        </mesh>
      ))}
      {[-0.035, 0, 0.035].map((x, i) => (
        <mesh key={i} position={[x, 0.42, 0.11]}>
          <boxGeometry args={[0.008, 1.05, 0.008]} />
          <meshStandardMaterial color="#E5E7EB" roughness={0.25} metalness={0.85} />
        </mesh>
      ))}
      <RoundedBox args={[0.17, 0.24, 0.08]} radius={0.03} position={[0, 1.16, 0]} castShadow>
        <meshStandardMaterial map={wood} roughness={0.5} />
      </RoundedBox>
    </group>
  );
};

export const SpeechBubble: React.FC = () => {
  const tex = useMemo(() => makeTex(256, 256, (g) => {
    g.fillStyle = '#FFFBEB'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#B45309'; g.font = '800 118px Inter, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Aa', 128, 122);
    g.font = '700 40px Inter, sans-serif'; g.fillStyle = '#92400E';
    g.fillText('hola · مرحبا', 128, 208);
  }), []);
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    const w = 0.52, h = 0.42, r = 0.16;
    s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r);
    s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r);
    s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
    s.moveTo(-0.28, -h); s.lineTo(-0.42, -h - 0.3); s.lineTo(-0.02, -h);
    return extrudeGeo(s, 0.14, 0.035);
  }, []);
  return (
    <group>
      <mesh geometry={shape} position={[0, 0, -0.07]} castShadow>
        <meshStandardMaterial color="#FFFBEB" roughness={0.5}
          emissive="#F59E0B" emissiveIntensity={0.22} />
      </mesh>
      <mesh position={[0, 0.02, 0.115]}>
        <planeGeometry args={[0.92, 0.74]} />
        <meshStandardMaterial map={tex} roughness={0.6} transparent />
      </mesh>
    </group>
  );
};

export const HeadSilhouette: React.FC<{color: string; flip?: boolean}> = ({color, flip}) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    // head profile facing +x
    s.moveTo(-0.34, -0.62);
    s.lineTo(0.3, -0.62);
    s.quadraticCurveTo(0.34, -0.34, 0.2, -0.26); // shoulder to jaw
    s.quadraticCurveTo(0.36, -0.18, 0.34, -0.08); // chin
    s.lineTo(0.3, 0.02);
    s.quadraticCurveTo(0.44, 0.1, 0.36, 0.2); // nose
    s.quadraticCurveTo(0.38, 0.48, 0.14, 0.64); // forehead
    s.quadraticCurveTo(-0.28, 0.78, -0.4, 0.34); // crown/back
    s.quadraticCurveTo(-0.44, -0.1, -0.34, -0.62);
    return extrudeGeo(s, 0.22, 0.045);
  }, []);
  return (
    <mesh geometry={geo} position={[0, 0, -0.11]} scale={[flip ? -1 : 1, 1, 1]} castShadow>
      <meshStandardMaterial color={color} roughness={0.42} metalness={0.15}
        emissive={color} emissiveIntensity={0.34} />
    </mesh>
  );
};

export const Plate: React.FC<{oil: number; fish: number; veg: number; t: number}> =
({oil, fish, veg, t}) => {
  const plateGeo = useMemo(() => latheGeo([
    [0.02, 0], [0.42, 0.0], [0.5, 0.05], [0.86, 0.13], [0.98, 0.2],
    [0.99, 0.24], [0.9, 0.2], [0.6, 0.13], [0.1, 0.1]]), []);
  const bottleGeo = useMemo(() => latheGeo([
    [0.02, 0], [0.17, 0], [0.19, 0.1], [0.19, 0.52], [0.1, 0.72],
    [0.055, 0.82], [0.055, 0.98], [0.075, 1.0], [0.075, 1.08], [0.02, 1.08]]), []);
  const label = useMemo(labelTex, []);
  const scales = useMemo(scalesTex, []);
  const leafGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.16);
    s.quadraticCurveTo(0.11, -0.02, 0, 0.18);
    s.quadraticCurveTo(-0.11, -0.02, 0, -0.16);
    return extrudeGeo(s, 0.025, 0.012);
  }, []);
  const tailGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(-0.34, 0.24); s.quadraticCurveTo(-0.26, 0, -0.34, -0.24);
    s.lineTo(0, 0);
    return extrudeGeo(s, 0.05, 0.02);
  }, []);
  const dropU = clamp01(oil * 1.4);
  return (
    <group>
      <mesh geometry={plateGeo} castShadow receiveShadow>
        <meshPhysicalMaterial color="#F8FAFC" roughness={0.22} clearcoat={0.6}
          clearcoatRoughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.145, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.68, 0.8, 48]} />
        <meshStandardMaterial color="#FB7185" roughness={0.4}
          emissive="#FB7185" emissiveIntensity={0.35} />
      </mesh>
      {/* fish: body + tail fin + dorsal + eye + gill */}
      {fish > 0 && (
        <group position={[-0.08, 0.24, 0.08]} rotation={[0, 0.55, 0]}
          scale={[fish, fish, fish]}>
          <mesh scale={[1.55, 0.5, 0.66]} castShadow>
            <sphereGeometry args={[0.36, 36, 26]} />
            <meshPhysicalMaterial map={scales} roughness={0.32} clearcoat={0.55}
              emissive="#FB7185" emissiveIntensity={0.16} />
          </mesh>
          <mesh geometry={tailGeo} position={[-0.52, 0, -0.025]} castShadow>
            <meshStandardMaterial color="#F43F5E" roughness={0.42}
              emissive="#F43F5E" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[-0.05, 0.19, 0]} rotation={[0, 0, -0.25]} scale={[1, 1, 0.35]}>
            <coneGeometry args={[0.16, 0.24, 4]} />
            <meshStandardMaterial color="#F43F5E" roughness={0.42} />
          </mesh>
          <mesh position={[0.38, 0.07, 0.17]}>
            <sphereGeometry args={[0.055, 18, 14]} />
            <meshStandardMaterial color="#111827" roughness={0.15} />
          </mesh>
          <mesh position={[0.4, 0.1, 0.2]}>
            <sphereGeometry args={[0.02, 10, 10]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0.26, 0, 0.2]} rotation={[0, 0.35, 0]}>
            <torusGeometry args={[0.17, 0.018, 8, 28, Math.PI * 1.1]} />
            <meshStandardMaterial color="#BE123C" roughness={0.5} />
          </mesh>
          {/* lemon wedge on fish */}
          <mesh position={[0.05, 0.2, 0.05]} rotation={[0.4, 0, 0.6]}>
            <cylinderGeometry args={[0.13, 0.13, 0.06, 24, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#FDE047" roughness={0.45}
              emissive="#FACC15" emissiveIntensity={0.3} />
          </mesh>
        </group>
      )}
      {/* vegetables: olives, leaves, tomato */}
      {veg > 0 && (
        <group scale={[veg, veg, veg]}>
          {Array.from({length: 7}).map((_, i) => {
            const a = i * 0.95 + 0.4;
            return (
              <group key={i} position={[Math.cos(a) * 0.58, 0.2, Math.sin(a) * 0.58]}>
                <mesh castShadow scale={[1, 1.18, 1]}>
                  <sphereGeometry args={[0.095, 20, 16]} />
                  <meshPhysicalMaterial color={i % 2 ? '#65A30D' : '#3F6212'}
                    roughness={0.28} clearcoat={0.6}
                    emissive="#65A30D" emissiveIntensity={0.22} />
                </mesh>
                <mesh position={[0, 0.1, 0]}>
                  <sphereGeometry args={[0.028, 10, 8]} />
                  <meshStandardMaterial color="#1A2E05" roughness={0.7} />
                </mesh>
              </group>
            );
          })}
          {Array.from({length: 8}).map((_, i) => (
            <mesh key={`l${i}`} geometry={leafGeo}
              position={[0.34 + Math.cos(i * 2.1) * 0.3, 0.2 + (i % 3) * 0.035,
                -0.34 + Math.sin(i * 2.1) * 0.26]}
              rotation={[-Math.PI / 2.3, i * 0.9, rnd(i + 4) * 0.7]} castShadow>
              <meshStandardMaterial color={i % 2 ? '#22C55E' : '#16A34A'} roughness={0.55}
                emissive="#22C55E" emissiveIntensity={0.24} side={THREE.DoubleSide} />
            </mesh>
          ))}
          <group position={[0.52, 0.26, 0.4]}>
            <mesh castShadow scale={[1, 0.88, 1]}>
              <sphereGeometry args={[0.16, 26, 20]} />
              <meshPhysicalMaterial color="#EF4444" roughness={0.26} clearcoat={0.65}
                emissive="#EF4444" emissiveIntensity={0.28} />
            </mesh>
            <mesh position={[0, 0.15, 0]} rotation={[0.3, 0, 0.2]}>
              <cylinderGeometry args={[0.018, 0.03, 0.12, 8]} />
              <meshStandardMaterial color="#166534" roughness={0.6} />
            </mesh>
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} geometry={leafGeo} position={[0, 0.13, 0]}
                rotation={[-Math.PI / 2.6, i * Math.PI / 2, 0]} scale={[0.75, 0.75, 0.75]}>
                <meshStandardMaterial color="#16A34A" roughness={0.55} side={THREE.DoubleSide} />
              </mesh>
            ))}
          </group>
        </group>
      )}
      {/* olive oil bottle + falling drop */}
      {oil > 0 && (
        <group position={[1.12, 0, -0.55]} scale={[oil, oil, oil]}>
          <mesh geometry={bottleGeo} castShadow>
            <meshPhysicalMaterial color="#2F4A12" roughness={0.16} clearcoat={0.8}
              emissive="#65A30D" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[0, 0.34, 0]}>
            <cylinderGeometry args={[0.196, 0.196, 0.34, 36, 1, true]} />
            <meshStandardMaterial map={label} roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.12, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.09, 16]} />
            <meshStandardMaterial color="#B45309" roughness={0.45} metalness={0.5} />
          </mesh>
          {/* olive branch */}
          <mesh geometry={tubeGeo([[0.1, 0.02, 0.12], [0.3, 0.3, 0.2], [0.42, 0.62, 0.16]], 0.02, 24)}>
            <meshStandardMaterial color="#3F6212" roughness={0.6} />
          </mesh>
          {[0.25, 0.45, 0.62].map((y, i) => (
            <group key={i} position={[0.18 + y * 0.38, y, 0.18]}>
              <mesh geometry={leafGeo} rotation={[0.4, i * 1.4, 0.7]} scale={[1.15, 1.15, 1.15]}>
                <meshStandardMaterial color="#4D7C0F" roughness={0.55} side={THREE.DoubleSide}
                  emissive="#65A30D" emissiveIntensity={0.2} />
              </mesh>
              <mesh position={[0.05, -0.08, 0.03]} scale={[1, 1.2, 1]}>
                <sphereGeometry args={[0.055, 16, 12]} />
                <meshPhysicalMaterial color="#365314" roughness={0.25} clearcoat={0.7} />
              </mesh>
            </group>
          ))}
        </group>
      )}
      {oil > 0 && dropU < 1 && (
        <mesh position={[0.62, 1.35 - dropU * 1.05, -0.1]} scale={[1, 1.5, 1]}>
          <sphereGeometry args={[0.05, 16, 14]} />
          <meshPhysicalMaterial color="#EAB308" roughness={0.1} clearcoat={1}
            emissive="#FACC15" emissiveIntensity={0.9} transparent opacity={0.92} />
        </mesh>
      )}
      {/* steam wisps once assembled */}
      {veg >= 1 && [0, 1, 2].map((i) => {
        const u = (t * 0.3 + i / 3) % 1;
        return (
          <mesh key={i} position={[-0.2 + i * 0.25 + Math.sin(t * 2 + i * 2) * 0.06,
            0.55 + u * 0.7, 0.05]} scale={[0.09 + u * 0.1, 0.16 + u * 0.14, 0.09]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#E5E7EB" transparent opacity={(1 - u) * 0.32}
              roughness={1} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

export {clamp01, lerp};
