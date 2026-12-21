import React from 'react';
import {AbsoluteFill, useCurrentFrame, interpolate} from 'remotion';
import {INTER, MONO} from '../fonts';
import {T} from '../timeline';
// small source cards: reference + grade/translation, ~2.6 s each, top-left (clear of subtitles)
type Card = {at: number; dur: number; kind: string; ref: string; grade: string};
const Q = 'Translation: Saheeh International';
export const CARDS: Card[] = [
  {at: T.horn - 0.2, dur: 2.8, kind: "QUR'AN", ref: 'Az-Zumar 39:68', grade: Q},
  {at: T.once - 0.3, dur: 2.6, kind: "QUR'AN", ref: 'Az-Zumar 39:68', grade: Q},
  {at: T.gathered - 0.3, dur: 2.7, kind: "QUR'AN", ref: 'Al-Kahf 18:47', grade: Q},
  {at: T.right - 0.3, dur: 2.6, kind: "QUR'AN", ref: 'Al-Haqqah 69:19', grade: Q},
  {at: T.left - 0.2, dur: 2.8, kind: "QUR'AN", ref: 'Al-Haqqah 69:25', grade: Q},
  {at: T.wronged - 0.4, dur: 2.9, kind: "QUR'AN", ref: "Al-Anbiya' 21:47", grade: Q},
  {at: T.bridge - 0.3, dur: 2.8, kind: 'HADITH', ref: 'Sahih al-Bukhari 806', grade: 'Grade: Sahih'},
  {at: T.pass - 0.3, dur: 2.9, kind: 'HADITH', ref: 'Sahih Muslim 195', grade: 'Grade: Sahih'},
  {at: T.two - 0.3, dur: 3.0, kind: 'HADITH', ref: 'Sahih al-Bukhari 6406', grade: 'Grade: Sahih'},
];
export const Cards: React.FC = () => {
  const t = useCurrentFrame() / 60;
  const c = CARDS.find((k) => t >= k.at && t < k.at + k.dur);
  if (!c) return null;
  const o = Math.min(interpolate(t, [c.at, c.at + 0.3], [0, 1], {extrapolateRight: 'clamp'}), interpolate(t, [c.at + c.dur - 0.35, c.at + c.dur], [1, 0], {extrapolateLeft: 'clamp'}));
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 64, top: 250, opacity: o, transform: `translateX(${(1 - o) * -14}px)`, display: 'flex', alignItems: 'stretch', gap: 16,
        padding: '16px 22px 16px 18px', borderRadius: 14, background: 'rgba(10,12,18,0.46)', border: '1px solid rgba(245,199,107,0.35)', backdropFilter: 'blur(6px)',
        boxShadow: '0 8px 30px rgba(0,0,0,0.35)'}}>
        <div style={{width: 3, borderRadius: 2, background: '#F5C76B'}} />
        <div>
          <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 3, color: '#F5C76B', marginBottom: 6}}>{c.kind}</div>
          <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 32, color: '#F7F4EC', letterSpacing: -0.3}}>{c.ref}</div>
          <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 21, color: 'rgba(247,244,236,0.72)', marginTop: 4}}>{c.grade}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
