import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';

// §13 easing toolkit
export const ss = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
export const eout = (k: number) => 1 - Math.pow(1 - k, 3);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// warp re-times dive beats to narration (brown/mito/UCP1/heat word times)
const WARP: [number, number][] = [[0, 0], [0.146, 0.2], [0.417, 0.52], [0.552, 0.68], [0.747, 0.87], [1, 1]];
export const warp = (p: number) => {
  for (let i = 1; i < WARP.length; i++) {
    if (p <= WARP[i][0]) {
      const [x0, y0] = WARP[i - 1]; const [x1, y1] = WARP[i];
      return y0 + ((p - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return 1;
};

// single sched(p): every animated value in the dive
export const sched = (p: number) => ({
  peel: ss(0.02, 0.18, p),            // skin clipping-plane peel
  peel2: ss(0.15, 0.34, p),           // dermis peel
  stepBack: ss(0.1, 0.4, p),         // exploded layer step-back
  constrict: ss(0.18, 0.45, p),      // vessel clamp
  nerve: ss(0.08, 0.3, p),           // nerve pulse intensity
  cellOpen: ss(0.45, 0.68, p),       // fat cell opening
  heat: ss(0.66, 0.92, p),           // UCP1 heat
  colorMix: ss(0.55, 0.95, p),       // cold blue -> warm orange
  pullBack: ss(0.92, 1, p),
});

// camera key poses interpolated by p with smoothstep — one continuous push
const POSES: {p: number; pos: [number, number, number]; look: [number, number, number]}[] = [
  {p: 0, pos: [2.6, 0.9, 11], look: [0, 0, -0.8]},
  {p: 0.25, pos: [1.4, 0.4, 7.4], look: [0, 0, -1.4]},
  {p: 0.5, pos: [0.2, 0.05, 3.4], look: [0, 0, -3.2]},
  {p: 0.75, pos: [0, 0, 0.4], look: [0, 0, -5.6]},
  {p: 0.92, pos: [0, 0, -0.7], look: [0, 0, -5.6]},
  {p: 1, pos: [0, 0.1, 0.1], look: [0, 0, -5.6]},
];
export const camPose = (p: number) => {
  let i = 1;
  while (i < POSES.length - 1 && p > POSES[i].p) i++;
  const a = POSES[i - 1]; const b = POSES[i];
  const k = ss(a.p, b.p, p);
  return {
    pos: new THREE.Vector3(lerp(a.pos[0], b.pos[0], k), lerp(a.pos[1], b.pos[1], k), lerp(a.pos[2], b.pos[2], k)),
    look: new THREE.Vector3(lerp(a.look[0], b.look[0], k), lerp(a.look[1], b.look[1], k), lerp(a.look[2], b.look[2], k)),
  };
};

// seeded PRNG — deterministic every frame
export const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
};

const bumpTexture = () => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  const r = rng(42);
  for (let i = 0; i < 9000; i++) {
    const v = 90 + Math.floor(r() * 90);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath(); g.arc(r() * 256, r() * 256, 0.6 + r() * 2.4, 0, 7); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3);
  return tex;
};

const NERVE_PTS = [[-2.6, 2.6, 0.4], [-1.4, 1.4, -0.6], [-0.4, 0.6, -1.8], [0.6, 0.2, -3.2], [0.3, 0.1, -4.6], [0, 0, -5.4]] as const;
const VESSEL_PTS = [[2.8, -2.4, 0.2], [1.6, -1.2, -0.8], [0.8, -0.5, -2], [0.2, -0.3, -3.4], [-0.4, -0.2, -4.8]] as const;

const Scene: React.FC<{p: number; t: number}> = ({p, t}) => {
  const s = sched(p);
  const {camera, gl} = useThree();
  gl.localClippingEnabled = true;
  const pose = camPose(p);
  camera.position.copy(pose.pos);
  camera.lookAt(pose.look);

  const bump = useMemo(bumpTexture, []);
  const nerveCurve = useMemo(() => new THREE.CatmullRomCurve3(NERVE_PTS.map((v) => new THREE.Vector3(...v))), []);
  const vesselCurve = useMemo(() => new THREE.CatmullRomCurve3(VESSEL_PTS.map((v) => new THREE.Vector3(...v))), []);
  const cells = useMemo(() => {
    const r = rng(7); const arr: [number, number, number, number][] = [];
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2; const rad = 1.45 + r() * 1.6;
      arr.push([Math.cos(a) * rad, Math.sin(a) * rad * 1.25, -3.5 - r() * 1.0, 0.15 + r() * 0.2]);
    }
    return arr;
  }, []);
  const droplets = useMemo(() => {
    const r = rng(4242);
    return Array.from({length: 30}, () => ({x: -2 + r() * 3.4, y: -2.9 + r() * 5.8, s: 0.04 + r() * 0.05}));
  }, []);
  const heatSprites = useMemo(() => {
    const r = rng(99);
    return Array.from({length: 60}, () => ({a: r() * Math.PI * 2, rad: 0.3 + r() * 1.5, sp: 0.25 + r() * 0.5, off: r()}));
  }, []);
  const mitoFold = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const u = i / 60;
      pts.push(new THREE.Vector3(-0.72 + u * 1.44, Math.sin(u * Math.PI * 7) * 0.27, Math.cos(u * Math.PI * 7) * 0.13));
    }
    return new THREE.CatmullRomCurve3(pts);
  }, []);

  const blue = new THREE.Color('#3B82F6');
  const orange = new THREE.Color('#F97316');
  const rim = blue.clone().lerp(orange, s.colorMix);
  // clipping planes driven by p — layers peel like a textbook block
  const skinClip = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), lerp(3.2, -2.4, s.peel))];
  const dermisClip = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), lerp(3.2, -2.4, s.peel2))];
  const vesselR = lerp(0.13, 0.065, s.constrict);

  return (
    <>
      <fog attach="fog" args={['#0B0E14', 6, 17]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 6, 8]} intensity={2.2} />
      <pointLight position={[0, 0, -8]} intensity={30} color={rim} />
      <pointLight position={[0, 0, -4.2]} intensity={s.heat * 26} color="#F97316" />

      {/* skin layer — physical material, sheen/clearcoat/procedural bump, clipped */}
      <mesh position={[-0.35, 0, lerp(0, 0.9, s.stepBack)]} rotation={[0, 0.22, 0]}>
        <boxGeometry args={[3.7, 6.2, 0.55]} />
        <meshPhysicalMaterial color="#96644C" roughness={0.55} sheen={0.6} sheenColor="#E8B08A"
          clearcoat={0.35} bumpMap={bump} bumpScale={0.6}
          clippingPlanes={skinClip} clipIntersection />
      </mesh>
      {/* dermis layer */}
      <mesh position={[0.3, 0, lerp(-1.1, -0.5, s.stepBack)]} rotation={[0, 0.22, 0]}>
        <boxGeometry args={[3.7, 6.2, 0.7]} />
        <meshPhysicalMaterial color="#63323E" roughness={0.7} sheen={0.4} sheenColor="#C97A86"
          bumpMap={bump} bumpScale={0.9} clippingPlanes={dermisClip} clipIntersection />
      </mesh>
      {/* cold droplets on skin surface */}
      {droplets.map((d, i) => (
          <mesh key={i} position={[d.x, d.y, 0.45 + s.stepBack * 0.9]} scale={d.x > lerp(3.2, -2.4, s.peel) ? 0.001 : 1}>
            <sphereGeometry args={[d.s, 12, 12]} />
            <meshPhysicalMaterial color="#7FB6FF" roughness={0.05} clearcoat={1} transparent opacity={0.85} />
          </mesh>
        ))}

      {/* nerve + vessel tubes with emissive pulses */}
      <mesh>
        <tubeGeometry args={[nerveCurve, 64, 0.028, 8]} />
        <meshStandardMaterial color="#FACC15" emissive="#EAB308" emissiveIntensity={0.35 + s.nerve * 0.9} roughness={0.4} />
      </mesh>
      <mesh>
        <tubeGeometry args={[vesselCurve, 64, vesselR, 10]} />
        <meshPhysicalMaterial color="#B91C1C" roughness={0.35} clearcoat={0.6}
          emissive="#7F1D1D" emissiveIntensity={0.25} />
      </mesh>
      {Array.from({length: 7}, (_, i) => {
        const pos = nerveCurve.getPointAt((t * 0.22 + i / 7) % 1);
        return (
          <mesh key={`n${i}`} position={pos}>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial color="#FEF08A" emissive="#FDE047" emissiveIntensity={2.4 * s.nerve} />
          </mesh>
        );
      })}
      {Array.from({length: 9}, (_, i) => {
        const pos = vesselCurve.getPointAt((t * 0.13 + i / 9) % 1);
        return (
          <mesh key={`v${i}`} position={pos} scale={[1, 1, 0.45]}>
            <sphereGeometry args={[vesselR * 0.82, 12, 12]} />
            <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={0.5} roughness={0.5} />
          </mesh>
        );
      })}

      {/* brown fat cells — open as camera passes */}
      {cells.map((c, i) => {
        const open = 1 + s.cellOpen * 0.35 * Math.max(0, 1 - Math.hypot(c[0], c[1]) / 2.6);
        return (
          <mesh key={i} position={[c[0], c[1], c[2]]} scale={open}>
            <sphereGeometry args={[c[3], 20, 20]} />
            <meshPhysicalMaterial color="#A16207" roughness={0.45} sheen={0.5} sheenColor="#F59E0B"
              clearcoat={0.3} emissive="#92400E" emissiveIntensity={0.15 + s.heat * 0.55} />
          </mesh>
        );
      })}

      {/* mitochondria hero — capsule + folded inner membrane, heats up */}
      <group position={[0, 0, -5.6]} rotation={[0.15, t * 0.12, 0.35]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.6, 1.05, 8, 24]} />
          <meshPhysicalMaterial color="#7C2D12" roughness={0.4} sheen={0.7} sheenColor="#FB923C"
            clearcoat={0.5} transparent opacity={0.92}
            emissive="#EA580C" emissiveIntensity={0.12 + s.heat * 0.85} />
        </mesh>
        <mesh>
          <tubeGeometry args={[mitoFold, 90, 0.085, 8]} />
          <meshStandardMaterial color="#FDBA74" emissive="#F97316" emissiveIntensity={0.4 + s.heat * 2.2} roughness={0.4} />
        </mesh>
      </group>
      {/* additive heat sprites rising off mitochondria */}
      {heatSprites.map((h, i) => {
        const u = (t * h.sp + h.off) % 1;
        return (
          <mesh key={i} position={[Math.cos(h.a) * h.rad * (0.4 + u), -0.6 + u * 2.6, -5.6 + Math.sin(h.a) * 0.5]}>
            <sphereGeometry args={[0.05 + u * 0.09, 8, 8]} />
            <meshBasicMaterial color="#FB923C" transparent opacity={s.heat * (1 - u) * 0.85}
              blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
};

// HTML labels projected from 3D anchors, clamped to safe zone (y 500–1680)
const LABELS: {text: string; sub: string; at: [number, number, number]; from: number; to: number}[] = [
  {text: 'Skin', sub: '~2 mm', at: [2.3, 2.2, 0], from: 0.02, to: 0.34},
  {text: 'Vessels clamp', sub: 'blood → core', at: [1.7, -1.3, -0.9], from: 0.2, to: 0.55},
  {text: 'Brown fat', sub: 'heat tissue', at: [1.9, 1.7, -3.2], from: 0.42, to: 0.66},
  {text: 'Mitochondria · UCP1', sub: 'fuel → heat', at: [0, 1.55, -5.6], from: 0.66, to: 1.01},
];

export const DeepDive: React.FC<{dur: number; frame: number; warpFn?: (p: number) => number}> = ({dur, frame, warpFn = warp}) => {
  const p = warpFn(Math.min(1, Math.max(0, frame / dur)));
  const t = frame / 60;
  const pose = camPose(p);
  const cam = useMemo(() => new THREE.PerspectiveCamera(50, 1080 / 1920, 0.1, 100), []);
  cam.position.copy(pose.pos); cam.lookAt(pose.look); cam.updateMatrixWorld();
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}}
        camera={{fov: 50, near: 0.1, far: 100, position: [0, 0.4, 10.5]}}>
        <color attach="background" args={['#0B0E14']} />
        <Scene p={p} t={t} />
      </ThreeCanvas>
      {LABELS.map((l) => {
        const vis = ss(l.from, l.from + 0.06, p) * (1 - ss(l.to - 0.05, l.to, p));
        if (vis <= 0.01) return null;
        const v = new THREE.Vector3(...l.at).project(cam);
        const x = Math.min(880, Math.max(200, ((v.x + 1) / 2) * 1080));
        const y = Math.min(1620, Math.max(560, ((1 - v.y) / 2) * 1920));
        return (
          <div key={l.text} style={{position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)',
            opacity: vis, textAlign: 'center', fontFamily: 'Inter', pointerEvents: 'none'}}>
            <div style={{color: '#fff', fontSize: 40, fontWeight: 700, textShadow: '0 2px 14px #000'}}>{l.text}</div>
            <div style={{color: '#93C5FD', fontSize: 30, fontWeight: 600}}>{l.sub}</div>
            <div style={{width: 90, height: 5, background: '#3B82F6', margin: '8px auto 0', borderRadius: 3}} />
          </div>
        );
      })}
      <div style={{position: 'absolute', right: 44, bottom: 300, fontFamily: 'Inter', color: '#64748B',
        fontSize: 28, fontWeight: 600, textAlign: 'right'}}>
        depth {(p * 100).toFixed(0)}%<br />magnified illustration
      </div>
    </div>
  );
};
