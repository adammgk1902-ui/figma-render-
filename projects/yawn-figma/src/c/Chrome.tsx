import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame, spring, interpolate} from 'remotion';
import {rng} from '../util';
import {INTER, MONO, EMOJI} from '../fonts';
import {S} from '../timeline';
import caps from '../captions.json';

// ---- background: radial glow + 90 drifting particles + vignette ----
const R = rng(7);
const P = Array.from({length: 90}, () => ({x: R() * 1080, y: R() * 1920, r: 0.6 + R() * 2.2,
  vx: (R() - 0.5) * 6, vy: -4 - R() * 10, a: 0.08 + R() * 0.28, ph: R() * 6.28}));
export const Background: React.FC = () => {
  const f = useCurrentFrame(); const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!; ctx.clearRect(0, 0, 1080, 1920);
    const t = f / 60;
    for (const p of P) {
      const x = ((p.x + p.vx * t + Math.sin(t * 0.4 + p.ph) * 18) % 1080 + 1080) % 1080;
      const y = ((p.y + p.vy * t) % 1920 + 1920) % 1920;
      const tw = 0.6 + 0.4 * Math.sin(t * 1.3 + p.ph);
      ctx.beginPath(); ctx.fillStyle = `rgba(160,190,255,${p.a * tw})`;
      ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  }, [f]);
  return (<AbsoluteFill style={{background: '#0B0E14'}}>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 55% at 50% 52%, rgba(40,60,110,0.22) 0%, rgba(11,14,20,0) 70%)'}} />
    <canvas ref={ref} width={1080} height={1920} style={{position: 'absolute', inset: 0}} />
  </AbsoluteFill>);
};
export const Vignette: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none',
    background: 'radial-gradient(ellipse 75% 60% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />);

// ---- micro labels: FIG numbers, corner brackets, per-scene sources ----
const FIG: [number, string][] = [
  [S.hook[0], 'OPEN LOOP'], [S.build[0], 'THE COPY'],
  [S.dive[0], 'MIRROR NETWORK'], [S.back[0], 'PROOF + LIMITS'],
  [S.cta[0], 'SHARE']];
const st: React.CSSProperties = {position: 'absolute', fontFamily: MONO, fontSize: 21,
  letterSpacing: 2.5, color: '#7C849A', textTransform: 'uppercase'};
export const MicroLabels: React.FC<{bottomLeft?: string; bottomRight?: string}> = ({bottomLeft, bottomRight}) => {
  const t = useCurrentFrame() / 60;
  let cur = FIG[0]; for (const x of FIG) if (t >= x[0]) cur = x;
  return (<AbsoluteFill style={{pointerEvents: 'none'}}>
    <div style={{...st, left: 56, top: 132}}><span style={{color: '#3B82F6'}}>■</span>&nbsp;{cur[1]}</div>
    <div style={{...st, right: 56, top: 132}}>CONTAGIOUS YAWNING</div>
    {bottomLeft && <div style={{...st, left: 56, bottom: 150}}>{bottomLeft}</div>}
    {bottomRight && <div style={{...st, right: 56, bottom: 150}}>{bottomRight}</div>}
    {[[40, 112], [1040, 112]].map(([x, y], i) => (
      <div key={i} style={{position: 'absolute', left: x - (i ? 18 : 0), top: y, width: 18, height: 18,
        borderTop: '2px solid #2A3142', [i ? 'borderRight' : 'borderLeft']: '2px solid #2A3142'} as React.CSSProperties} />))}
  </AbsoluteFill>);
};

// ---- Figma-box captions ----
type W = {t: string; s: number; e: number; hl: boolean; emoji: string | null};
const CUES = caps as {start: number; end: number; words: W[]}[];
const Handle: React.FC<{x: string; y: string}> = ({x, y}) => (
  <div style={{position: 'absolute', width: 11, height: 11, background: '#fff',
    border: '2px solid #3B82F6', left: x, top: y, transform: 'translate(-50%,-50%)', boxSizing: 'border-box'}} />);
export const Captions: React.FC = () => {
  const f = useCurrentFrame(); const t = f / 60;
  const cue = CUES.find((c) => t >= c.start - 0.05 && t < c.end);
  if (!cue) return null;
  const inK = spring({frame: f - Math.round((cue.start - 0.05) * 60), fps: 60,
    config: {damping: 16, stiffness: 220, mass: 0.6}});
  const outK = interpolate(t, [cue.end - 0.08, cue.end], [1, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (<AbsoluteFill style={{pointerEvents: 'none'}}>
    <div style={{position: 'absolute', left: 60, right: 60, top: 220, height: 200,
      display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
        columnGap: 18, rowGap: 14, opacity: outK * inK,
        transform: `translateY(${(1 - inK) * 18}px) scale(${0.94 + 0.06 * inK})`}}>
        {cue.words.map((w, i) => {
          const spoken = t >= w.s - 0.04;
          const hk = w.hl ? spring({frame: f - Math.round(w.s * 60), fps: 60,
            config: {damping: 14, stiffness: 260, mass: 0.5}}) : 0;
          return (<span key={i} style={{position: 'relative', fontFamily: INTER, fontWeight: 700,
            fontSize: 66, lineHeight: 1.1, letterSpacing: -1, color: '#FFFFFF',
            opacity: spoken ? 1 : 0.42, textShadow: '0 4px 24px rgba(0,0,0,0.6)',
            padding: w.hl ? '2px 10px' : 0, whiteSpace: 'nowrap'}}>
            {w.hl && spoken && (<div style={{position: 'absolute', inset: 0,
              background: 'rgba(59,130,246,0.28)', border: '2.5px solid #3B82F6',
              transformOrigin: 'left center', transform: `scaleX(${hk})`, opacity: Math.min(1, hk * 1.4)}}>
              {hk > 0.85 && (<><Handle x="0%" y="0%" /><Handle x="100%" y="0%" />
                <Handle x="0%" y="100%" /><Handle x="100%" y="100%" /></>)}
            </div>)}
            <span style={{position: 'relative'}}>{w.t}</span>
            {w.emoji && <span style={{fontFamily: EMOJI, marginLeft: 12, fontSize: 58,
              position: 'relative', display: 'inline-block',
              transform: `translateY(${spoken ? Math.sin(t*7+i*2)*4 : 0}px) rotate(${spoken ? Math.sin(t*5.2+i)*7 : 0}deg) scale(${spoken ? spring({frame: f - Math.round(w.e * 60), fps: 60, config: {damping: 10, stiffness: 200}}) * (1+Math.sin(t*6+i)*0.06) : 0})`}}>{w.emoji}</span>}
          </span>);
        })}
      </div>
    </div>
  </AbsoluteFill>);
};

// Frame-perimeter progress. Corners MUST be complete: centerline inset = strokeWidth/2
// (4px) so the 8px band sits flush 0..1080 / 0..1920; strokeLinejoin="miter" makes
// every passed corner a full square; strokeLinecap="square" extends each dash end by
// strokeWidth/2 so the start corner (top-left) and the leading end fill their corner
// square instead of the butt-cap triangle cut. Explicit path (not <rect>) so the dash
// start point and direction are defined. p uses (f+1)/1800 so the final frame is 100%.
export const ProgressBar:React.FC=()=>{const f=useCurrentFrame();const P=2*(1072+1912);const p=Math.min(1,(f+1)/1800);
const d="M4,4 H1076 V1916 H4 Z";
return(<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position:'absolute',left:0,top:0,pointerEvents:'none'}}>
<path d={d} fill="none" stroke="rgba(59,130,246,0.18)" strokeWidth={8} strokeLinejoin="miter"/>
<path d={d} fill="none" stroke="#3B82F6" strokeWidth={8} strokeLinejoin="miter" strokeLinecap="square"
 strokeDasharray={`${p*P} ${P}`} strokeDashoffset={0} style={{filter:'drop-shadow(0 0 10px #3B82F6)'}}/></svg>);};