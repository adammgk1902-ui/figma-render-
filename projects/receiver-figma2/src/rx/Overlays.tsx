// 2D layer over the 3D film: RTL Arabic word-build captions + English line, Figma selection box on the receiver,
// pin labels, the "Illustration" tag on the light stream, corner micro-labels.
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame, interpolate, spring} from 'remotion';
import {INTER, MONO, KUFI} from '../fonts';
import {FPS, project, receiverPoints, coreWorld, STREAM_DIR, al, dishY, grime, innerClear, barLevel, B1, B2, B3, TOTAL} from './world';
import {ramp} from '../kit/motion';
import CAPS from './captions.json';

const BLUE = '#3B82F6';
const cl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const fade = (t: number, a: number, b: number, fi = 0.25, fo = 0.25) => interpolate(t, [a - fi, a, b - fo, b], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
type W = {w: string; s: number; e: number; g?: number};
type Seg = {a: number; b: number; en: string; words: W[]};
const SEGS = CAPS as Seg[];

const Handle: React.FC<{l: string; tp: string}> = ({l, tp}) => <div style={{position: 'absolute', left: l, top: tp, width: 12, height: 12, background: '#fff', border: `2px solid ${BLUE}`, transform: 'translate(-50%,-50%)', boxSizing: 'border-box'}} />;

// ---------------------------------------------------------------- captions (Arabic RTL, word by word)
const Captions: React.FC<{t: number; f: number}> = ({t, f}) => {
  const seg = SEGS.find((s) => t >= s.a - 0.15 && t < s.b + 0.1);
  if (!seg) return null;
  const o = interpolate(t, [seg.a - 0.15, seg.a, seg.b - 0.05, seg.b + 0.1], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // group consecutive words that share a key group id into one boxed span
  const units: {ws: W[]; g?: number}[] = [];
  seg.words.forEach((w) => { const last = units[units.length - 1]; if (w.g && last && last.g === w.g) last.ws.push(w); else units.push({ws: [w], g: w.g}); });
  const enO = interpolate(t, [seg.a + 0.15, seg.a + 0.45], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 50, right: 50, top: 226, opacity: o}}>
      <div dir="rtl" lang="ar" style={{display: 'flex', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 20, rowGap: 6, minHeight: 120}}>
        {units.map((u, ui) => {
          const s0 = u.ws[0].s; const box = u.g ? spring({frame: f - Math.round(s0 * FPS), fps: FPS, config: {damping: 15, stiffness: 240, mass: 0.55}}) : 0;
          const shownBox = u.g && t >= s0 - 0.02;
          return (
            <span key={ui} style={{position: 'relative', display: 'inline-flex', gap: 16, padding: u.g ? '0 16px' : 0, direction: 'rtl'}}>
              {shownBox && <div style={{position: 'absolute', inset: '4px 0 0 0', background: 'rgba(59,130,246,0.26)', border: `2.5px solid ${BLUE}`, transformOrigin: 'right center', transform: `scaleX(${Math.min(1, box)})`, opacity: Math.min(1, box * 1.5)}}>
                {box > 0.85 && <><Handle l="0%" tp="0%" /><Handle l="100%" tp="0%" /><Handle l="0%" tp="100%" /><Handle l="100%" tp="100%" /></>}
              </div>}
              {u.ws.map((w, wi) => {
                const k = interpolate(t, [w.s - 0.03, w.s + 0.12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}); const a = 0.2 + 0.8 * k;
                const cur = t >= w.s - 0.03 && t < w.e + 0.05;
                return <span key={wi} style={{position: 'relative', fontFamily: KUFI, fontWeight: cur || u.g ? 800 : 700, fontSize: 66, lineHeight: 1.75, color: cur || u.g ? '#FFFFFF' : 'rgba(236,240,248,0.82)', opacity: a, filter: `blur(${((1 - k) * 3).toFixed(2)}px)`, textShadow: '0 4px 22px rgba(0,0,0,0.65)', whiteSpace: 'nowrap'}}>{w.w}</span>;
              })}
            </span>
          );
        })}
      </div>
      <div style={{marginTop: 14, textAlign: 'center', fontFamily: INTER, fontWeight: 400, fontSize: 31, letterSpacing: 0.3, color: 'rgba(214,222,238,0.86)', opacity: enO, textShadow: '0 2px 14px rgba(0,0,0,0.7)'}}>{seg.en}</div>
    </div>
  );
};

// ---------------------------------------------------------------- Figma selection box around the receiver (shot 2)
const Selection: React.FC<{t: number; f: number}> = ({t, f}) => {
  const T0 = 6.66, T1 = 8.45; if (t < T0 - 0.05 || t > T1 + 0.3) return null;
  const ps = receiverPoints(t).map((p) => project(t, p)); const pad = 26;
  let x0 = Math.min(...ps.map((p) => p.x)) - pad, x1 = Math.max(...ps.map((p) => p.x)) + pad, y0 = Math.min(...ps.map((p) => p.y)) - pad, y1 = Math.max(...ps.map((p) => p.y)) + pad;
  x0 = cl(x0, 40, 1040); x1 = cl(x1, 40, 1040); y0 = cl(y0, 560, 1690); y1 = cl(y1, 560, 1690);
  const k = spring({frame: f - Math.round(T0 * FPS), fps: FPS, config: {damping: 13, stiffness: 210, mass: 0.6}});
  const s = 1.18 - 0.18 * k; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; const w = (x1 - x0) * s, h = (y1 - y0) * s;
  const o = Math.min(1, k * 1.6) * interpolate(t, [T1, T1 + 0.3], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const W = Math.round(x1 - x0), H = Math.round(y1 - y0);
  return (
    <div style={{position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, border: `2.5px solid ${BLUE}`, opacity: o, boxShadow: '0 0 0 1px rgba(59,130,246,0.2)'}}>
      <Handle l="0%" tp="0%" /><Handle l="100%" tp="0%" /><Handle l="0%" tp="100%" /><Handle l="100%" tp="100%" />
      <Handle l="50%" tp="0%" /><Handle l="50%" tp="100%" /><Handle l="0%" tp="50%" /><Handle l="100%" tp="50%" />
      <div style={{position: 'absolute', left: 0, top: -44, background: BLUE, color: '#fff', fontFamily: INTER, fontWeight: 600, fontSize: 22, padding: '5px 10px', borderRadius: 4}}>Receiver</div>
      <div style={{position: 'absolute', left: '50%', bottom: -46, transform: 'translateX(-50%)', background: BLUE, color: '#fff', fontFamily: MONO, fontSize: 19, padding: '4px 9px', borderRadius: 4, whiteSpace: 'nowrap'}}>{W} × {H}</div>
    </div>
  );
};

// ---------------------------------------------------------------- pin label (ring + leader + bilingual tag)
const Pin: React.FC<{x: number; y: number; ar: string; en: string; o: number; len?: number; dir?: 1 | -1}> = ({x, y, ar, en, o, len = 170, dir = 1}) => {
  if (o <= 0.003) return null;
  const ly = y + dir * len * Math.min(1, o * 1.4); const tagY = dir > 0 ? ly + 8 : ly - 92;
  const tx = cl(x, 250, 830);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <circle cx={x} cy={y} r={9} fill="rgba(59,130,246,0.25)" stroke="#fff" strokeWidth={2.2} />
        <circle cx={x} cy={y} r={2.5} fill="#fff" />
        <polyline points={`${x},${y + dir * 10} ${x},${ly} ${tx},${ly}`} fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth={1.8} />
      </svg>
      <div style={{position: 'absolute', left: tx - 260, width: 520, top: tagY, display: 'flex', justifyContent: 'center'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '8px 18px', background: 'rgba(11,14,20,0.62)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 10, backdropFilter: 'blur(6px)'}}>
          <span dir="rtl" lang="ar" style={{fontFamily: KUFI, fontWeight: 700, fontSize: 34, color: '#fff', lineHeight: 1.5, whiteSpace: 'nowrap'}}>{ar}</span>
          <span style={{width: 6, height: 6, borderRadius: 6, background: BLUE}} />
          <span style={{fontFamily: INTER, fontWeight: 700, fontSize: 24, letterSpacing: '0.18em', color: '#fff'}}>{en}</span>
        </div>
      </div>
    </div>
  );
};

const Pins: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = [];
  // shot 1: honesty tag on the light stream
  {
    const o = fade(t, 1.0, 5.4, 0.5, 0.5);
    if (o > 0) { const p = project(t, coreWorld(t).addScaledVector(STREAM_DIR, 6.5)); const x = cl(p.x + 70, 80, 580), y = cl(p.y, 620, 1600);
      out.push(<div key="ill" style={{position: 'absolute', left: x, top: y, opacity: o * 0.95, fontFamily: MONO, fontSize: 21, letterSpacing: 2.5, whiteSpace: 'nowrap', color: '#E9D3A3', textShadow: '0 2px 10px rgba(0,0,0,0.8)'}}>
        <span style={{display: 'inline-block', width: 34, height: 1.5, background: '#E9D3A3', verticalAlign: 'middle', marginRight: 10}} />ILLUSTRATION · ABSTRACT LIGHT</div>); }
  }
  // shot 2: the receiver
  { const o = fade(t, 6.85, 8.45, 0.3, 0.3); const p = project(t, coreWorld(t)); out.push(<Pin key="rx" x={p.x} y={p.y} ar="جهاز الاستقبال" en="YOUR RECEIVER" o={o} len={Math.max(120, 1560 - p.y)} />); }
  // shot 3: the surface
  { const o = fade(t, 10.3, 11.35, 0.3, 0.25); const lp = new THREE.Vector3(...al(0.08, dishY(0.42) + 0.01, 0.4)); const p = project(t, lp);
    out.push(<Pin key="ph" x={cl(p.x, 120, 960)} y={cl(p.y, 700, 1350)} ar="حسية" en="PHYSICAL" o={o} len={220} />); }
  // shot 4: inside the core
  { const o = fade(t, 13.65, 15.2, 0.3, 0.3); const lp = new THREE.Vector3(...al(0.02, 0.09, -0.07)); const p = project(t, lp);
    const x = cl(p.x, 120, 960), y = cl(p.y, 700, 1300); out.push(<Pin key="in" x={x} y={y} ar="معنوية" en="INNER" o={o} len={260} />); }
  return <>{out}</>;
};

// ---------------------------------------------------------------- corner micro-labels
const st: React.CSSProperties = {position: 'absolute', fontFamily: MONO, fontSize: 21, letterSpacing: 2.5, color: '#8A93AA', textTransform: 'uppercase', textShadow: '0 2px 10px rgba(0,0,0,0.7)'};
const Micro: React.FC<{t: number}> = ({t}) => {
  const items = [
    {from: 0, fig: 'FIG.01', name: 'THE OUTPOURING', note: 'Illustration · abstract light', read: () => 'FLOW · CONTINUOUS'},
    {from: B1, fig: 'FIG.02', name: 'RECEIVER', note: 'Illustration', read: (t: number) => `SIGNAL ${Math.round([0, 1, 2, 3, 4].reduce((a, i) => a + Math.min(1, barLevel(t, i)), 0))}/5`},
    {from: B2, fig: 'FIG.03', name: 'SURFACE · PHYSICAL', note: 'Illustration · not to scale', read: (t: number) => `CLEAN ${Math.round((1 - grime(t)) * 100)}%`},
    {from: B3, fig: 'FIG.04', name: 'CORE · INNER', note: 'Illustration · not to scale', read: (t: number) => `NOISE ${Math.round((1 - innerClear(t)) * 100)}%`},
  ];
  let cur = items[0]; for (const it of items) if (t >= it.from) cur = it;
  const o = interpolate(t - cur.from, [0, 0.4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{...st, left: 56, top: 132, opacity: o}}><span style={{color: BLUE}}>■</span>&nbsp;{cur.fig} · {cur.name}</div>
      <div style={{...st, right: 56, top: 132}}>THE RECEIVER</div>
      <div style={{...st, left: 56, bottom: 150, opacity: o}}>{cur.note}</div>
      <div style={{...st, right: 56, bottom: 150, opacity: o}}>{cur.read(t)}</div>
      {[[40, 112], [1040, 112]].map(([x, y], i) => (<div key={i} style={{position: 'absolute', left: x - (i ? 18 : 0), top: y, width: 18, height: 18, borderTop: '2px solid #2A3142', [i ? 'borderRight' : 'borderLeft']: '2px solid #2A3142'} as React.CSSProperties} />))}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- grade (legibility gradients, vignette, grain) + fades
const Grade: React.FC<{f: number; t: number}> = ({f, t}) => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(3,5,10,0.62) 0%, rgba(3,5,10,0.35) 20%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.5) 100%)'}} />
    <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, opacity: 0.06, mixBlendMode: 'overlay'}}>
      <filter id="gr"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 30} /></filter>
      <rect width="1080" height="1920" filter="url(#gr)" />
    </svg>
    <AbsoluteFill style={{background: '#000', opacity: interpolate(t, [0, 0.45, TOTAL - 0.35, TOTAL], [1, 0, 0, 0.85], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} />
  </AbsoluteFill>
);

export const Overlays: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <Grade f={f} t={t} />
      <Pins t={t} />
      <Selection t={t} f={f} />
      <Micro t={t} />
      <Captions t={t} f={f} />
    </AbsoluteFill>
  );
};
void ramp;
