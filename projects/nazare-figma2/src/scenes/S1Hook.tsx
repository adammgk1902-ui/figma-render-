// S1 · HOOK (Nazaré). Visuals only: no text, no audio. Duration-agnostic: everything keys off u = frame/(dur-1) and sec = frame/fps.
// Low, fast dolly over the dark Atlantic toward a towering wave rising behind the red lighthouse of the Forte de São Miguel
// Arcanjo; a tiny tow-surfer (CC0 body, black wetsuit) carves across the face. The camera decelerates and cranes up as the
// wave stands up and the lip starts to pitch, then whips right (accelerating yaw + horizontal directional blur) into S2.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Atmosphere, Ocean, CamRig, camAt, cl, sm, smoother, mix, rng, V3} from '../kit/Ocean';
import {BigWave, WaveProps, facePoint, Puffs, Puff} from '../kit/BigWave';
import {Coast} from '../kit/Coast';
import {Surfer} from '../kit/People';
import {speedTimer, ramp, pathTab, tabP, tabN} from '../kit/motion';

const PRESET = 'storm' as const;
const COAST: V3 = [-60, 0, 10];
const POS: V3[] = [[-44, 3.4, 330], [-26, 3.6, 240], [4, 4.3, 160], [50, 6.5, 120], [105, 7.5, 112]];
const LOOK: V3[] = [[-30, 15, -60], [-8, 16, -60], [10, 18, -58], [14, 21, -52], [8, 21, -50]];
const WHIP0 = 0.86; // whip pan starts here (fraction of dur)
const yawAt = (u: number) => 1.3 * Math.pow(cl((u - WHIP0) / (1 - WHIP0)), 2.6);
const pathS = speedTimer((u) => (0.3 + 0.7 * ramp(0, 0.08, u, 'sine.out')) * Math.pow(1 - cl(u / 0.9), 1.1)); // GSAP-eased launch, inertial deceleration into the crane

export const waveS1 = (u: number, sec: number, dur: number): WaveProps => ({
  preset: PRESET, t: 30 + sec, height: 26, width: 230, progress: 0.18 + 0.5 * smoother(cl(u / 0.97)), position: [25, 0, -80], travel: 55, rate: 0.6 / (dur / 60), sprayBright: 0.62,
});

export const S1Hook: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  const u = cl(f / Math.max(1, dur - 1)); const sec = f / fps;
  const wp = waveS1(u, sec, dur);
  const {P, L} = camAt(POS, LOOK, pathS(u), sec, 0.22 + 0.25 * sm(0.5, 0.85, u));
  const yaw = yawAt(u); const yawRate = (yawAt(cl((f + 1) / Math.max(1, dur - 1))) - yaw); // rad per frame
  const fov = mix(33, 37, sm(0.45, 0.9, u));
  const hfov = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (1080 / 1920));
  const blur = Math.min(90, (yawRate / hfov) * 1080 * 0.55);

  // tiny surfer riding right across the face, dropping slightly; spray trail from earlier positions
  // v3: continuous facePoint sampled once into a Gaussian-smoothed path table (no per-frame snapping on the rebuilt mesh)
  const Ts = Math.max(1, dur - 1) / fps;
  const tb = pathTab('s1surf' + dur, Ts, (sc) => { const uu = sc / Ts; const w = waveS1(uu, sc, dur); return facePoint(w, mix(-22, 30, uu), mix(0.62, 0.34, uu)); });
  const ride = (uu: number) => ({p: tabP(tb, uu * Ts, 0.08), n: tabN(tb, uu * Ts, 0.2)});
  const fp = ride(u);
  const tilt = Math.atan2(fp.n.z, fp.n.y);
  const trail = useMemo(() => { const r = rng(9); return Array.from({length: 26}, (_, i) => ({lag: (i + 1) * 0.0045, r1: r(), r2: r(), rot: r() * 6, tile: Math.floor(r() * 4)})); }, []);
  const sp: Puff[] = [];
  if (u > 0.04) for (const q of trail) {
    const uu = u - q.lag; if (uu < 0) continue; const p = ride(uu); const age = q.lag * (dur - 1) / fps;
    sp.push({x: p.p.x + (q.r1 - 0.5) * 1.5, y: p.p.y + 0.6 + age * 3.5 * q.r2, z: p.p.z + p.n.z * 0.8, size: 0.5 + age * 2, a: 0.3 * sm(0, 0.01, q.lag) * Math.pow(1 - q.lag / 0.12, 1.5), rot: q.rot + age * 0.4, tile: q.tile});
  }
  // low sea-spray haze over the water near the camera path (parallax depth while flying fast)
  const haze = useMemo(() => { const r = rng(31); return Array.from({length: 34}, () => ({x: -60 + r() * 120, z: 60 + r() * 360, y: 1.2 + r() * 4, s: 8 + r() * 16, a: 0.08 + r() * 0.12, rot: r() * 6, tile: Math.floor(r() * 4), v: 1 + r() * 2})); }, []);
  for (const h of haze) sp.push({x: h.x - sec * h.v * 2, y: h.y, z: h.z, size: h.s, a: h.a * sm(8, 30, Math.hypot(h.x - P.x, h.z - P.z)), rot: h.rot, tile: h.tile});

  return (
    <AbsoluteFill style={{background: '#0B0E14', overflow: 'hidden'}}>
      <svg width="0" height="0" style={{position: 'absolute'}}>
        <filter id="s1whip" x="-5%" y="0" width="110%" height="100%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation={`${blur.toFixed(2)} 0`} edgeMode="duplicate" />
        </filter>
      </svg>
      <AbsoluteFill style={{filter: blur > 0.4 ? 'url(#s1whip)' : undefined, transform: blur > 0.4 ? `scale(${1 + Math.min(0.06, blur / 1200)})` : undefined}}>
        <ThreeCanvas width={1080} height={1920} gl={{antialias: true}}>
          <Atmosphere preset={PRESET} t={sec + 30} />
          <CamRig P={P} L={L} fov={fov} yaw={yaw} roll={-0.07 * sm(WHIP0, 1, u)} />
          <Ocean preset={PRESET} t={sec + 30} center={[P.x, P.z]} amp={1.15} />
          <BigWave {...wp} />
          <Coast position={COAST} lanternGlow={0.3} />
          <Surfer position={[fp.p.x + fp.n.x * 0.15, fp.p.y + fp.n.y * 0.15, fp.p.z + fp.n.z * 0.15]} rotation={[tilt, -0.35, 0]} />
          <Puffs preset={PRESET} puffs={sp} max={200} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(5,8,12,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};
