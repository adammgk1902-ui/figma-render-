// Reference-style caption (measured from the reference film, REFERENCE_ANALYSIS.md section 4):
//  * centre-top: first line's centre at y ~ 19 % of the frame (~365 px of 1920), max 2 lines, ~22 words/line max 3-4
//  * words appear one by one AS SPOKEN (karaoke build), each with a 120 ms blur-to-sharp fade-in
//  * the word being spoken is bold white; earlier words in the cue drop to regular weight, ~72 % white
//  * the key word gets a THIN blue outline box (1.5 px, no fill) with 2 small circular handles
//    (top-left, bottom-right) - not a filled box with 4 square handles
import React from 'react';
import {useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {INTER} from '../fonts';
export type CapWord = {w: string; s: number; e: number; key?: boolean};
export const RefCaption: React.FC<{words: CapWord[]; y?: number; size?: number; offset?: number; blue?: string; maxChars?: number}> =
({words, y = 330, size = 60, offset = 0, blue = '#4D86F7', maxChars = 22}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps + offset;
  const shown = words.filter((w) => t >= w.s - 0.02);
  const cur = shown.length - 1;
  // break into lines of <= 3 words (reference cues are 1-6 words, 1-2 lines)
  const lines: CapWord[][] = [[]]; let n = 0;
  words.forEach((w) => { if (n > 0 && n + w.w.length > maxChars) { lines.push([]); n = 0; } lines[lines.length - 1].push(w); n += w.w.length + 1; });
  let idx = -1;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', pointerEvents: 'none'}}>
      {lines.map((ln, li) => (
        <div key={li} style={{height: size * 1.12, whiteSpace: 'nowrap'}}>
          {ln.map((w) => { idx++; const i = idx; if (t < w.s - 0.02) return null;
            const a = interpolate(t, [w.s - 0.02, w.s + 0.1], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
            const isCur = i === cur;
            const box = w.key ? interpolate(t, [w.s, w.s + 0.08], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
            return (
              <span key={i} style={{position: 'relative', display: 'inline-block', margin: `0 ${size * 0.13}px`, padding: w.key ? `0 ${size * 0.1}px` : 0,
                fontFamily: INTER, fontSize: size, letterSpacing: -0.5, fontWeight: isCur || w.key ? 700 : 400,
                color: isCur || w.key ? '#FFFFFF' : 'rgba(235,238,244,0.74)', opacity: a, filter: `blur(${(1 - a) * 6}px)`,
                textShadow: '0 2px 18px rgba(0,0,0,0.45)'}}>
                {w.w}
                {box > 0 && <span style={{position: 'absolute', inset: `${size * 0.04}px -2px ${-size * 0.02}px -2px`, border: `2.5px solid ${blue}`, opacity: box}}>
                  <span style={{position: 'absolute', left: -7, top: -7, width: 11, height: 11, borderRadius: 11, background: '#fff', border: `2.5px solid ${blue}`}} />
                  <span style={{position: 'absolute', right: -7, bottom: -7, width: 11, height: 11, borderRadius: 11, background: '#fff', border: `2.5px solid ${blue}`}} />
                </span>}
              </span>
            ); })}
        </div>
      ))}
    </div>
  );
};
