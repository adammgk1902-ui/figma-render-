// 3D-anchored callout: a dot on the projected anchor, a leader line, and a label with an optional live readout.
// Feed it screen coordinates from kit/CameraRig project() using the SAME camera state the scene renders with.
import React from 'react';
import {INTER, MONO} from '../fonts';
export const Callout: React.FC<{x: number; y: number; dx?: number; dy?: number; title: string; sub?: string; o?: number}> = ({x, y, dx = 160, dy = -90, title, sub, o = 1}) => {
  const lx = Math.min(1000, Math.max(80, x + dx)), ly = Math.min(1640, Math.max(520, y + dy));
  const right = dx >= 0 ? lx <= 640 : lx < 480; // put the text on the side that has room (never clipped by the frame edge)
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o, pointerEvents: 'none'}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <circle cx={x} cy={y} r={7} fill="#fff" stroke="#3B82F6" strokeWidth={3} />
        <circle cx={x} cy={y} r={16} fill="none" stroke="rgba(59,130,246,0.5)" strokeWidth={2} />
        <polyline points={`${x},${y} ${lx},${ly} ${lx + (right ? 40 : -40)},${ly}`} fill="none" stroke="rgba(235,242,255,0.85)" strokeWidth={2} />
      </svg>
      <div style={{position: 'absolute', top: ly - 38, left: right ? lx + 44 : undefined, right: right ? undefined : 1080 - lx + 44, textAlign: right ? 'left' : 'right', background: 'rgba(11,14,20,0.55)', padding: '8px 14px', borderRadius: 10, backdropFilter: 'blur(6px)'}}>
        <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 34, color: '#F5F7FB', textShadow: '0 2px 14px rgba(0,0,0,0.8)', whiteSpace: 'nowrap'}}>{title}</div>
        {sub && <div style={{fontFamily: MONO, fontSize: 20, letterSpacing: 1.5, color: '#9FB0D0', marginTop: 4, whiteSpace: 'nowrap'}}>{sub}</div>}
      </div>
    </div>
  );
};
