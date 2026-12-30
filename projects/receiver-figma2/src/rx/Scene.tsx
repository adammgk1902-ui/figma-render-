// The whole film is ONE continuous 3D world and ONE camera track (crane -> push-in -> macro skim -> fly into the core ->
// pull back). Every element is a pure function of the frame, so chunked GitHub renders match.
import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame, getInputProps} from 'remotion';
const DBG: string = String((getInputProps() as any).dbg ?? '');
import {HdriEnv, GradientSky, Post} from '../kit/Look';
import {lifeFade, ramp, noise1, clamp01} from '../kit/motion';
import {
  FPS, D, R_DISH, FOCAL, dishY, CORE_LOCAL, CORE_R, STREAM_DIR, STREAM_TOP, dishAtt, coreWorld, density, reach,
  sweepAng, sweepOn, grime, SWEEP0, SWEEP_T0, SWEEP_T1, innerClear, coreGlow, barLevel, camAt,
} from './world';

const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------ camera rig
const Rig: React.FC<{t: number}> = ({t}) => {
  const {camera, gl, scene} = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0; gl.outputColorSpace = THREE.SRGBColorSpace;
    scene.fog = new THREE.FogExp2('#0B1120', 0.018);
  }, [gl, scene]);
  const c = camAt(t); const cam = camera as THREE.PerspectiveCamera;
  cam.position.copy(c.pos); cam.fov = c.fov; cam.near = Math.min(0.5, Math.max(0.003, c.dist * 0.012)); cam.far = 700;
  cam.updateProjectionMatrix(); cam.lookAt(c.look); cam.updateMatrixWorld();
  return null;
};

// ------------------------------------------------------------------ night: stars + hills
const Stars: React.FC = () => {
  const pts = useMemo(() => {
    const R = rng(91); const n = 2200; const pos = new Float32Array(n * 3); const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = R(), v = 0.04 + 0.96 * Math.pow(R(), 0.8); const a = u * Math.PI * 2; const el = Math.asin(v);
      pos.set([Math.cos(el) * Math.sin(a) * 420, Math.sin(el) * 420, Math.cos(el) * Math.cos(a) * 420], i * 3);
      const b = 0.35 + 0.65 * Math.pow(R(), 2.5); const w = R(); col.set([b * (0.85 + 0.15 * w), b * 0.9, b * (1.0 - 0.1 * w + 0.1)], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true, depthWrite: false, toneMapped: false});
    return new THREE.Points(g, m);
  }, []);
  return <primitive object={pts} />;
};
const hillH = (x: number, z: number) => {
  const r = Math.hypot(x, z);
  const n = Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.038 - 0.6) * 2.2 + Math.sin(x * 0.11 + z * 0.07) * 0.9 + Math.sin(x * 0.31 - z * 0.27) * 0.18;
  const ridge = (Math.sin(Math.atan2(x, z) * 5 + 0.7) * 0.5 + 0.5) * 14 + Math.sin(Math.atan2(x, z) * 13) * 4 + 10;
  return THREE.MathUtils.smoothstep(r, 7, 30) * n + THREE.MathUtils.smoothstep(r, 70, 170) * ridge - 0.02;
};
const Ground: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(420, 420, 220, 220); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, hillH(p.getX(i), p.getZ(i)));
    g.computeVertexNormals(); return g;
  }, []);
  return <mesh geometry={geo}><meshStandardMaterial color="#1A2130" roughness={0.93} metalness={0.0} /></mesh>;
};
const radialTex = (inner: string, outer: string, size = 128) => {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, inner); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, size, size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// ------------------------------------------------------------------ the receiver
const dishProfile = (r0: number, r1: number, n: number, dy = 0) => Array.from({length: n}, (_, i) => { const r = r0 + (r1 - r0) * (i / (n - 1)); return new THREE.Vector2(r, dishY(r) + dy); });
const GW = 1024, GH = 256;
const useGrime = () => useMemo(() => {
  // dirt map in lathe UV space: u = angle around the axis, v = hub -> rim
  const src = document.createElement('canvas'); src.width = GW; src.height = GH; const x = src.getContext('2d')!;
  const R = rng(17);
  x.fillStyle = 'rgba(46,38,28,0.78)'; x.fillRect(0, 0, GW, GH);           // grime film over the whole bowl
  for (let i = 0; i < 900; i++) { const u = R() * GW, v = R() * GH, s = 10 + R() * 60; const g = x.createRadialGradient(u, v, 0, u, v, s);
    g.addColorStop(0, `rgba(28,22,16,${0.2 + R() * 0.35})`); g.addColorStop(1, 'rgba(28,22,16,0)'); x.fillStyle = g; x.fillRect(u - s, v - s, 2 * s, 2 * s); }
  for (let i = 0; i < 2600; i++) {
    const u = R() * GW, v = R() * GH; const s = (4 + Math.pow(R(), 3) * 46) * (0.5 + v / GH);
    const g = x.createRadialGradient(u, v, 0, u, v, s); const a = 0.18 + R() * 0.45; const tone = Math.floor(18 + R() * 22);
    g.addColorStop(0, `rgba(${tone + 8},${tone + 2},${tone - 6},${a})`); g.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
    x.fillStyle = g; x.beginPath(); x.ellipse(u, v, s * 1.6, s, 0, 0, Math.PI * 2); x.fill();
    // wrap horizontally so the seam at u = 0/1 is invisible
    if (u < 80 || u > GW - 80) { x.save(); x.translate(u < 80 ? GW : -GW, 0); x.beginPath(); x.ellipse(u, v, s * 1.6, s, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  }
  const dst = document.createElement('canvas'); dst.width = GW; dst.height = GH;
  const tex = new THREE.CanvasTexture(dst); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
  return {src, dst, tex};
}, []);
const drawGrime = (g: ReturnType<typeof useGrime>, t: number) => {
  const x = g.dst.getContext('2d')!; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, GW, GH); x.drawImage(g.src, 0, 0);
  const swept = sweepAng(t) - SWEEP0; if (swept <= 0.0001) { g.tex.needsUpdate = true; return; }
  // erase the swept wedge [SWEEP0, SWEEP0 + swept] in u space with a soft leading edge
  const u0 = (((SWEEP0 / (2 * Math.PI)) % 1) + 1) % 1, du = Math.min(1, swept / (2 * Math.PI));
  x.globalCompositeOperation = 'destination-out';
  const edge = 0.035;
  for (const off of [-1, 0, 1]) {
    const a = (u0 + off) * GW, b = (u0 + du + off) * GW;
    const gr = x.createLinearGradient(a, 0, b, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(Math.max(0, 1 - edge / Math.max(du, 1e-3)), 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(a, 0, b - a, GH);
  }
  g.tex.needsUpdate = true;
};
// time at which the sweep passes each angle (table inverse of sweepAng)
const SW_TAB = (() => { const n = 600; return Array.from({length: n + 1}, (_, i) => { const t = SWEEP_T0 - 0.01 + (SWEEP_T1 - SWEEP_T0 + 0.02) * (i / n); return [t, sweepAng(t) - SWEEP0]; }); })();
const sweepTimeAt = (rel: number) => { for (let i = 1; i < SW_TAB.length; i++) if (SW_TAB[i][1] >= rel) { const [t0, a0] = SW_TAB[i - 1], [t1, a1] = SW_TAB[i]; return t0 + (t1 - t0) * ((rel - a0) / Math.max(1e-6, a1 - a0)); } return SWEEP_T1; };

const Specks: React.FC<{t: number}> = ({t}) => {
  const {mesh, S} = useMemo(() => {
    const R = rng(23); const n = 1500;
    const S = Array.from({length: n}, () => {
      const r = 0.36 + (R_DISH * 0.97 - 0.36) * Math.sqrt(R()); const phi = R() * Math.PI * 2;
      const rel = (((phi - SWEEP0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const nrm = new THREE.Vector3(-Math.sin(phi) * r / (2 * FOCAL), 1, -Math.cos(phi) * r / (2 * FOCAL)).normalize();
      return {p: new THREE.Vector3(Math.sin(phi) * r, dishY(r) + 0.006, Math.cos(phi) * r), nrm, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm),
        s: 0.0025 + Math.pow(R(), 2.5) * 0.009, tc: sweepTimeAt(rel), dr: new THREE.Vector3(R() - 0.5, R() * 0.5, R() - 0.5), spin: R() * 6};
    });
    const g = new THREE.IcosahedronGeometry(1, 0);
    const m = new THREE.MeshStandardMaterial({color: '#231C16', roughness: 1, metalness: 0});
    const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; return {mesh: im, S};
  }, []);
  const o = new THREE.Object3D();
  S.forEach((s, i) => {
    const age = Math.max(0, t - s.tc); const k = ramp(0, 0.4, age, 'power2.out'); const sc = s.s * (1 - k);
    o.position.copy(s.p).addScaledVector(s.nrm, age * 0.12 + 0.2 * age * age).addScaledVector(s.dr, age * 0.18);
    o.quaternion.copy(s.q); o.rotateY(s.spin + age * 5); o.scale.set(sc, sc * 0.22, sc * 0.8); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

// inside the glass core: static smoke, flicker static, and a waveform that goes from noisy to clean
const Core: React.FC<{t: number}> = ({t}) => {
  const clear = innerClear(t); const glow = coreGlow(t);
  const camIn = clamp01((camAt(t).pos.distanceTo(coreWorld(t)) - 0.35) / 0.9); // 0 inside the core, 1 outside
  const {smoke, smokeMat, statics, glowTex} = useMemo(() => {
    const R = rng(41); const tex = radialTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
    const smokeMat = new THREE.SpriteMaterial({map: tex, color: '#59525E', transparent: true, depthWrite: false, opacity: 0.6, fog: false});
    const smoke = Array.from({length: 46}, () => ({p: new THREE.Vector3((R() - 0.5) * 0.3, 0.0 + R() * 0.17, -0.22 + R() * 0.26), s: 0.05 + R() * 0.09, ph: R() * 10, out: new THREE.Vector3(R() - 0.5, R() * 0.6, R() - 0.5).normalize()}));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(400 * 3), 3));
    const statics = new THREE.Points(g, new THREE.PointsMaterial({size: 2.4, sizeAttenuation: false, color: '#C9CCD8', transparent: true, depthWrite: false, fog: false, toneMapped: false}));
    statics.frustumCulled = false;
    return {smoke, smokeMat, statics, glowTex: radialTex('rgba(255,214,140,1)', 'rgba(255,170,60,0)')};
  }, []);
  // flicker static: re-seeded every 2 frames (deterministic by frame), fades with the clearing
  const fr = Math.floor(t * FPS / 2); const pa = statics.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < 400; i++) { const a = hash(fr * 7.1 + i), b = hash(fr * 3.3 + i * 1.7), c = hash(fr * 5.9 + i * 2.3); pa.setXYZ(i, (a - 0.5) * 0.26, 0.0 + b * 0.17, -0.2 + c * 0.24); }
  pa.needsUpdate = true; (statics.material as THREE.PointsMaterial).opacity = 0.75 * (1 - clear);
  // waveform
  const tube = useMemo(() => ({mat: new THREE.MeshBasicMaterial({color: '#ffffff', toneMapped: false, fog: false})}), []);
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 180; i++) {
      const x = -0.1 + 0.2 * (i / 180); const env = Math.pow(Math.sin(Math.PI * (i / 180)), 0.6);
      const jag = (hash(i * 13.7 + Math.floor(t * 30) * 3.1) - 0.5) * 0.04 + Math.sin(x * 420 + t * 23) * 0.008 + (hash(Math.floor(i / 9) + Math.floor(t * 12) * 17) - 0.5) * 0.03;
      const clean = Math.sin(x * 90 - t * 5.5) * 0.02 + Math.sin(x * 31 - t * 2.1) * 0.004;
      const y = 0.075 + env * ((1 - clear) * jag + clear * clean);
      pts.push(new THREE.Vector3(x, y, -0.07));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.0016 + 0.0012 * clear, 6, false);
  }, [t, clear]);
  useLayoutEffect(() => () => geo.dispose(), [geo]);
  const dull = new THREE.Color('#8C5A5A').multiplyScalar(0.9), bright = new THREE.Color('#FFD58A').multiplyScalar(3.2);
  tube.mat.color.copy(dull.lerp(bright, clear)).multiplyScalar(0.5 + 0.5 * Math.min(1, glow));
  return (
    <group position={CORE_LOCAL.toArray()}>
      {/* glass shell (FrontSide only, so it vanishes cleanly when the camera passes through it) */}
      <mesh><sphereGeometry args={[CORE_R, 64, 48]} /><meshPhysicalMaterial color="#DDE8FF" metalness={0} roughness={0.04} transparent opacity={0.16 + 0.06 * clear} clearcoat={1} clearcoatRoughness={0.03} envMapIntensity={1.6} depthWrite={false} side={THREE.FrontSide} /></mesh>
      {/* inner chamber wall: dark and murky while impure, warm amber once clear (seen from inside) */}
      <mesh><sphereGeometry args={[CORE_R * 0.97, 48, 32]} /><meshStandardMaterial color="#07090E" roughness={0.6} metalness={0.2} transparent opacity={0.35 + 0.6 * (1 - camIn)} emissive={new THREE.Color('#FFB24A')} emissiveIntensity={0.03 + 0.32 * clear} side={THREE.BackSide} depthWrite={false} /></mesh>
      <mesh position={[0, 0.07, -0.21]}><circleGeometry args={[0.2, 64]} /><meshStandardMaterial color="#06080C" roughness={0.8} metalness={0} emissive={new THREE.Color('#E89A3A')} emissiveIntensity={0.02 + 0.22 * clear} /></mesh>
      {/* warm inner glow */}
      <sprite scale={[0.36 + 0.14 * glow, 0.36 + 0.14 * glow, 1]} position={[0, 0.07, -0.05]}><spriteMaterial map={glowTex} color={new THREE.Color('#FFC46A').multiplyScalar((0.15 + 0.45 * glow) * (0.05 + 0.95 * camIn))} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></sprite>
      <mesh geometry={geo} material={tube.mat} />
      <primitive object={statics} />
      {smoke.map((s, i) => {
        const p = s.p.clone().add(new THREE.Vector3(0.03 * noise1(t * 0.7, i), 0.02 * noise1(t * 0.6, i + 9), 0.02 * noise1(t * 0.5, i + 3))).addScaledVector(s.out, clear * 0.35);
        const o = (1 - clear) * (0.45 + 0.2 * Math.sin(t * 1.3 + s.ph));
        return <sprite key={i} position={p.toArray()} scale={[s.s * (1 + clear * 0.8), s.s * (1 + clear * 0.8), 1]} material={smokeMat.clone()} material-opacity={o} renderOrder={2} />;
      })}
      <pointLight position={[0, 0.12, 0]} color="#FFC066" intensity={(0.6 + 3.5 * glow) * (0.25 + 0.75 * camIn)} distance={3.5} decay={1.8} />
    </group>
  );
};

const Dish: React.FC<{t: number}> = ({t}) => {
  const att = dishAtt(t); const gm = useGrime(); drawGrime(gm, t); const dirt = grime(t);
  const g = useMemo(() => {
    const front = new THREE.LatheGeometry(dishProfile(0.3, R_DISH, 64), 128);
    const back = new THREE.LatheGeometry(dishProfile(0.3, R_DISH, 64, -0.035), 128);
    const dirt = new THREE.LatheGeometry(dishProfile(0.32, R_DISH * 0.985, 48, 0.004), 128);
    // light-wiper blade: thin tube along the profile at angle 0 (+z), rotated by the sweep angle
    const prof = dishProfile(0.33, R_DISH * 0.99, 30, 0.012).map((v) => new THREE.Vector3(0, v.y, v.x));
    const blade = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(prof), 60, 0.006, 6, false);
    const bladeGlow = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(prof), 60, 0.03, 8, false);
    // feed struts: rim -> focus
    const struts = [0, 2.094, 4.189].map((a) => { const p0 = new THREE.Vector3(Math.sin(a + 0.5) * R_DISH * 0.97, dishY(R_DISH * 0.97), Math.cos(a + 0.5) * R_DISH * 0.97); const p1 = new THREE.Vector3(0, FOCAL - 0.05, 0);
      return new THREE.TubeGeometry(new THREE.LineCurve3(p0, p1), 1, 0.014, 8, false); });
    return {front, back, dirt, blade, bladeGlow, struts};
  }, []);
  const so = sweepOn(t); const sa = sweepAng(t);
  return (
    <group position={D.toArray()} rotation={[0, att.yaw, 0]}>
      <group rotation={[att.pitch, 0, 0]}>
        <mesh geometry={g.front}><meshPhysicalMaterial color={new THREE.Color("#B9BEC6").lerp(new THREE.Color("#F2F4F8"), 1 - grime(t))} metalness={1} roughness={0.34 - 0.22 * (1 - dirt)} clearcoat={0.6} clearcoatRoughness={0.12} side={THREE.FrontSide} envMapIntensity={0.9 + 0.9 * (1 - dirt)} emissive={new THREE.Color("#3A2808")} emissiveIntensity={0.45 * (1 - dirt) * Math.min(1, coreGlow(t))} /></mesh>
        <mesh geometry={g.back}><meshStandardMaterial color="#4A505B" metalness={0.7} roughness={0.45} side={THREE.BackSide} /></mesh>
        <mesh position={[0, dishY(R_DISH) - 0.017, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[R_DISH, 0.024, 12, 128]} /><meshStandardMaterial color="#B8BFC9" metalness={1} roughness={0.25} /></mesh>
        <mesh geometry={g.dirt}><meshStandardMaterial map={gm.tex} transparent depthWrite={false} roughness={1} metalness={0} envMapIntensity={0.3} polygonOffset polygonOffsetFactor={-2} /></mesh>
        <Specks t={t} />
        {so > 0.001 && <group rotation={[0, sa, 0]}>
          <mesh geometry={g.blade}><meshBasicMaterial color={new THREE.Color('#EAF4FF').multiplyScalar(2.2 * so)} toneMapped={false} /></mesh>
          <mesh geometry={g.bladeGlow}><meshBasicMaterial color={new THREE.Color('#7FB2FF').multiplyScalar(0.9 * so)} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
        </group>}
        <mesh position={[0, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[CORE_R + 0.015, 0.03, 12, 64]} /><meshStandardMaterial color="#9AA3AF" metalness={1} roughness={0.3} /></mesh>
        {g.struts.map((s, i) => <mesh key={i} geometry={s}><meshStandardMaterial color="#8E96A2" metalness={1} roughness={0.35} /></mesh>)}
        <mesh position={[0, FOCAL, 0]}><cylinderGeometry args={[0.05, 0.075, 0.2, 24]} /><meshStandardMaterial color="#A8B0BB" metalness={1} roughness={0.3} /></mesh>
        <Core t={t} />
      </group>
    </group>
  );
};

const Pedestal: React.FC<{t: number}> = ({t}) => {
  const shadow = useMemo(() => radialTex('rgba(0,0,0,0.8)', 'rgba(0,0,0,0)'), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}><planeGeometry args={[4.2, 4.2]} /><meshBasicMaterial map={shadow} transparent depthWrite={false} /></mesh>
      <mesh position={[0, 0.09, 0]}><cylinderGeometry args={[0.95, 1.02, 0.18, 64]} /><meshStandardMaterial color="#3A404B" roughness={0.8} metalness={0.1} /></mesh>
      <mesh position={[0, 1.08, 0]}><cylinderGeometry args={[0.2, 0.3, 1.82, 48]} /><meshPhysicalMaterial color="#C5CCD6" metalness={1} roughness={0.28} clearcoat={0.4} /></mesh>
      <mesh position={[0, 2.08, 0]}><cylinderGeometry args={[0.26, 0.22, 0.2, 48]} /><meshStandardMaterial color="#9DA5B0" metalness={1} roughness={0.3} /></mesh>
      {/* yoke */}
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.36, 2.3, 0]}><boxGeometry args={[0.07, 0.42, 0.2]} /><meshStandardMaterial color="#AEB6C1" metalness={1} roughness={0.3} /></mesh>)}
      <mesh position={[0, 2.35, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 0.82, 24]} /><meshStandardMaterial color="#8C94A0" metalness={1} roughness={0.3} /></mesh>
      {/* signal panel with 5 bars */}
      <group position={[0, 1.18, 0.262]} rotation={[-0.055, 0, 0]}>
        <mesh><boxGeometry args={[0.46, 0.34, 0.03]} /><meshPhysicalMaterial color="#0E131C" metalness={0.2} roughness={0.15} clearcoat={1} /></mesh>
        {[0, 1, 2, 3, 4].map((i) => { const h = 0.06 + i * 0.045; const L = barLevel(t, i); const x = -0.16 + i * 0.08;
          return (<group key={i} position={[x, -0.13, 0.018]}>
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.05, h, 0.006]} /><meshStandardMaterial color="#1E2633" roughness={0.6} /></mesh>
            {L > 0.002 && <mesh position={[0, (h * L) / 2, 0.004]}><boxGeometry args={[0.05, h * L, 0.006]} /><meshBasicMaterial color={new THREE.Color('#3B82F6').multiplyScalar(2.6)} toneMapped={false} /></mesh>}
          </group>); })}
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ the golden stream (abstract light, "Illustration")
const NP = 2600;
const Stream: React.FC<{t: number}> = ({t}) => {
  const P = useMemo(() => {
    const R = rng(7);
    return Array.from({length: NP}, (_, i) => {
      const k = i % 5;
      return {phi: k * (Math.PI * 2 / 5) + (R() - 0.5) * 0.5, rad: 1.4 + R() * 1.3, life: 3.2 + R() * 1.4, ph: R(), s: 0.007 + Math.pow(R(), 2) * 0.012, b: 0.6 + R() * 0.8, rank: R(), swirl: 1.6 + R() * 1.4, endJ: R() * 0.04};
    });
  }, []);
  const {mesh, e1, e2, q} = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 8, 6);
    const m = new THREE.MeshBasicMaterial({color: '#ffffff', toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false});
    const im = new THREE.InstancedMesh(g, m, NP); im.frustumCulled = false;
    im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NP * 3), 3);
    const e1 = new THREE.Vector3(1, 0, 0); const e2 = new THREE.Vector3().crossVectors(STREAM_DIR, e1).normalize();
    return {mesh: im, e1, e2, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), STREAM_DIR)};
  }, []);
  const core = coreWorld(t); const dn = density(t); const rc = reach(t); const cp = camAt(t).pos;
  const o = new THREE.Object3D(); const gold = new THREE.Color('#FFC35A'); const c = new THREE.Color();
  P.forEach((p, i) => {
    const u = ((t / p.life + p.ph) % 1 + 1) % 1;
    const end = rc - p.endJ;
    const vis = clamp01((dn - p.rank) / 0.08) * lifeFade(u, end, 0.1, 0.1) * (u < end ? 1 : 0);
    const L = STREAM_TOP * Math.pow(1 - u, 1.8); const r = p.rad * Math.pow(1 - u, 1.5) + 0.012; const a = p.phi + p.swirl * u * 2.2;
    o.position.copy(core).addScaledVector(STREAM_DIR, L).addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r);
    const dc = o.position.distanceTo(cp); const near = Math.max(0.1, clamp01(dc / 1.6));
    const sp = 1.8 * Math.pow(1 - u, 0.8) + 0.12; // stretch along travel ~ speed (fake motion blur)
    const sz = p.s * (0.35 + 0.65 * Math.pow(1 - u, 0.5)) * (vis > 0 ? 1 : 0) * near;
    o.quaternion.copy(q); o.scale.set(sz, sz * (1 + sp * 7) / Math.sqrt(near), sz); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    c.copy(gold).multiplyScalar(p.b * vis * 3.2); mesh.setColorAt(i, c);
  });
  mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true;
  // soft shaft of light along the stream
  const shaft = useMemo(() => {
    const geo = new THREE.CylinderGeometry(3.4, 0.22, STREAM_TOP, 48, 1, true); geo.translate(0, STREAM_TOP / 2, 0);
    const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false,
      uniforms: {uS: {value: 0.3}, uC: {value: new THREE.Color('#FFB84D')}},
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vH; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vH = uv.y; gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform float uS; uniform vec3 uC; varying vec3 vN; varying vec3 vV; varying float vH; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.5); float h = smoothstep(0.0, 0.06, vH) * (1.0 - smoothstep(0.55, 1.0, vH)); gl_FragColor = vec4(uC * f * h * uS, 1.0); }'});
    return {geo, mat};
  }, []);
  shaft.mat.uniforms.uS.value = (0.1 + 0.16 * dn) * clamp01((cp.distanceTo(core) - 1.2) / 4); // camera inside the cone near the hub: fade it out
  return (<>
    <primitive object={mesh} />
    <mesh geometry={shaft.geo} material={shaft.mat} position={core.toArray()} quaternion={q.toArray() as any} />
  </>);
};

// ------------------------------------------------------------------ assembly
const World: React.FC<{t: number}> = ({t}) => {
  const c = camAt(t); const dn = density(t);
  const dCore = c.pos.distanceTo(coreWorld(t)); const inCore = dCore < CORE_R * 1.4; const macro = clamp01((dCore - 0.6) / 4);
  return (<>
    <Rig t={t} />
    <HdriEnv intensity={0.5} rotation={2.2} sky={{top: '#0E1526', horizon: '#3A4664', bottom: '#0B0D12', gain: 0.7}} />
    <GradientSky top="#03050B" horizon="#1B2438" bottom="#090B10" radius={500} />
    <Stars />
    <Ground />
    <hemisphereLight args={['#5E74A8', '#0A0C12', 0.35]} />
    <directionalLight position={[-9, 10, -7]} intensity={0.9} color="#A9BEFF" />
    <directionalLight position={[6, 3, 9]} intensity={0.35} color="#6F8CC8" />
    <directionalLight position={STREAM_DIR.clone().multiplyScalar(20).add(D).toArray()} intensity={(0.6 + 1.2 * dn) * (0.3 + 0.7 * macro)} color="#FFC877" />
    <Pedestal t={t} />
    {!DBG.includes('d') && <Dish t={t} />}
    {!DBG.includes('s') && <Stream t={t} />}
    {!DBG.includes('p') && <Post dof={!inCore} focus={c.dist} range={Math.max(0.08, c.dist * 0.9)} bokeh={2.4} bloom={0.8} threshold={1.15} vignette={0.5} grain={0.05} ca={0.0006} tone="aces" />}
  </>);
};

export const Film3D: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  return (
    <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'}} camera={{fov: 40, near: 0.01, far: 700, position: [0, 3, 10]}}>
      <World t={t} />
    </ThreeCanvas>
  );
};
