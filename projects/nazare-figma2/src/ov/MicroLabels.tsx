import React from 'react';
import {AbsoluteFill, useCurrentFrame, interpolate} from 'remotion';
import {MONO} from '../fonts';
import {S, SK} from '../timeline';
// corner micro-labels per scene; bottom-left states what is illustrative
const L: Record<SK, [string, string, string]> = {
  s1: ['FIG.01', 'PRAIA DO NORTE', 'Illustration'],
  s2: ['FIG.02', 'SCALE', 'Illustration · Not to scale'],
  s3: ['FIG.03', 'NAZARÉ CANYON', 'Illustration · Not to scale'],
  s4: ['FIG.04', 'REFRACTION + FOCUS', 'Illustration · Not to scale'],
  s5: ['FIG.05', 'TOW-IN', 'Illustration'],
  s6: ['FIG.06', 'FORTE DE SÃO MIGUEL', 'Illustration'],
};
const st: React.CSSProperties = {position: 'absolute', fontFamily: MONO, fontSize: 21, letterSpacing: 2.5, color: '#8A93AA', textTransform: 'uppercase', textShadow: '0 2px 10px rgba(0,0,0,0.7)'};
export const MicroLabels: React.FC = () => {
  const t = useCurrentFrame() / 60;
  let k: SK = 's1';
  for (const key of Object.keys(S) as SK[]) if (t >= S[key][0]) k = key;
  const o = interpolate(t - S[k][0], [0, 0.4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const [fig, name, bl] = L[k];
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{...st, left: 56, top: 132, opacity: o}}><span style={{color: '#3B82F6'}}>■</span>&nbsp;{fig} · {name}</div>
      <div style={{...st, right: 56, top: 132}}>NAZARÉ · PORTUGAL</div>
      <div style={{...st, left: 56, bottom: 150, opacity: o}}>{bl}</div>
      <div style={{...st, right: 56, bottom: 150}}>39.60°N 9.07°W</div>
      {[[40, 112], [1040, 112]].map(([x, y], i) => (
        <div key={i} style={{position: 'absolute', left: x - (i ? 18 : 0), top: y, width: 18, height: 18, borderTop: '2px solid #2A3142', [i ? 'borderRight' : 'borderLeft']: '2px solid #2A3142'} as React.CSSProperties} />
      ))}
    </AbsoluteFill>
  );
};
