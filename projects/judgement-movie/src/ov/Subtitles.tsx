import React from 'react';
import {AbsoluteFill, useCurrentFrame, interpolate} from 'remotion';
import subs from '../subs.json';
import {INTER, NASKH} from '../fonts';
type Cue = {start: number; end: number; text: string};
const CUES = subs as Cue[];
// clean cinematic lower-third subtitles (no boxes): white Inter, soft shadow, max 2 lines, safe above the reel UI
export const Subtitles: React.FC = () => {
  const t = useCurrentFrame() / 60;
  const c = CUES.find((q) => t >= q.start && t < q.end);
  if (!c) return null;
  const o = Math.min(interpolate(t, [c.start, c.start + 0.18], [0, 1], {extrapolateRight: 'clamp'}), interpolate(t, [c.end - 0.15, c.end], [1, 0], {extrapolateLeft: 'clamp'}));
  const parts = c.text.split('ﷺ');
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 90, right: 90, bottom: 430, display: 'flex', justifyContent: 'center'}}>
        <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 50, lineHeight: 1.28, color: '#F7F4EC', textAlign: 'center', letterSpacing: -0.3, opacity: o,
          transform: `translateY(${(1 - o) * 8}px)`, textShadow: '0 2px 6px rgba(0,0,0,0.9), 0 0 28px rgba(0,0,0,0.75)', maxWidth: 900}}>
          {parts.map((p, i) => (
            <React.Fragment key={i}>
              {p}
              {i < parts.length - 1 && <span style={{fontFamily: NASKH, color: '#F5C76B', fontWeight: 400, fontSize: 54}}>ﷺ</span>}
            </React.Fragment>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
