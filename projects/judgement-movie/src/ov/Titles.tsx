import React from 'react';
import {AbsoluteFill, useCurrentFrame, interpolate} from 'remotion';
import {INTER, MONO, NASKH} from '../fonts';
import {S, T, TOTAL} from '../timeline';
const fade = (t: number, a: number, b: number, fi = 0.6, fo = 0.6) =>
  Math.min(interpolate(t, [a, a + fi], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}), interpolate(t, [b - fo, b], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
// chapter titles (upper third), opening title, dhikr Arabic, end card
const CH: [number, string, string, number?][] = [
  [T.horn - 0.6, 'I', 'The Trumpet'],
  [S.s2[0] + 0.5, 'II', 'Resurrection & Gathering'],
  [S.s3[0] + 0.4, 'III', 'The Records', 230],
  [S.s4[0] + 0.4, 'IV', 'The Scale', 230],
  [S.s5[0] + 0.4, 'V', 'The Bridge'],
];
const Chapter: React.FC<{t: number; at: number; n: string; name: string; top?: number}> = ({t, at, n, name, top = 470}) => {
  const o = fade(t, at, at + 2.4, 0.5, 0.7);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', opacity: o}}>
      <div style={{fontFamily: MONO, fontSize: 22, letterSpacing: 8, color: '#F5C76B'}}>{n}</div>
      <div style={{fontFamily: INTER, fontWeight: 300, fontSize: 54, letterSpacing: 10 + 4 * (1 - o), color: '#F7F4EC', textTransform: 'uppercase', marginTop: 10,
        textShadow: '0 2px 8px rgba(0,0,0,0.8), 0 0 30px rgba(0,0,0,0.7)'}}>{name}</div>
    </div>
  );
};
export const Titles: React.FC = () => {
  const t = useCurrentFrame() / 60;
  const op = fade(t, 0.3, 5.6, 1.0, 1.0);
  const dh1 = fade(t, T.subhan1 - 0.2, T.send - 0.1, 0.5, 0.5), dh2 = fade(t, T.subhan2 - 0.2, T.send - 0.1, 0.5, 0.5);
  const end = fade(t, T.send - 0.2, TOTAL + 1, 0.6, 0.1);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {op > 0 && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 560, textAlign: 'center', opacity: op}}>
          <div style={{fontFamily: NASKH, fontSize: 92, color: '#F5C76B', textShadow: '0 0 40px rgba(245,199,107,0.35)'}}>يَوْمُ الْقِيَامَةِ</div>
          <div style={{fontFamily: INTER, fontWeight: 300, fontSize: 44, letterSpacing: 14, color: '#F7F4EC', marginTop: 8}}>THE LAST DAY</div>
          <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 4, color: 'rgba(247,244,236,0.6)', marginTop: 18}}>FIVE EVENTS · A SYMBOLIC ILLUSTRATION</div>
        </div>
      )}
      {CH.map(([at, n, name, top]) => <Chapter key={n} t={t} at={at} n={n} name={name} top={top} />)}
      {dh1 > 0 && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 480, textAlign: 'center', fontFamily: NASKH, color: '#F7F4EC', textShadow: '0 2px 8px rgba(0,0,0,0.85), 0 0 36px rgba(0,0,0,0.7)'}}>
          <div style={{fontSize: 78, opacity: dh1}}>سُبْحَانَ اللَّهِ الْعَظِيمِ</div>
          <div style={{fontSize: 78, opacity: dh2, marginTop: 14, color: '#F5C76B'}}>سُبْحَانَ اللَّهِ وَبِحَمْدِهِ</div>
        </div>
      )}
      {end > 0 && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 560, textAlign: 'center', opacity: end}}>
          <div style={{fontFamily: INTER, fontWeight: 300, fontSize: 48, letterSpacing: 6, color: '#F7F4EC', lineHeight: 1.35, textShadow: '0 2px 8px rgba(0,0,0,0.8), 0 0 36px rgba(0,0,0,0.6)'}}>YOUR RECORD IS<br />STILL BEING WRITTEN</div>
          <div style={{display: 'inline-flex', alignItems: 'center', gap: 14, marginTop: 34, padding: '16px 30px', borderRadius: 40, border: '1.5px solid rgba(245,199,107,0.7)',
            fontFamily: INTER, fontWeight: 600, fontSize: 30, color: '#F5C76B', background: 'rgba(10,12,18,0.55)'}}>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#F5C76B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4 20-7z" /></svg>
            Send it to someone you love
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
