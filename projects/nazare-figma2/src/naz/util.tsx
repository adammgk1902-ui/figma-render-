// Helpers shared by S2Scale and S5TowIn (Helper C).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {SKY, SkyPreset, sunVec} from '../kit/Ocean';

export type V3 = [number, number, number];
export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const rng = (s: number) => () => { s = (s * 16807 + 11) % 2147483647; return (s % 100000) / 100000; };
export const springK = (x: number, freq = 1.6, damp = 0.5) => { if (x <= 0) return 0; const w = freq * 2 * Math.PI; return 1 - Math.exp(-damp * w * x) * Math.cos(w * Math.sqrt(1 - damp * damp) * x); };

// JS port of the kit's Gerstner swell (same 8 trains as GERSTNER_GLSL) so floating objects ride the same sea.
const GA = [0.0, 0.21, -0.31, 0.52, -0.61, 1.05, -1.2, 0.09], GL = [140, 88, 55, 36, 24, 16, 10.5, 7], GAm = [1.05, 0.8, 0.52, 0.33, 0.2, 0.12, 0.07, 0.045];
export const gerstJS = (x: number, z: number, t: number, amp = 1) => {
  let dx = 0, dy = 0, dz = 0, nx = 0, nz = 0, sj = 0;
  for (let i = 0; i < 8; i++) {
    const d0 = Math.sin(GA[i]), d1 = Math.cos(GA[i]); const k = 6.2831853 / GL[i]; const c = Math.sqrt(9.81 / k); const a = GAm[i] * amp;
    const f = k * (d0 * x + d1 * z - c * t) + i * 1.7; const wa = k * a; let q = 0.095 / Math.max(wa, 1e-4); q = Math.min(q, 1 / Math.max(wa, 1e-4));
    const cf = Math.cos(f), sf = Math.sin(f); dx += q * a * d0 * cf; dz += q * a * d1 * cf; dy += a * sf; nx -= d0 * wa * cf; nz -= d1 * wa * cf; sj += q * wa * sf;
  }
  const n = new THREE.Vector3(nx, 1 - sj, nz).normalize();
  return {y: dy, n, dx, dz};
};
// height of the sea at a world xz (approx: ignores the small horizontal displacement)
export const seaY = (x: number, z: number, t: number, amp = 1) => gerstJS(x, z, t, amp).y;

// orientation from forward (local +X) and up (local +Y) vectors
export const basisQuat = (fwd: THREE.Vector3, up: THREE.Vector3) => {
  const Y = up.clone().normalize(); const X = fwd.clone().sub(Y.clone().multiplyScalar(fwd.dot(Y))).normalize(); const Z = new THREE.Vector3().crossVectors(X, Y);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
};

// cumulative progress along a camera path from a smooth speed profile v(p) (keeps velocity continuous: no jerky keys)
export const pathTimer = (v: (p: number) => number, n = 400) => {
  const acc = new Float32Array(n + 1); for (let i = 1; i <= n; i++) acc[i] = acc[i - 1] + v((i - 0.5) / n);
  const tot = acc[n]; return (p: number) => { const x = cl(p) * n; const i = Math.min(n - 1, Math.floor(x)); return (acc[i] + (acc[i + 1] - acc[i]) * (x - i)) / tot; };
};
const CURVES = new Map<string, THREE.CatmullRomCurve3>();
export const curve = (pts: V3[]) => { const k = JSON.stringify(pts); let c = CURVES.get(k); if (!c) { c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); CURVES.set(k, c); } return c; };
export const handheld = (t: number, amt0: number) => { const amt = amt0 * 0.7; const n = (a: number, b: number, c: number) => Math.sin(t * a + c) * 0.6 + Math.sin(t * b + c * 2.3) * 0.4; return new THREE.Vector3(n(0.71, 1.93, 0.3) * amt, n(0.83, 2.21, 1.1) * amt * 0.7, n(0.57, 1.67, 2.2) * amt * 0.5); };

// PMREM environment from the kit's sky preset (so the PBR wetsuits, hull and glass reflect the same sky). No dome drawn.
export const PresetEnv: React.FC<{preset: keyof typeof SKY | SkyPreset; intensity?: number}> = ({preset, intensity = 0.8}) => {
  const {gl, scene} = useThree();
  useMemo(() => {
    const p: SkyPreset = typeof preset === 'string' ? SKY[preset] : preset; const s = new THREE.Scene(); const sd = sunVec(p);
    const m = new THREE.ShaderMaterial({side: THREE.BackSide, uniforms: {cT: {value: new THREE.Color(p.zenith)}, cH: {value: new THREE.Color(p.horizon)}, cS: {value: new THREE.Color(p.sunColor)}, cG: {value: new THREE.Color(p.deep)}, sD: {value: sd}},
      vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 cT,cH,cS,cG,sD; varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=mix(cH,cT,smoothstep(0.0,0.6,d.y)); c=mix(c,cG*2.0+cH*0.15,smoothstep(0.0,-0.2,d.y)); float s=max(dot(d,sD),0.0); c+=cS*(pow(s,60.0)*2.5+pow(s,6.0)*0.3); gl_FragColor=vec4(c,1.0); }'});
    s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m));
    const pm = new THREE.PMREMGenerator(gl); const tex = pm.fromScene(s, 0.03).texture; pm.dispose();
    scene.environment = tex; (scene as any).environmentIntensity = intensity;
  }, [gl, scene, preset, intensity]);
  return null;
};

// Underwater look for when the camera dives below the surface: dense teal fog, a dome that hides the sky,
// the bright rippled underside of the surface, sun shafts and bubbles. k = 0..1 (how far under we are).
export const Underwater: React.FC<{k: number; t: number; burst: number; cam: THREE.Vector3}> = ({k, t, burst, cam}) => {
  const {scene} = useThree();
  if (k > 0 && scene.fog instanceof THREE.FogExp2) { scene.fog.color.set('#3a8794'); scene.fog.density = 0.03 + 0.015 * k; }
  const dome = useMemo(() => new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, transparent: true, uniforms: {uK: {value: 0}},
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform float uK; varying vec3 vD; void main(){ float h=vD.y; vec3 c=mix(vec3(0.05,0.22,0.27), vec3(0.3,0.62,0.68), smoothstep(-0.6,0.7,h)); c+=vec3(0.45,0.75,0.75)*pow(max(h,0.0),5.0)*0.5; gl_FragColor=vec4(c,uK); }'}), []);
  const surf = useMemo(() => new THREE.ShaderMaterial({side: THREE.DoubleSide, depthWrite: false, fog: false, transparent: true, uniforms: {uK: {value: 0}, uT: {value: 0}, uC: {value: new THREE.Vector3()}},
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uK,uT; uniform vec3 uC; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 q=vW.xz*0.35; float c=n(q+vec2(uT*0.6,uT*0.3))*0.6+n(q*2.3-vec2(uT*0.9,0.))*0.4; float caus=pow(1.-abs(c*2.-1.),6.);
        float d=length(vW.xz-uC.xz); vec3 V=normalize(vW-uC); float win=smoothstep(0.55,0.8,V.y); // Snell's window overhead
        vec3 col=mix(vec3(0.14,0.4,0.45), vec3(0.7,0.92,0.92), win*0.85)+vec3(0.6,0.9,0.85)*caus*(0.25+0.6*win);
        float a=uK*(1.-smoothstep(25.,120.,d)); gl_FragColor=vec4(col,a); }`}), []);
  const shafts = useMemo(() => new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform float uK,uT; varying vec2 vU; varying vec3 vW; void main(){ float s=sin(vW.x*0.9+uT*0.7)*0.5+0.5; s*=sin(vW.z*0.7-uT*0.5+1.3)*0.5+0.5; float a=pow(s,3.0)*vU.y*(1.0-smoothstep(0.88,1.0,vU.y))*uK*0.22; gl_FragColor=vec4(vec3(0.5,0.85,0.8)*a,1.0); }'}), []);
  const bub = useMemo(() => { const r = rng(55); return Array.from({length: 220}, () => ({x: (r() - 0.5) * 6, y: -r() * 5, z: (r() - 0.5) * 6, s: 0.02 + r() * 0.06, v: 0.6 + r() * 1.6, ph: r() * 6.28, b: r()})); }, []);
  const bg = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(220 * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(220), 1)); return g; }, []);
  const bm = useMemo(() => new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false, uniforms: {uScale: {value: 900}, uA: {value: 1}},
    vertexShader: 'attribute float aS; uniform float uScale; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=max(1.0,aS*uScale/-mv.z); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform float uA; void main(){ float d=length(gl_PointCoord-0.5)*2.0; float ring=smoothstep(1.0,0.75,d)*(0.35+0.65*smoothstep(0.5,0.9,d)); gl_FragColor=vec4(vec3(0.8,0.97,1.0),ring*uA*0.8); }'}), []);
  if (k <= 0 && burst <= 0) return null;
  dome.uniforms.uK.value = k; surf.uniforms.uK.value = k; surf.uniforms.uT.value = t; surf.uniforms.uC.value.copy(cam); shafts.uniforms.uK.value = k; shafts.uniforms.uT.value = t;
  const P = bg.attributes.position.array as Float32Array, S = bg.attributes.aS.array as Float32Array;
  bub.forEach((b, i) => { const age = burst * 4 + b.b; P[i * 3] = cam.x + b.x + Math.sin(t * 2 + b.ph) * 0.1; P[i * 3 + 1] = cam.y + b.y - 1 + ((age * b.v) % 6); P[i * 3 + 2] = cam.z + b.z - 2; S[i] = b.s * (burst > 0 ? 1 : 0); });
  bg.attributes.position.needsUpdate = true; bg.attributes.aS.needsUpdate = true; bm.uniforms.uA.value = Math.min(1, burst * 3) * (1 - sm(0.6, 1, burst) * 0.6);
  return (<group>
    {k > 0 && <mesh material={dome} position={cam} scale={150} renderOrder={-8} frustumCulled={false}><sphereGeometry args={[1, 32, 16]} /></mesh>}
    {k > 0 && <mesh material={surf} position={[cam.x, -0.4, cam.z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-4} frustumCulled={false}><planeGeometry args={[260, 260]} /></mesh>}
    {k > 0 && [0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} material={shafts} position={[cam.x + (i - 2.5) * 4, -14, cam.z - 8 - i * 2]} rotation={[0, i * 0.5, 0.12 * (i - 2.5)]} renderOrder={6}><cylinderGeometry args={[0.6, 3.5, 28, 10, 1, true]} /></mesh>)}
    <points geometry={bg} material={bm} frustumCulled={false} renderOrder={7} />
  </group>);
};
