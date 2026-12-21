import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {MONO} from '../fonts';
import {S} from '../timeline';
const FIG: [number, string, string][] = [
  [0, 'FIG.01', 'THE DAY'],
  [S.intro[0], 'FIG.02', 'PATH OF THE DAY'],
  [S.a1[0], 'FIG.03', 'PATH · 01'],
  [S.trumpet[0], 'FIG.04', 'THE TRUMPET'],
  [S.a2[0], 'FIG.05', 'PATH · 02'],
  [S.rise[0], 'FIG.06', 'RESURRECTION'],
  [S.a3[0], 'FIG.07', 'PATH · 03'],
  [S.books[0], 'FIG.08', 'THE RECORDS'],
  [S.a4[0], 'FIG.09', 'PATH · 04'],
  [S.scale[0], 'FIG.10', 'THE SCALE'],
  [S.a5[0], 'FIG.11', 'PATH · 05'],
  [S.bridge[0], 'FIG.12', 'THE BRIDGE'],
  [S.pass[0], 'FIG.13', 'THE CROSSING'],
  [S.save[0], 'FIG.14', 'HIS PRAYER'],
  [S.dhikr[0], 'FIG.15', 'HEAVY IN THE BALANCE'],
  [S.today[0], 'FIG.16', 'TODAY'],
  [S.cta[0], 'FIG.17', 'SHARE'],
  [S.loop[0], 'FIG.01', 'THE DAY'],
];
const st: React.CSSProperties = {position: 'absolute', fontFamily: MONO, fontSize: 21, letterSpacing: 2.5, color: '#7C849A', textTransform: 'uppercase'};
export const MicroLabels: React.FC<{bottomLeft?: string; bottomRight?: string}> = ({bottomLeft, bottomRight}) => {
  const t = useCurrentFrame() / 60;
  let cur = FIG[0];
  for (const x of FIG) if (t >= x[0]) cur = x;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{...st, left: 56, top: 132}}><span style={{color: '#3B82F6'}}>■</span>&nbsp;{cur[1]} · {cur[2]}</div>
      <div style={{...st, right: 56, top: 132}}>YAWM AL-QIYAMAH</div>
      {bottomLeft && <div style={{...st, left: 56, bottom: 120}}>{bottomLeft}</div>}
      {bottomRight && <div style={{...st, right: 56, bottom: 120, textAlign: 'right'}}>{bottomRight}</div>}
      {[[40, 112], [1040, 112]].map(([x, y], i) => (
        <div key={i} style={{position: 'absolute', left: x - (i ? 18 : 0), top: y, width: 18, height: 18, borderTop: '2px solid #2A3142', [i ? 'borderRight' : 'borderLeft']: '2px solid #2A3142'} as React.CSSProperties} />
      ))}
    </AbsoluteFill>
  );
};
