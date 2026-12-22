import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {LIFEBUOY_GLTF, AERIAL_BEACH} from './assets';

// Poly Haven CC0 assets, loaded from dl.polyhaven.org at render (see FACTS.md)
const PH = {
  lifebuoy: 'https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/lifebuoy/lifebuoy_1k.gltf',
  lifebuoyBin: 'https://dl.polyhaven.org/file/ph-assets/Models/gltf/8k/lifebuoy/lifebuoy.bin',
  lifebuoyTex: (n: string) => `https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/lifebuoy/${n}`,
  aerialBeach: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/aerial_beach_01/aerial_beach_01_diff_2k.jpg',
  secludedBeach: 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/secluded_beach_1k.hdr',
};

const ss = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// wave face height profile: crest at x=-2.6, face slopes down to trough x=3.4
const waveY = (x: number) => 2.5 / (1 + Math.exp((x + 0.4) * 1.15)) - 0.55;

const useBeachEnv = () => {
  const {scene, gl} = useThree();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const handle = delayRender('polyhaven-hdri');
    let done = false;
    const finish = () => { if (!done) { done = true; setReady(true); continueRender(handle); } };
    new RGBELoader().load(PH.secludedBeach, (tex) => {
      const pmrem = new THREE.PMREMGenerator(gl);
      scene.environment = pmrem.fromEquirectangular(tex).texture;
      (scene as any).environmentIntensity = 0.38;
      tex.dispose(); pmrem.dispose(); finish();
    }, finish);
    const to = setTimeout(finish, 20000);
    return () => clearTimeout(to);
  }, [scene, gl]);
  return ready;
};

const SandPlane: React.FC<{y: number; w?: number; d?: number}> = ({y, w = 16, d = 10}) => {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    const handle = delayRender('polyhaven-aerial-beach');
    let done = false;
    const finish = () => { if (!done) { done = true; continueRender(handle); } };
    new THREE.TextureLoader().load(AERIAL_BEACH, (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2);
      t.colorSpace = THREE.SRGBColorSpace; setTex(t); finish();
    }, finish);
    const to = setTimeout(finish, 20000);
    return () => clearTimeout(to);
  }, []);
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial map={tex ?? undefined} color={tex ? '#5d4f38' : '#3a3428'} roughness={1} />
    </mesh>
  );
};

// drawn body (no Poly Haven human exists): prone hull silhouette in 3D, labelled in HTML
const BodyHull: React.FC<{p: number}> = ({p}) => {
  const slide = ss(0.25, 0.85, p);
  const x = lerp(-1.15, 0.85, slide);
  const y = waveY(x) + 0.34;
  const ang = Math.atan2(waveY(x + 0.4) - waveY(x - 0.4), 0.8);
  return (
    <group position={[x, y, 0.55]} rotation={[0, 0, ang]}>
      {/* torso = hull */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.30, 1.15, 8, 20]} />
        <meshPhysicalMaterial color="#17213A" roughness={0.35} clearcoat={0.7} emissive="#1d3a6e" emissiveIntensity={0.35} />
      </mesh>
      {/* head */}
      <mesh position={[0.95, 0.16, 0]}>
        <sphereGeometry args={[0.27, 24, 18]} />
        <meshPhysicalMaterial color="#c98d64" roughness={0.55} clearcoat={0.3} />
      </mesh>
      {/* arm forward */}
      <mesh position={[1.35, -0.05, 0.18]} rotation={[0, 0, Math.PI / 2 - 0.18]}>
        <capsuleGeometry args={[0.11, 0.85, 6, 14]} />
        <meshPhysicalMaterial color="#c98d64" roughness={0.55} clearcoat={0.3} />
      </mesh>
      {/* legs */}
      <mesh position={[-1.05, 0.02, 0.16]} rotation={[0, 0, Math.PI / 2 + 0.10]}>
        <capsuleGeometry args={[0.13, 0.95, 6, 14]} />
        <meshPhysicalMaterial color="#17213A" roughness={0.4} clearcoat={0.5} />
      </mesh>
      <mesh position={[-1.05, 0.02, -0.16]} rotation={[0, 0, Math.PI / 2 + 0.16]}>
        <capsuleGeometry args={[0.13, 0.95, 6, 14]} />
        <meshPhysicalMaterial color="#131c30" roughness={0.4} clearcoat={0.5} />
      </mesh>
    </group>
  );
};

const WaveScene: React.FC<{p: number}> = ({p}) => {
  useBeachEnv();
  const {camera, gl} = useThree();
  const peel = ss(0.18, 0.62, p);           // clipping peel amount
  const peelX = lerp(4.6, -0.9, peel);      // peel plane sweeps left
  const clip = useMemo(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 10), []);
  clip.constant = peelX;

  const waveGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(11, 5.2, 110, 52);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const z = pos.getY(i);
      const curl = Math.max(0, -x - 1.6) * 0.16;
      pos.setXYZ(i, x, waveY(x) + Math.sin(z * 1.7 + x * 0.8) * 0.05 - curl * Math.max(0, z) * 0.12, z);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  // cross-section wall at peel plane: wave profile shape
  const sectionGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-4.4, -1.7);
    for (let x = -4.4; x <= 4.6; x += 0.2) shape.lineTo(x, waveY(x));
    shape.lineTo(4.6, -1.7); shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);

  const particles = useMemo(() => {
    const n = 650; const arr = new Float32Array(n * 3); let seed = 42;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < n; i++) {
      const x = -4 + rnd() * 8; const z = -2.4 + rnd() * 4.8;
      arr[i * 3] = x; arr[i * 3 + 1] = waveY(x) - 0.15 - rnd() * 1.5; arr[i * 3 + 2] = z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);

  // camera: continuous push in, then pull back for match-cut
  const push = ss(0, 0.55, p); const back = ss(0.82, 1, p);
  const dist = lerp(lerp(13.5, 8.6, push), 11.5, back);
  const camX = lerp(lerp(-1.6, 1.5, push), 0, back);
  const camY = lerp(lerp(3.6, 1.7, push), 3.0, back);
  camera.position.set(camX, camY, dist);
  camera.lookAt(lerp(-0.4, 0.3, push), 0.55, 0);
  (camera as THREE.PerspectiveCamera).fov = 40;
  (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  gl.localClippingEnabled = true;
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  (gl as any).toneMappingExposure = 1.05;

  const grav = ss(0.34, 0.55, p);
  const lift = ss(0.68, 0.86, p);
  const slide = ss(0.25, 0.85, p);
  const bx = lerp(-1.15, 0.85, slide); const by = waveY(bx) + 0.34;

  return (
    <>
      <fog attach="fog" args={['#0B0E14', 9, 26]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 7, 6]} intensity={2.2} color="#ffffff" />
      <directionalLight position={[-6, 3, -4]} intensity={3.2} color="#3B82F6" />
      <pointLight position={[bx, by + 1.6, 2.5]} intensity={14} color="#38BDF8" />
      {/* wave surface, clipped by peel plane */}
      <mesh geometry={waveGeo}>
        <meshPhysicalMaterial color="#1450a0" roughness={0.14} metalness={0} clearcoat={1}
          transparent opacity={0.92} side={THREE.DoubleSide}
          emissive="#0a2c5e" emissiveIntensity={0.55}
          clippingPlanes={[clip]} clipShadows={false} />
      </mesh>
      {/* solid cross-section revealed behind peel */}
      <mesh geometry={sectionGeo} position={[0, 0, -2.55]}>
        <meshPhysicalMaterial color="#0a2a5c" roughness={0.3} clearcoat={0.6}
          emissive="#123f86" emissiveIntensity={0.5} side={THREE.DoubleSide} />
      </mesh>
      {/* glowing peel edge */}
      <mesh position={[peelX, waveY(Math.min(4.4, Math.max(-4.4, peelX))) - 0.8, 2.62]}>
        <boxGeometry args={[0.05, 3.4, 0.08]} />
        <meshBasicMaterial color="#7DD3FC" transparent opacity={0.85 * ss(0.05, 0.2, p) * (1 - ss(0.9, 1, p))} />
      </mesh>
      <points geometry={particles}>
        <pointsMaterial color="#7DD3FC" size={0.045} transparent opacity={0.75} />
      </points>
      <SandPlane y={-1.72} />
      <BodyHull p={p} />
      {/* gravity arrow down the slope */}
      <group position={[bx + 0.2, by + 0.75, 0.55]} rotation={[0, 0, -0.62]} scale={[1, Math.max(0.001, grav), 1]}>
        <mesh position={[0, -0.55, 0]}><cylinderGeometry args={[0.055, 0.055, 1.1, 12]} />
          <meshBasicMaterial color="#F59E0B" /></mesh>
        <mesh position={[0, -1.28, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.17, 0.42, 16]} />
          <meshBasicMaterial color="#F59E0B" /></mesh>
      </group>
      {/* planing lift arrows under chest */}
      {[0.35, 0.75].map((dx, i) => (
        <group key={i} position={[bx + dx, by - 0.85, 0.55]} scale={[1, Math.max(0.001, lift), 1]}>
          <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.04, 0.04, 0.6, 10]} />
            <meshBasicMaterial color="#22C55E" /></mesh>
          <mesh position={[0, 0.72, 0]}><coneGeometry args={[0.13, 0.32, 14]} />
            <meshBasicMaterial color="#22C55E" /></mesh>
        </group>
      ))}
    </>
  );
};

const Label: React.FC<{x: number; y: number; title: string; sub: string; op: number; color?: string}> =
  ({x, y, title, sub, op, color = '#3B82F6'}) => (
    <div style={{position: 'absolute', left: x, top: y, opacity: op, transform: 'translate(-50%,-50%)',
      background: 'rgba(13,18,28,.92)', border: `1.5px solid ${color}`, borderRadius: 16,
      padding: '12px 20px', textAlign: 'center', whiteSpace: 'nowrap'}}>
      <div style={{fontSize: 34, fontWeight: 800, color: '#F5F7FB', letterSpacing: 1}}>{title}</div>
      <div style={{fontSize: 22, color: '#8B93A7', fontFamily: 'monospace'}}>{sub}</div>
    </div>
  );

export const DeepDive: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const p = Math.min(1, f / dur);
  const speed = Math.round(interpolate(p, [0.42, 0.72], [0, 16], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}}
        camera={{fov: 40, near: 0.1, far: 60, position: [0, 3.6, 12.5]}}>
        <WaveScene p={p} />
      </ThreeCanvas>
      <Label x={300} y={640} title="WAVE FACE" sub="moving slope" op={ss(0.02, 0.14, p) * (1 - ss(0.55, 0.68, p))} />
      <Label x={720} y={820} title="BODY = HULL" sub="arm forward · no board" op={ss(0.10, 0.22, p) * (1 - ss(0.62, 0.74, p))} />
      <Label x={540} y={560} title="GRAVITY" sub="g · sin θ pulls downslope" color="#F59E0B"
        op={ss(0.36, 0.48, p) * (1 - ss(0.78, 0.88, p))} />
      <Label x={540} y={1330} title="PLANING LIFT" sub="water pushes back up" color="#22C55E"
        op={ss(0.70, 0.82, p)} />
      <Label x={540} y={1640} title="BEACH SAND" sub="Poly Haven · aerial_beach_01 · CC0" color="#8B93A7"
        op={ss(0.55, 0.68, p) * (1 - ss(0.88, 0.97, p))} />
      {/* speed readout */}
      <div style={{position: 'absolute', left: 90, right: 90, top: 1420, opacity: ss(0.40, 0.52, p) * (1 - ss(0.90, 0.98, p)),
        background: 'rgba(12,16,26,.92)', border: '1.5px solid #263048', borderRadius: 22, padding: '22px 30px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <div>
          <div style={{fontSize: 21, letterSpacing: 2.5, color: '#8B93A7', fontFamily: 'monospace'}}>v = √(2gh) · h = 1.0 m</div>
          <div style={{fontSize: 26, color: '#8B93A7'}}>illustrative · before drag</div>
        </div>
        <div style={{fontSize: 92, fontWeight: 800, color: '#F5F7FB', letterSpacing: -3, fontVariantNumeric: 'tabular-nums'}}>
          {speed}<span style={{fontSize: 36, color: '#38BDF8'}}> km/h</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---- Safety scene: real Poly Haven lifebuoy model ----
const LifebuoyScene: React.FC<{p: number}> = ({p}) => {
  useBeachEnv();
  const {camera, gl} = useThree();
  const [obj, setObj] = useState<THREE.Object3D | null>(null);
  useEffect(() => {
    const handle = delayRender('polyhaven-lifebuoy');
    let done = false;
    const finish = () => { if (!done) { done = true; continueRender(handle); } };
    new GLTFLoader().parse(LIFEBUOY_GLTF, '', (gltf) => {
      const o = gltf.scene;
      const box = new THREE.Box3().setFromObject(o);
      const c = box.getCenter(new THREE.Vector3());
      const s = box.getSize(new THREE.Vector3());
      const k = 3.5 / Math.max(s.x, s.y, s.z);
      o.position.sub(c.multiplyScalar(k)); o.scale.setScalar(k);
      const wrap = new THREE.Group(); wrap.add(o); setObj(wrap); finish();
    }, finish);
    const to = setTimeout(finish, 20000);
    return () => clearTimeout(to);
  }, []);
  camera.position.set(0, 0.7, 6.4); camera.lookAt(0, 0, 0);
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  (gl as any).toneMappingExposure = 1.08;
  return (
    <>
      <fog attach="fog" args={['#0B0E14', 8, 22]} />
      <ambientLight intensity={0.4} />
      <directionalLight position={[4, 6, 6]} intensity={2.4} />
      <directionalLight position={[-6, 2, -4]} intensity={3.0} color="#3B82F6" />
      <SandPlane y={-1.85} w={14} d={8} />
      {obj ? (
        <group rotation={[0.12 + Math.sin(p * Math.PI * 2) * 0.08, Math.sin(p * Math.PI * 2) * 0.5, 0]}
          position={[0, Math.sin(p * Math.PI * 4) * 0.09, 0]}>
          <primitive object={obj} />
        </group>
      ) : null}
    </>
  );
};

export const SafetyScene: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = Math.min(1, f / dur);
  const pop = spring({frame: f, fps, config: {damping: 16, stiffness: 150, mass: 0.7}});
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, top: 470, height: 760}}>
        <ThreeCanvas width={1080} height={760} gl={{antialias: true, preserveDrawingBuffer: true}}
          camera={{fov: 40, near: 0.1, far: 60, position: [0, 0.7, 6.4]}}>
          <LifebuoyScene p={p} />
        </ThreeCanvas>
      </div>
      <Label x={540} y={560} title="LIFEBUOY" sub="Poly Haven · lifebuoy · CC0" color="#F59E0B" op={pop} />
      <div style={{position: 'absolute', left: 90, right: 90, top: 1260, opacity: pop,
        transform: `translateY(${(1 - pop) * 30}px) scale(${0.94 + pop * 0.06})`,
        background: 'rgba(12,16,26,.94)', border: '1.5px solid #F59E0B', borderRadius: 22, padding: '28px 34px'}}>
        <div style={{fontSize: 22, letterSpacing: 2.5, color: '#F59E0B', fontFamily: 'monospace'}}>LIMITS · SAFETY</div>
        <div style={{fontSize: 44, fontWeight: 800, color: '#F5F7FB', marginTop: 8}}>Lifeguarded beaches only</div>
        <div style={{fontSize: 31, color: '#C7CDDB', marginTop: 10, lineHeight: 1.35}}>
          Never alone. Rip current? Don't fight it — float, signal, swim parallel to shore.
        </div>
        <div style={{fontSize: 22, color: '#8B93A7', marginTop: 12, fontFamily: 'monospace'}}>source: NOAA / weather.gov</div>
      </div>
    </AbsoluteFill>
  );
};
