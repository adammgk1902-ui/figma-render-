import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {rng} from '../util';
import {TOTAL} from '../timeline';
// drifting particles advected through a smooth analytic flow field; loop-continuous (position is a pure function of t mod TOTAL
// blended across the seam so the last frame equals the first)
const R = rng(11);
const P = Array.from({length: 110}, () => ({x: R() * 1080, y: R() * 1920, r: 0.6 + R() * 2.0, a: 0.07 + R() * 0.26, ph: R() * 6.28, sp: 0.5 + R()}));
const field = (x: number, y: number, t: number) => {
  const a = Math.sin(x * 0.004 + t * 0.21) + Math.cos(y * 0.0031 - t * 0.17) + Math.sin((x + y) * 0.002 + 1.3);
  return [Math.cos(a * 1.4) * 9, Math.sin(a * 1.4) * 9 - 5];
};
const pos = (p: typeof P[0], t: number) => {
  // integrate a few coarse steps of the field (deterministic, cheap)
  let x = p.x, y = p.y;
  const steps = 6, dt = t / steps;
  for (let i = 0; i < steps; i++) { const [vx, vy] = field(x, y, i * dt); x += vx * dt * p.sp; y += vy * dt * p.sp; }
  return [((x % 1080) + 1080) % 1080, ((y % 1920) + 1920) % 1920];
};
export const Background: React.FC = () => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, 1080, 1920);
    const T0 = f / 60;
    const w = Math.min(1, Math.max(0, (T0 - (TOTAL - 1.5)) / 1.5));
    for (const [t, ka] of [[T0, 1 - w], [T0 - TOTAL, w]] as [number, number][]) {
      if (ka <= 0.001) continue;
      for (const p of P) {
        const [x, y] = pos(p, t + 20);
        const tw = 0.6 + 0.4 * Math.sin(t * 1.3 + p.ph);
        ctx.beginPath();
        ctx.fillStyle = `rgba(170,195,255,${p.a * tw * ka})`;
        ctx.arc(x, y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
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
// shared film grain: 4 pre-generated noise tiles (made once in code), cycled + offset per frame (cheap vs per-frame feTurbulence)
let GRAIN: string[] | null = null;
const grainTiles = () => {
  if (GRAIN) return GRAIN;
  const r = rng(99); GRAIN = [];
  for (let k = 0; k < 4; k++) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; const im = x.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) { const v = Math.floor(r() * 255); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); GRAIN.push(c.toDataURL());
  }
  return GRAIN;
};
export const Grain: React.FC<{o?: number}> = ({o = 0.07}) => {
  const f = useCurrentFrame();
  const g = grainTiles();
  return <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'overlay', opacity: o, backgroundImage: `url(${g[f % 4]})`, backgroundPosition: `${(f * 37) % 256}px ${(f * 91) % 256}px`}} />;
};
