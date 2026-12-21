import React from 'react';
import {spring} from 'remotion';
import {Glass} from './Glass';
import {INTER, MONO, NASKH} from '../fonts';
import {Src} from '../texts';
import {C} from '../timeline';

const sp = (u: number, d = 15, s = 170) => (u <= 0 ? 0 : spring({frame: u * 60, fps: 60, config: {damping: d, stiffness: s, mass: 0.7}}));

// Frosted glass source card: reference + grade (mono), optional Arabic excerpt, English quote.
export const SrcCard: React.FC<{src: Src; x?: number; y: number; w?: number; h: number; u: number; fs?: number; arFs?: number; hideAr?: boolean}> =
({src, x = 70, y, w = 940, h, u, fs = 38, arFs = 46, hideAr}) => {
  const k = sp(u);
  if (k <= 0.001) return null;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity: Math.min(1, k * 1.5), transform: `translateY(${(1 - k) * 60}px)`}}>
      <Glass x={x} y={y} w={w} h={h} r={30} tint="#17213A">
        <div style={{position: 'absolute', left: 40, right: 40, top: 30, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div style={{fontFamily: MONO, fontSize: 22, letterSpacing: 2.5, color: C.cyan}}><span style={{color: C.blue}}>■</span>&nbsp;{src.ref}</div>
          <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 2, color: C.gold, border: `1.5px solid ${C.gold}66`, borderRadius: 8, padding: '4px 10px'}}>{src.grade}</div>
        </div>
        <div style={{position: 'absolute', left: 40, right: 40, top: 88, bottom: 24, display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', gap: 10}}>
          {src.ar && !hideAr && (
            <div dir="rtl" style={{fontFamily: NASKH, fontSize: arFs, lineHeight: 1.45, color: C.gold, textAlign: 'right', textShadow: '0 0 24px rgba(245,199,107,0.35)'}}>{src.ar}</div>
          )}
          <div style={{fontFamily: INTER, fontWeight: 500, fontSize: fs, lineHeight: 1.32, color: C.white, letterSpacing: -0.3}}>{src.en}</div>
          {src.narr && <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 1.5, color: C.grey}}>{src.narr.toUpperCase()}</div>}
        </div>
      </Glass>
    </div>
  );
};
