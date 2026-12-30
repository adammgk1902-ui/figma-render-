// Reference-style label pinned to a 3D object: small hollow ring on the object, a thin straight leader, and a tiny
// uppercase tracked label (e.g. "QUBIT", "HEAT TRAP", "IBM'S FRIDGE"). x,y = projected anchor in px (from track.json
// for Blender shots, or from the same camera function for WebGL shots). Optional big number (count-up) under it.
import React from 'react';
import {INTER} from '../fonts';
export const PinLabel: React.FC<{x: number; y: number; label: string; len?: number; dir?: 'down' | 'up'; o?: number; number?: string; unit?: string; sub?: string}> =
({x, y, label, len = 150, dir = 'down', o = 1, number, unit, sub}) => {
  const ly = dir === 'down' ? y + len : y - len;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o, pointerEvents: 'none'}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <circle cx={x} cy={y} r={6} fill="none" stroke="#fff" strokeWidth={2} />
        <line x1={x} y1={dir === 'down' ? y + 6 : y - 6} x2={x} y2={ly} stroke="rgba(255,255,255,0.9)" strokeWidth={1.6} />
      </svg>
      <div style={{position: 'absolute', left: x - 300, width: 600, top: dir === 'down' ? ly + 10 : ly - 48, textAlign: 'center', fontFamily: INTER, fontWeight: 700,
        fontSize: 26, letterSpacing: '0.2em', color: '#fff', textShadow: '0 2px 12px rgba(0,0,0,0.6)'}}>{label}</div>
      {number && <div style={{position: 'absolute', left: x - 400, width: 800, top: ly + 46, textAlign: 'center', fontFamily: INTER, fontWeight: 800, fontSize: 150, letterSpacing: -3, color: '#fff', textShadow: '0 6px 30px rgba(0,0,0,0.5)'}}>
        {number}<span style={{fontSize: 60, fontWeight: 700, marginLeft: 6}}>{unit}</span>
        {sub && <div style={{fontSize: 36, fontWeight: 700, letterSpacing: 0, marginTop: -16}}>{sub}</div>}
      </div>}
    </div>
  );
};
