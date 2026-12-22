// Deterministic particle field: dust motes, sparks, bubbles, chalk, steam. Every particle has a seeded spawn time,
// lifetime, origin and velocity; its state is a pure function of time, and its alpha follows lifeFade (fade in AND out:
// a sprite that appears or recycles at full alpha reads as a pop - the Nazare v2 bug).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lifeFade} from './motion';

type V3 = [number, number, number];
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

const VERT = /* glsl */`
attribute float aAlpha; attribute float aSize; varying float vA;
#include <fog_pars_vertex>
void main(){ vec4 mvPosition = modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize * (900.0 / -mvPosition.z); gl_Position = projectionMatrix * mvPosition; vA = aAlpha;
#include <fog_vertex>
}`;
const FRAG = /* glsl */`
uniform vec3 uColor; varying float vA;
#include <fog_pars_fragment>
void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); float a = smoothstep(0.5, 0.0, r); a *= a; gl_FragColor = vec4(uColor, a * vA);
#include <fog_fragment>
}`;

export type ParticleOpts = {
  count?: number; seed?: number; box?: [V3, V3];   // spawn volume [min, max]
  vel?: [V3, V3];                                   // velocity range per axis (m/s)
  gravity?: number; life?: [number, number]; size?: [number, number];
  color?: string; opacity?: number; additive?: boolean; swirl?: number;
};
export const Particles: React.FC<{t: number} & ParticleOpts> = ({t, count = 260, seed = 1, box = [[-3, 0, -3], [3, 3, 3]], vel = [[-0.03, 0.01, -0.03], [0.03, 0.06, 0.03]], gravity = 0, life = [4, 9], size = [0.008, 0.022], color = '#C9D8FF', opacity = 0.6, additive = true, swirl = 0.15}) => {
  const P = useMemo(() => { const r = rng(seed * 9301 + 7); return Array.from({length: count}, () => ({
    o: [0, 1, 2].map((k) => box[0][k] + (box[1][k] - box[0][k]) * r()) as V3, v: [0, 1, 2].map((k) => vel[0][k] + (vel[1][k] - vel[0][k]) * r()) as V3,
    life: life[0] + (life[1] - life[0]) * r(), off: r(), size: size[0] + (size[1] - size[0]) * r(), ph: r() * 6.28 })); }, [count, seed, JSON.stringify([box, vel, life, size])]);
  const {geo, mat} = useMemo(() => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(count), 1)); g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(count), 1));
    const m = new THREE.ShaderMaterial({vertexShader: VERT, fragmentShader: FRAG, uniforms: {...THREE.UniformsLib.fog, uColor: {value: new THREE.Color(color)}}, transparent: true, depthWrite: false, fog: true, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending});
    return {geo: g, mat: m};
  }, [count, color, additive]);
  const pos = geo.attributes.position as THREE.BufferAttribute, al = geo.attributes.aAlpha as THREE.BufferAttribute, sz = geo.attributes.aSize as THREE.BufferAttribute;
  P.forEach((p, i) => {
    const age = (t + p.off * p.life) % p.life; // continuous recycle; alpha is 0 at both ends of life so the wrap is invisible
    const sw = swirl * Math.sin(age * 0.7 + p.ph);
    pos.setXYZ(i, p.o[0] + p.v[0] * age + sw * 0.2, p.o[1] + p.v[1] * age - 0.5 * gravity * age * age, p.o[2] + p.v[2] * age + sw * 0.2 * Math.cos(p.ph));
    al.setX(i, lifeFade(age, p.life) * opacity); sz.setX(i, p.size);
  });
  pos.needsUpdate = al.needsUpdate = sz.needsUpdate = true; geo.computeBoundingSphere();
  return <points geometry={geo} material={mat} frustumCulled={false} />;
};
