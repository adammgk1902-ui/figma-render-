// S6 · "Now" — visuals only (no text). Duration-agnostic (frame/dur drives camera, sunrise, thread growth).
// Back to the present at dawn: one ordinary, modestly dressed person, seen from behind on a rooftop, as the sun
// rises over a city. A faint thread of light with drifting particles rises from them ("your record is still being written").
// Ends on a calm, wide frame (small figure, city, sun) that can loop back to the opening dusk street.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, Easing, interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Person} from '../humans/Humans';
import {S as SW, XF} from '../timeline';
// PROPHET_HOLD: "He said, peace be upon him" 75.02-77.64 global (+/- ~0.5 s): no person in frame, city + sunrise only
const G0 = SW.s6[0] - XF / 2; const HOLD: [number, number] = [74.5 - G0, 78.15 - G0];

// ---------- helpers (self-contained) ----------
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ez = Easing.bezier(0.42, 0, 0.3, 1);
const ramp = (v: number, a: number, b: number) => interpolate(v, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ez});
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const radial = (inner: string, mid: string, outer: string) => canvasTex(256, 256, (x) => {
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, inner); g.addColorStop(0.3, mid); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
});
// soft sun rays: thin radial wedges, blurred, fading outwards
const raysTex = () => canvasTex(512, 512, (x) => {
  const r = rng(9); x.translate(256, 256); x.filter = 'blur(6px)';
  for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, w = 0.02 + r() * 0.05, L = 150 + r() * 100;
    const g = x.createRadialGradient(0, 0, 0, 0, 0, L); g.addColorStop(0, `rgba(255,225,180,${0.35 + r() * 0.3})`); g.addColorStop(1, 'rgba(255,200,150,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, L, a - w, a + w); x.closePath(); x.fill(); }
});
const Setup: React.FC<{exposure: number; fogColor: THREE.Color; fog: [number, number]}> = ({exposure, fogColor, fog}) => {
  const {gl, scene} = useThree();
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = exposure; gl.outputColorSpace = THREE.SRGBColorSpace; gl.shadowMap.enabled = false;
  if (!scene.fog) scene.fog = new THREE.Fog(fogColor.clone(), fog[0], fog[1]);
  (scene.fog as THREE.Fog).color.copy(fogColor); scene.background = fogColor.clone();
  return null;
};
const CamRig: React.FC<{pos: number[]; look: number[]; fov: number}> = ({pos, look, fov}) => {
  const {camera} = useThree(); const c = camera as THREE.PerspectiveCamera;
  c.position.set(pos[0], pos[1], pos[2]); c.lookAt(look[0], look[1], look[2]);
  if (c.fov !== fov || c.far < 2900) { c.fov = fov; c.near = 0.05; c.far = 3000; c.updateProjectionMatrix(); }
  return null;
};

// ---------- sky ----------
const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {sunDir: {value: new THREE.Vector3(0, 0, -1)}, k: {value: 0}},
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p; }',
  fragmentShader: `uniform vec3 sunDir; uniform float k; varying vec3 vDir;
    void main(){
      vec3 d = normalize(vDir); float h = d.y;
      vec3 zen = mix(vec3(0.03,0.045,0.12), vec3(0.06,0.11,0.28), k);
      vec3 mid = mix(vec3(0.20,0.14,0.26), vec3(0.34,0.25,0.38), k);
      vec3 hor = mix(vec3(0.70,0.30,0.18), vec3(1.0,0.56,0.30), k);
      float a = clamp(h, 0.0, 1.0);
      vec3 c = mix(hor, mid, smoothstep(0.0, 0.12, a)); c = mix(c, zen, smoothstep(0.05, 0.42, a));
      float s = max(dot(d, sunDir), 0.0);
      c += vec3(1.0,0.45,0.18) * pow(s, 28.0) * (0.35 + 0.45*k);
      c += vec3(1.0,0.72,0.45) * pow(s, 260.0) * (0.6 + 0.6*k);
      c += vec3(0.9,0.45,0.25) * pow(s, 4.0) * 0.08 * (1.0 - smoothstep(0.0, 0.3, h));
      if (h < 0.0) c = mix(hor * 0.75, vec3(0.12,0.09,0.12), clamp(-h * 5.0, 0.0, 1.0));
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

// ---------- city ----------
const GROUND_Y = -34;
const useCity = () => useMemo(() => {
  const r = rng(42); const N = 1400;
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({roughness: 0.92, metalness: 0}), N);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  const wins: number[] = [];
  for (let i = 0; i < N; i++) {
    const z = -30 - Math.pow(r(), 0.8) * 900; const spread = 120 + (-z) * 0.9; const x = (r() - 0.5) * 2 * spread;
    const tall = z < -380 && r() < 0.08; const h = tall ? 34 + r() * 26 : 4 + r() * 18 + (z < -200 ? r() * 10 : 0); const w = 7 + r() * 12, d = 7 + r() * 12;
    P.set(x, GROUND_Y, z); S.set(w, h, d); Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (r() - 0.5) * 0.15); M.compose(P, Q, S); mesh.setMatrixAt(i, M);
    const v = 0.75 + r() * 0.4; C.setRGB(0.16 * v, 0.15 * v, 0.17 * v); mesh.setColorAt(i, C);
    // a few lit windows on the face towards the camera
    const nw = Math.floor(r() * (h / 4)); for (let j = 0; j < nw; j++) if (r() < 0.45) wins.push(x + (r() - 0.5) * w * 0.8, GROUND_Y + 2 + r() * (h - 3), z + d / 2 + 0.1);
  }
  mesh.frustumCulled = false;
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wins, 3));
  // domes + minarets (architecture only), scattered in the middle distance
  const land: {type: 'dome' | 'min'; x: number; z: number; s: number}[] = [];
  for (let i = 0; i < 9; i++) land.push({type: i % 3 === 0 ? 'dome' : 'min', x: (r() - 0.5) * 520, z: -120 - r() * 520, s: 0.8 + r() * 0.6});
  return {mesh, wg, land};
}, []);

const Rooftop: React.FC = () => {
  const con = useMemo(() => new THREE.MeshStandardMaterial({color: '#6E6763', roughness: 0.95}), []);
  const floor = useMemo(() => { const r = rng(8); const tx = canvasTex(512, 512, (x) => {
    x.fillStyle = '#8A817B'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 120 + r() * 22; x.fillStyle = `rgb(${v + 8},${v},${v - 6})`; x.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
    for (let n = 0; n < 900; n++) { x.fillStyle = `rgba(40,30,25,${r() * 0.12})`; x.fillRect(r() * 512, r() * 512, 2 + r() * 6, 2 + r() * 6); } });
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(4.5, 6); tx.anisotropy = 8;
    return new THREE.MeshStandardMaterial({map: tx, roughness: 0.8, metalness: 0}); }, []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({color: '#4A4544', roughness: 0.9}), []);
  const tank = useMemo(() => new THREE.MeshStandardMaterial({color: '#8C8C88', roughness: 0.5, metalness: 0.4}), []);
  return (<group>
    <mesh position={[0, -0.15, 8]} material={[con, con, floor, con, con, con]}><boxGeometry args={[18, 0.3, 24]} /></mesh>
    <mesh position={[0, -17, 8]} material={dark}><boxGeometry args={[17.6, 33.4, 23.6]} /></mesh>
    {/* parapet: low front wall + side walls */}
    <mesh position={[0, 0.3, -3.9]} material={con}><boxGeometry args={[18, 0.6, 0.3]} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 8.85, 0.3, 8]} material={con}><boxGeometry args={[0.3, 0.6, 24]} /></mesh>)}
    {/* stair hut and water tank */}
    <mesh position={[5.5, 1.3, 6]} material={con}><boxGeometry args={[2.6, 2.6, 2.8]} /></mesh>
    <mesh position={[5.5, 1.0, 4.58]} material={dark}><boxGeometry args={[0.9, 2.0, 0.05]} /></mesh>
    <mesh position={[-5.2, 1.5, 3.5]} material={tank}><cylinderGeometry args={[0.75, 0.75, 1.3, 20]} /></mesh>
    {[[-5.7, 3.0], [-4.7, 3.0], [-5.7, 4.0], [-4.7, 4.0]].map(([x, z], i) => <mesh key={i} position={[x, 0.42, z]} material={dark}><boxGeometry args={[0.08, 0.85, 0.08]} /></mesh>)}
  </group>);
};

// ---------- the thread of light ----------
const PERSON_Z = -3.0;
const Thread: React.FC<{t: number; k: number; glow: THREE.Texture}> = ({t, k, glow}) => {
  const grow = ramp(k, 0.08, 0.92); const vis = ramp(k, 0.04, 0.2);
  const N = 90;
  const curve = useMemo(() => new THREE.CatmullRomCurve3(Array.from({length: 7}, () => new THREE.Vector3())), []);
  const base = [[0, 1.45, 0], [0.12, 2.6, -0.5], [-0.25, 4.4, -1.4], [0.35, 6.6, -2.6], [-0.3, 9.2, -4.2], [0.4, 12.4, -6.2], [0, 16, -8.5]];
  base.forEach((b, i) => curve.points[i].set(b[0] + Math.sin(t * 0.7 + i * 1.3) * 0.12 * i, b[1], PERSON_Z + b[2] + Math.cos(t * 0.5 + i) * 0.08 * i));
  const geos = useMemo(() => ({core: new THREE.TubeGeometry(curve, N, 0.012, 6, false), halo: new THREE.TubeGeometry(curve, N, 0.05, 8, false)}), []);
  // rebuild positions in place (cheap) so the thread sways
  const rebuild = (g: THREE.TubeGeometry, r: number) => { const ng = new THREE.TubeGeometry(curve, N, r, g.parameters.radialSegments, false); g.setAttribute('position', ng.attributes.position); ng.dispose(); };
  rebuild(geos.core, 0.012); rebuild(geos.halo, 0.05);
  const segs = Math.max(1, Math.floor(N * grow));
  const per = (g: THREE.TubeGeometry) => (g.parameters.radialSegments) * 6;
  geos.core.setDrawRange(0, segs * per(geos.core)); geos.halo.setDrawRange(0, segs * per(geos.halo));
  const tip = curve.getPoint(Math.max(0.01, grow));
  const parts = useMemo(() => { const r = rng(17); return Array.from({length: 70}, () => ({u: r(), sp: 0.05 + r() * 0.08, r: 0.1 + r() * 0.5, a: r() * 6.28, s: 0.03 + r() * 0.06})); }, []);
  return (<group>
    <mesh geometry={geos.core}><meshBasicMaterial color="#FFE7B5" transparent opacity={0.9 * vis} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    <mesh geometry={geos.halo}><meshBasicMaterial color="#FFB870" transparent opacity={0.18 * vis} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    {/* the growing tip: a soft spark where it is still being written */}
    <sprite position={tip} scale={[0.55, 0.55, 1]}><spriteMaterial map={glow} color="#FFF1D0" transparent opacity={0.85 * vis * (0.8 + 0.2 * Math.sin(t * 5))} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
    {/* particles drifting up from the person along the thread */}
    {parts.map((p, i) => { const u = (p.u + t * p.sp) % 1; const uu = u * Math.max(0.05, grow); const q = curve.getPoint(uu);
      const ox = Math.cos(p.a + t * 0.6) * p.r * (0.3 + uu), oz = Math.sin(p.a + t * 0.6) * p.r * (0.3 + uu);
      const fade = Math.sin(u * Math.PI);
      return <sprite key={i} position={[q.x + ox, q.y, q.z + oz]} scale={[p.s * 2.5, p.s * 2.5, 1]}><spriteMaterial map={glow} color="#FFDDA8" transparent opacity={0.8 * fade * vis} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>; })}
    {/* low sun glancing off the roof: a warm streak running from the person back toward camera */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.25, 0.01, PERSON_Z + 6]}><planeGeometry args={[3.5, 12]} /><meshBasicMaterial map={glow} color="#FFB878" transparent opacity={0.22 * (0.4 + 0.6 * k)} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    {/* faint warm pool at their feet */}
    <sprite position={[0, 0.03, PERSON_Z]} scale={[1.6, 0.6, 1]}><spriteMaterial map={glow} color="#FFCF98" transparent opacity={0.3 * vis} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
  </group>);
};

const World: React.FC<{t: number; k: number; hide?: boolean}> = ({t, k, hide}) => {
  const sky = useMemo(skyMat, []);
  const city = useCity();
  const tex = useMemo(() => ({
    glow: radial('rgba(255,246,228,1)', 'rgba(255,214,160,0.35)', 'rgba(255,190,120,0)'),
    sun: radial('rgba(255,252,240,1)', 'rgba(255,220,160,0.55)', 'rgba(255,170,100,0)'),
    rays: raysTex(),
    haze: radial('rgba(255,190,150,0.55)', 'rgba(230,150,120,0.25)', 'rgba(200,120,110,0)'),
  }), []);
  const domeM = useMemo(() => new THREE.MeshStandardMaterial({color: '#2B2830', roughness: 0.9}), []);
  // sunrise: the sun climbs from just under the horizon to a little above it
  const el = lerp(0.035, 0.1, ramp(k, 0, 1)); const az = 0.1;
  const sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
  sky.uniforms.sunDir.value.copy(sunDir); sky.uniforms.k.value = 0.35 + 0.65 * ramp(k, 0, 1);
  const SUN = sunDir.clone().multiplyScalar(1400);
  const lit = 0.35 + 0.65 * ramp(k, 0, 1);
  const motes = useMemo(() => { const r = rng(3); return Array.from({length: 60}, () => ({x: (r() - 0.5) * 14, y: r() * 6, z: -10 + r() * 22, s: 0.02 + r() * 0.04, ph: r() * 6.28, v: 0.03 + r() * 0.06})); }, []);
  return (<>
    <mesh material={sky} scale={2000}><sphereGeometry args={[1, 48, 32]} /></mesh>
    {/* sun disc, bloom, and slow rays */}
    <sprite position={SUN} scale={[70, 70, 1]}><spriteMaterial map={tex.sun} transparent opacity={0.95} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} /></sprite>
    <sprite position={SUN} scale={[380, 380, 1]}><spriteMaterial map={tex.sun} color="#FFA060" transparent opacity={0.24 * lit} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} /></sprite>
    <sprite position={SUN} scale={[1300, 1300, 1]}><spriteMaterial map={tex.rays} rotation={t * 0.01} transparent opacity={0.13 * lit} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} /></sprite>
    {/* city */}
    <primitive object={city.mesh} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, -500]}><planeGeometry args={[4000, 2000]} /><meshStandardMaterial color="#2A2629" roughness={1} /></mesh>
    {city.land.map((l, i) => l.type === 'dome' ? (
      <group key={i} position={[l.x, GROUND_Y, l.z]} scale={l.s}>
        <mesh material={domeM} position={[0, 7, 0]}><boxGeometry args={[26, 14, 26]} /></mesh>
        <mesh material={domeM} position={[0, 14, 0]}><sphereGeometry args={[11, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      </group>) : (
      <group key={i} position={[l.x, GROUND_Y, l.z]} scale={l.s}>
        <mesh material={domeM} position={[0, 24, 0]}><cylinderGeometry args={[1.6, 2.0, 48, 12]} /></mesh>
        <mesh material={domeM} position={[0, 40, 0]}><cylinderGeometry args={[2.6, 2.6, 1.2, 12]} /></mesh>
        <mesh material={domeM} position={[0, 50, 0]}><coneGeometry args={[1.7, 6, 12]} /></mesh>
      </group>))}
    <points geometry={city.wg}><pointsMaterial color="#FFC27A" size={1.1} sizeAttenuation transparent opacity={0.9 * (1 - ramp(k, 0.2, 0.95))} depthWrite={false} blending={THREE.AdditiveBlending} /></points>
    {/* low morning haze over the city */}
    {[[-120, -10, -260, 700], [180, -14, -420, 800], [0, -18, -160, 500]].map(([x, y, z, s], i) => (
      <sprite key={i} position={[x + Math.sin(t * 0.03 + i) * 10, y, z]} scale={[s, s * 0.18, 1]}><spriteMaterial map={tex.haze} transparent opacity={0.25 * lit} depthWrite={false} fog={false} /></sprite>))}

    <Rooftop />
    {!hide && <Person model="m3" pose="lookUp" t={0.18 + 0.22 * ramp(k, 0.3, 0.9)} position={[0, 0, PERSON_Z]} rotation={[0, Math.PI, 0]} seed={2} />}
    {!hide && <Thread t={t} k={k} glow={tex.glow} />}

    {/* dust in the low sun near camera */}
    {motes.map((m, i) => { const y = (m.y + t * m.v) % 6; return (
      <sprite key={i} position={[m.x + Math.sin(t * 0.3 + m.ph) * 0.2, y, m.z]} scale={[m.s * 2.5, m.s * 2.5, 1]}><spriteMaterial map={tex.glow} color="#FFD9A8" transparent opacity={0.4 * lit * (0.6 + 0.4 * Math.sin(t * 1.7 + m.ph))} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>); })}

    {/* lights: low warm sun in front (rim), cool sky fill, a soft fill from behind the camera. No shadows. */}
    <directionalLight position={[SUN.x, SUN.y + 60, SUN.z]} intensity={2.6 * lit} color="#FFC48C" />
    <hemisphereLight args={['#8FA3C8', '#6A4A3C', 0.55 + 0.25 * lit]} />
    <directionalLight position={[-3, 6, 12]} intensity={0.55} color="#C9D2E8" />
  </>);
};

export const S6Close: React.FC<{dur: number}> = ({dur}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const t = frame / fps; const k = Math.min(1, Math.max(0, frame / Math.max(1, dur - 1)));
  const c = ramp(k, 0, 1);
  // slow pull-back and rise: from a medium shot behind the person to a calm wide of the roof, the city and the sun
  const pos: number[] = [lerp(0.7, 0.0, c), lerp(1.75, 6.2, c), lerp(PERSON_Z + 5.2, 19, c)];
  const look: number[] = [lerp(0.15, 0.6, c), lerp(1.75, 2.2, c), lerp(PERSON_Z - 12, -90, c)];
  let fov = lerp(40, 44, c);
  if (t >= HOLD[0] && t < HOLD[1]) { // city + sun wide, camera ahead of the (hidden) person
    const h = (t - HOLD[0]) / (HOLD[1] - HOLD[0]);
    pos[0] = lerp(-2, 1, h); pos[1] = 9; pos[2] = PERSON_Z - 8; look[0] = lerp(-10, 10, h); look[1] = 6; look[2] = -300; fov = 46;
  }
  const fogC = useMemo(() => new THREE.Color(), []);
  fogC.setRGB(lerp(0.40, 0.70, c), lerp(0.24, 0.40, c), lerp(0.22, 0.30, c));
  return (
    <AbsoluteFill style={{background: '#1A1622'}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0.7, 1.75, 2.2], near: 0.05, far: 3000}}>
        <Setup exposure={0.95} fogColor={fogC} fog={[60, 900]} />
        <CamRig pos={pos} look={look} fov={fov} />
        <World t={t} k={k} hide={t >= HOLD[0] && t < HOLD[1]} />
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 65% at 50% 45%, rgba(0,0,0,0) 50%, rgba(10,6,12,0.5) 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(10,14,30,0.35) 0%, rgba(0,0,0,0) 25%, rgba(0,0,0,0) 85%, rgba(20,10,8,0.25) 100%)'}} />
      <Grain seed={frame} />
    </AbsoluteFill>
  );
};

const Grain: React.FC<{seed: number; o?: number}> = ({seed, o = 0.06}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: o, mixBlendMode: 'overlay'}}>
    <filter id={`gs${seed % 7}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed % 97} /><feColorMatrix type="saturate" values="0" /></filter>
    <rect width="100%" height="100%" filter={`url(#gs${seed % 7})`} />
  </svg>
);
