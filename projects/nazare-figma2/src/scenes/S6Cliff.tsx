// S6 · CTA (Nazaré). Visuals only: no text, no audio. Duration-agnostic (u = frame/(dur-1), sec = frame/fps).
// Golden hour. We open close on the giant wave as its lip detonates into a whitewater explosion (backlit, sun behind it),
// then a long slow pull-back and crane up past drifting spray to the headland: the Forte de São Miguel Arcanjo, its red
// lighthouse (lantern warming on) and a crowd of spectators in silhouette on the parapet and cliff edge watching the sea.
// The last ~25% settles into a calm, near-static wide for the CTA overlay.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Atmosphere, Ocean, CamRig, camAt, cl, sm, smoother, mix, rng, V3} from '../kit/Ocean';
import {BigWave, WaveProps, Puffs, Puff} from '../kit/BigWave';
import {Coast, FORT_Y} from '../kit/Coast';
import {Spectator} from '../kit/People';
import {speedTimer, ramp} from '../kit/motion';

const PRESET = 'golden' as const;
const COAST: V3 = [-45, 0, 40];
const WAVE: V3 = [25, 0, -80];
const POS: V3[] = [[58, 9, 10], [30, 24, 62], [-30, 50, 110], [-100, 80, 124], [-144, 95, 118]];
const LOOK: V3[] = [[24, 15, -56], [18, 13, -58], [10, 11, -50], [3, 10, -36], [0, 10, -30]];
const pathS = speedTimer((u) => ramp(0, 0.3, u, 'sine.inOut') * (1 - ramp(0.4, 0.86, u, 'sine.inOut')) + 0.015 * (1 - ramp(0.8, 1, u, 'sine.inOut'))); // GSAP sine.inOut: slow in, long glide, soft settle

type Spec = {p: V3; r: number; m: 'm1' | 'f1'; pose: 'stand' | 'point' | 'phone' | 'armsCrossed'; s: number; ph: number};
export const S6Cliff: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  const u = cl(f / Math.max(1, dur - 1)); const sec = f / fps;
  const wp: WaveProps = {preset: PRESET, t: 60 + sec, height: 26, progress: 0.72 + 0.28 * u, position: WAVE, travel: 30, rate: 0.28 / (dur / fps)};
  const {P, L} = camAt(POS, LOOK, pathS(u), sec, 0.18 * (1 - 0.7 * sm(0.75, 1, u)));
  const fov = mix(44, 40, sm(0, 0.8, u));

  // spectators (world coords): along the fort's south parapet + the cliff edge west of the fort, facing the wave
  const crowd = useMemo<Spec[]>(() => {
    const r = rng(606); const out: Spec[] = []; const poses: Spec['pose'][] = ['stand', 'stand', 'phone', 'point', 'armsCrossed', 'stand'];
    const face = (x: number, z: number) => Math.atan2(WAVE[0] - x, WAVE[2] - z);
    // fort: south parapet walk (local x -10..-31) and the seaward tip around the lighthouse; wall-walk level FORT_Y+8
    for (let i = 0; i < 9; i++) { const k = (i + r() * 0.6) / 9; const lx = mix(-10, -31, k), lz = mix(-13.6, -15.0, k) + r() * 0.7; const x = COAST[0] + lx, z = COAST[2] + lz;
      out.push({p: [x, FORT_Y + 8.02, z], r: face(x, z) + (r() - 0.5) * 0.5, m: r() < 0.45 ? 'f1' : 'm1', pose: poses[Math.floor(r() * poses.length)], s: 0.94 + r() * 0.12, ph: r() * 6}); }
    for (let i = 0; i < 7; i++) { const lx = -3.5 - r() * 9, lz = -11 + i * 3.1 + r(); if (Math.abs(lx + 7) < 2.6 && Math.abs(lz - 1) < 2.6) continue; const x = COAST[0] + lx, z = COAST[2] + lz;
      out.push({p: [x, FORT_Y + 8.02, z], r: face(x, z) + (r() - 0.5) * 0.4, m: r() < 0.5 ? 'f1' : 'm1', pose: poses[Math.floor(r() * poses.length)], s: 0.94 + r() * 0.12, ph: r() * 6}); }
    return out;
  }, []);

  // drifting golden spray / sea mist through the frame (wind toward -X+Z), plus mist hanging over the impact zone
  const drift = useMemo(() => { const r = rng(88); return Array.from({length: 60}, () => ({x: -60 + r() * 130, y: 2 + r() * 40, z: -60 + r() * 150, s: 10 + r() * 26, a: 0.05 + r() * 0.1, rot: r() * 6, tile: Math.floor(r() * 4), v: 1.5 + r() * 2.5})); }, []);
  const sp: Puff[] = drift.map((d) => ({x: d.x - sec * d.v, y: d.y + sec * 0.6, z: d.z + sec * d.v * 0.4, size: d.s, a: d.a * sm(10, 35, Math.hypot(d.x - P.x, d.y - P.y, d.z - P.z)), rot: d.rot + sec * 0.02, tile: d.tile}));

  return (
    <AbsoluteFill style={{background: '#0B0E14', overflow: 'hidden'}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true}}>
        <Atmosphere preset={PRESET} t={60 + sec} />
        <CamRig P={P} L={L} fov={fov} />
        <Ocean preset={PRESET} t={60 + sec} center={[P.x, P.z]} amp={1.0} />
        <BigWave {...wp} />
        <Coast position={COAST} lanternGlow={0.25 + 0.6 * sm(0.3, 0.9, u)} />
        {crowd.map((c, i) => <Spectator key={i} model={c.m} pose={c.pose} position={c.p} rotation={[0, c.r, 0]} scale={c.s} sway={0.015 * Math.sin(sec * 1.1 + c.ph)} />)}
        <Puffs preset={PRESET} puffs={sp} max={80} />
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, rgba(0,0,0,0) 55%, rgba(12,8,6,0.5) 100%)'}} />
    </AbsoluteFill>
  );
};
