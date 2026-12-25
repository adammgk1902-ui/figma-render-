import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {Canvas} from '@react-three/fiber';
import {Environment, Lightformer, ContactShadows, Sparkles, Float, PerspectiveCamera} from '@react-three/drei';
import {EffectComposer, Bloom, N8AO, DepthOfField, Vignette, Noise} from '@react-three/postprocessing';
import * as THREE from 'three';
import {delayRender, continueRender} from 'remotion';
import gsap from 'gsap';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

// Same honeycomb lattice as ice-floats dive. BEFORE = current method
// (meshStandardMaterial + meshBasicMaterial bonds, RoomEnvironment, no post).
// AFTER = pro stack: drei Lightformer studio env + MeshPhysicalMaterial
// (transmission/clearcoat, ice IOR 1.31) + ContactShadows + Sparkles +
// pmndrs postprocessing (N8AO/Bloom/DOF/Vignette) + GSAP timeline seeked
// deterministically by Remotion frame (freeze wave spreads from centre,
// highlighted open ring = the empty space that makes ice float).
const D = 1.62;
type V3 = [number, number, number];
const PTS: {lat: V3; liq: V3; layer: number}[] = (() => {
  const pts: {lat: V3; liq: V3; layer: number}[] = [];
  const a1: [number, number] = [1.5 * D, (Math.sqrt(3) / 2) * D];
  const a2: [number, number] = [1.5 * D, -(Math.sqrt(3) / 2) * D];
  let seed = 97; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  [-1.7, 0, 1.7].forEach((z, layer) => {
    const ox = layer === 1 ? D * 0.75 : 0, oy = layer === 1 ? D * 0.43 : 0;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++)
      for (const [bx, by] of [[0, 0], [D, 0]] as [number, number][]) {
        const x = i * a1[0] + j * a2[0] + bx + ox - D * 0.5;
        const y = i * a1[1] + j * a2[1] + by + oy;
        if (Math.hypot(x, y * 1.12) < 5.0)
          pts.push({lat: [x, y + 0.7, z], layer,
            liq: [x * 0.72 + (rnd() - 0.5) * 0.7, y * 0.72 + 0.7 + (rnd() - 0.5) * 0.7, z * 0.8]});
      }
  });
  return pts;
})();
const BONDS: [number, number][] = (() => {
  const b: [number, number][] = [];
  for (let i = 0; i < PTS.length; i++) for (let j = i + 1; j < PTS.length; j++) {
    const a = PTS[i].lat, c = PTS[j].lat;
    const d = Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
    if (d < D * 1.08) b.push([i, j]);
  }
  return b;
})();
// GSAP choreography, paused and seeked by frame: deterministic in Remotion.
const state = {freeze: 0, ring: 0, cam: 0, card: 0};
const tl = gsap.timeline({paused: true});
tl.to(state, {freeze: 1, duration: 2.5, ease: 'power3.inOut'}, 0.9)
  .to(state, {ring: 1, duration: 0.8, ease: 'back.out(1.8)'}, 3.5)
  .to(state, {card: 1, duration: 0.9, ease: 'power3.out'}, 4.1)
  .to(state, {cam: 1, duration: 8, ease: 'power1.inOut'}, 0);

const posAt = (i: number, freeze: number, t: number): V3 => {
  const p = PTS[i];
  // freeze wave: centre locks first, edges last (stagger by distance)
  const dist = Math.hypot(p.lat[0], p.lat[1] - 0.7) / 5;
  const k = THREE.MathUtils.clamp((freeze - dist * 0.35) / 0.65, 0, 1);
  const e = k * k * (3 - 2 * k);
  const bob = Math.sin(t * 1.7 + i * 1.37) * 0.045 * (1 - e * 0.7); // secondary motion
  return [THREE.MathUtils.lerp(p.liq[0], p.lat[0], e),
          THREE.MathUtils.lerp(p.liq[1], p.lat[1], e) + bob,
          THREE.MathUtils.lerp(p.liq[2], p.lat[2], e)];
};

const Bond: React.FC<{a: V3; b: V3; pro: boolean; hot: boolean}> = ({a, b, pro, hot}) => {
  const {mid, len, quat} = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    return {mid: va.clone().add(vb).multiplyScalar(0.5), len: dir.length(),
      quat: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0), dir.clone().normalize())};
  }, [a, b]);
  return (
    <mesh position={mid} quaternion={quat}>
      <cylinderGeometry args={[hot ? 0.075 : 0.05, hot ? 0.075 : 0.05, len, 20]} />
      {pro
        ? <meshPhysicalMaterial color={hot ? '#F59E0B' : '#93C5FD'} roughness={0.25}
            clearcoat={1} emissive={hot ? '#B45309' : '#1D4ED8'}
            emissiveIntensity={hot ? 1.6 : 0.35} />
        : <meshBasicMaterial color="#1D5C8A" />}
    </mesh>
  );
};

const Warmup: React.FC = () => {
  React.useLayoutEffect(() => {
    const h = delayRender('warmup');
    let n = 0; const tick = () => { if (++n >= 4) continueRender(h); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }, []);
  return null;
};
const EnvSetup: React.FC = () => {
  const {gl, scene, invalidate} = useThree();
  React.useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    (scene as any).environmentIntensity = 0.85;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    (gl as any).toneMappingExposure = 1.12;
    invalidate();
  }, [gl, scene, invalidate]);
  return null;
};
const Scene: React.FC<{pro: boolean; frame: number}> = ({pro, frame}) => {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
  const noPost = q.get('nopost') === '1', noShadow = q.get('noshadow') === '1', noTrans = q.get('notrans') === '1', noEnvS = q.get('noenvs') === '1';
  const t = frame / 60;
  tl.seek(Math.min(t, 8));
  const freeze = pro ? state.freeze : 1;
  const positions = PTS.map((_, i) => posAt(i, freeze, pro ? t : 0));
  const camX = pro ? THREE.MathUtils.lerp(6.4, 2.6, state.cam) : 4.2;
  const camY = pro ? THREE.MathUtils.lerp(4.2, 1.9, state.cam) : 2.8;
  return (
    <>
      <color attach="background" args={[pro ? '#07111F' : '#0B0E14']} />
      <fog attach="fog" args={[pro ? '#07111F' : '#0B0E14', 16, 34]} />
      <PerspectiveCamera makeDefault position={[camX, camY, pro ? THREE.MathUtils.lerp(20.5,18.6,state.cam) : 17.5]} fov={38}
        onUpdate={(c: THREE.PerspectiveCamera) => c.lookAt(0, 0.55, 0)} />
      <ambientLight intensity={pro ? 0.25 : 0.7} />
      <directionalLight position={[6, 9, 7]} intensity={pro ? 2.2 : 1.4} castShadow={pro} />
      {pro && <pointLight position={[-7, 2, 5]} intensity={28} color="#38BDF8" />}
      {pro && !noEnvS && <><EnvSetup /><Warmup /></>}
      <group rotation={[Math.sin(t*0.4)*0.03, Math.sin(t*0.32)*0.09, 0]} position={[0, Math.sin(t*0.9)*0.08, 0]}>
        <group>
          {BONDS.map(([i, j], k) => {
            const a = PTS[i].lat, b = PTS[j].lat;
            const hot = pro && PTS[i].layer === 1 && PTS[j].layer === 1 &&
              Math.hypot((a[0] + b[0]) / 2 - 1.2, (a[1] + b[1]) / 2) < 1.85 && state.ring > 0.05;
            return <Bond key={k} a={positions[i]} b={positions[j]} pro={pro} hot={hot} />;
          })}
          {positions.map((p, i) => (
            <group key={i} position={p}>
              <mesh castShadow={pro}>
                <sphereGeometry args={[0.42, 28, 28]} />
                {pro
                  ? <meshPhysicalMaterial color="#BAE6FD" roughness={0.12} metalness={0}
                      transmission={noTrans ? 0 : 0.38} thickness={1.4} ior={1.31} clearcoat={1}
                      clearcoatRoughness={0.15} attenuationColor="#38BDF8"
                      attenuationDistance={2.2} emissive="#0C4A6E" emissiveIntensity={0.25} />
                  : <meshStandardMaterial color="#7DD3FC" roughness={0.35}
                      emissive="#155E8A" emissiveIntensity={0.7} />}
              </mesh>
              {pro && [0.52, -0.3].map((dx, h) => (
                <mesh key={h} position={[dx, h === 0 ? 0.34 : 0.48, 0.22]}>
                  <sphereGeometry args={[0.17, 32, 32]} />
                  <meshPhysicalMaterial color="#F8FAFC" roughness={0.2} clearcoat={1} />
                </mesh>
              ))}
            </group>
          ))}
          {pro && (
            <mesh position={[1.2, 0, 0]} scale={0.6 + state.ring * 0.4}>
              <torusGeometry args={[1.38, 0.035, 16, 96]} />
              <meshBasicMaterial color="#FBBF24" toneMapped={false} transparent
                opacity={0.35 + state.ring * 0.65} />
            </mesh>
          )}
        </group>
      </group>
      {pro && <Sparkles count={90} scale={[13, 11, 6]} position={[0, 0.7, -1]}
        size={2.4} speed={0.35} color="#BAE6FD" opacity={0.55} />}
      {pro && !noShadow && <ContactShadows position={[0, -4.6, 0]} opacity={0.55} scale={16}
        blur={2.6} far={7} color="#020617" />}
      {pro && !noPost && (
        <EffectComposer multisampling={4}>
          <>
            <N8AO aoRadius={0.9} intensity={1.6} distanceFalloff={0.8} />
            <Bloom mipmapBlur luminanceThreshold={0.82} intensity={0.85} />
            <Noise premultiply opacity={0.05} />
            <Vignette darkness={0.55} offset={0.28} />
          </>
        </EffectComposer>
      )}
    </>
  );
};

export const Proof: React.FC<{pro: boolean; frame?: number; standalone?: boolean}> = ({pro, frame = 150, standalone}) => {
  const t = frame / 60;
  tl.seek(Math.min(t, 8));
  const card = pro ? state.card : 1;
  const vol = Math.round(card * 9);
  const dens = (1 - card * 0.083).toFixed(3);
  const cap = t < 0.9 ? ['Liquid water:', 'crowded'] : t < 3.5 ? ['Freezing locks', 'an open ring'] : t < 4.6 ? ['That ring is', 'empty space'] : ['Empty space =', 'lighter ice'];
  return (
  <div style={{position:'absolute',inset:0,background: pro ? '#07111F' : '#0B0E14',
    fontFamily: 'Inter, system-ui, sans-serif'}}>
    {standalone
      ? <Canvas frameloop="demand" dpr={1} gl={{antialias: true, preserveDrawingBuffer: true}}
          style={{width: 1080, height: 1920}}><Scene pro={pro} frame={frame} /></Canvas>
      : <ThreeCanvas width={1080} height={1920}><Scene pro={pro} frame={frame} /></ThreeCanvas>}
    <div style={{position: 'absolute', top: 92, left: 0, right: 0, textAlign: 'center',
      color: '#F8FAFC', fontSize: 50, fontWeight: 800, letterSpacing: 0.5}}>
      {cap[0]} <span style={{border: '2px solid #4A72B0', padding: '2px 14px'}}>{cap[1]}</span>
    </div>
    {pro && card > 0.01 && (
      <>
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: card}}>
          <line x1={690} y1={1030} x2={720} y2={1400} stroke="#FBBF24" strokeWidth={3} />
          <circle cx={690} cy={1030} r={9} fill="#FBBF24" />
        </svg>
        <div style={{position: 'absolute', left: 90, right: 90, bottom: 150, opacity: card,
          transform: `translateY(${(1-card)*70}px)`,
          background: 'rgba(10,18,32,0.85)', border: '1px solid rgba(147,197,253,0.45)',
          borderRadius: 26, padding: '34px 42px', color: '#E2E8F0'}}>
          <div style={{fontSize: 30, letterSpacing: 4, color: '#FBBF24', fontWeight: 700}}>
            OPEN RING = EMPTY SPACE
          </div>
          <div style={{fontSize: 46, fontWeight: 750, marginTop: 12, lineHeight: 1.25}}>
            Same molecules, +{vol}% volume
          </div>
          <div style={{fontSize: 36, color: '#94A3B8', marginTop: 8}}>
            density 1.000 → {dens} g/cm³
          </div>
        </div>
      </>
    )}
    <div style={{position: 'absolute', top: 176, left: 0, right: 0, textAlign: 'center',
      color: '#64748B', fontSize: 27, letterSpacing: 5}}>
      {pro ? 'GSAP + DREI + POST — MOTION PROOF' : 'CURRENT METHOD'}
    </div>
  </div>
  );
};
