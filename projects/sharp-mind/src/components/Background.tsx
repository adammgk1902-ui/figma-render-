import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {FPS} from '../lib';

/** v3 background: dark gradient void + parallax dust particles. NO grid (Adam banned it). */
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const dots = useMemo(() => Array.from({length: 90}, (_, i) => {
    const r = (n: number) => {
      const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    return {x: r(1) * 1080, y: r(2) * 1920, s: 1.5 + r(3) * 3.5,
      sp: 6 + r(4) * 16, ph: r(5) * Math.PI * 2, o: 0.12 + r(6) * 0.4};
  }), []);
  return (
    <AbsoluteFill style={{
      background: 'radial-gradient(ellipse 95% 52% at 50% 40%, #1B2436 0%, #11151F 45%, #0A0C11 78%, #060709 100%)',
      overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', inset: 0,
        background:
          'radial-gradient(ellipse 70% 34% at 50% 38%, rgba(96,165,250,0.14), transparent 70%), radial-gradient(ellipse 55% 26% at 50% 62%, rgba(227,179,65,0.07), transparent 70%), radial-gradient(ellipse 120% 90% at 50% 50%, transparent 55%, rgba(0,0,0,0.6) 100%)',
      }} />
      {dots.map((d, i) => {
        const y = ((d.y - t * d.sp) % 1920 + 1920) % 1920;
        const x = d.x + Math.sin(t * 0.4 + d.ph) * 14;
        const tw = 0.65 + Math.sin(t * 1.8 + d.ph) * 0.35;
        return (
          <div key={i} style={{
            position: 'absolute', left: x, top: y, width: d.s, height: d.s,
            borderRadius: '50%', background: '#C7D6F2', opacity: d.o * tw,
            boxShadow: '0 0 8px rgba(160,190,255,0.8)',
          }} />
        );
      })}
    </AbsoluteFill>
  );
};
