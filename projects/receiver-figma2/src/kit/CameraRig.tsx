// Camera grammar in code. A shot = a TRACK (keyed spline timed by arc length, kit/motion timedArcTrack) read at an
// eased progress, plus low-amplitude handheld drift, plus an optional fov (dolly-zoom / focus) curve.
// The SAME pure function drives the R3F camera and the 2D label projection, so labels never swim.
import React from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {timedArcTrack, noise1, ease} from './motion';

export type V3 = [number, number, number];
export type CamKey = {t: number; pos: V3; look: V3};
export type Shot = {track: ReturnType<typeof timedArcTrack>; fov?: (p: number) => number; handheld?: number; roll?: (p: number) => number; seed?: number};
export type CamState = {pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number};

// keys at normalised times t in [0,1]; easeIn/easeOut = zero speed at the ends (set false where a transition carries the motion)
export const shot = (k: CamKey[], o: {easeIn?: boolean; easeOut?: boolean; fov?: (p: number) => number; handheld?: number; roll?: (p: number) => number; seed?: number} = {}): Shot =>
  ({track: timedArcTrack(k, o.easeIn ?? true, o.easeOut ?? true), fov: o.fov, handheld: o.handheld ?? 1, roll: o.roll, seed: o.seed ?? 0});

// orbit keys around a centre: angles in radians (0 = camera on +Z), heights in metres
export const orbitKeys = (c: V3, r0: number, r1: number, a0: number, a1: number, h0: number, h1: number, look: V3 = c, n = 6): CamKey[] =>
  Array.from({length: n}, (_, i) => { const u = i / (n - 1); const s = ease('sine.inOut')(u); const a = a0 + (a1 - a0) * u; const r = r0 + (r1 - r0) * s;
    return {t: u, pos: [c[0] + Math.sin(a) * r, c[1] + h0 + (h1 - h0) * s, c[2] + Math.cos(a) * r] as V3, look}; });

// camera at progress p (0..1) and absolute time tSec (for the handheld noise, so it keeps moving on holds)
export const camAt = (s: Shot, p: number, tSec: number): CamState => {
  const {pos, look} = s.track(p);
  const dist = pos.distanceTo(look); const a = 0.006 * (s.handheld ?? 1) * Math.max(0.6, Math.min(4, dist));
  const sd = s.seed ?? 0;
  pos.x += a * noise1(tSec * 0.9, sd + 1); pos.y += a * 0.8 * noise1(tSec * 0.8, sd + 2); pos.z += a * 0.5 * noise1(tSec * 0.7, sd + 3);
  look.x += a * 0.5 * noise1(tSec * 0.6, sd + 4); look.y += a * 0.5 * noise1(tSec * 0.65, sd + 5);
  return {pos, look, fov: s.fov ? s.fov(p) : 35, roll: (s.roll ? s.roll(p) : 0) + 0.004 * (s.handheld ?? 1) * noise1(tSec * 0.5, sd + 6)};
};

// apply inside <ThreeCanvas>
export const CameraRig: React.FC<{state: CamState; near?: number; far?: number}> = ({state, near = 0.05, far = 200}) => {
  const {camera} = useThree(); const cam = camera as THREE.PerspectiveCamera;
  cam.position.copy(state.pos); cam.up.set(Math.sin(state.roll), Math.cos(state.roll), 0); cam.lookAt(state.look);
  if (cam.fov !== state.fov || cam.near !== near || cam.far !== far) { cam.fov = state.fov; cam.near = near; cam.far = far; cam.updateProjectionMatrix(); }
  return null;
};

// project a world point to 1080x1920 screen pixels with the same camera (for 2D labels/cards that point at 3D things)
export const project = (state: CamState, world: V3 | THREE.Vector3, W = 1080, H = 1920) => {
  const cam = new THREE.PerspectiveCamera(state.fov, W / H, 0.05, 200);
  cam.position.copy(state.pos); cam.up.set(Math.sin(state.roll), Math.cos(state.roll), 0); cam.lookAt(state.look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const v = Array.isArray(world) ? new THREE.Vector3(...world) : world.clone(); v.project(cam);
  return {x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, behind: v.z > 1};
};
