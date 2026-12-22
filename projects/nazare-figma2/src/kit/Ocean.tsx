// Nazaré kit · Ocean + Atmosphere (sky dome, fog, lights) for Remotion 4 + @remotion/three (R3F).
// Everything is driven by the `t` (seconds) prop you pass in (use frame/fps), so renders are deterministic.
// Usage inside a <ThreeCanvas>:
//   <Atmosphere preset="storm" t={sec} />
//   <Ocean preset="storm" t={sec} center={[camX, camZ]} hole={waveHole(waveProps)} />
// Shared GLSL (WATER_GLSL) is also used by BigWave so the wave and the sea shade identically (no seams).
import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {smoothOn} from './motion';
import {useThree} from '@react-three/fiber';

export type V3 = [number, number, number];
export type SkyPreset = {
  zenith: string; horizon: string; sunColor: string; sunDir: V3; sunI: number; cloud: number; cloudColor: string;
  fog: string; fogDensity: number; deep: string; scatter: string; exposure: number; ambient: string; ground: string;
};
// storm: dark moody Atlantic, overcast with a bright break low behind the wave (hook)
// golden: low warm sun over the sea, haze (CTA)
export const SKY: Record<'storm' | 'golden' | 'day', SkyPreset> = {
  storm: {zenith: '#121a22', horizon: '#5f6d74', sunColor: '#ffe6c4', sunDir: [-0.55, 0.12, -1], sunI: 1.8, cloud: 1.0, cloudColor: '#232b32',
    fog: '#56646a', fogDensity: 0.0016, deep: '#01090d', scatter: '#0b5a52', exposure: 0.85, ambient: '#7b8f98', ground: '#1a2326'},
  golden: {zenith: '#33506f', horizon: '#f2a46a', sunColor: '#ffc283', sunDir: [0.42, 0.075, -1], sunI: 2.6, cloud: 0.45, cloudColor: '#a86a50',
    fog: '#c98d63', fogDensity: 0.00095, deep: '#02121a', scatter: '#1f7a60', exposure: 0.92, ambient: '#f0b98c', ground: '#2a2420'},
  day: {zenith: '#3f6f9e', horizon: '#cfdde4', sunColor: '#fff6e6', sunDir: [0.3, 0.45, -1], sunI: 2.6, cloud: 0.5, cloudColor: '#c9d2d8',
    fog: '#b7c8d0', fogDensity: 0.0011, deep: '#022029', scatter: '#11806e', exposure: 1.0, ambient: '#bcd2dd', ground: '#30383a'},
};
export const sunVec = (p: SkyPreset) => new THREE.Vector3(...p.sunDir).normalize();

// ---------------------------------------------------------------- shared GLSL
export const WATER_UNIFORMS = (p: SkyPreset) => ({
  uZenith: {value: new THREE.Color(p.zenith)}, uHorizon: {value: new THREE.Color(p.horizon)}, uSunCol: {value: new THREE.Color(p.sunColor)},
  uSunDir: {value: sunVec(p)}, uSunI: {value: p.sunI}, uCloud: {value: p.cloud}, uCloudCol: {value: new THREE.Color(p.cloudColor)},
  uFogCol: {value: new THREE.Color(p.fog)}, uFogD: {value: p.fogDensity}, uDeep: {value: new THREE.Color(p.deep)}, uScatter: {value: new THREE.Color(p.scatter)},
  uTime: {value: 0}, uAmp: {value: 1}, uCam: {value: new THREE.Vector3()},
});
export const setPresetUniforms = (u: any, p: SkyPreset) => {
  u.uZenith.value.set(p.zenith); u.uHorizon.value.set(p.horizon); u.uSunCol.value.set(p.sunColor); u.uSunDir.value.copy(sunVec(p)); u.uSunI.value = p.sunI;
  u.uCloud.value = p.cloud; u.uCloudCol.value.set(p.cloudColor); u.uFogCol.value.set(p.fog); u.uFogD.value = p.fogDensity; u.uDeep.value.set(p.deep); u.uScatter.value.set(p.scatter);
};

export const COMMON_GLSL = /* glsl */ `
uniform vec3 uZenith, uHorizon, uSunCol, uSunDir, uCloudCol, uFogCol, uDeep, uScatter, uCam;
uniform float uSunI, uCloud, uFogD, uTime, uAmp;
float hash12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1.,0.)),u.x), mix(hash12(i+vec2(0.,1.)),hash12(i+vec2(1.,1.)),u.x), u.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float fbm3o(vec2 p){ float s=0., a=.5; for(int i=0;i<3;i++){ s+=a*vnoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec3 skyBase(vec3 d){
  float h=max(d.y,0.); vec3 c=mix(uHorizon,uZenith,pow(h,0.42));
  float sd=max(dot(d,uSunDir),0.);
  c+=uSunCol*(pow(sd,6.)*0.22+pow(sd,90.)*0.35)*uSunI*0.3;
  if(d.y<0.) c=mix(c,uHorizon*0.78,min(1.,-d.y*5.));
  return c;
}
vec3 applyFog(vec3 col, float dist, vec3 vdir){
  float f=1.-exp(-pow(dist*uFogD,2.));
  vec3 fc=mix(uFogCol, uSunCol*1.05, pow(max(dot(vdir,uSunDir),0.),8.)*0.35);
  return mix(col, fc, f);
}
`;

export const PERTURB_GLSL = /* glsl */ `
// bump-from-derivatives (works on any surface orientation)
vec3 perturbN(vec3 N, vec3 P, float h){
  vec3 dpdx=dFdx(P), dpdy=dFdy(P); float dhx=dFdx(h), dhy=dFdy(h);
  vec3 r1=cross(dpdy,N), r2=cross(N,dpdx); float det=dot(dpdx,r1);
  vec3 g=sign(det)*(dhx*r1+dhy*r2); return normalize(abs(det)*N-g);
}
`;

// Gerstner swell (8 trains, mostly travelling +Z toward the shore). Returns displacement; N and jac by out params.
export const GERSTNER_GLSL = /* glsl */ `
vec3 gerst(vec2 xz, float t, out vec3 N, out float jac){
  vec3 D=vec3(0.); vec3 n=vec3(0.,1.,0.); float sj=0.;
  float ang[8]; float L[8]; float A[8];
  ang[0]=0.0;  L[0]=140.; A[0]=1.05;
  ang[1]=0.21; L[1]=88.;  A[1]=0.80;
  ang[2]=-0.31;L[2]=55.;  A[2]=0.52;
  ang[3]=0.52; L[3]=36.;  A[3]=0.33;
  ang[4]=-0.61;L[4]=24.;  A[4]=0.20;
  ang[5]=1.05; L[5]=16.;  A[5]=0.12;
  ang[6]=-1.2; L[6]=10.5; A[6]=0.07;
  ang[7]=0.09; L[7]=7.;   A[7]=0.045;
  for(int i=0;i<8;i++){
    vec2 d=vec2(sin(ang[i]),cos(ang[i]));
    float k=6.2831853/L[i]; float c=sqrt(9.81/k); float a=A[i]*uAmp;
    float f=k*(dot(d,xz)-c*t)+float(i)*1.7;
    float wa=k*a; float q=0.095/max(wa,1e-4); q=min(q,1.0/max(wa,1e-4));
    float cf=cos(f), sf=sin(f);
    D.x+=q*a*d.x*cf; D.z+=q*a*d.y*cf; D.y+=a*sf;
    n.x-=d.x*wa*cf; n.z-=d.y*wa*cf; sj+=q*wa*sf;
  }
  n.y=1.-sj; N=normalize(n); jac=1.-sj; return D;
}
`;

// water shading: N (world), V (to camera), foam 0..1, thin 0..1 (translucent lip), crest 0..1 (height glow)
export const WATER_GLSL = PERTURB_GLSL + /* glsl */ `
vec3 waterShade(vec3 N, vec3 V, float foam, float thin, float crest, float f0){
  float NdV=max(dot(N,V),0.); float F=f0+(1.-f0)*pow(1.-NdV,5.);
  vec3 R=reflect(-V,N); R.y=abs(R.y)+0.02;
  vec3 refl=skyBase(normalize(R));
  vec3 L=uSunDir;
  float back=pow(clamp(dot(-V,L)*0.5+0.5,0.,1.),4.);
  float lum=0.35+0.25*uSunI;
  vec3 body=uDeep*(0.7+0.3*lum) + uScatter*lum*(0.05 + crest*0.2 + thin*0.62)*(0.5+0.8*back);
  vec3 col=mix(body, refl*0.82, F*0.9);
  float spec=pow(max(dot(normalize(R),L),0.),320.)*uSunI*3.0 + pow(max(dot(normalize(R),L),0.),30.)*uSunI*0.06;
  col+=uSunCol*spec*(1.-foam);
  float dif=max(dot(N,L),0.)*0.55+0.45;
  vec3 sky=mix(uHorizon,uZenith,0.35);
  vec3 foamC=(mix(sky, vec3(1.), 0.62)*(0.62+0.55*dif) + uSunCol*back*0.35*uSunI*0.4)*(0.62+0.18*uSunI);
  col=mix(col, foamC, clamp(foam,0.,1.));
  return col;
}
`;

// ---------------------------------------------------------------- Atmosphere: renderer setup + sky dome + lights + fog
export const Atmosphere: React.FC<{preset?: keyof typeof SKY | SkyPreset; t?: number; lights?: boolean}> = ({preset = 'storm', t = 0, lights = true}) => {
  const p = typeof preset === 'string' ? SKY[preset] : preset;
  const {gl, scene} = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.outputColorSpace = THREE.SRGBColorSpace; scene.background = new THREE.Color(p.horizon);
  }, [gl, scene, p]);
  gl.toneMappingExposure = p.exposure;
  if (!(scene.fog instanceof THREE.FogExp2)) scene.fog = new THREE.FogExp2(p.fog, p.fogDensity * 0.8);
  else { scene.fog.color.set(p.fog); scene.fog.density = p.fogDensity * 0.8; }
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: WATER_UNIFORMS(p),
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_Position.z=gl_Position.w*0.99999; }',
    fragmentShader: COMMON_GLSL + /* glsl */ `
      varying vec3 vD;
      void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d); float sd=max(dot(d,uSunDir),0.);
        c+=uSunCol*smoothstep(0.999986,0.999993,sd)*uSunI*2.0*(1.-uCloud*0.8);
        if(d.y>-0.02){
          vec2 cp=d.xz/(max(d.y,0.)+0.1)*0.9+vec2(uTime*0.012,uTime*0.004);
          float n=fbm(cp); float n2=fbm(cp*2.3+3.1);
          float cl=smoothstep(0.36,0.72,n*0.75+n2*0.35)*uCloud;
          float thick=smoothstep(0.5,0.95,n);
          vec3 cc=mix(uCloudCol, uCloudCol*0.55, thick);
          cc+=uSunCol*pow(sd,3.)*0.55*uSunI*0.3*(1.-thick*0.6);
          c=mix(c, cc, cl*smoothstep(-0.02,0.12,d.y));
        }
        c=mix(c, uFogCol, (1.-smoothstep(0.0,0.09,d.y))*0.55);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), []);
  setPresetUniforms(mat.uniforms, p); mat.uniforms.uTime.value = t;
  const sd = sunVec(p);
  return (<>
    <mesh material={mat} scale={4000} frustumCulled={false} renderOrder={-10}><sphereGeometry args={[1, 48, 24]} /></mesh>
    {lights && <>
      <directionalLight position={[sd.x * 500, sd.y * 500 + 40, sd.z * 500]} intensity={p.sunI * 1.15} color={p.sunColor} />
      <hemisphereLight args={[p.ambient, p.ground, 0.9]} />
      <directionalLight position={[-sd.x * 300, 160, -sd.z * 300]} intensity={0.35} color={p.zenith} />
    </>}
  </>);
};

// ---------------------------------------------------------------- Ocean surface
export type Hole = {x: number; z0: number; z1: number; halfW: number} | null;
// non-uniform grid: dense under the camera, coarse toward the horizon; recentred on `center` (snapped) every frame
const oceanGeo = (n: number, R: number) => {
  const g = new THREE.PlaneGeometry(2, 2, n, n); g.rotateX(-Math.PI / 2);
  const P = g.attributes.position as THREE.BufferAttribute;
  const w = (v: number) => Math.sign(v) * R * Math.pow(Math.abs(v), 2.35);
  for (let i = 0; i < P.count; i++) P.setXYZ(i, w(P.getX(i)), 0, w(P.getZ(i)));
  g.computeBoundingSphere(); g.boundingSphere!.radius = R * 2; return g;
};
export const Ocean: React.FC<{preset?: keyof typeof SKY | SkyPreset; t: number; center?: [number, number]; hole?: Hole; amp?: number; res?: number; foam?: number}> =
({preset = 'storm', t, center = [0, 0], hole = null, amp = 1, res = 300, foam = 1}) => {
  const p = typeof preset === 'string' ? SKY[preset] : preset;
  const {camera} = useThree();
  const geo = useMemo(() => oceanGeo(res, 2600), [res]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {...WATER_UNIFORMS(p), uHole: {value: new THREE.Vector4(0, 0, 0, 0)}, uHoleOn: {value: 0}, uFoamK: {value: 1}},
    vertexShader: COMMON_GLSL + GERSTNER_GLSL + /* glsl */ `
      uniform vec4 uHole; uniform float uHoleOn;
      varying vec3 vW; varying vec3 vN; varying float vJ;
      void main(){
        vec3 w=(modelMatrix*vec4(position,1.)).xyz;
        float dist=length(w.xz-uCam.xz);
        vec3 N; float j; vec3 D=gerst(w.xz,uTime,N,j);
        float fade=1.-smoothstep(900.,2200.,dist);
        w+=D*fade; N=normalize(mix(vec3(0.,1.,0.),N,fade));
        if(uHoleOn>0.5){
          float hx=1.-smoothstep(uHole.w*0.78,uHole.w*0.9,abs(w.x-uHole.x));
          float hz=smoothstep(uHole.y,uHole.y+12.,w.z)*(1.-smoothstep(uHole.z-12.,uHole.z,w.z));
          w.y-=hx*hz*9.;
        }
        vW=w; vN=N; vJ=j;
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }`,
    fragmentShader: COMMON_GLSL + WATER_GLSL + /* glsl */ `
      uniform float uFoamK;
      varying vec3 vW; varying vec3 vN; varying float vJ;
      void main(){
        vec3 V=normalize(uCam-vW); float dist=length(uCam-vW);
        vec2 xz=vW.xz;
        float h=fbm3o(xz*0.22+vec2(uTime*0.35,uTime*0.6))*0.9 + vnoise(xz*1.1+vec2(-uTime*0.8,uTime*1.1))*0.18 + vnoise(xz*3.4+vec2(uTime*1.3,uTime*1.7))*0.05*(1.-smoothstep(10.,60.,dist));
        float df=1.-smoothstep(60.,420.,dist);
        float hf=fbm3o(xz*0.05+vec2(uTime*0.08,uTime*0.12))*2.2;
        vec3 N=normalize(mix(vN, perturbN(vN,vW,h*0.55*df + hf*(1.-df)), 0.9));
        // foam: crests (gerstner jacobian) broken by noise, plus long streaks of old foam drifting with the swell
        float n=fbm3o(xz*0.09+vec2(0.,-uTime*0.25));
        float crestF=smoothstep(0.5,0.3,vJ)*smoothstep(0.45,0.75,n)*0.7;
        float streak=smoothstep(0.66,0.86,fbm3o(vec2(xz.x*0.05,xz.y*0.018)+vec2(0.,-uTime*0.05)))*0.35;
        float lace=smoothstep(0.55,0.75,vnoise(xz*0.7+vec2(0.,-uTime*0.4)));
        float foam=clamp(crestF*0.9+streak*lace,0.,1.)*uFoamK*(0.35+0.65*df);
        float crest=clamp((vW.y+0.5)*0.35,0.,1.);
        vec3 col=waterShade(N,V,foam,0.,crest,0.025);
        col=applyFog(col,dist,-V);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), []);
  setPresetUniforms(mat.uniforms, p);
  const u = mat.uniforms; u.uTime.value = t; u.uAmp.value = amp; u.uCam.value.copy(camera.position); u.uFoamK.value = foam;
  if (hole) { u.uHole.value.set(hole.x, hole.z0, hole.z1, hole.halfW); u.uHoleOn.value = 1; } else u.uHoleOn.value = 0;
  const cx = center[0], cz = center[1]; // continuous recentre: an 8 m snap re-sampled the whole non-uniform grid and popped the sea
  return <mesh geometry={geo} material={mat} position={[cx, 0, cz]} frustumCulled={false} renderOrder={-5} />;
};

// ---------------------------------------------------------------- camera rig on eased splines + handheld drift
// pos/look: control points; s: 0..1 progress along the paths (ease it yourself); shake: metres of handheld drift
const _c = new Map<string, THREE.CatmullRomCurve3>();
const curve = (pts: V3[]) => { const k = JSON.stringify(pts); let c = _c.get(k); if (!c) { c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); _c.set(k, c); } return c; };
export const camAt = (pos: V3[], look: V3[], s: number, t: number, shake = 0.15) => {
  const sc = Math.min(1, Math.max(0, s)); const P = smoothOn(curve(pos), sc, 0.06); const L = smoothOn(curve(look), sc, 0.08); shake *= 0.7; // kernel-smoothed through the control points
  const n = (a: number, b: number, c: number) => Math.sin(t * a + c) * 0.6 + Math.sin(t * b + c * 2.3) * 0.4;
  P.x += n(0.71, 1.93, 0.3) * shake; P.y += n(0.83, 2.21, 1.1) * shake * 0.7; P.z += n(0.57, 1.67, 2.2) * shake * 0.5;
  L.x += n(0.63, 1.41, 3.1) * shake * 1.4; L.y += n(0.77, 1.79, 4.2) * shake;
  return {P, L};
};
export const CamRig: React.FC<{P: THREE.Vector3; L: THREE.Vector3; fov?: number; roll?: number; yaw?: number; far?: number}> = ({P, L, fov = 50, roll = 0, yaw = 0, far = 6000}) => {
  const {camera} = useThree(); const c = camera as THREE.PerspectiveCamera;
  c.position.copy(P); c.up.set(0, 1, 0); c.lookAt(L);
  if (yaw) c.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -yaw);
  if (roll) c.rotateZ(roll);
  if (c.fov !== fov || c.far !== far || c.near !== 0.3) { c.fov = fov; c.far = far; c.near = 0.3; }
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  return null;
};

// ---------------------------------------------------------------- easing helpers (physical feel)
export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smoother = (x: number) => { x = cl(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - cl(x), 3);
export const easeInCubic = (x: number) => Math.pow(cl(x), 3);
export const easeInOutCubic = (x: number) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
// damped spring step response (overshoot + settle), x in seconds since start
export const spring = (x: number, freq = 2.2, damp = 0.45) => { if (x <= 0) return 0; const w = freq * 2 * Math.PI; return 1 - Math.exp(-damp * w * x) * Math.cos(w * Math.sqrt(1 - damp * damp) * x); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const rng = (s: number) => () => { s = (s * 16807 + 11) % 2147483647; return (s % 100000) / 100000; };
