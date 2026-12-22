// Corner micro-labels: FIG number + scene name (top-left), topic (top-right), honesty line (bottom-left: "Illustration",
// "Not to scale", "Values illustrative"), a coordinate/scale/unit readout (bottom-right). JetBrains Mono 21 px, grey.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {MONO} from '../fonts';
export type MicroDef = {from: number; fig: string; name: string; note: string; readout?: string};
const st: React.CSSProperties = {position: 'absolute', fontFamily: MONO, fontSize: 21, letterSpacing: 2.5, color: '#8A93AA', textTransform: 'uppercase', textShadow: '0 2px 10px rgba(0,0,0,0.7)'};
export const MicroLabels: React.FC<{topic: string; items: MicroDef[]}> = ({topic, items}) => {
  const {fps} = useVideoConfig(); const t = useCurrentFrame() / fps;
  let cur = items[0]; for (const it of items) if (t >= it.from) cur = it;
  const o = interpolate(t - cur.from, [0, 0.4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{...st, left: 56, top: 132, opacity: o}}><span style={{color: '#3B82F6'}}>■</span>&nbsp;{cur.fig} · {cur.name}</div>
      <div style={{...st, right: 56, top: 132}}>{topic}</div>
      <div style={{...st, left: 56, bottom: 150, opacity: o}}>{cur.note}</div>
      {cur.readout && <div style={{...st, right: 56, bottom: 150, opacity: o}}>{cur.readout}</div>}
      {[[40, 112], [1040, 112]].map(([x, y], i) => (<div key={i} style={{position: 'absolute', left: x - (i ? 18 : 0), top: y, width: 18, height: 18, borderTop: '2px solid #2A3142', [i ? 'borderRight' : 'borderLeft']: '2px solid #2A3142'} as React.CSSProperties} />))}
    </AbsoluteFill>
  );
};
