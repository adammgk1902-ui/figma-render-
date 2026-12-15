import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {MONO} from '../fonts';
import {S} from '../timeline';
const FIG: [number, string, string][] = [
  [0, 'FIG.01', 'THE EXAMPLE'],
  [S.tiny[0], 'FIG.02', 'DOZENS OF TINY ACTS'],
  [S.verse[0], 'FIG.03', 'THE EXCELLENT PATTERN'],
  [S.anchorHeart[0], 'FIG.04', 'HABIT MAP · THE CENTER'],
  [S.eat[0], 'FIG.05', 'AT THE TABLE'],
  [S.anchorPeople[0], 'FIG.06', 'HABIT MAP · PEOPLE'],
  [S.road[0], 'FIG.07', 'ON THE PATH'],
  [S.home[0], 'FIG.08', 'HABIT MAP · HOME'],
  [S.phone[0], 'FIG.09', 'CONSISTENCY'],
  [S.bursts[0], 'FIG.10', 'BURSTS VS. STEADY'],
  [S.method[0], 'FIG.11', 'ONE AT A TIME'],
  [S.overdo[0], 'FIG.12', 'THE EDGE CASE'],
  [S.balance[0], 'FIG.13', 'BALANCE'],
  [S.away[0], 'FIG.14', 'HIS WAY'],
  [S.anchorChar[0], 'FIG.15', 'HABIT MAP · THE CROWN'],
  [S.book[0], 'FIG.16', 'THE PROOF OF LOVE'],
  [S.cta[0], 'FIG.17', 'SHARE'],
  [S.loop[0], 'FIG.01', 'THE EXAMPLE'],
];
const st: React.CSSProperties = {position: 'absolute', fontFamily: MONO, fontSize: 21, letterSpacing: 2.5, color: '#7C849A', textTransform: 'uppercase'};
export const MicroLabels: React.FC<{bottomLeft?: string; bottomRight?: string}> = ({bottomLeft, bottomRight}) => {
  const t = useCurrentFrame() / 60;
  let cur = FIG[0];
  for (const x of FIG) if (t >= x[0]) cur = x;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{...st, left: 56, top: 132}}><span style={{color: '#3B82F6'}}>■</span>&nbsp;{cur[1]} · {cur[2]}</div>
      <div style={{...st, right: 56, top: 132}}>SUNNAH · EVERYDAY</div>
      {bottomLeft && <div style={{...st, left: 56, bottom: 120}}>{bottomLeft}</div>}
      {bottomRight && <div style={{...st, right: 56, bottom: 120, textAlign: 'right'}}>{bottomRight}</div>}
      {[[40, 112], [1040, 112]].map(([x, y], i) => (
        <div key={i} style={{position: 'absolute', left: x - (i ? 18 : 0), top: y, width: 18, height: 18, borderTop: '2px solid #2A3142', [i ? 'borderRight' : 'borderLeft']: '2px solid #2A3142'} as React.CSSProperties} />
      ))}
    </AbsoluteFill>
  );
};
