// Standard-tier "look" upgrades (WebGL, works under --gl=swangle; tested 2026-12-22, Remotion 4.0.551, three 0.170):
//   <HdriEnv>    real CC0 HDRI image-based lighting through PMREM (replaces RoomEnvironment for metals/glass)
//   <GradientSky> studio cyclorama gradient the camera sees (the reference's grey-blue backdrop), independent of the HDRI
//   <Post>       postprocessing stack: bloom (mipmap), depth of field (bokeh), vignette, film grain, optional chromatic aberration
//   <SparkField> instanced emissive streaks (the reference's red "heat" spark motif), deterministic per frame
//   instancedField() hex-packed instance matrices for crowds of identical objects (atoms, coins, knobs, cylinders)
// All of it is a pure function of the frame: chunk renders stay identical.
import React, {useLayoutEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {staticFile, delayRender, continueRender} from 'remotion';
import {EffectComposer, Bloom, DepthOfField, Vignette, Noise, ChromaticAberration, ToneMapping} from '@react-three/postprocessing';
import {BlendFunction, KernelSize, ToneMappingMode} from 'postprocessing';

type V3 = [number, number, number];

// ------------------------------------------------------------ HDRI image-based lighting
// `sky` blends a studio cyclorama gradient INTO the environment (added to the HDRI before PMREM). Use it when metals must
// reflect a bright grey cyc like the reference (an HDRI alone often has dark walls, which turns copper/gold muddy grey).
type Sky = {top: string; horizon: string; bottom: string; gain?: number};
const HDR_CACHE: Record<string, Promise<THREE.DataTexture>> = {};
const envFromHdriAndSky = (gl: THREE.WebGLRenderer, tex: THREE.Texture, hdriGain: number, sky: Sky, rot: number) => {
  const sc = new THREE.Scene();
  const m = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, uniforms: {
    uTex: {value: tex}, uG: {value: hdriGain}, uRot: {value: rot}, uSG: {value: sky.gain ?? 1},
    uTop: {value: new THREE.Color(sky.top)}, uHor: {value: new THREE.Color(sky.horizon)}, uBot: {value: new THREE.Color(sky.bottom)}},
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D uTex; uniform float uG; uniform float uRot; uniform float uSG; uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uBot; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float a = atan(d.z, d.x) + uRot; vec2 uv = vec2(fract(a / 6.2831853 + 0.5), asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5);
        vec3 h = texture2D(uTex, uv).rgb * uG; float y = d.y;
        vec3 g = y > 0.0 ? mix(uHor, uTop, smoothstep(0.0, 0.55, y)) : mix(uHor, uBot, smoothstep(0.0, 0.3, -y));
        gl_FragColor = vec4(h + g * uSG, 1.0); }`});
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), m));
  const pm = new THREE.PMREMGenerator(gl); const rt = pm.fromScene(sc, 0.0, 0.1, 100); pm.dispose(); m.dispose();
  return rt.texture;
};
export const HdriEnv: React.FC<{file?: string; intensity?: number; rotation?: number; background?: boolean; blur?: number; sky?: Sky}> =
({file = 'hdri/studio_small_09_1k.hdr', intensity = 1, rotation = 0, background = false, blur = 0.4, sky}) => {
  const {gl, scene, invalidate} = useThree();
  const [h] = useState(() => delayRender('hdri ' + file, {timeoutInMilliseconds: 60000}));
  const skyKey = JSON.stringify(sky ?? null);
  useLayoutEffect(() => {
    let env: THREE.Texture | null = null; let alive = true;
    (HDR_CACHE[file] ??= new RGBELoader().loadAsync(staticFile(file))).then((tex) => {
      if (!alive) return;
      if (sky) { env = envFromHdriAndSky(gl, tex, 1, sky, rotation); scene.environment = env; (scene as any).environmentIntensity = intensity; }
      else {
        tex.mapping = THREE.EquirectangularReflectionMapping;
        const pm = new THREE.PMREMGenerator(gl); env = pm.fromEquirectangular(tex).texture; pm.dispose();
        scene.environment = env; (scene as any).environmentIntensity = intensity;
        (scene as any).environmentRotation = new THREE.Euler(0, rotation, 0);
      }
      if (background && env) { scene.background = env; (scene as any).backgroundBlurriness = blur; }
      invalidate();          // re-render the frame WITH the environment before Remotion captures it (else frame 1 has no IBL)
      continueRender(h);
    }).catch((e) => { console.error('HDRI failed', file, e); continueRender(h); });
    return () => { alive = false; env?.dispose(); };
  }, [gl, scene, invalidate, file, intensity, rotation, background, blur, skyKey, h]);
  return null;
};

// ------------------------------------------------------------ gradient backdrop the camera sees (big inverted sphere)
export const GradientSky: React.FC<{top?: string; horizon?: string; bottom?: string; radius?: number}> =
({top = '#2A313C', horizon = '#8C97A6', bottom = '#5D6672', radius = 400}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {uTop: {value: new THREE.Color(top)}, uHor: {value: new THREE.Color(horizon)}, uBot: {value: new THREE.Color(bottom)}},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uBot; varying vec3 vP;
      void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(uHor, uTop, smoothstep(0.0, 0.55, y)) : mix(uHor, uBot, smoothstep(0.0, 0.3, -y));
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }), [top, horizon, bottom]);
  return <mesh material={mat} renderOrder={-1}><sphereGeometry args={[radius, 32, 16]} /></mesh>;
};

// ------------------------------------------------------------ postprocessing stack
// focus: world distance from the camera to the focal plane (m). range: depth of the sharp zone (m). bokeh: blur size.
// Bloom picks up only pixels brighter than `threshold` (emissive with toneMapped:false, hot speculars).
export const Post: React.FC<{focus?: number; range?: number; bokeh?: number; bloom?: number; threshold?: number; vignette?: number; grain?: number; ca?: number; dof?: boolean; tone?: 'agx' | 'aces' | 'neutral'}> =
({focus = 5, range = 1.5, bokeh = 4, bloom = 0.9, threshold = 0.9, vignette = 0.45, grain = 0.06, ca = 0.0008, dof = true, tone = 'agx'}) => {
  const caOff = useMemo(() => new THREE.Vector2(ca, ca * 0.6), [ca]);
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {dof ? <DepthOfField worldFocusDistance={focus} worldFocusRange={range} bokehScale={bokeh} /> : <></>}
      <Bloom intensity={bloom} luminanceThreshold={threshold} luminanceSmoothing={0.2} mipmapBlur kernelSize={KernelSize.LARGE} />
      {/* the composer renders the scene to a linear HDR target, so the renderer's toneMapping is NOT applied: tone-map here */}
      <ToneMapping mode={tone === 'agx' ? ToneMappingMode.AGX : tone === 'aces' ? ToneMappingMode.ACES_FILMIC : ToneMappingMode.NEUTRAL} />
      <ChromaticAberration offset={caOff} radialModulation={true} modulationOffset={0.35} />
      <Vignette offset={0.3} darkness={vignette} />
      <Noise premultiply opacity={grain} blendFunction={BlendFunction.OVERLAY} />
    </EffectComposer>
  );
};

// ------------------------------------------------------------ instanced fields
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
// hex-packed points on the ground plane (x right, z away from camera), spacing = 2r; width grows with distance
export const hexField = (r: number, zMin: number, zMax: number, halfW: (z: number) => number, seed = 7, jitter = 0.03, yJitter = 0.07) => {
  const R = rng(seed); const pts: V3[] = []; const rowH = 2 * r * Math.sqrt(3) / 2;
  for (let j = Math.ceil(zMin / rowH); j <= Math.floor(zMax / rowH); j++) {
    const z = j * rowH; const hw = halfW(z); const off = j % 2 ? r : 0;
    for (let i = Math.ceil(-hw / (2 * r)); i <= Math.floor(hw / (2 * r)); i++)
      pts.push([i * 2 * r + off + (R() - 0.5) * 2 * jitter, (R() - 0.5) * 2 * yJitter, z + (R() - 0.5) * 2 * jitter]);
  }
  return pts;
};
// an InstancedMesh with per-instance scale/rotation jitter and per-instance colour variation (like Blender's Object Info > Random)
export const InstancedField: React.FC<{points: V3[]; geometry: THREE.BufferGeometry; material: THREE.Material; scale?: [number, number]; tint?: number; seed?: number; castShadow?: boolean}> =
({points, geometry, material, scale = [0.97, 1.02], tint = 0.12, seed = 3, castShadow = false}) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geometry, material, points.length); const R = rng(seed);
    const o = new THREE.Object3D(); const c = new THREE.Color();
    points.forEach((p, i) => {
      o.position.set(...p); o.rotation.set(0, R() * Math.PI * 2, 0); o.scale.setScalar(scale[0] + (scale[1] - scale[0]) * R()); o.updateMatrix();
      m.setMatrixAt(i, o.matrix); const v = 1 - tint / 2 + tint * R(); m.setColorAt(i, c.setRGB(v, v, v));
    });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = castShadow; m.receiveShadow = castShadow; m.frustumCulled = false; return m;
  }, [points, geometry, material, seed, tint, castShadow, scale[0], scale[1]]);
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------ the red spark motif
// Streaks that leave a surface, rise with a slight wobble and fade in AND out. Stretched along travel = fake motion blur.
export const SparkField: React.FC<{t: number; count?: number; seed?: number; box?: [V3, V3]; vy?: [number, number]; life?: [number, number]; window?: [number, number]; color?: string; strength?: number; size?: number; stretch?: number}> =
({t, count = 36, seed = 11, box = [[-2.6, 0.45, 5], [2.6, 0.45, 16]], vy = [1.6, 3.0], life = [0.75, 1.4], window = [-0.5, 2.0], color = '#FF2A10', strength = 8, size = 0.035, stretch = 4}) => {
  const S = useMemo(() => { const R = rng(seed * 31 + 5); return Array.from({length: count}, () => ({
    o: [0, 1, 2].map((k) => box[0][k] + (box[1][k] - box[0][k]) * R()) as V3, born: window[0] + (window[1] - window[0]) * R(),
    life: life[0] + (life[1] - life[0]) * R(), vy: vy[0] + (vy[1] - vy[0]) * R(), vx: (R() - 0.5) * 0.5, vz: (R() - 0.5) * 0.5 })); }, [count, seed, JSON.stringify([box, vy, life, window])]);
  const {mesh, o} = useMemo(() => {
    const g = new THREE.SphereGeometry(size, 12, 8);
    const m = new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(strength), toneMapped: false});
    const im = new THREE.InstancedMesh(g, m, count); im.frustumCulled = false; return {mesh: im, o: new THREE.Object3D()};
  }, [count, color, strength, size]);
  S.forEach((s, i) => {
    const a = t - s.born; const u = a / s.life;
    const env = u <= 0 || u >= 1 ? 0 : Math.pow(Math.sin(Math.PI * u), 0.6);
    const tt = Math.max(0, a);
    o.position.set(s.o[0] + s.vx * tt + 0.05 * Math.sin(tt * 9 + s.o[0]), s.o[1] + s.vy * tt - 0.25 * tt * tt, s.o[2] + s.vz * tt);
    o.scale.set(env, env * (stretch * 0.6 + s.vy * 1.5), env); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};
