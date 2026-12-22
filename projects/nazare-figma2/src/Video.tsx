import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, interpolate, Easing} from 'remotion';
import './fonts';
import {S, SK} from './timeline';
import {S1Hook} from './scenes/S1Hook';
import {S2Scale} from './scenes/S2Scale';
import {S3Canyon} from './scenes/S3Canyon';
import {S4Focus} from './scenes/S4Focus';
import {S5TowIn} from './scenes/S5TowIn';
import {S6Cliff} from './scenes/S6Cliff';
import {Grade} from './ov/Grade';
import {MicroLabels} from './ov/MicroLabels';
import {Cards} from './ov/Cards';
import {Captions} from './c/Captions';
const LIST: [SK, React.FC<{dur: number}>][] = [['s1', S1Hook], ['s2', S2Scale], ['s3', S3Canyon], ['s4', S4Focus], ['s5', S5TowIn], ['s6', S6Cliff]];
// motivated transitions at each boundary (PLAN): whip pan blur, fly-through into the water, light sweep, match cut on the peak, golden light sweep
type TK = 'whip' | 'dive' | 'sweep' | 'match' | 'gold';
const TR: {type: TK; h: number}[] = [{type: 'whip', h: 0.02}, {type: 'dive', h: 0.2}, {type: 'sweep', h: 0.4}, {type: 'match', h: 0.1}, {type: 'gold', h: 0.5}];
// lead-in skip per scene (fraction of the scene's own dur that is cut from its start)
const SKIP: Partial<Record<SK, number>> = {s3: 0.165};
const B = (i: number) => S[LIST[i][0]][1]; // boundary after scene i
const io = Easing.bezier(0.65, 0, 0.35, 1);
const k01 = (t: number, a: number, b: number, e = io) => interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e});
// style of scene i at global time t (incoming side from boundary i-1, outgoing side at boundary i)
const sceneStyle = (i: number, t: number): {style: React.CSSProperties; blur: number} => {
  let style: React.CSSProperties = {}; let blur = 0; const tr: string[] = [];
  if (i > 0) { // incoming
    const {type, h} = TR[i - 1]; const b = B(i - 1); const k = k01(t, b - h, b + h);
    if (type === 'whip') { // S1 whips right with its own blur; S2 opens mid-whip: blurred, sliding in and settling
      const kk = k01(t, b, b + 0.4, Easing.out(Easing.cubic)); style.opacity = t >= b ? 1 : 0; tr.push(`translateX(${(1 - kk) * 260}px) scale(${1 + 0.06 * (1 - kk)})`); blur = (1 - kk) * 80; }
    if (type === 'dive') { style.opacity = k01(t, b - h, b + h * 0.6); tr.push(`scale(${1.12 - 0.12 * k})`); }
    if (type === 'sweep' || type === 'gold') style.opacity = k;
    if (type === 'match') { style.opacity = t >= b ? 1 : 0; tr.push(`scale(${1.05 - 0.05 * k01(t, b, b + 0.5, Easing.out(Easing.cubic))})`); }
  }
  if (i < LIST.length - 1) { // outgoing
    const {type, h} = TR[i]; const b = B(i); const k = k01(t, b - h, b + h);
    
    if (type === 'dive') tr.push(`scale(${1 + 0.25 * k})`);
  }
  if (tr.length) style.transform = tr.join(' ');
  return {style, blur};
};
const Wrap: React.FC<{i: number; from: number; children: React.ReactNode}> = ({i, from, children}) => {
  const f = useCurrentFrame(); const t = (f + from) / 60;
  const {style, blur} = sceneStyle(i, t);
  return (
    <AbsoluteFill style={{...style, filter: blur > 0.5 ? `url(#whip${i})` : undefined}}>
      {blur > 0.5 && <svg width={0} height={0} style={{position: 'absolute'}}><filter id={`whip${i}`} x="-10%" y="0" width="120%" height="100%"><feGaussianBlur stdDeviation={`${blur.toFixed(1)} 0`} /></filter></svg>}
      {children}
    </AbsoluteFill>
  );
};
// overlay light effects at boundaries
const TransFX: React.FC = () => {
  const t = useCurrentFrame() / 60;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {TR.map(({type, h}, i) => {
        const b = B(i);
        if (t < b - h - 0.1 || t > b + h + 0.6) return null;
        if (type === 'dive' && false) { // breaking the surface (disabled: S3 has its own entry wash): bright aqua wash + bubbles rising
          const o = Math.sin(Math.PI * k01(t, b - h, b + h + 0.3, Easing.linear)) * 0.85;
          return (
            <AbsoluteFill key={i} style={{opacity: o, background: 'radial-gradient(ellipse 80% 55% at 50% 40%, rgba(190,240,255,0.95), rgba(40,140,190,0.55) 55%, rgba(5,30,50,0.2) 100%)'}}>
              {Array.from({length: 40}).map((_, j) => {
                const x = (j * 137.5) % 1080, sz = 6 + ((j * 53) % 22), sp = 900 + ((j * 71) % 700);
                const y = 1920 - ((t - (b - h)) * sp + (j * 211) % 1920) % 2100;
                return <div key={j} style={{position: 'absolute', left: x, top: y, width: sz, height: sz, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.8)', background: 'rgba(255,255,255,0.15)'}} />;
              })}
            </AbsoluteFill>
          );
        }
        if (type === 'sweep' || type === 'gold') { // diagonal light band crossing the frame
          const k = k01(t, b - h, b + h + 0.2);
          const col = type === 'gold' ? '255,200,120' : '150,200,255';
          return <AbsoluteFill key={i} style={{opacity: Math.sin(Math.PI * k) * 0.8, mixBlendMode: 'screen',
            background: `linear-gradient(115deg, rgba(${col},0) ${-40 + k * 140}%, rgba(${col},0.7) ${-25 + k * 140}%, rgba(${col},0) ${-10 + k * 140}%)`}} />;
        }
        if (type === 'match') { const o = interpolate(t, [b - 0.03, b, b + 0.18], [0, 0.75, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          return <AbsoluteFill key={i} style={{background: '#EAF6FF', opacity: o}} />; }
        return null;
      })}
    </AbsoluteFill>
  );
};
export const Video: React.FC = () => (
  <AbsoluteFill style={{background: '#0B0E14', overflow: 'hidden'}}>
    {LIST.map(([k, Comp], i) => {
      const a = i === 0 ? 0 : S[k][0] - TR[i - 1].h;
      const b = i === LIST.length - 1 ? S[k][1] : S[k][1] + TR[i].h;
      const from = Math.round(a * 60), dur = Math.round(b * 60) - from;
      return (
        <Sequence key={k} from={from} durationInFrames={dur} layout="none">
          <Wrap i={i} from={from}>{SKIP[k] ? (() => { const D = Math.round(dur / (1 - SKIP[k]!)); const X = D - dur;
            return <Sequence from={-X} durationInFrames={D} layout="none"><Comp dur={D} /></Sequence>; })() : <Comp dur={dur} />}</Wrap>
        </Sequence>
      );
    })}
    <TransFX />
    <Grade />
    <MicroLabels />
    <Cards />
    <Captions />
  </AbsoluteFill>
);
