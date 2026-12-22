import React from 'react';
import {AbsoluteFill, useCurrentFrame, spring, interpolate} from 'remotion';
import {Glass} from '../c/Glass';
import {INTER, MONO} from '../fonts';
import {T, S} from '../timeline';
// glass callout cards with verified numbers (see FACTS.md)
type Card = {y?: number; a: number; b: number; kicker: string; rows: [string, string][]; src: string};
const CARDS: Card[] = [
  {a: T.kilometers - 0.3, b: S.s3[1] - 0.6, kicker: 'NAZARÉ CANYON', rows: [['200+ km', 'long'], ['~5,000 m', 'deep'], ['#1', 'largest submarine canyon in Europe']], src: 'Source: Portuguese Hydrographic Institute via Wikipedia'},
  {a: T.collide - 0.2, b: S.s4[1] - 0.35, kicker: 'WHY IT STACKS', rows: [['1', 'Depth change bends the swell'], ['2', 'Canyon + shelf waves add up'], ['3', 'Current pushes back, steepens it']], src: 'Source: Instituto Hidrográfico (PT)'},
  {y: 1300, a: T.record - 0.1, b: S.s5[1] + 1.6, kicker: 'GUINNESS WORLD RECORD', rows: [['26.21 m', '(86 ft) · largest wave surfed'], ['29 Oct', '2020 · Praia do Norte'], ['', 'Sebastian Steudtner (Germany)']], src: 'Source: guinnessworldrecords.com'},
];
export const Cards: React.FC = () => {
  const f = useCurrentFrame(); const t = f / 60;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {CARDS.map((c, i) => {
        if (t < c.a - 0.1 || t > c.b + 0.4) return null;
        const k = spring({frame: f - Math.round(c.a * 60), fps: 60, config: {damping: 13, stiffness: 170, mass: 0.7}});
        const out = interpolate(t, [c.b, c.b + 0.35], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const W = 860, H = 118 + c.rows.length * 92;
        return (
          <Glass key={i} x={110} y={c.y ?? 1700 - H - 120} w={W} h={H} o={Math.min(1, k * 1.3) * out}
            style={{transform: `translateY(${(1 - k) * 60 + (1 - out) * 30}px) scale(${0.92 + 0.08 * k})`, transformOrigin: 'center bottom'}}>
            <div style={{position: 'absolute', left: 40, top: 30, fontFamily: MONO, fontSize: 24, letterSpacing: 3, color: '#3B82F6'}}>■ {c.kicker}</div>
            {c.rows.map(([big, small], j) => {
              const rk = spring({frame: f - Math.round((c.a + 0.25 + j * 0.28) * 60), fps: 60, config: {damping: 15, stiffness: 200}});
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
