import React from 'react';
import {AbsoluteFill, useCurrentFrame, spring, interpolate} from 'remotion';
import caps from '../captions.json';
import {INTER, EMOJI, NASKH} from '../fonts';
import {S} from '../timeline';
const LOOP_AT = S.loop[0] + 0.45;
type W = {t: string; s: number; e: number; hl: boolean; emoji: string | null};
type Cue = {start: number; end: number; words: W[]};
const CUES = caps as Cue[];
const Handle: React.FC<{x: string; y: string}> = ({x, y}) => (
  <div style={{position: 'absolute', width: 11, height: 11, background: '#fff', border: '2px solid #3B82F6', left: x, top: y, transform: 'translate(-50%,-50%)', boxSizing: 'border-box'}} />
);
export const Captions: React.FC = () => {
  const f0 = useCurrentFrame();
  // loop seam: after the last spoken word, show the first cue in its frame-0 state (nothing spoken yet) so last frame == frame 0
  const seam = f0 / 60 >= LOOP_AT;
  const f = seam ? 0 : f0;
  const t = f / 60;
  const cue = CUES.find((c) => t >= c.start - 0.05 && t < c.end);
  if (!cue) return null;
  const inK = cue.start <= 0.01 ? 1 : spring({frame: f - Math.round((cue.start - 0.05) * 60), fps: 60, config: {damping: 16, stiffness: 220, mass: 0.6}});
  const outK = interpolate(t, [cue.end - 0.08, cue.end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 60, right: 60, top: 220, height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 18, rowGap: 14, opacity: outK * inK,
          transform: `translateY(${(1 - inK) * 18}px) scale(${0.94 + 0.06 * inK})`}}>
          {cue.words.map((w, i) => {
            const spoken = t >= w.s - 0.04;
            const hk = w.hl ? spring({frame: f - Math.round(w.s * 60), fps: 60, config: {damping: 14, stiffness: 260, mass: 0.5}}) : 0;
            return (
              <span key={i} style={{position: 'relative', fontFamily: INTER, fontWeight: 700, fontSize: 66, lineHeight: 1.1, letterSpacing: -1,
                color: '#FFFFFF', opacity: spoken ? 1 : 0.42, textShadow: '0 4px 24px rgba(0,0,0,0.6)', padding: w.hl ? '2px 10px' : 0, whiteSpace: 'nowrap'}}>
                {w.hl && spoken && (
                  <div style={{position: 'absolute', inset: 0, background: 'rgba(59,130,246,0.28)', border: '2.5px solid #3B82F6', transformOrigin: 'left center',
                    transform: `scaleX(${hk})`, opacity: Math.min(1, hk * 1.4)}}>
                    {hk > 0.85 && (<><Handle x="0%" y="0%" /><Handle x="100%" y="0%" /><Handle x="0%" y="100%" /><Handle x="100%" y="100%" /></>)}
                  </div>
                )}
                <span style={{position: 'relative', ...(w.t === 'ﷺ' ? {fontFamily: NASKH, fontWeight: 400, fontSize: 64, color: '#F5C76B'} : {})}}>{w.t}</span>
                {w.emoji && <span style={{fontFamily: EMOJI, marginLeft: 12, fontSize: 58, position: 'relative', display: 'inline-block',
                  transform: `scale(${spoken ? spring({frame: f - Math.round(w.e * 60), fps: 60, config: {damping: 10, stiffness: 200}}) : 0})`}}>{w.emoji}</span>}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
