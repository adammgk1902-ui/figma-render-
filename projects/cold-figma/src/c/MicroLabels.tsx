import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {MONO} from '../fonts';
import {S} from '../timeline';
const FIG: [number, string, string][] = [
  [S.hook[0], 'FIG.01', 'IMMERSION'],
  [S.shower[0], 'FIG.02', 'EVERYDAY SCALE'],
  [S.zoom[0], 'FIG.03', 'INSIDE THE SKIN'],
  [S.back[0], 'FIG.04', 'BROWN FAT'],
  [S.back[0] + 1.8, 'FIG.05', 'HORMONES'],
  [S.trial[0], 'FIG.06', 'SHOWER TRIAL'],
  [S.limits[0], 'FIG.07', 'LIMITS'],
  [S.safety[0], 'FIG.08', 'SAFETY'],
  [S.cta[0], 'FIG.09', 'SHARE'],
];
const st: React.CSSProperties = {position: 'absolute', fontFamily: MONO, fontSize: 21, letterSpacing: 2.5, color: '#7C849A', textTransform: 'uppercase'};
export const MicroLabels: React.FC<{bottomLeft?: string; bottomRight?: string}> = ({bottomLeft, bottomRight}) => {
  const t = useCurrentFrame() / 60;
  let cur = FIG[0];
  for (const x of FIG) if (t >= x[0]) cur = x;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{...st, left: 56, top: 132}}><span style={{color: '#3B82F6'}}>■</span>&nbsp;{cur[1]} · {cur[2]}</div>
      <div style={{...st, right: 56, top: 132}}>COLD WATER EXPOSURE</div>
      {bottomLeft && <div style={{...st, left: 56, bottom: 150}}>{bottomLeft}</div>}
      {bottomRight && <div style={{...st, right: 56, bottom: 150}}>{bottomRight}</div>}
      {[[40, 112], [1040, 112]].map(([x, y], i) => (
        <div key={i} style={{position: 'absolute', left: x - (i ? 18 : 0), top: y, width: 18, height: 18, borderTop: '2px solid #2A3142', [i ? 'borderRight' : 'borderLeft']: '2px solid #2A3142'} as React.CSSProperties} />
      ))}
    </AbsoluteFill>
  );
};
