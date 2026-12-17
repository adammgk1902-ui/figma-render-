import React from 'react';
import {useCurrentFrame} from 'remotion';
import {FPS, SCENES, clamp01} from '../lib';

/**
 * §5.3 unique transition + camera pairings (camera moves in IsoStage):
 *  8.02 zoom-through ring + orbit swing      (into Dyneema)
 * 16.86 fog wipe          + tracking pan    (into BNNT)
 * 24.98 whip streaks      + tilt-up         (into CNT)
 * 33.50 light-bloom sweep + crane rise      (into graphene)
 * 42.80 gold burst rays   + push-in         (into carbyne)
 * 56.10 tunnel rings      + pull-back       (into CTA)
 */
const CUTS: Array<{t: number; kind: string}> = [
  {t: SCENES.dyneema.start, kind: 'zoom'},
  {t: SCENES.bnnt.start, kind: 'fog'},
  {t: SCENES.cnt.start, kind: 'whip'},
  {t: SCENES.graphene.start, kind: 'bloom'},
  {t: SCENES.carbyne.start, kind: 'burst'},
  {t: SCENES.cta.start, kind: 'tunnel'},
];

export const Transitions: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const active = CUTS.find((c) => t >= c.t - 0.32 && t <= c.t + 0.38);
  if (!active) return null;
  const p = clamp01((t - (active.t - 0.32)) / 0.7);
  const env = Math.sin(p * Math.PI);
  const base: React.CSSProperties = {
    position: 'absolute', left: 0, top: 360, width: 1080, height: 990,
    zIndex: 18, pointerEvents: 'none', overflow: 'hidden',
  };

  if (active.kind === 'zoom') {
    const r = 90 + p * 930;
    return (
      <div style={base}>
        <div style={{
          position: 'absolute', left: '50%', top: '46%', width: r * 2, height: r * 2,
          borderRadius: '50%', transform: 'translate(-50%,-50%)',
          border: `${9 + env * 21}px solid rgba(34,211,238,${0.75 * env})`,
          boxShadow: `0 0 ${90 * env}px rgba(34,211,238,${0.55 * env}), inset 0 0 ${120 * env}px rgba(165,243,252,${0.35 * env})`,
        }} />
        <div style={{
          position: 'absolute', inset: 0, opacity: env * 0.5,
          background: 'radial-gradient(circle at 50% 46%, rgba(207,250,254,0.85), rgba(207,250,254,0) 55%)',
        }} />
      </div>
    );
  }
  if (active.kind === 'fog') {
    return (
      <div style={base}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{
            position: 'absolute', left: 0, width: '160%', height: 450, top: 60 + i * 270,
            transform: `translateX(${-62 + p * 96 - i * 7}%)`,
            background: `radial-gradient(ellipse at 50% 50%, rgba(226,232,240,${0.6 * env}) 0%, rgba(148,163,184,${0.34 * env}) 45%, rgba(148,163,184,0) 72%)`,
          }} />
        ))}
        <div style={{position: 'absolute', inset: 0, backgroundColor: `rgba(15,23,42,${0.38 * env})`}} />
      </div>
    );
  }
  if (active.kind === 'whip') {
    return (
      <div style={base}>
        {Array.from({length: 14}).map((_, i) => {
          const y = 45 + i * 69 + (i % 3) * 13;
          const len = 360 + (i % 5) * 195;
          const x = -len + p * (1080 + len) * (0.82 + (i % 4) * 0.09);
          return (
            <div key={i} style={{
              position: 'absolute', left: x, top: y, width: len, height: i % 3 ? 4 : 9,
              borderRadius: 999,
              background: `linear-gradient(90deg, rgba(96,165,250,0), rgba(191,219,254,${0.85 * env}), rgba(96,165,250,0))`,
            }} />
          );
        })}
        <div style={{position: 'absolute', inset: 0, backgroundColor: `rgba(8,12,24,${0.3 * env})`}} />
      </div>
    );
  }
  if (active.kind === 'bloom') {
    const x = -70 + p * 240;
    return (
      <div style={base}>
        <div style={{
          position: 'absolute', inset: '-20%',
          transform: `translateX(${x - 85}%) rotate(18deg)`,
          background: 'linear-gradient(90deg, rgba(217,70,239,0) 30%, rgba(240,171,252,0.75) 50%, rgba(255,255,255,0.9) 54%, rgba(217,70,239,0) 72%)',
          opacity: env,
        }} />
        <div style={{
          position: 'absolute', inset: 0, opacity: env * 0.42,
          background: 'linear-gradient(0deg, rgba(217,70,239,0.5), rgba(217,70,239,0) 60%)',
        }} />
      </div>
    );
  }
  if (active.kind === 'burst') {
    return (
      <div style={base}>
        <div style={{
          position: 'absolute', left: '50%', top: '52%',
          width: 360 + p * 1350, height: 360 + p * 1350, borderRadius: '50%',
          transform: 'translate(-50%,-50%)',
          background: `radial-gradient(circle, rgba(255,251,235,${0.95 * env}) 0%, rgba(227,179,65,${0.65 * env}) 32%, rgba(227,179,65,0) 68%)`,
        }} />
        {Array.from({length: 8}).map((_, i) => (
          <div key={i} style={{
            position: 'absolute', left: '50%', top: '52%', width: 7, height: 285 + p * 390,
            transformOrigin: '50% 0',
            transform: `translateX(-50%) rotate(${i * 45 + p * 22}deg)`,
            background: `linear-gradient(180deg, rgba(253,230,138,${0.85 * env}), rgba(253,230,138,0))`,
          }} />
        ))}
      </div>
    );
  }
  return (
    <div style={base}>
      {[0, 1, 2, 3].map((i) => {
        const rp = clamp01(p * 1.5 - i * 0.16);
        const r = 45 + rp * rp * 960;
        return (
          <div key={i} style={{
            position: 'absolute', left: '50%', top: '48%', width: r * 2, height: r * 2,
            borderRadius: '50%', transform: 'translate(-50%,-50%)',
            border: `${4 + (1 - rp) * 13}px solid rgba(${i % 2 ? '34,197,94' : '227,179,65'},${(1 - rp) * 0.85 * env + 0.1})`,
            boxShadow: `0 0 50px rgba(34,197,94,${0.35 * env})`,
          }} />
        );
      })}
      <div style={{
        position: 'absolute', inset: 0, opacity: env * 0.4,
        background: 'radial-gradient(circle at 50% 48%, rgba(187,247,208,0.7), rgba(0,0,0,0) 42%)',
      }} />
    </div>
  );
};
