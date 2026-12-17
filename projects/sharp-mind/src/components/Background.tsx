import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {COLORS, FPS} from '../lib';

/** §5.1 background: far/near parallax grids + fog vignette (1080x1920). */
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const farX = Math.sin(t * 0.07) * 6;
  const farY = (t * 1.65) % 84;
  const nearX = Math.sin(t * 0.11) * 13;
  const nearY = (t * 3.9) % 60;
  return (
    <AbsoluteFill style={{backgroundColor: COLORS.bg, overflow: 'hidden'}}>
      <div style={{
        position: 'absolute', inset: -120,
        transform: `translate(${farX}px, ${farY - 84}px)`,
        backgroundImage: 'linear-gradient(#101010 1px, transparent 1px), linear-gradient(90deg, #101010 1px, transparent 1px)',
        backgroundSize: '84px 84px', opacity: 0.8,
      }} />
      <div style={{
        position: 'absolute', inset: -90,
        transform: `translate(${nearX}px, ${nearY - 60}px)`,
        backgroundImage: `linear-gradient(${COLORS.grid} 1px, transparent 1px), linear-gradient(90deg, ${COLORS.grid} 1px, transparent 1px)`,
        backgroundSize: '60px 60px',
      }} />
      <div style={{
        position: 'absolute', inset: 0,
        background:
          'radial-gradient(ellipse 90% 55% at 50% 42%, rgba(59,130,246,0.07), transparent 65%), radial-gradient(ellipse 70% 34% at 50% 30%, rgba(148,170,205,0.06), transparent 70%), radial-gradient(ellipse 120% 90% at 50% 50%, transparent 55%, rgba(0,0,0,0.55) 100%)',
      }} />
    </AbsoluteFill>
  );
};
