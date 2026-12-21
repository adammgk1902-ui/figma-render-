import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {rng} from '../util';
const R = rng(7);
const P = Array.from({length: 90}, () => ({x: R() * 1080, y: R() * 1920, r: 0.6 + R() * 2.2, vx: (R() - 0.5) * 6, vy: -4 - R() * 10, a: 0.08 + R() * 0.28, ph: R() * 6.28}));
export const Background: React.FC<{shake?: number}> = () => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, 1080, 1920);
    const t = f / 60;
    for (const p of P) {
      const x = ((p.x + p.vx * t + Math.sin(t * 0.4 + p.ph) * 18) % 1080 + 1080) % 1080;
      const y = ((p.y + p.vy * t) % 1920 + 1920) % 1920;
      const tw = 0.6 + 0.4 * Math.sin(t * 1.3 + p.ph);
      ctx.beginPath();
      ctx.fillStyle = `rgba(160,190,255,${p.a * tw})`;
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [f]);
  return (
    <AbsoluteFill style={{background: '#0B0E14'}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 55% at 50% 52%, rgba(40,60,110,0.22) 0%, rgba(11,14,20,0) 70%)'}} />
      <canvas ref={ref} width={1080} height={1920} style={{position: 'absolute', inset: 0}} />
    </AbsoluteFill>
  );
};
export const Vignette: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse 75% 60% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
);
