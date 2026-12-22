// Motivated transitions. Scenes overlap by each transition's length; this component positions every scene in time,
// styles the outgoing/incoming pair per frame, and draws the light effects on top. No hard cuts: a 'cut' kind exists
// only for a match on action where the frames line up exactly (and is still dressed with a 2-frame flash by 'match').
//
//   <Stitch scenes={[{comp: S_HeroObject, sec: 5}, ...]} trans={[{kind: 'whip', sec: 0.5}, ...]} />
//
// Catalog (pick per boundary in the scene-planning table, SYSTEM.md section 8):
//   whip  : horizontal whip pan with directional blur; outgoing exits left, incoming arrives from the right and settles
//   fly   : fly-through: outgoing pushes in (scale up + fade), incoming emerges from depth with radial streaks
//   match : match cut on shape/position + soft white flash (land the same silhouette at the same screen spot)
//   sweep : diagonal light band wipes across; crossfade under the brightest part of the band
//   focus : focus pull: outgoing defocuses, incoming racks into focus
import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, interpolate, Easing} from 'remotion';

export type TransKind = 'whip' | 'fly' | 'match' | 'sweep' | 'focus';
export type SceneDef = {comp: React.FC<{dur: number}>; sec: number; id?: string};
export type TransDef = {kind: TransKind; sec: number; color?: string};

const io = Easing.bezier(0.65, 0, 0.35, 1);
const k01 = (t: number, a: number, b: number, e: (x: number) => number = io) => interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e});

// boundary times (s) between scene i and i+1
export const boundaries = (scenes: SceneDef[]) => { const b: number[] = []; let acc = 0; scenes.forEach((s, i) => { acc += s.sec; if (i < scenes.length - 1) b.push(acc); }); return b; };
export const totalSec = (scenes: SceneDef[]) => scenes.reduce((a, s) => a + s.sec, 0);

const styleFor = (i: number, t: number, B: number[], T: TransDef[], n: number) => {
  const tr: string[] = []; let opacity = 1; let blurX = 0; let blur = 0;
  if (i > 0) { // incoming side of boundary i-1
    const {kind, sec} = T[i - 1]; const b = B[i - 1]; const h = sec / 2;
    if (kind === 'whip') { const k = k01(t, b, b + h * 1.6, Easing.out(Easing.cubic)); opacity = t >= b ? 1 : 0; tr.push(`translateX(${(1 - k) * 320}px)`); blurX = (1 - k) * 90; }
    if (kind === 'fly') { const k = k01(t, b - h * 0.4, b + h); opacity = k01(t, b - h * 0.4, b + h * 0.4); tr.push(`scale(${1.18 - 0.18 * k})`); }
    if (kind === 'match') { opacity = t >= b ? 1 : 0; tr.push(`scale(${1.035 - 0.035 * k01(t, b, b + 0.5, Easing.out(Easing.cubic))})`); }
    if (kind === 'sweep') opacity = k01(t, b - h * 0.5, b + h * 0.5);
    if (kind === 'focus') { opacity = k01(t, b - h * 0.35, b + h * 0.35); blur = (1 - k01(t, b - h * 0.2, b + h)) * 26; }
  }
  if (i < n - 1) { // outgoing side of boundary i
    const {kind, sec} = T[i]; const b = B[i]; const h = sec / 2;
    if (kind === 'whip') { const k = k01(t, b - h * 1.4, b, Easing.in(Easing.cubic)); tr.push(`translateX(${-k * 320}px)`); blurX = Math.max(blurX, k * 90); if (t >= b) opacity = 0; }
    if (kind === 'fly') { const k = k01(t, b - h, b + h * 0.4, Easing.in(Easing.quad)); tr.push(`scale(${1 + 0.7 * k})`); }
    if (kind === 'match' && t >= b) opacity = 0;
    if (kind === 'focus') blur = Math.max(blur, k01(t, b - h, b + h * 0.2) * 26);
  }
  return {opacity, transform: tr.join(' ') || undefined, blurX, blur};
};

const Wrap: React.FC<{i: number; from: number; B: number[]; T: TransDef[]; n: number; children: React.ReactNode}> = ({i, from, B, T, n, children}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = (f + from) / fps;
  const s = styleFor(i, t, B, T, n); const fid = `tx${i}`;
  const filters = [s.blurX > 0.5 ? `url(#${fid})` : '', s.blur > 0.3 ? `blur(${s.blur.toFixed(1)}px)` : ''].filter(Boolean).join(' ');
  return (
    <AbsoluteFill style={{opacity: s.opacity, transform: s.transform, filter: filters || undefined}}>
      {s.blurX > 0.5 && <svg width={0} height={0} style={{position: 'absolute'}}><filter id={fid} x="-15%" y="0" width="130%" height="100%"><feGaussianBlur stdDeviation={`${s.blurX.toFixed(1)} 0`} /></filter></svg>}
      {children}
    </AbsoluteFill>
  );
};

// light effects drawn above the scenes at each boundary
const FX: React.FC<{B: number[]; T: TransDef[]}> = ({B, T}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {T.map((tr, i) => {
        const b = B[i]; const h = tr.sec / 2; if (t < b - h - 0.2 || t > b + h + 0.6) return null;
        if (tr.kind === 'sweep') { const k = k01(t, b - h, b + h + 0.15); const c = tr.color ?? '150,200,255';
          return <AbsoluteFill key={i} style={{opacity: Math.sin(Math.PI * k) * 0.85, mixBlendMode: 'screen', background: `linear-gradient(115deg, rgba(${c},0) ${-40 + k * 140}%, rgba(${c},0.75) ${-25 + k * 140}%, rgba(${c},0) ${-10 + k * 140}%)`}} />; }
        if (tr.kind === 'match') { const o = interpolate(t, [b - 0.03, b, b + 0.2], [0, 0.7, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          return <AbsoluteFill key={i} style={{background: '#EAF3FF', opacity: o}} />; }
        if (tr.kind === 'fly') { const o = Math.sin(Math.PI * k01(t, b - h, b + h, Easing.linear)) * 0.55;
          return <AbsoluteFill key={i} style={{opacity: o, mixBlendMode: 'screen', background: 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(170,200,255,0) 0deg, rgba(170,200,255,0.22) 1.2deg, rgba(170,200,255,0) 3deg)', maskImage: 'radial-gradient(circle at 50% 50%, transparent 18%, black 70%)', WebkitMaskImage: 'radial-gradient(circle at 50% 50%, transparent 18%, black 70%)'}} />; }
        if (tr.kind === 'whip') { const o = Math.sin(Math.PI * k01(t, b - h, b + h, Easing.linear)) * 0.18;
          return <AbsoluteFill key={i} style={{opacity: o, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(200,220,255,0.6), rgba(255,255,255,0))'}} />; }
        return null;
      })}
    </AbsoluteFill>
  );
};

export const Stitch: React.FC<{scenes: SceneDef[]; trans: TransDef[]}> = ({scenes, trans}) => {
  const {fps} = useVideoConfig(); const B = boundaries(scenes); const n = scenes.length; let acc = 0;
  return (
    <AbsoluteFill style={{background: '#0B0E14', overflow: 'hidden'}}>
      {scenes.map((s, i) => {
        const a = acc - (i > 0 ? trans[i - 1].sec / 2 : 0); acc += s.sec; const b = acc + (i < n - 1 ? trans[i].sec / 2 : 0);
        const from = Math.round(a * fps), dur = Math.round(b * fps) - from; const C = s.comp;
        return <Sequence key={i} from={from} durationInFrames={dur} layout="none"><Wrap i={i} from={from} B={B} T={trans} n={n}><C dur={dur} /></Wrap></Sequence>;
      })}
      <FX B={B} T={trans} />
    </AbsoluteFill>
  );
};
