// Glass fact cards: a kicker, 1-3 rows of big number + small label, and a source line. Every number comes from FACTS.md.
// Place them in the lower safe band (top >= 1180, bottom <= 1760) so they never touch the captions (220-420).
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';
import {Glass} from './Glass';
import {INTER, MONO} from '../fonts';
export type CardDef = {a: number; b: number; kicker: string; rows: [string, string][]; src: string; y?: number};
export const Cards: React.FC<{cards: CardDef[]}> = ({cards}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {cards.map((c, i) => {
        if (t < c.a - 0.1 || t > c.b + 0.4) return null;
        const k = spring({frame: f - Math.round(c.a * fps), fps, config: {damping: 13, stiffness: 170, mass: 0.7}});
        const out = interpolate(t, [c.b, c.b + 0.35], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const W = 860, H = 118 + c.rows.length * 92;
        return (
          <Glass key={i} x={110} y={c.y ?? 1700 - H - 80} w={W} h={H} o={Math.min(1, k * 1.3) * out} style={{transform: `translateY(${(1 - k) * 60 + (1 - out) * 30}px) scale(${0.92 + 0.08 * k})`, transformOrigin: 'center bottom'}}>
            <div style={{position: 'absolute', left: 40, top: 30, fontFamily: MONO, fontSize: 24, letterSpacing: 3, color: '#3B82F6'}}>■ {c.kicker}</div>
            {c.rows.map(([big, small], j) => {
              const rk = spring({frame: f - Math.round((c.a + 0.25 + j * 0.28) * fps), fps, config: {damping: 15, stiffness: 200}});
              return (
                <div key={j} style={{position: 'absolute', left: 40, right: 30, top: 82 + j * 92, height: 80, display: 'flex', alignItems: 'baseline', gap: 22, opacity: rk, transform: `translateX(${(1 - rk) * 40}px)`}}>
                  {big && <span style={{fontFamily: INTER, fontWeight: 800, fontSize: 56, color: '#F5F7FB', letterSpacing: -1, whiteSpace: 'nowrap'}}>{big}</span>}
                  <span style={{fontFamily: INTER, fontWeight: 500, fontSize: 32, color: '#C9D2E6', whiteSpace: 'nowrap'}}>{small}</span>
                </div>
              );
            })}
            <div style={{position: 'absolute', left: 40, bottom: 22, fontFamily: MONO, fontSize: 18, letterSpacing: 1.5, color: '#7C849A'}}>{c.src}</div>
          </Glass>
        );
      })}
    </AbsoluteFill>
  );
};
