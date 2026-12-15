import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {useThree} from '@react-three/fiber';
import React, {useLayoutEffect, useMemo} from 'react';
// shared helpers for the R3F scenes
export const roundedRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
};
export const normalizeUV = (g: THREE.BufferGeometry, w: number, h: number) => {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = p.getY(i) / h + 0.5; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
};
// PMREM environment from RoomEnvironment (procedural, no downloaded textures)
export const Env: React.FC<{intensity?: number}> = ({intensity = 0.6}) => {
  const {gl, scene} = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = tex; (scene as any).environmentIntensity = intensity;
    return () => { tex.dispose(); pm.dispose(); };
  }, [gl, scene, intensity]);
  return null;
};
export const Setup: React.FC<{bg: string; fog?: [number, number]; exposure?: number}> = ({bg, fog, exposure = 1.0}) => {
  const {gl, scene} = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = exposure; gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.background = new THREE.Color(bg);
    if (fog) scene.fog = new THREE.Fog(bg, fog[0], fog[1]);
  }, [gl, scene, bg, fog, exposure]);
  return null;
};
export const CamRig: React.FC<{pos: [number, number, number]; look: [number, number, number]; fov?: number}> = ({pos, look, fov}) => {
  const {camera} = useThree();
  camera.position.set(...pos); camera.lookAt(...look);
  if (fov && (camera as THREE.PerspectiveCamera).fov !== fov) { (camera as THREE.PerspectiveCamera).fov = fov; camera.updateProjectionMatrix(); }
  return null;
};
// soft radial sprite texture (for steam / glow), generated in code
export const useRadialTex = (inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') => useMemo(() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}, [inner, outer]);
// glossy low-poly mannequin (no face)
export const mannequinMat = () => new THREE.MeshPhysicalMaterial({color: '#D9DEE8', roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12, flatShading: true});
export const torsoGeo = () => {
  const pts = [[0, -0.9], [0.36, -0.9], [0.38, -0.6], [0.36, -0.35], [0.44, 0.0], [0.52, 0.25], [0.6, 0.45], [0.58, 0.56], [0.42, 0.64], [0.2, 0.7], [0.13, 0.74], [0, 0.75]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 16); g.scale(1.05, 1, 0.55); return g;
};

// ---- GLB loading (CC0 models in public/), one parse per tab, render blocked until ready ----
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {staticFile, delayRender, continueRender} from 'remotion';
import {useState} from 'react';
const CACHE: Record<string, Promise<any>> = {};
export const loadGLB = (name: string) => {
  if (!CACHE[name]) CACHE[name] = new Promise((res, rej) => new GLTFLoader().load(staticFile(name), res, undefined, rej));
  return CACHE[name];
};
export const useGLB = (name: string) => {
  const [g, setG] = useState<any>(null);
  const [h] = useState(() => delayRender('glb ' + name, {timeoutInMilliseconds: 60000}));
  useLayoutEffect(() => { loadGLB(name).then((x) => { setG(x); continueRender(h); }).catch((e) => { console.error(e); continueRender(h); }); }, [name, h]);
  return g;
};
// rotate a bone about a WORLD axis (relative to its current pose); call parents first
const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion();
export const rotBoneWorld = (b: THREE.Object3D, axis: [number, number, number], ang: number) => {
  b.parent!.updateWorldMatrix(true, false);
  b.parent!.getWorldQuaternion(_pq);
  _q.setFromAxisAngle(new THREE.Vector3(...axis).normalize(), ang);
  // local' = parentW^-1 * q * parentW * local
  const inv = _pq.clone().invert();
  b.quaternion.premultiply(inv.multiply(_q).multiply(_pq));
  b.updateWorldMatrix(false, true);
};
// aim a bone so the segment bone -> tip (a descendant bone) points along a WORLD direction
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export const aimBone = (b: THREE.Object3D, tip: THREE.Object3D, dir: [number, number, number]) => {
  b.updateWorldMatrix(true, true);
  b.getWorldPosition(_a); tip.getWorldPosition(_b);
  const cur = _b.clone().sub(_a).normalize(); const tgt = new THREE.Vector3(...dir).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(cur, tgt);
  const pq = new THREE.Quaternion(); b.parent!.getWorldQuaternion(pq);
  b.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));
  b.updateWorldMatrix(false, true);
};
