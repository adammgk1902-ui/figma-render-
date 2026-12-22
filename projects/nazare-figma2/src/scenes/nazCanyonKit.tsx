// Shared kit for S3Canyon + S4Focus (Nazaré canyon mechanism). Self-contained: no external textures.
// World: x across the coast, z toward the open ocean (+z), beach waterline at z = BEACH_Z (-z side), surface y = 0.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';

export type V3 = [number, number, number];
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ss = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const eio = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const eout = (k: number) => 1 - Math.pow(1 - clamp(k), 3);
export const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
// damped spring step response (overshoot + settle), x in [0..], returns ~0 -> 1
export const spring = (x: number, zeta = 0.45, w = 9) => {
  if (x <= 0) return 0; const wd = w * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * w * x) * (Math.cos(wd * x) + (zeta * w / wd) * Math.sin(wd * x));
};

// ---------------- bathymetry ----------------
export const BEACH_Z = -70;
export const HEAD_Z = -50;
export const canyonX = (z: number) => -10 + 7 * Math.sin((z + 40) * 0.022);
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v) * 2 - 1;
};
export const fbm = (x: number, y: number) => vnoise(x, y) * 0.55 + vnoise(x * 2.03, y * 2.03) * 0.27 + vnoise(x * 4.1, y * 4.1) * 0.13;
export const canyonFactor = (x: number, z: number) => {
  const w = Math.max(4, 6 + 0.09 * (z - HEAD_Z));
  const u = Math.abs(x - canyonX(z)) / w;
  return (1 - ss(0.25, 1.45, u)) * Math.pow(ss(HEAD_Z - 2, HEAD_Z + 150, z), 0.6);
};
// seabed (or land) height at x,z
export const seabedY = (x: number, z: number) => {
  let y: number;
  if (z > BEACH_Z) y = -(1.2 + 0.105 * (z - BEACH_Z));
  else y = Math.min(5.5, 0.16 * (BEACH_Z - z)) + 1.2 * ss(BEACH_Z - 6, BEACH_Z - 40, z) * fbm(x * 0.06, z * 0.06);
  // gentle nearshore bar
  y += 0.5 * Math.exp(-Math.pow((z - (BEACH_Z + 9)) / 3.5, 2));
  const cf = canyonFactor(x, z);
  y -= 72 * cf;
  // walls: gullies + rough rock
  const wall = cf * (1 - cf) * 4;
  y += wall * 2.6 * Math.sin(z * 0.33 + 3 * fbm(x * 0.05, z * 0.05)) + 1.6 * fbm(x * 0.035, z * 0.035) + 2.2 * cf * fbm(x * 0.12 + 7, z * 0.12);
  // headland to the +x side of the beach
  const hd = Math.max(0, (x - 38) / 30) * ss(BEACH_Z + 8, BEACH_Z - 20, z);
  y += 24 * Math.pow(clamp(hd), 1.4) * (0.85 + 0.3 * fbm(x * 0.08, z * 0.08));
  return y;
};
export const depthAt = (x: number, z: number) => Math.max(0, -seabedY(x, z));

const cSand = new THREE.Color('#a8987a'), cShelf = new THREE.Color('#77715f'), cRock = new THREE.Color('#4b4f52'), cDeep = new THREE.Color('#2f3a40'), cDune = new THREE.Color('#d8c49a'), cCliff = new THREE.Color('#6a5d4f');
export const buildTerrain = (x0: number, x1: number, z0: number, z1: number, nx: number, nz: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position; const col = new Float32Array(p.count * 3); const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); const y = seabedY(x, z); p.setY(i, y);
    const e = 0.8; const sl = Math.hypot(seabedY(x + e, z) - seabedY(x - e, z), seabedY(x, z + e) - seabedY(x, z - e)) / (2 * e);
    const n = fbm(x * 0.06, z * 0.06) * 0.5 + 0.5;
    if (y > 0.3) { c.copy(cDune).lerp(cCliff, clamp(sl * 0.9 + (y > 8 ? 0.4 : 0))); }
    else { const d = -y; c.copy(cSand).lerp(cShelf, ss(2, 22, d)).lerp(cRock, ss(0.35, 1.1, sl)).lerp(cDeep, ss(30, 80, d)); }
    c.multiplyScalar(0.82 + 0.3 * n);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
};
// depth texture for water shading (R = depth/120)
export const DT_REGION: [number, number, number, number] = [-160, 160, -130, 200]; // x0,x1,z0,z1
export const buildDepthTex = (n = 256) => {
  const [x0, x1, z0, z1] = DT_REGION; const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, i / (n - 1)), z = lerp(z0, z1, j / (n - 1)); const d = depthAt(x, z); const k = (j * n + i) * 4;
    data[k] = Math.round(clamp(d / 120) * 255); data[k + 1] = seabedY(x, z) > 0 ? 255 : 0; data[k + 2] = 0; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
};

// ---------------- materials ----------------
const CAUSTIC_GLSL = `
float nzCaus(vec2 p, float t){ vec2 i=p; float c=1.0; float inten=0.005;
  for(int n=0;n<4;n++){ float tt=t*(1.0-(3.5/float(n+1))); i=p+vec2(cos(tt-i.x)+sin(tt+i.y), sin(tt-i.y)+cos(tt+i.x));
    c+=1.0/length(vec2(p.x/(sin(i.x+tt)/inten), p.y/(cos(i.y+tt)/inten))); }
  c/=4.0; c=1.17-pow(c,1.4); return pow(abs(c),8.0); }`;
// PBR seabed (MeshStandardMaterial) with caustics + underwater absorption injected
export const seabedMaterial = () => {
  const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.94, metalness: 0.0});
  const u = {uTime: {value: 0}, uCaus: {value: 1}, uAbs: {value: 1}};
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWP=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vWP; uniform float uTime,uCaus,uAbs;\n' + CAUSTIC_GLSL + `
      float nzH(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float nzN(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
        return mix(mix(nzH(i),nzH(i+vec2(1,0)),u.x), mix(nzH(i+vec2(0,1)),nzH(i+vec2(1,1)),u.x), u.y); }
      ` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nzA=nzN(vWP.xz*0.35)*0.65+nzN(vWP.xz*0.9)*0.35*step(vWP.y,0.0); diffuseColor.rgb *= 0.78+0.42*mix(nzA,nzN(vWP.xz*0.12),step(0.0,vWP.y));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float dep=clamp(-vWP.y,0.0,200.0); vec2 q=vWP.xz; float rs=(1.0-smoothstep(10.0,30.0,dep))*step(0.0,-vWP.y);
          vec2 d1=normalize(vec2(0.3,1.0)); float ph=dot(q,d1)*1.9+1.5*sin(q.x*0.21)+1.2*sin(q.y*0.17);
          vec2 g=d1*cos(ph)*0.26*rs;
          g+=(vec2(nzN(q*1.3),nzN(q*1.3+17.0))-0.5)*0.9*(1.0-rs*0.7);
          normal=normalize(normal+(viewMatrix*vec4(-g.x,0.0,-g.y,0.0)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float dep=clamp(-vWP.y,0.0,200.0);
        float cs=nzCaus(vWP.xz*0.16+vec2(3.0,1.0), uTime*0.55);
        totalEmissiveRadiance += vec3(0.75,0.95,1.0)*min(cs,3.0)*exp(-dep*0.05)*uCaus*diffuseColor.rgb*step(0.0,-vWP.y)*0.55;`)
      .replace('#include <fog_fragment>', `float dep2=clamp(-vWP.y,0.0,200.0);
        gl_FragColor.rgb *= mix(vec3(1.0), mix(vec3(0.62,0.86,0.92), vec3(0.42,0.66,0.78), clamp(dep2/70.0,0.0,1.0)), clamp(dep2*0.1,0.0,1.0)*uAbs) * mix(1.0, exp(-dep2*0.008), uAbs);
        #include <fog_fragment>`);
  };
  (m as any).nzU = u; m.customProgramCacheKey = () => 'nzSeabed';
  return m as THREE.MeshStandardMaterial & {nzU: typeof u};
};

// water surface height (shared JS <-> GLSL). Waves converge on F as arcs; peak = final stacked A-frame.
export type WaveState = {F: [number, number]; A: [number, number, number, number]; B: [number, number, number, number]; bA: number; bB: number; sig: number; pk: [number, number, number, number]; swell: number};
export const NO_WAVES: WaveState = {F: [0, 0], A: [0, 1, 50, 0], B: [0, 1, 50, 0], bA: 0, bB: 0, sig: 0.6, pk: [0, 14, 3, 10], swell: 1};
const ridgeJS = (x: number, z: number, W: number[], b: number, F: [number, number], sig: number) => {
  const dx = x - F[0], dz = z - F[1]; const r = Math.hypot(dx, dz); const dp = dx * W[0] + dz * W[1];
  const s = lerp(dp - W[2], r - W[2], b); const ang = Math.acos(clamp(dp / Math.max(r, 1e-3), -1, 1));
  const env = lerp(1, Math.exp(-Math.pow(ang / sig, 2)), ss(2, 12, r)); const w = s < 0 ? 3.2 : 7.5;
  return W[3] * env * Math.exp(-(s * s) / (w * w));
};
export const peakJS = (dx: number, sz0: number, pk: number[]) => {
  if (pk[0] <= 0) return 0; const s = sz0 - 0.012 * dx * dx; const lat = 1 / (1 + Math.pow(dx / pk[1], 2));
  const pr = s < 0 ? Math.pow(Math.max(0, 1 + s / pk[2]), 2.2) : Math.exp(-(s * s) / (pk[3] * pk[3]));
  return pk[0] * pr * lat;
};
export const surfaceH = (x: number, z: number, t: number, S: WaveState) => {
  const sw = S.swell * (0.35 * Math.sin(x * 0.05 + z * 0.21 - t * 1.3) + 0.22 * Math.sin(-x * 0.17 + z * 0.12 - t * 1.7) + 0.12 * Math.sin(x * 0.31 + z * 0.27 - t * 2.3));
  const pk = peakJS(x - S.F[0], z - S.F[1], S.pk);
  return sw + ridgeJS(x, z, S.A, S.bA, S.F, S.sig) + ridgeJS(x, z, S.B, S.bB, S.F, S.sig) + pk;
};
const H_GLSL = `
uniform float uT, uBA, uBB, uSig, uSwell, uLean; uniform vec2 uF; uniform vec4 uWA, uWB, uPk;
float ridge(vec2 p, vec4 W, float b){ vec2 d=p-uF; float r=length(d); float dp=dot(d,W.xy); float s=mix(dp-W.z, r-W.z, b);
  float ang=acos(clamp(dp/max(r,1e-3),-1.0,1.0)); float env=mix(1.0, exp(-pow(ang/uSig,2.0)), smoothstep(2.0,12.0,r)); float w = s<0.0 ? 3.2 : 7.5;
  return W.w*env*exp(-(s*s)/(w*w)); }
float pkH(vec2 p){ if(uPk.x<=0.0) return 0.0; vec2 d=p-uF; float s=d.y-0.012*d.x*d.x; float lat=1.0/(1.0+pow(d.x/uPk.y,2.0));
  float pr = s<0.0 ? pow(max(0.0,1.0+s/uPk.z),2.2) : exp(-(s*s)/(uPk.w*uPk.w)); return uPk.x*pr*lat; }
float sH(vec2 p){ float t=uT; float sw=uSwell*(0.35*sin(p.x*0.05+p.y*0.21-t*1.3)+0.22*sin(-p.x*0.17+p.y*0.12-t*1.7)+0.12*sin(p.x*0.31+p.y*0.27-t*2.3));
  return sw + ridge(p,uWA,uBA) + ridge(p,uWB,uBB) + pkH(p); }
float ripH(vec2 p){ float t=uT; return 0.06*sin(p.x*0.9+p.y*0.4-t*3.1)+0.05*sin(-p.x*0.5+p.y*1.1-t*2.7)+0.03*sin(p.x*1.7-p.y*1.3-t*4.0); }`;
export const waterMaterial = (depthTex: THREE.Texture) => {
  const [x0, x1, z0, z1] = DT_REGION;
  return new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: true, clipping: true,
    uniforms: {
      uT: {value: 0}, uLean: {value: 0}, uBA: {value: 0}, uBB: {value: 0}, uSig: {value: 0.6}, uSwell: {value: 1}, uF: {value: new THREE.Vector2()},
      uWA: {value: new THREE.Vector4(0, 1, 50, 0)}, uWB: {value: new THREE.Vector4(0, 1, 50, 0)}, uPk: {value: new THREE.Vector4(0, 14, 3, 10)},
      uDT: {value: depthTex}, uReg: {value: new THREE.Vector4(x0, x1, z0, z1)}, uSun: {value: new THREE.Vector3(0.3, 0.6, 0.7).normalize()},
      uFogC: {value: new THREE.Color('#9fb7c4')}, uFogD: {value: 0.002}, uFogCU: {value: new THREE.Color('#0b3a4a')}, uFogDU: {value: 0.008},
      uRip: {value: new THREE.Vector4(0, -70, 4, 18)}, uRipK: {value: 0}, uFoamK: {value: 1},
      uZen: {value: new THREE.Color('#2c4a66')}, uHor: {value: new THREE.Color('#b9c9d1')},
    },
    vertexShader: H_GLSL + `
      #include <clipping_planes_pars_vertex>
      varying vec3 vW; varying vec3 vN; varying float vH;
      vec3 dispP(vec2 p){ float h=sH(p); float k=pkH(p); float r=k/max(uPk.x,0.001); return vec3(p.x, h, p.y - uLean*k*r*r); }
      void main(){ vec4 w=modelMatrix*vec4(position,1.0); vec2 p=w.xz; vec3 P=dispP(p); w.xyz=P; vH=P.y;
        float e=0.5; vec3 dx=dispP(p+vec2(e,0.0))-dispP(p-vec2(e,0.0)); vec3 dz=dispP(p+vec2(0.0,e))-dispP(p-vec2(0.0,e));
        vN=normalize(cross(dz,dx)); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: H_GLSL + `
      float nzSh(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
      float nzS(vec2 q){ vec2 i=floor(q), f=fract(q); vec2 u=f*f*(3.0-2.0*f); return mix(mix(nzSh(i),nzSh(i+vec2(1,0)),u.x), mix(nzSh(i+vec2(0,1)),nzSh(i+vec2(1,1)),u.x), u.y); }
      uniform sampler2D uDT; uniform vec4 uReg, uRip; uniform vec3 uSun, uFogC, uFogCU, uZen, uHor; uniform float uFogD, uFogDU, uRipK, uFoamK;
      #include <clipping_planes_pars_fragment>
      varying vec3 vW; varying vec3 vN; varying float vH;
      void main(){
        #include <clipping_planes_fragment>
        float e=0.25; vec2 p=vW.xz; float rx=ripH(p+vec2(e,0.0))-ripH(p-vec2(e,0.0)); float rz=ripH(p+vec2(0.0,e))-ripH(p-vec2(0.0,e));
        vec3 n=normalize(vN+vec3(-rx,0.0,-rz)*1.6);
        vec3 V=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW);
        vec2 uv=vec2((p.x-uReg.x)/(uReg.y-uReg.x),(p.y-uReg.z)/(uReg.w-uReg.z)); vec4 dt=texture2D(uDT,uv); float dep=dt.r*120.0;
        if(gl_FrontFacing){
          float k=1.0-exp(-dep*0.055);
          vec3 wc=mix(vec3(0.16,0.58,0.60), vec3(0.015,0.07,0.15), k);
          // rip: sediment-laden channel
          vec2 rp=p-uRip.xy; float along=rp.y/uRip.w; float rip=exp(-pow(rp.x/(uRip.z*(1.0+along*1.2)),2.0))*smoothstep(-0.05,0.1,along)*(1.0-smoothstep(0.7,1.3,along));
          wc=mix(wc, vec3(0.36,0.33,0.24), rip*0.55*uRipK);
          float a=mix(0.42,0.95,1.0-exp(-dep*0.07));
          vec3 R=reflect(-V,n); vec3 sky=mix(uHor,uZen,clamp(R.y*1.4,0.0,1.0)); float fr=0.02+0.98*pow(1.0-max(dot(n,V),0.0),5.0);
          float sp=pow(max(dot(R,uSun),0.0),180.0)*2.5+pow(max(dot(R,uSun),0.0),18.0)*0.12;
          vec3 c=mix(wc,sky,fr)+vec3(1.0,0.95,0.85)*sp;
          // subsurface glow through thin crest of tall water
          float hk=clamp(vH/max(uPk.x,1.0),0.0,1.0); float tall=smoothstep(4.0,12.0,uPk.x);
          vec3 face=mix(vec3(0.02,0.14,0.20), vec3(0.10,0.50,0.48), smoothstep(0.35,0.92,hk));
          float back=pow(max(dot(-V,uSun),0.0),3.0); face+=vec3(0.10,0.45,0.38)*back*smoothstep(0.5,0.95,hk);
          float stk=nzS(vec2(p.x*0.55, vH*0.12 - uT*0.15))*0.6+nzS(vec2(p.x*1.7, vH*0.4+uT*0.3))*0.4;
          face*=0.82+0.36*stk; face=mix(face, vec3(0.80,0.90,0.92), smoothstep(0.7,0.95,stk)*smoothstep(0.55,0.95,hk)*0.35);
          c=mix(c, mix(face,sky,fr*0.6)+vec3(1.0,0.95,0.85)*sp, tall*smoothstep(0.08,0.3,hk));
          // foam: shore break + crest of tall peak
          float fn=0.5+0.5*sin(p.x*1.3+sin(p.y*0.9)*2.0)*sin(p.y*1.1+uT*0.7);
          float shore=(1.0-smoothstep(0.2,1.6,dep))*(1.0-dt.g)*fn;
          float crest=smoothstep(0.86,0.99,vH/max(uPk.x,0.001))*smoothstep(8.0,16.0,uPk.x)*(0.55+0.45*fn);
          float foam=clamp(shore*0.9+crest*1.2,0.0,1.0)*uFoamK;
          c=mix(c,vec3(0.93,0.96,0.97),foam); a=max(a,max(fr,foam));
          a=max(a, smoothstep(1.2,4.0,vH));
          float f=1.0-exp(-pow(dist*uFogD,2.0)); c=mix(c,uFogC,f);
          gl_FragColor=vec4(c,a);
        } else {
          // seen from below: Snell's window + total internal reflection
          vec3 nd=-n; float ci=dot(V,nd);
          float win=smoothstep(0.58,0.72,ci);
          vec3 tir=vec3(0.03,0.20,0.26);
          vec3 wcol=mix(vec3(0.45,0.80,0.88), vec3(0.85,0.98,1.0), pow(clamp((ci-0.66)/0.34,0.0,1.0),1.5));
          float sh=0.5+0.5*sin((p.x+p.y)*0.7+uT*2.0+rx*30.0); wcol*=0.85+0.3*sh;
          vec3 c=mix(tir,wcol,win);
          float f=1.0-exp(-pow(dist*uFogDU,2.0)); c=mix(c,uFogCU,f);
          gl_FragColor=vec4(c,0.97);
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
};
export const setWaves = (m: THREE.ShaderMaterial, S: WaveState, t: number, lean = 0) => {
  const u = m.uniforms; u.uLean.value = lean; u.uT.value = t; u.uF.value.set(S.F[0], S.F[1]); u.uWA.value.set(...S.A); u.uWB.value.set(...S.B);
  u.uBA.value = S.bA; u.uBB.value = S.bB; u.uSig.value = S.sig; u.uPk.value.set(...S.pk); u.uSwell.value = S.swell;
};

// sky dome
export const skyMaterial = (zen: string, hor: string, sun: V3) => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {cZ: {value: new THREE.Color(zen)}, cH: {value: new THREE.Color(hor)}, sD: {value: new THREE.Vector3(...sun).normalize()}, uO: {value: 1}},
  vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z=gl_Position.w; }',
  fragmentShader: `uniform vec3 cZ,cH,sD; uniform float uO; varying vec3 vW;
    void main(){ vec3 d=normalize(vW); float h=d.y; vec3 c=mix(cH,cZ,smoothstep(-0.02,0.6,h));
      float s=max(dot(d,sD),0.0); c+=vec3(1.0,0.92,0.78)*(pow(s,300.0)*1.2+pow(s,12.0)*0.18);
      float cl=sin(d.x*9.0+sin(d.z*7.0))*sin(d.z*6.0+d.x*3.0); c=mix(c,cH*1.05,smoothstep(0.3,1.0,cl)*0.15*smoothstep(0.0,0.3,h));
      gl_FragColor=vec4(c*uO,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

// glow point cloud: per-point size (world units), rgba; additive; supports clipping planes; distance fade
export const glowPointsMaterial = (fadeNear = 120, fadeFar = 320) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, clipping: true,
  uniforms: {uS: {value: 1000}, uFN: {value: fadeNear}, uFF: {value: fadeFar}},
  vertexShader: `#include <clipping_planes_pars_vertex>
    attribute float aS; attribute vec4 aC; varying vec4 vC; uniform float uS, uFN, uFF;
    void main(){ vec4 mvPosition=modelViewMatrix*vec4(position,1.0); gl_PointSize=clamp(aS*uS/-mvPosition.z,0.0,180.0);
      float f=1.0-smoothstep(uFN,uFF,-mvPosition.z); vC=vec4(aC.rgb,aC.a*f); gl_Position=projectionMatrix*mvPosition;
      #include <clipping_planes_vertex>
    }`,
  fragmentShader: `#include <clipping_planes_pars_fragment>
    varying vec4 vC; void main(){
      #include <clipping_planes_fragment>
      float d=length(gl_PointCoord-0.5)*2.0; float a=1.0-smoothstep(0.0,1.0,d); a=a*a; gl_FragColor=vec4(vC.rgb*vC.a*a,1.0); }`,
});
export const makePoints = (n: number) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  return g;
};
export const touch = (g: THREE.BufferGeometry) => { (g.attributes.position as THREE.BufferAttribute).needsUpdate = true; (g.attributes.aS as THREE.BufferAttribute).needsUpdate = true; (g.attributes.aC as THREE.BufferAttribute).needsUpdate = true; };
export const PtScale: React.FC<{m: THREE.ShaderMaterial[]; fov: number}> = ({m, fov}) => {
  const {gl} = useThree(); const v = new THREE.Vector2(); gl.getDrawingBufferSize(v);
  const s = (v.y / 2) / Math.tan((fov * Math.PI) / 360); m.forEach((x) => (x.uniforms.uS.value = s)); return null;
};

// ---------------- camera ----------------
// monotone cubic (Fritsch-Carlson) through (t_i, v_i): smooth timing along spline keys
export const monotone = (ts: number[], vs: number[], z0 = false, z1 = false) => {
  const n = ts.length; const d: number[] = []; const m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((vs[i + 1] - vs[i]) / (ts[i + 1] - ts[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  if (z0) m[0] = 0; if (z1) m[n - 1] = 0;
  return (t: number) => {
    if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1];
    let i = 0; while (t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], k = (t - ts[i]) / h, k2 = k * k, k3 = k2 * k;
    return (2 * k3 - 3 * k2 + 1) * vs[i] + (k3 - 2 * k2 + k) * h * m[i] + (-2 * k3 + 3 * k2) * vs[i + 1] + (k3 - k2) * h * m[i + 1];
  };
};
// camera track: positions + targets on CatmullRom splines, timed by keys with (optional) zero end-velocity
export const makeTrack = (keys: {t: number; pos: V3; look: V3}[], easeIn = false, easeOut = true) => {
  const pc = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.pos)), false, 'centripetal');
  const lc = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.look)), false, 'centripetal');
  const n = keys.length; const ts = keys.map((k) => k.t), us = keys.map((_, i) => i / (n - 1));
  const mono = monotone(ts, us, easeIn, easeOut);
  return (p: number) => { const u = clamp(mono(clamp(p, ts[0], ts[n - 1]))); return {pos: pc.getPoint(u), look: lc.getPoint(u)}; };
};
export const handheld = (t: number, amp = 0.25, seed = 0): V3 => [
  amp * (Math.sin(t * 0.71 + seed) * 0.6 + Math.sin(t * 1.93 + seed * 2.1) * 0.3 + Math.sin(t * 3.7 + seed) * 0.1),
  amp * (Math.sin(t * 0.53 + seed * 1.3) * 0.6 + Math.sin(t * 2.31 + seed) * 0.3 + Math.sin(t * 4.1) * 0.1),
  amp * (Math.sin(t * 0.61 + seed * 0.7) * 0.6 + Math.sin(t * 1.47 + seed) * 0.4),
];
// sets camera; up vector; shifts the image down by `shiftPx` (keeps caption band clear)
export const Cam: React.FC<{pos: THREE.Vector3; look: THREE.Vector3; up?: V3; fov: number; shiftPx?: number; roll?: number}> = ({pos, look, up = [0, 1, 0], fov, shiftPx = 0, roll = 0}) => {
  const {camera} = useThree(); const c = camera as THREE.PerspectiveCamera;
  c.up.set(...up).normalize(); c.position.copy(pos); c.lookAt(look); if (roll) c.rotateZ(roll);
  c.fov = fov; c.near = 0.1; c.far = 2000;
  if (shiftPx) c.setViewOffset(1080, 1920, 0, -shiftPx, 1080, 1920); else c.clearViewOffset();
  c.updateProjectionMatrix(); c.updateMatrixWorld();
  return null;
};
export const Setup: React.FC<{bg: string; fogCol: string; fogDen: number; exposure?: number}> = ({bg, fogCol, fogDen, exposure = 1}) => {
  const {gl, scene} = useThree();
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = exposure; gl.outputColorSpace = THREE.SRGBColorSpace; gl.localClippingEnabled = true; gl.shadowMap.enabled = false;
  if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color(); (scene.background as THREE.Color).set(bg);
  if (!(scene.fog instanceof THREE.FogExp2)) scene.fog = new THREE.FogExp2(fogCol, fogDen);
  (scene.fog as THREE.FogExp2).color.set(fogCol); (scene.fog as THREE.FogExp2).density = fogDen;
  return null;
};
export const radialTex = (stops: [number, string][]) => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export const useOnce = <T,>(f: () => T) => useMemo(f, []); // eslint-disable-line
// energy colour by local wave speed: slow shelf = amber, fast canyon = cyan
const cSlow = new THREE.Color('#FFB44E'), cFast = new THREE.Color('#5FE6FF'), _c = new THREE.Color();
export const speedColor = (k: number) => _c.copy(cSlow).lerp(cFast, clamp(k));
export const CYAN = new THREE.Color('#5FE6FF'), AMBER = new THREE.Color('#FFB44E');
// water plane with vertices packed densely around (cx,cz): resolves a steep local peak without a huge mesh
export const buildFocusedPlane = (cx: number, cz: number, S: number, n: number, pw = 2) => {
  const g = new THREE.BufferGeometry(); const pos = new Float32Array((n + 1) * (n + 1) * 3); const idx: number[] = [];
  const m = (u: number) => Math.sign(u) * Math.pow(Math.abs(u), pw) * S;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const k = (j * (n + 1) + i) * 3; pos[k] = cx + m(-1 + (2 * i) / n); pos[k + 1] = 0; pos[k + 2] = cz + m(-1 + (2 * j) / n);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, 0, cz), S * 2); return g;
};
