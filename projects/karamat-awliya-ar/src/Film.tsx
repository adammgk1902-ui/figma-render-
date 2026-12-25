
import React, {useMemo, useRef, useLayoutEffect} from 'react';
import {AbsoluteFill, useCurrentFrame, spring, interpolate, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Sparkles} from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import caps from './captions.json';

// Figma-style (cold-water method): every sentence its own labelled object,
// anchor path returns reframed, signature 3D dive, Figma-box captions, cards.
// Topic: karamat of the awliya. Symbolic objects only, no faces, no depiction of Allah.
const FPS = 60;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const ramp = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
const win = (t: number, a: number, b: number, fi = 0.45, fo = 0.45) =>
  Math.min(ramp(t, a - fi / 2, a + fi / 2), 1 - ramp(t, b - fo / 2, b + fo / 2));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const C = {bg: '#0B0E14', blue: '#3B82F6', cyan: '#38BDF8', ice: '#7DD3FC', amber: '#F59E0B',
  gold: '#FDE68A', orange: '#F97316', red: '#EF4444', green: '#22C55E', grey: '#8B93A7',
  dim: '#4B5263', white: '#F5F7FB'};
const FONT = '"Noto Kufi Arabic", "Noto Naskh Arabic", Tahoma, Arial, sans-serif';
const MONO = '"Noto Kufi Arabic", "Noto Naskh Arabic", Tahoma, Arial, sans-serif';
const useT = () => warp(useCurrentFrame() / FPS);
const pop = (f: number, at: number, stiff = 170) =>
  spring({frame: f - Math.round(at * FPS), fps: FPS, config: {damping: 15, stiffness: stiff, mass: 0.7}});
// scene bounds from voice word timings
const B = [0, 4.25, 8.75, 13.81, 16.45, 19.79, 22.99, 25.65, 28.33, 32.11, 35.19, 38.89, 42.13, 46.77, 50.85, 54.33, 60.2];
const NB = [0.0, 4.63, 9.45, 13.71, 17.28, 21.48, 25.94, 28.86, 32.68, 36.32, 40.46, 44.98, 48.2, 53.38, 57.4, 62.14, 69.29];
// Arabic Saudi cut: same visuals, scene time warped to Arabic voice bounds.
function warp(nt: number) {
  if (nt <= 0) return 0;
  for (let i = 0; i < NB.length - 1; i++) {
    if (nt <= NB[i + 1]) return B[i] + (B[i + 1] - B[i]) * ((nt - NB[i]) / (NB[i + 1] - NB[i]));
  }
  return B[B.length - 1];
}
const useF = () => Math.round(warp(useCurrentFrame() / FPS) * FPS);

// ---------- chrome ----------
const R = rng(19);
const P = Array.from({length: 90}, () => ({x: R() * 1080, y: R() * 1920, r: 0.6 + R() * 2.2,
  vx: (R() - 0.5) * 6, vy: -4 - R() * 10, a: 0.08 + R() * 0.28, ph: R() * 6.28}));
const Background: React.FC = () => {
  const f = useF(); const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!; ctx.clearRect(0, 0, 1080, 1920);
    const t = f / FPS;
    for (const p of P) {
      const x = ((p.x + p.vx * t + Math.sin(t * 0.4 + p.ph) * 18) % 1080 + 1080) % 1080;
      const y = ((p.y + p.vy * t) % 1920 + 1920) % 1920;
      ctx.beginPath(); ctx.fillStyle = `rgba(190,205,255,${p.a * (0.6 + 0.4 * Math.sin(t * 1.3 + p.ph))})`;
      ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  }, [f]);
  return (<AbsoluteFill style={{background: C.bg}}>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 55% at 50% 52%, rgba(50,60,110,0.24) 0%, rgba(11,14,20,0) 70%)'}} />
    <canvas ref={ref} width={1080} height={1920} style={{position: 'absolute', inset: 0}} />
  </AbsoluteFill>);
};
const FIG: [number, string][] = [[0, 'الباب المقفل'], [4.25, 'المستوى'], [8.75, 'من هم الأولياء؟'],
  [13.81, 'لا خوف ولا حزن'], [16.45, 'عطيّة'], [19.79, 'ليست بقدرته'], [22.99, 'مريم · ٣:٣٧'],
  [25.65, 'العرش · ٢٧:٤٠'], [28.33, 'انتبه'], [32.11, 'الاختبار'], [35.19, 'داخل القلب'],
  [42.13, 'خطوات يومية'], [46.77, 'اخدم · اصبر · لا تطارد'], [50.85, 'الهدف'], [54.33, 'شاركها']];
const Micro: React.FC = () => {
  const t = useT(); let cur = FIG[0]; for (const x of FIG) if (t >= x[0]) cur = x;
  const st: React.CSSProperties = {position: 'absolute', fontFamily: MONO, fontSize: 21,
    letterSpacing: 0, color: '#7C849A', textTransform: 'uppercase'};
  const bl = t < 8.75 ? 'رسم توضيحي · رمزي' : t < 16.45 ? 'القرآن ١٠:٦٢–٦٣'
    : t < 28.33 ? 'القرآن ٣:٣٧ · ٢٧:٤٠' : t < 42.13 ? 'البخاري ٦٥٠٢' : 'المصادر على البطاقات';
  return (<AbsoluteFill style={{pointerEvents: 'none'}}>
    <div style={{...st, left: 56, top: 132}}><span style={{color: C.blue}}>■</span>&nbsp;{cur[1]}</div>
    <div style={{...st, right: 56, top: 132}}>كرامات أولياء الله</div>
    <div style={{...st, left: 56, bottom: 150}}>{bl}</div>
    <div style={{...st, right: 56, bottom: 150}}>ليس بمقياس حقيقي</div>
  </AbsoluteFill>);
};
type W = {t: string; s: number; e: number; hl: boolean};
const CUES = caps as unknown as {start: number; end: number; words: W[]}[];
const Handle: React.FC<{x: string; y: string}> = ({x, y}) => (
  <div style={{position: 'absolute', width: 11, height: 11, background: '#fff', border: `2px solid ${C.blue}`,
    left: x, top: y, transform: 'translate(-50%,-50%)', boxSizing: 'border-box'}} />);
const Captions: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const cue = CUES.find((c) => t >= c.start - 0.05 && t < c.end);
  if (!cue) return null;
  const inK = spring({frame: f - Math.round((cue.start - 0.05) * FPS), fps: FPS,
    config: {damping: 16, stiffness: 220, mass: 0.6}});
  const outK = interpolate(t, [cue.end - 0.08, cue.end], [1, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (<AbsoluteFill style={{pointerEvents: 'none'}}>
    <div style={{position: 'absolute', left: 60, right: 60, top: 220, height: 200, display: 'flex',
      alignItems: 'center', justifyContent: 'center', direction: 'rtl'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
        columnGap: 18, rowGap: 14, opacity: outK * inK,
        transform: `translateY(${(1 - inK) * 18}px) scale(${0.94 + 0.06 * inK})`}}>
        {cue.words.map((w, i) => {
          const spoken = t >= w.s - 0.04;
          const hk = w.hl ? spring({frame: f - Math.round(w.s * FPS), fps: FPS,
            config: {damping: 14, stiffness: 260, mass: 0.5}}) : 0;
          return (<span key={i} style={{position: 'relative', fontFamily: FONT, fontWeight: 700,
            fontSize: 66, lineHeight: 1.1, letterSpacing: 0, color: '#FFF', opacity: spoken ? 1 : 0.42,
            textShadow: '0 4px 24px rgba(0,0,0,0.6)', padding: w.hl ? '2px 10px' : 0, whiteSpace: 'nowrap'}}>
            {w.hl && spoken && (<div style={{position: 'absolute', inset: 0, background: 'rgba(59,130,246,0.28)',
              border: `2.5px solid ${C.blue}`, transformOrigin: 'left center',
              transform: `scaleX(${hk})`, opacity: Math.min(1, hk * 1.4)}}>
              {hk > 0.85 && (<><Handle x="0%" y="0%" /><Handle x="100%" y="0%" />
                <Handle x="0%" y="100%" /><Handle x="100%" y="100%" /></>)}
            </div>)}
            <span style={{position: 'relative'}}>{w.t}</span>
          </span>);
        })}
      </div>
    </div>
  </AbsoluteFill>);
};
const Pill: React.FC<{x: number; y: number; k: number; title: string; sub?: string; color?: string}> =
  ({x, y, k, title, sub, color = C.cyan}) => k <= 0.01 ? null : (
  <div style={{position: 'absolute', left: x, top: y, opacity: clamp(k), fontFamily: FONT,
    transform: `translate(-50%,-50%) scale(${0.9 + 0.1 * clamp(k)})`, textAlign: 'center',
    background: 'rgba(13,18,28,0.92)', border: `1.5px solid ${color}`, borderRadius: 16, padding: '10px 22px'}}>
    <div style={{color: '#FFF', fontWeight: 700, fontSize: 34, whiteSpace: 'nowrap'}}>{title}</div>
    {sub && <div style={{color: C.grey, fontFamily: MONO, fontSize: 19, letterSpacing: 0}}>{sub}</div>}
  </div>);
const Card: React.FC<{at: number; kicker: string; children: React.ReactNode; y?: number}> =
  ({at, kicker, children, y = 1430}) => {
  const f = useF(); const k = pop(f, at);
  return (<div style={{position: 'absolute', left: 110, right: 110, top: y, fontFamily: FONT,
    background: 'rgba(12,16,26,0.92)', border: '1.5px solid #263048', borderRadius: 22,
    padding: '26px 34px', opacity: clamp(k),
    transform: `translateY(${(1 - k) * 40}px) scale(${0.94 + 0.06 * k})`}}>
    <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 0, color: C.blue, marginBottom: 10}}>
      ■ {kicker}</div>{children}</div>);
};
const Big: React.FC<{children: React.ReactNode; color?: string; size?: number}> =
  ({children, color = '#FFF', size = 54}) => (
  <div style={{fontWeight: 800, fontSize: size, color, letterSpacing: 0, lineHeight: 1.12}}>{children}</div>);
const Scene: React.FC<{a: number; b: number; kind?: string; children: React.ReactNode}> =
  ({a, b, kind = 'slide', children}) => {
  const t = useT(); const o = win(t, a, b, 0.45, 0.45);
  if (o <= 0.001) return null;
  const ik = ramp(t, a - 0.22, a + 0.35), ok = ramp(t, b - 0.35, b + 0.22);
  let tr = '';
  if (kind === 'slide') tr = `translateX(${lerp(220, 0, ik) + lerp(0, -220, ok)}px)`;
  else if (kind === 'zoom') tr = `scale(${lerp(0.82, 1, ik) * lerp(1, 1.12, ok)})`;
  else if (kind === 'rise') tr = `translateY(${lerp(160, 0, ik) + lerp(0, -120, ok)}px)`;
  else if (kind === 'flip') tr = `perspective(1200px) rotateY(${lerp(38, 0, ik) + lerp(0, -38, ok)}deg)`;
  return (<AbsoluteFill style={{opacity: o, transform: tr}}>{children}</AbsoluteFill>);
};
const Sweep: React.FC<{at: number; color?: string}> = ({at, color = 'rgba(253,230,138,0.32)'}) => {
  const t = useT(); const k = ramp(t, at - 0.25, at + 0.35);
  if (k <= 0 || k >= 1) return null;
  return (<AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
    <div style={{position: 'absolute', top: -200, bottom: -200, width: 260,
      left: lerp(-350, 1250, k), transform: 'rotate(18deg)',
      background: `linear-gradient(90deg, transparent, ${color}, transparent)`}} />
  </AbsoluteFill>);
};

// ---------- shared symbolic objects ----------
const Door: React.FC<{cx: number; cy: number; s: number; glow: number; t: number; id: string}> =
  ({cx, cy, s, glow, t, id}) => (
  <g transform={`translate(${cx},${cy}) scale(${s})`}>
    <defs>
      <radialGradient id={`${id}g`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.85" />
        <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.38" />
        <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E2A44" /><stop offset="100%" stopColor="#0E1626" />
      </linearGradient>
    </defs>
    <circle cx={0} cy={-40} r={360} fill={`url(#${id}g)`} opacity={0.35 + glow * 0.6} />
    {Array.from({length: 12}, (_, i) => {
      const a = (i / 12) * Math.PI * 2 + t * 0.12;
      return <line key={i} x1={Math.cos(a) * 190} y1={-40 + Math.sin(a) * 190}
        x2={Math.cos(a) * (260 + glow * 70)} y2={-40 + Math.sin(a) * (260 + glow * 70)}
        stroke="#FDE68A" strokeWidth={5} strokeLinecap="round" opacity={glow * 0.7} />;
    })}
    <path d="M -170 320 L -170 -120 A 170 170 0 0 1 170 -120 L 170 320 Z"
      fill={`url(#${id}d)`} stroke="#3B82F6" strokeWidth={5} />
    <path d="M -132 320 L -132 -112 A 132 132 0 0 1 132 -112 L 132 320"
      fill="none" stroke="#F59E0B" strokeWidth={3} opacity={0.35 + glow * 0.65} />
    <line x1={0} y1={-244} x2={0} y2={320} stroke="#FDE68A" strokeWidth={4 + glow * 9}
      opacity={0.35 + glow * 0.65} strokeLinecap="round" />
    <line x1={-170} y1={320} x2={170} y2={320} stroke="#FDE68A" strokeWidth={4 + glow * 7}
      opacity={0.3 + glow * 0.7} strokeLinecap="round" />
    {[-70, 70].map((x) => (
      <g key={x}>
        <rect x={x - 42} y={-150} width={84} height={150} rx={14} fill="none" stroke="#2A3A5C" strokeWidth={4} />
        <rect x={x - 42} y={40} width={84} height={190} rx={14} fill="none" stroke="#2A3A5C" strokeWidth={4} />
      </g>))}
    {/* padlock */}
    <g transform={`translate(0,${6 + Math.sin(t * 2.2) * 4})`}>
      <path d="M -34 0 L -34 -38 A 34 34 0 0 1 34 -38 L 34 0" fill="none" stroke="#E2E8F0" strokeWidth={13} />
      <rect x={-52} y={-6} width={104} height={92} rx={16} fill="#334155" stroke="#94A3B8" strokeWidth={4} />
      <circle cx={0} cy={32} r={13} fill="#FDE68A" />
      <rect x={-6} y={32} width={12} height={30} rx={6} fill="#FDE68A" />
    </g>
  </g>);
// anchor: rising path of steps to the light-door (returns reframed)
const Anchor: React.FC<{t: number; lit: number; id: string}> = ({t, lit, id}) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920">
    {/* distant mosque silhouette */}
    <g opacity={0.5} fill="#101A2E" stroke="#26365A" strokeWidth={3}>
      <rect x={90} y={1180} width={900} height={26} />
      <path d="M 430 1180 L 430 1080 A 110 110 0 0 1 650 1080 L 650 1180 Z" />
      <rect x={150} y={980} width={34} height={200} /><path d="M 140 980 L 167 900 L 194 980 Z" />
      <rect x={896} y={980} width={34} height={200} /><path d="M 886 980 L 913 900 L 940 980 Z" />
      <line x1={540} y1={972} x2={540} y2={920} stroke="#F59E0B" strokeWidth={5} />
      <circle cx={540} cy={908} r={11} fill="#FDE68A" stroke="none" />
    </g>
    <Door cx={540} cy={760} s={0.92} glow={0.45 + lit * 0.55} t={t} id={id} />
    {Array.from({length: 7}, (_, i) => {
      const k = clamp(lit * 7 - i);
      const y = 1330 - i * 62, w = 760 - i * 78;
      return (<g key={i}>
        <rect x={540 - w / 2} y={y} width={w} height={44} rx={12}
          fill={k > 0.5 ? '#2A2410' : '#131C30'} stroke={k > 0.5 ? '#F59E0B' : '#26365A'}
          strokeWidth={3.5} opacity={0.55 + k * 0.45} />
        <circle cx={540 - w / 2 + 44} cy={y + 22} r={10}
          fill={k > 0.5 ? '#FDE68A' : '#334155'} />
      </g>);
    })}
  </svg>);
const Book: React.FC<{cx: number; cy: number; s: number; open: number}> = ({cx, cy, s, open}) => (
  <g transform={`translate(${cx},${cy}) scale(${s})`}>
    <path d={`M 0 90 C -90 ${60 - open * 30} -180 ${70 - open * 20} -240 40 L -240 -130 C -180 -160 -90 -150 0 -115 Z`}
      fill="#F5EFE0" stroke="#B45309" strokeWidth={5} />
    <path d={`M 0 90 C 90 ${60 - open * 30} 180 ${70 - open * 20} 240 40 L 240 -130 C 180 -160 90 -150 0 -115 Z`}
      fill="#FBF6E9" stroke="#B45309" strokeWidth={5} />
    <path d="M -240 40 L -240 78 C -180 108 -90 98 0 128 L 0 90" fill="#7C2D12" />
    <path d="M 240 40 L 240 78 C 180 108 90 98 0 128 L 0 90" fill="#9A3412" />
    {[-1, 1].map((side) => Array.from({length: 6}, (_, i) => (
      <line key={`${side}-${i}`} x1={side * 36} y1={-88 + i * 30} x2={side * 198} y2={-104 + i * 30}
        stroke="#94A3B8" strokeWidth={7} strokeLinecap="round" opacity={0.75} />)))}
    <path d="M -58 -96 A 62 62 0 1 0 -58 28 A 50 50 0 1 1 -58 -96" fill="#F59E0B" opacity={0.9}
      transform="translate(118,-34) scale(0.62)" />
  </g>);
const Basket: React.FC<{cx: number; cy: number; s: number}> = ({cx, cy, s}) => (
  <g transform={`translate(${cx},${cy}) scale(${s})`}>
    <circle cx={-70} cy={-78} r={52} fill="#F59E0B" /><circle cx={55} cy={-92} r={58} fill="#EF4444" />
    <circle cx={0} cy={-52} r={50} fill="#22C55E" /><circle cx={-118} cy={-40} r={40} fill="#F97316" />
    <circle cx={118} cy={-42} r={42} fill="#A855F7" />
    <path d="M -190 -30 L 190 -30 L 140 170 L -140 170 Z" fill="#92600F" stroke="#F59E0B" strokeWidth={5} />
    {[-110, -55, 0, 55, 110].map((x) => (
      <line key={x} x1={x} y1={-30} x2={x * 0.78} y2={170} stroke="#5C3D08" strokeWidth={9} />))}
    {[-30, 40, 105].map((y) => (
      <line key={y} x1={-182 + (y + 30) * 0.24} y1={y} x2={182 - (y + 30) * 0.24} y2={y}
        stroke="#5C3D08" strokeWidth={9} />))}
    <path d="M -150 -30 A 150 130 0 0 1 150 -30" fill="none" stroke="#FDE68A" strokeWidth={10} />
  </g>);
const Heart2D: React.FC<{cx: number; cy: number; s: number; glow: number; t: number}> =
  ({cx, cy, s, glow, t}) => {
  const beat = 1 + Math.sin(t * 4.4) * 0.035;
  return (<g transform={`translate(${cx},${cy}) scale(${s * beat})`}>
    <circle r={215} fill="#F59E0B" opacity={0.10 + glow * 0.16} />
    <path d="M 0 165 C -190 40 -215 -60 -150 -128 C -95 -185 -18 -160 0 -92 C 18 -160 95 -185 150 -128 C 215 -60 190 40 0 165 Z"
      fill="#7F1D2D" stroke="#FB7185" strokeWidth={6} />
    <path d="M 0 165 C -190 40 -215 -60 -150 -128 C -95 -185 -18 -160 0 -92 C 18 -160 95 -185 150 -128 C 215 -60 190 40 0 165 Z"
      fill="#F59E0B" opacity={glow * 0.4} />
    <circle cy={-18} r={34 + glow * 26} fill="#FFF7ED" opacity={0.35 + glow * 0.65} />
    <circle cy={-18} r={15 + glow * 12} fill="#FFFFFF" opacity={0.5 + glow * 0.5} />
  </g>);
};
const Scales: React.FC<{cx: number; cy: number; s: number; tilt: number}> = ({cx, cy, s, tilt}) => (
  <g transform={`translate(${cx},${cy}) scale(${s})`}>
    <line x1={0} y1={-190} x2={0} y2={230} stroke="#CBD5E1" strokeWidth={15} strokeLinecap="round" />
    <circle cy={-215} r={26} fill="#FDE68A" />
    <path d="M -120 270 L 120 270 L 70 230 L -70 230 Z" fill="#334155" stroke="#94A3B8" strokeWidth={4} />
    <g transform={`rotate(${tilt} 0 -165)`}>
      <line x1={-300} y1={-165} x2={300} y2={-165} stroke="#CBD5E1" strokeWidth={13} strokeLinecap="round" />
      {[-300, 300].map((x) => (
        <g key={x} transform={`translate(${x},-165) rotate(${-tilt})`}>
          <line x1={0} y1={0} x2={-105} y2={150} stroke="#94A3B8" strokeWidth={6} />
          <line x1={0} y1={0} x2={105} y2={150} stroke="#94A3B8" strokeWidth={6} />
          <path d="M -125 150 A 125 70 0 0 0 125 150 Z" fill="#1E293B" stroke="#F59E0B" strokeWidth={6} />
        </g>))}
    </g>
  </g>);
const Cross: React.FC<{cx: number; cy: number; s: number; k: number}> = ({cx, cy, s, k}) => (
  <g transform={`translate(${cx},${cy}) scale(${s})`} opacity={clamp(k)}>
    <circle r={95} fill="none" stroke="#EF4444" strokeWidth={17} />
    <line x1={-66} y1={66} x2={66} y2={-66} stroke="#EF4444" strokeWidth={17} strokeLinecap="round" />
  </g>);

// ---------- S1 locked door ----------
const S1Door: React.FC = () => {
  const t = useT(); const f = useF();
  const glow = ramp(t, 0.7, 2.4);
  const keyK = pop(f, 3.2, 200);
  return (<Scene a={B[0]} b={B[1]} kind="zoom">
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <ellipse cx={540} cy={1335} rx={430} ry={70} fill="#F59E0B" opacity={0.10 + glow * 0.16} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={540 - (400 - i * 70)} y={1305 + i * 58} width={(400 - i * 70) * 2} height={42}
          rx={12} fill="#131C30" stroke={i === 0 ? '#F59E0B' : '#26365A'} strokeWidth={3.5} />))}
      <Door cx={540} cy={900} s={1.18} glow={glow} t={t} id="s1" />
      {/* key that is NOT needed, crossed */}
      <g transform={`translate(838,1245) rotate(-28) scale(${clamp(keyK)})`} opacity={clamp(keyK)}>
        <circle cx={-70} cy={0} r={42} fill="none" stroke="#CBD5E1" strokeWidth={15} />
        <line x1={-28} y1={0} x2={120} y2={0} stroke="#CBD5E1" strokeWidth={15} strokeLinecap="round" />
        <line x1={82} y1={0} x2={82} y2={44} stroke="#CBD5E1" strokeWidth={14} strokeLinecap="round" />
        <line x1={120} y1={0} x2={120} y2={56} stroke="#CBD5E1" strokeWidth={14} strokeLinecap="round" />
      </g>
      <Cross cx={838} cy={1245} s={0.85} k={ramp(t, 3.45, 3.8)} />
    </svg>
    <Pill x={540} y={520} k={pop(f, 1.9)} title="باب مقفل" sub="نور، بدون مفتاح" color={C.amber} />
    <Card at={2.35} kicker="السؤال" y={1500}>
      <Big>نور يدخل من <span style={{color: C.gold}}>باب مقفل؟</span></Big>
    </Card>
  </Scene>);
};
// ---------- S2 anchor path preview ----------
const S2Path: React.FC = () => {
  const t = useT(); const f = useF();
  const lit = ramp(t, 4.7, 7.9);
  return (<Scene a={B[1]} b={B[2]} kind="slide">
    <div style={{transform: `translateY(${lerp(30, -70, ramp(t, B[1], B[2]))}px) scale(1.09)`, transformOrigin: '50% 42%'}}>
      <Anchor t={t} lit={lit} id="s2" />
    </div>
    <Pill x={540} y={520} k={pop(f, 6.0)} title="الكرامات" sub="وش هي؟" color={C.amber} />
    <Pill x={540} y={1408} k={pop(f, 7.7)} title="هالمستوى" sub="كيف نوصل له؟" color={C.cyan} />
  </Scene>);
};
// ---------- S3 definition ----------
const S3Def: React.FC = () => {
  const t = useT(); const f = useF();
  const tilt = Math.sin(t * 1.6) * 3 * (1 - ramp(t, 12.4, 13.4));
  return (<Scene a={B[2]} b={B[3]} kind="rise">
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <Scales cx={540} cy={920} s={0.98} tilt={tilt} />
      <Heart2D cx={246} cy={812} s={0.42} glow={0.55} t={t} />
      <g transform="translate(834,828) scale(0.9)">
        <path d="M 0 -95 L 78 -62 L 78 28 Q 78 92 0 122 Q -78 92 -78 28 L -78 -62 Z"
          fill="#2A2410" stroke="#F59E0B" strokeWidth={6} />
        <path d="M -22 -38 A 48 48 0 1 0 -22 42 A 40 40 0 1 1 -22 -38" fill="#FDE68A" />
      </g>
    </svg>
    <Pill x={246} y={1065} k={pop(f, 11.2)} title="آمنوا" sub="إيمان" color={C.cyan} />
    <Pill x={834} y={1065} k={pop(f, 12.2)} title="التقوى" sub="مراقبة الله" color={C.amber} />
    <Pill x={540} y={560} k={pop(f, 9.8)} title="الأولياء" sub="أولياء الله" color={C.gold} />
    <Card at={10.9} kicker="القرآن ١٠:٦٢–٦٣">
      <Big size={48}>«الذين آمنوا وكانوا <span style={{color: C.gold}}>يتّقون</span>»</Big>
    </Card>
  </Scene>);
};
// ---------- S4 no fear no grief ----------
const S4Calm: React.FC = () => {
  const t = useT(); const f = useF();
  const dissolve = ramp(t, 14.7, 16.3);
  return (<Scene a={B[3]} b={B[4]} kind="slide">
    <div style={{opacity: 0.95}}><Anchor t={t} lit={0.75} id="s4" /></div>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
      {[['الخوف', 262, 625], ['الحزن', 818, 625]].map(([label, x, y], i) => (
        <g key={label as string} opacity={1 - dissolve} transform={`translate(${x},${y - dissolve * 130})`}>
          <ellipse rx={165} ry={82} fill="#1E293B" stroke="#475569" strokeWidth={4} />
          <ellipse cx={-80} cy={-42} rx={95} ry={62} fill="#273549" />
          <ellipse cx={82} cy={-40} rx={100} ry={66} fill="#273549" />
          {Array.from({length: 7}, (_, j) => (
            <line key={j} x1={-120 + j * 40} y1={88} x2={-140 + j * 40} y2={140}
              stroke="#38BDF8" strokeWidth={6} strokeLinecap="round" opacity={0.7} />))}
          <text y={16} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={46}
            fill="#CBD5E1">{label}</text>
          <Cross cx={0} cy={0} s={1.25} k={ramp(t, 14.55 + i * 0.95, 14.9 + i * 0.95)} />
        </g>))}
      <circle cx={540} cy={760} r={120 + dissolve * 190} fill="none" stroke="#FDE68A"
        strokeWidth={5} opacity={dissolve * 0.8} />
    </svg>
    <Card at={15.5} kicker="القرآن ١٠:٦٢">
      <Big>لا خوف عليهم، <span style={{color: C.gold}}>ولا هم يحزنون.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S5 gift ----------
const S5Gift: React.FC = () => {
  const t = useT(); const f = useF();
  const drop = ramp(t, 17.5, 19.2);
  const orbY = lerp(560, 905, drop);
  return (<Scene a={B[4]} b={B[5]} kind="zoom">
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <Heart2D cx={540} cy={1010} s={1.05} glow={drop} t={t} />
      <line x1={540} y1={470} x2={540} y2={orbY - 60} stroke="#FDE68A" strokeWidth={6}
        strokeDasharray="4 20" strokeLinecap="round" opacity={0.8} />
      <circle cx={540} cy={orbY} r={86} fill="#F59E0B" opacity={0.28} />
      <circle cx={540} cy={orbY} r={52} fill="#FDE68A" />
      <circle cx={540} cy={orbY} r={26} fill="#FFFFFF" />
      {Array.from({length: 10}, (_, i) => {
        const a = (i / 10) * Math.PI * 2 + t * 0.8;
        return <circle key={i} cx={540 + Math.cos(a) * 105} cy={orbY + Math.sin(a) * 105}
          r={7} fill="#FDE68A" opacity={0.85} />;
      })}
    </svg>
    <Pill x={540} y={520} k={pop(f, 17.6)} title="الكرامة" sub="عطيّة تُمنح" color={C.amber} />
    <Pill x={540} y={1310} k={pop(f, 18.55)} title="العبد الصالح" sub="يتلقّاها، ما يملكها" color={C.cyan} />
    <Card at={18.85} kicker="تُمنح" y={1440}>
      <Big size={48}>يتلقّاها <span style={{color: C.gold}}>عطيّة.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S6 not prophethood / not own power ----------
const S6Not: React.FC = () => {
  const t = useT(); const f = useF();
  return (<Scene a={B[5]} b={B[6]} kind="slide">
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      {/* seal badge */}
      <g transform={`translate(300,855) scale(${clamp(pop(f, 20.0))})`}>
        <circle r={150} fill="#16213A" stroke="#3B82F6" strokeWidth={6} />
        <circle r={112} fill="none" stroke="#F59E0B" strokeWidth={4} strokeDasharray="10 12" />
        <path d="M -34 -58 A 66 66 0 1 0 -34 58 A 54 54 0 1 1 -34 -58" fill="#FDE68A" />
        <circle cx={52} cy={-44} r={13} fill="#FFF" />
      </g>
      <Cross cx={300} cy={855} s={1.55} k={ramp(t, 20.35, 20.75)} />
      {/* battery = own power */}
      <g transform={`translate(780,855) scale(${clamp(pop(f, 21.1))})`}>
        <rect x={-150} y={-82} width={280} height={164} rx={26} fill="#16213A" stroke="#38BDF8" strokeWidth={6} />
        <rect x={140} y={-38} width={34} height={76} rx={10} fill="#38BDF8" />
        <path d="M 18 -62 L -52 18 L 2 18 L -24 66 L 62 -22 L 6 -22 Z" fill="#FDE68A" />
      </g>
      <Cross cx={780} cy={855} s={1.55} k={ramp(t, 21.95, 22.35)} />
    </svg>
    <Pill x={300} y={1125} k={pop(f, 20.1)} title="النبوة" sub="ليست هذه" color={C.blue} />
    <Pill x={780} y={1125} k={pop(f, 21.2)} title="قدرته الذاتية" sub="أبدًا" color={C.cyan} />
    <Card at={21.95} kicker="الحدّ الفاصل">
      <Big size={48}>عطيّة من الله، <span style={{color: C.gold}}>مو قدرة خارقة.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S7 Maryam mihrab ----------
const S7Maryam: React.FC = () => {
  const t = useT(); const f = useF();
  const appear = ramp(t, 23.9, 24.9);
  return (<Scene a={B[6]} b={B[7]} kind="zoom">
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <path d="M 240 1300 L 240 760 A 300 300 0 0 1 840 760 L 840 1300"
        fill="#101A2E" stroke="#3B82F6" strokeWidth={7} />
      <path d="M 310 1300 L 310 790 A 230 230 0 0 1 770 790 L 770 1300"
        fill="#0D1524" stroke="#F59E0B" strokeWidth={4} opacity={0.8} />
      <circle cx={540} cy={700} r={185} fill="#F59E0B" opacity={0.05 + appear * 0.07} />
      {/* prayer mat, no person depicted */}
      <g transform="translate(540,1252)">
        <rect x={-150} y={-72} width={300} height={150} rx={18} fill="#14532D" stroke="#22C55E" strokeWidth={5} />
        <path d="M -90 55 L -90 -18 A 90 90 0 0 1 90 -18 L 90 55" fill="none" stroke="#FDE68A" strokeWidth={5} />
      </g>
      <g opacity={appear} transform={`translate(0,${lerp(46, 0, appear)})`}>
        <Basket cx={540} cy={928} s={0.92} />
      </g>
      {Array.from({length: 12}, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + t * 1.4;
        return <circle key={i} cx={540 + Math.cos(a) * 235} cy={930 + Math.sin(a) * 190}
          r={7} fill="#FDE68A" opacity={appear * (0.5 + 0.5 * Math.sin(t * 5 + i))} />;
      })}
    </svg>
    <Pill x={540} y={520} k={pop(f, 24.7)} title="المحراب" sub="مكان عبادة مريم" color={C.cyan} />
    <Pill x={540} y={1405} k={pop(f, 23.8)} title="الرزق" sub="وجدته جاهزًا" color={C.amber} />
    <Card at={25.0} kicker="القرآن ٣:٣٧" y={1480}>
      <Big size={46}>«هو من عند <span style={{color: C.gold}}>الله</span>»</Big>
    </Card>
  </Scene>);
};
// ---------- S8 throne blink ----------
const S8Throne: React.FC = () => {
  const t = useT(); const f = useF();
  const blink = ramp(t, 27.55, 27.8) * (1 - ramp(t, 27.95, 28.25));
  const moved = ramp(t, 27.6, 27.85);
  const tx = lerp(300, 760, moved);
  return (<Scene a={B[7]} b={B[8]} kind="slide">
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect x={90} y={1180} width={900} height={22} fill="#26365A" />
      {[300, 760].map((x) => (
        <g key={x} opacity={0.35}>
          <rect x={x - 130} y={1130} width={260} height={50} rx={12} fill="none" stroke="#475569" strokeWidth={4} strokeDasharray="12 12" />
        </g>))}
      <g transform={`translate(${tx},905)`}>
        <path d="M -120 230 L -120 -190 A 120 120 0 0 1 120 -190 L 120 230 L 70 230 L 70 30 L -70 30 L -70 230 Z"
          fill="#3B2A0E" stroke="#F59E0B" strokeWidth={7} />
        <circle cy={-150} r={52} fill="#FDE68A" opacity={0.9} />
        <rect x={-62} y={-78} width={124} height={108} rx={22} fill="#7F1D2D" stroke="#FB7185" strokeWidth={4} />
        <rect x={-168} y={-28} width={52} height={96} rx={18} fill="#92600F" stroke="#FDE68A" strokeWidth={4} />
        <rect x={116} y={-28} width={52} height={96} rx={18} fill="#92600F" stroke="#FDE68A" strokeWidth={4} />
        <rect x={-150} y={30} width={300} height={62} rx={16} fill="#92600F" stroke="#FDE68A" strokeWidth={5} />
        <rect x={-128} y={92} width={42} height={138} fill="#5C3D08" />
        <rect x={86} y={92} width={42} height={138} fill="#5C3D08" />
        {[-80, 0, 80].map((x) => <circle key={x} cx={x} cy={-235} r={17} fill="#EF4444" />)}
      </g>
      {/* eye blink shutter */}
      <g transform="translate(355,565) scale(0.88)">
        <path d="M -205 0 Q 0 -145 205 0 Q 0 145 -205 0 Z" fill="#F5F7FB" />
        <circle r={60} fill="#1D4ED8" /><circle r={27} fill="#0B0E14" />
        <circle cx={20} cy={-22} r={11} fill="#FFF" />
        <path d={`M -205 0 Q 0 ${lerp(-145, 145, blink)} 205 0 Q 0 -145 -205 0 Z`} fill="#1E2A44" opacity={blink * 0.98} />
        <path d={`M -205 0 Q 0 ${lerp(-145, 145, blink)} 205 0`} fill="none" stroke="#0B0E14" strokeWidth={9} strokeLinecap="round" />
        <path d="M -205 0 Q 0 -145 205 0" fill="none" stroke="#3B82F6" strokeWidth={7} />
      </g>
      <line x1={330} y1={1280} x2={730} y2={1280} stroke="#FDE68A" strokeWidth={7}
        strokeDasharray="16 18" opacity={moved} />
      <path d="M 730 1252 L 790 1280 L 730 1308 Z" fill="#FDE68A" opacity={moved} />
    </svg>
    <Pill x={540} y={1450} k={pop(f, 26.9)} title="العرش" sub="جاء في طرفة عين" color={C.amber} />
    <Card at={27.9} kicker="القرآن ٢٧:٤٠" y={1530}>
      <Big size={44}>علمٌ من الكتاب، <span style={{color: C.gold}}>مو بقدرته.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S9 pattern interrupt: fake glow ----------
const S9Catch: React.FC = () => {
  const t = useT(); const f = useF();
  const crack = ramp(t, 30.9, 31.7);
  const shake = crack > 0 && crack < 1 ? Math.sin(t * 70) * 7 : 0;
  return (<Scene a={B[8]} b={B[9]} kind="zoom">
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <g transform={`translate(${540 + shake},930)`}>
        <circle r={300} fill="#A855F7" opacity={0.20 * (1 - crack * 0.6)} />
        <circle r={205} fill="#7C3AED" opacity={0.85} />
        <circle r={205} fill="none" stroke="#E9D5FF" strokeWidth={6} />
        <text y={62} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={190} fill="#FFF">?</text>
        {crack > 0 && (<g stroke="#FFFFFF" strokeWidth={11} fill="none" opacity={crack} strokeLinecap="round">
          <path d="M -30 -205 L 25 -90 L -45 -10 L 40 95 L -15 205" />
          <path d="M 25 -90 L 150 -140 M -45 -10 L -175 30 M 40 95 L 165 130" />
        </g>)}
        {Array.from({length: 14}, (_, i) => {
          const a = (i / 14) * Math.PI * 2 + t * 2.4;
          const d = 255 + Math.sin(t * 6 + i * 2) * 26;
          return <circle key={i} cx={Math.cos(a) * d} cy={Math.sin(a) * d} r={9}
            fill="#E9D5FF" opacity={(1 - crack) * 0.9} />;
        })}
      </g>
    </svg>
    <Pill x={540} y={540} k={pop(f, 29.8)} title="خارقة غريبة" sub="وحدها" color="#C084FC" />
    <Pill x={540} y={1345} k={pop(f, 31.3, 260)} title="ما تثبت شيء" sub="بنفسها" color={C.red} />
    <Card at={31.15} kicker="لكن انتبه">
      <Big size={48}>الخارقة ليست <span style={{color: C.red}}>دليلًا.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S10 scales test ----------
const S10Test: React.FC = () => {
  const t = useT(); const f = useF();
  const tilt = lerp(7, -5, ramp(t, 33.0, 34.3));
  return (<Scene a={B[9]} b={B[10]} kind="slide">
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <Scales cx={540} cy={920} s={1.0} tilt={tilt} />
      <g transform={`translate(240,${735 + tilt * 4})`}><Book cx={0} cy={0} s={0.62} open={0.7} /></g>
      <g transform={`translate(840,${735 - tilt * 4})`}>
        <circle r={88} fill="#7C3AED" opacity={0.9} />
        <text y={34} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={96} fill="#FFF">?</text>
      </g>
    </svg>
    <Pill x={240} y={1010} k={pop(f, 33.4)} title="القرآن + السنة" sub="الميزان" color={C.amber} />
    <Pill x={840} y={1010} k={pop(f, 32.8)} title="الادّعاء" sub="يُختبر" color="#C084FC" />
    <Card at={34.1} kicker="الاختبار">
      <Big size={48}>كل ادّعاء <span style={{color: C.gold}}>يُوزن.</span></Big>
    </Card>
  </Scene>);
};

// ---------- S11-12 signature 3D dive into the heart ----------
const D = {cam: 0, faraid: 0, nawafil: 0, core: 0, pull: 0};
const dtl = gsap.timeline({paused: true});
dtl.to(D, {cam: 1, duration: 2.4, ease: 'power2.inOut'}, 0)
  .to(D, {faraid: 1, duration: 1.6, ease: 'power2.out'}, 1.5)
  .to(D, {nawafil: 1, duration: 1.9, ease: 'power1.inOut'}, 3.3)
  .to(D, {core: 1, duration: 1.5, ease: 'power2.out'}, 4.9)
  .to(D, {pull: 1, duration: 1.3, ease: 'power2.inOut'}, 5.8);
const heartGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, -1.55);
  s.bezierCurveTo(-2.0, -0.25, -2.25, 0.75, -1.55, 1.35);
  s.bezierCurveTo(-0.95, 1.9, -0.2, 1.65, 0, 0.95);
  s.bezierCurveTo(0.2, 1.65, 0.95, 1.9, 1.55, 1.35);
  s.bezierCurveTo(2.25, 0.75, 2.0, -0.25, 0, -1.55);
  const g = new THREE.ExtrudeGeometry(s, {depth: 1.15, bevelEnabled: true,
    bevelThickness: 0.42, bevelSize: 0.38, bevelSegments: 6, curveSegments: 36});
  g.center();
  return g;
})();
const DiveScene: React.FC = () => {
  const f = useF(); const t = f / FPS; const d = t - B[10];
  dtl.seek(Math.max(0, d));
  const cam = useThree((s) => s.camera);
  const inst = useRef<THREE.InstancedMesh>(null);
  const heart = useRef<THREE.Mesh>(null);
  useLayoutEffect(() => {
    const z = lerp(22, 16.4, D.cam) + D.pull * 2.6;
    const x = lerp(-2.6, 0, D.cam) + Math.sin(d * 0.4) * 0.3;
    const y = lerp(2.4, 0.55, D.cam) + D.pull * 0.7;
    cam.position.set(x, y, z);
    cam.lookAt(0, 0.1, 0);
    if (heart.current) {
      const beat = 0.86 + Math.sin(d * 4.4) * 0.025 + D.core * 0.05;
      heart.current.scale.setScalar(beat);
      heart.current.rotation.y = Math.sin(d * 0.45) * 0.32;
    }
    if (inst.current) {
      const m = new THREE.Matrix4(); const r = rng(23);
      for (let i = 0; i < 520; i++) {
        const a0 = r() * Math.PI * 2, rad = 2.6 + r() * 4.6, yy = -3.4 + r() * 7;
        const swirl = d * (0.35 + D.nawafil * 0.8) + i * 0.01;
        const pullIn = 1 - D.core * 0.42;
        const px = Math.cos(a0 + swirl) * rad * pullIn;
        const py = yy + Math.sin(d * 1.2 + i) * 0.25 + D.core * (0.2 - yy) * 0.35;
        const pz = Math.sin(a0 + swirl) * rad * 0.55 * pullIn;
        const sc = 0.02 + (i % 5) * 0.009;
        m.makeScale(sc, sc, sc); m.setPosition(px, py, pz);
        inst.current.setMatrixAt(i, m);
      }
      inst.current.instanceMatrix.needsUpdate = true;
    }
  }, [f, cam, d]);
  return (<>
    <fog attach="fog" args={['#0B0E14', 16, 42]} />
    <ambientLight intensity={0.55} />
    <directionalLight position={[6, 8, 8]} intensity={2.4} color="#FFF7ED" />
    <pointLight position={[-7, 2, 4]} intensity={60} color="#3B82F6" />
    <pointLight position={[0, 0.4, 3.2]} intensity={18 + D.core * 90} color="#F59E0B" />
    {/* light-door behind, dive entry */}
    <group position={[0, 0.5, -4.6]} scale={1 - D.cam * 0.25}>
      <mesh position={[0, 0, -0.2]}>
        <planeGeometry args={[4.6, 7.2]} />
        <meshPhysicalMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.55 + D.core * 0.9}
          transparent opacity={0.34} roughness={0.2} />
      </mesh>
      {[-2.45, 2.45].map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <boxGeometry args={[0.42, 7.6, 0.5]} />
          <meshPhysicalMaterial color="#16213A" metalness={0.6} roughness={0.3}
            emissive="#1D4ED8" emissiveIntensity={0.4} clearcoat={0.7} />
        </mesh>))}
      <mesh position={[0, 3.8, 0]}>
        <boxGeometry args={[5.3, 0.42, 0.5]} />
        <meshPhysicalMaterial color="#16213A" metalness={0.6} roughness={0.3}
          emissive="#1D4ED8" emissiveIntensity={0.4} clearcoat={0.7} />
      </mesh>
    </group>
    {/* heart */}
    <mesh ref={heart} geometry={heartGeo} position={[0, 0.15, 0]}>
      <meshPhysicalMaterial color="#9F1239" emissive="#F59E0B"
        emissiveIntensity={0.14 + D.faraid * 0.22 + D.core * 0.85}
        roughness={0.18} clearcoat={1} clearcoatRoughness={0.22}
        transmission={0.28} thickness={1.6} sheen={0.6} sheenColor="#FB7185" />
    </mesh>
    <mesh position={[0, 0.15, 0.95]} scale={0.35 + D.core * 0.75}>
      <sphereGeometry args={[0.62, 32, 32]} />
      <meshPhysicalMaterial color="#FFF7ED" emissive="#FDE68A"
        emissiveIntensity={0.7 + D.core * 2.4} transparent opacity={0.55 + D.core * 0.45}
        roughness={0.1} clearcoat={1} />
    </mesh>
    {/* faraid ring: thick gold, first */}
    <mesh rotation={[Math.PI / 2.25, 0, d * 0.25]} scale={0.6 + D.faraid * 0.55}>
      <torusGeometry args={[2.75, 0.14, 20, 90]} />
      <meshPhysicalMaterial color="#F59E0B" emissive="#B45309" emissiveIntensity={0.9}
        roughness={0.2} clearcoat={1} transparent opacity={D.faraid} />
    </mesh>
    {/* nawafil rings: three cyan, expanding */}
    {[0, 1, 2].map((i) => {
      const k = clamp(D.nawafil * 1.5 - i * 0.28);
      return (<mesh key={i} rotation={[Math.PI / 2.15 + i * 0.16, i * 0.35, -d * (0.22 + i * 0.09)]}
        scale={0.5 + k * (0.42 + i * 0.16)}>
        <torusGeometry args={[2.9, 0.042, 16, 90]} />
        <meshPhysicalMaterial color="#38BDF8" emissive="#0369A1" emissiveIntensity={1.0}
          roughness={0.15} clearcoat={1} transparent opacity={k * 0.95} />
      </mesh>);
    })}
    {/* steps below */}
    {Array.from({length: 6}, (_, i) => (
      <mesh key={i} position={[0, -4.15 - i * 0.34, -0.9 + i * 0.62]}>
        <boxGeometry args={[2.7 + i * 0.7, 0.24, 0.75]} />
        <meshPhysicalMaterial color={i < 2 ? '#3B2A0E' : '#16213A'} roughness={0.35}
          emissive={i < 2 ? '#F59E0B' : '#1D4ED8'} emissiveIntensity={0.28} clearcoat={0.6} />
      </mesh>))}
    <instancedMesh ref={inst} args={[undefined, undefined, 520]}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshPhysicalMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={1.25}
        roughness={0.3} clearcoat={0.8} />
    </instancedMesh>
    <Sparkles count={130} scale={[12, 8, 5]} size={2.2} speed={0.35} color="#FDE68A" opacity={0.75} />
  </>);
};
const SDive: React.FC = () => {
  const t = useT();
  const o = win(t, B[10], B[12], 0.5, 0.5);
  if (o <= 0.001) return null;
  return (<AbsoluteFill style={{opacity: o}}>
    <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}}
      camera={{fov: 42, near: 0.1, far: 80, position: [-2.6, 2.4, 22]}}>
      <DiveScene />
    </ThreeCanvas>
    <Pill x={540} y={540} k={win(t, 35.5, 37.0)} title="كيف نوصل له؟" sub="إلى داخل القلب" color={C.cyan} />
    <Pill x={540} y={540} k={win(t, 37.15, 39.35)} title="أولًا: الفرائض" sub="الأساس" color={C.amber} />
    <Pill x={540} y={540} k={win(t, 39.55, 40.9)} title="ثم: النوافل" sub="قربات زائدة" color={C.cyan} />
    <Card at={40.85} kicker="حديث قدسي · البخاري ٦٥٠٢">
      <Big size={48}>«…حتى <span style={{color: C.gold}}>أحبّه</span>»</Big>
    </Card>
  </AbsoluteFill>);
};
// ---------- S13 daily steps: four objects ----------
const S13Steps: React.FC = () => {
  const t = useT(); const f = useF();
  const items = [
    {at: 42.45, title: 'الذكر', sub: 'دوام التذكّر'},
    {at: 43.4, title: 'القرآن', sub: 'كل يوم'},
    {at: 44.15, title: 'الحلال', sub: 'رزق طيّب'},
    {at: 45.3, title: 'أعمال خفية', sub: 'بإخلاص'},
  ];
  return (<Scene a={B[12]} b={B[13]} kind="rise">
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      {/* prayer beads */}
      <g transform={`translate(290,760) scale(${clamp(pop(f, 42.45))})`}>
        {Array.from({length: 18}, (_, i) => {
          const a = (i / 18) * Math.PI * 2;
          const lit = i / 18 < ramp(t, 42.5, 43.4);
          return <circle key={i} cx={Math.cos(a) * 128} cy={Math.sin(a) * 128} r={24}
            fill={lit ? '#F59E0B' : '#334155'} stroke="#FDE68A" strokeWidth={3} />;
        })}
        <line x1={0} y1={152} x2={0} y2={215} stroke="#FDE68A" strokeWidth={7} strokeLinecap="round" />
        <circle cy={232} r={17} fill="#FDE68A" />
      </g>
      <g transform={`translate(790,760) scale(${clamp(pop(f, 43.4))})`}>
        <Book cx={0} cy={0} s={0.72} open={ramp(t, 43.5, 44.2)} />
      </g>
      <g opacity={clamp(pop(f, 44.15))}><Basket cx={290} cy={1175} s={0.66} /></g>
      {/* hidden lamp under cloth */}
      <g transform={`translate(790,1185) scale(${clamp(pop(f, 45.3))})`}>
        <circle cy={-30} r={120} fill="#F59E0B" opacity={0.22} />
        <path d="M -130 120 L -70 -95 A 78 78 0 0 1 70 -95 L 130 120 Z" fill="#1E2A44" stroke="#3B82F6" strokeWidth={5} />
        <ellipse cy={120} rx={150} ry={26} fill="#0E1626" stroke="#26365A" strokeWidth={4} />
        <circle cy={28} r={34} fill="#FDE68A" opacity={0.95} />
        <path d="M -52 92 A 62 62 0 0 1 52 92" fill="none" stroke="#FDE68A" strokeWidth={6} opacity={0.8} />
      </g>
    </svg>
    {items.map((it, i) => (
      <Pill key={it.title} x={i % 2 ? 790 : 290} y={i < 2 ? 985 : 1395}
        k={pop(f, it.at + 0.1)} title={it.title} sub={it.sub} color={i % 2 ? C.cyan : C.amber} />))}
  </Scene>);
};
// ---------- S14 serve / patient / don't chase ----------
const S14Serve: React.FC = () => {
  const t = useT(); const f = useF();
  const sand = ramp(t, 47.8, 49.0);
  return (<Scene a={B[13]} b={B[14]} kind="slide">
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      {/* serving bowl on open hands (silhouette, no person) */}
      <g transform={`translate(290,790) scale(${clamp(pop(f, 46.95))})`}>
        <path d="M -165 -30 A 165 120 0 0 0 165 -30 Z" fill="#92600F" stroke="#FDE68A" strokeWidth={6} />
        <ellipse cy={-30} rx={165} ry={34} fill="#F5EFE0" />
        <circle cx={-62} cy={-52} r={40} fill="#F59E0B" /><circle cx={48} cy={-58} r={44} fill="#EF4444" />
        <circle cx={0} cy={-34} r={36} fill="#22C55E" />
        <path d="M -190 150 Q -90 70 0 118 Q 90 70 190 150 Q 90 205 0 178 Q -90 205 -190 150 Z"
          fill="#C68B59" stroke="#8A5A33" strokeWidth={5} />
        {[-70, 0, 70].map((x) => (
          <path key={x} d={`M ${x} -118 q 22 -34 0 -66 q -22 -32 0 -64`} fill="none"
            stroke="#7DD3FC" strokeWidth={8} strokeLinecap="round" opacity={0.75} />))}
      </g>
      {/* hourglass patience */}
      <g transform={`translate(790,790) scale(${clamp(pop(f, 47.75))})`}>
        <rect x={-105} y={-185} width={210} height={34} rx={12} fill="#92600F" />
        <rect x={-105} y={151} width={210} height={34} rx={12} fill="#92600F" />
        <path d="M -82 -151 L 82 -151 L 18 -8 L 82 151 L -82 151 L -18 -8 Z"
          fill="rgba(125,211,252,0.14)" stroke="#7DD3FC" strokeWidth={5} />
        <path d={`M ${lerp(-70, -16, sand)} ${lerp(-138, -30, sand)} L ${lerp(70, 16, sand)} ${lerp(-138, -30, sand)} L 0 -8 Z`}
          fill="#FDE68A" />
        <path d={`M ${lerp(-14, -66, sand)} 138 L ${lerp(14, 66, sand)} 138 L 0 ${lerp(120, 26, sand)} Z`}
          fill="#F59E0B" />
        <line x1={0} y1={-8} x2={0} y2={118} stroke="#FDE68A" strokeWidth={5} strokeDasharray="3 12" strokeLinecap="round" />
      </g>
      {/* chasing a wonder: crossed */}
      <g transform={`translate(540,1210) scale(${clamp(pop(f, 48.9))})`}>
        <circle r={105} fill="#7C3AED" opacity={0.85} />
        <path d="M 0 -78 L 20 -22 L 78 -20 L 32 14 L 48 72 L 0 38 L -48 72 L -32 14 L -78 -20 L -20 -22 Z"
          fill="#FDE68A" />
        {[-1, 1].map((s) => (
          <g key={s} opacity={0.8}>
            <line x1={s * 150} y1={-40} x2={s * 235} y2={-40} stroke="#C084FC" strokeWidth={9} strokeLinecap="round" />
            <line x1={s * 165} y1={25} x2={s * 255} y2={25} stroke="#C084FC" strokeWidth={9} strokeLinecap="round" />
          </g>))}
      </g>
      <Cross cx={540} cy={1210} s={1.35} k={ramp(t, 49.4, 49.85)} />
    </svg>
    <Pill x={290} y={1075} k={pop(f, 47.05)} title="اخدم الناس" sub="بيدك ووقتك" color={C.green} />
    <Pill x={790} y={1075} k={pop(f, 47.85)} title="اصبر" sub="الصبر" color={C.cyan} />
    <Pill x={540} y={1425} k={pop(f, 49.1)} title="لا تطارد الكرامة" sub="نفسها" color="#C084FC" />
  </Scene>);
};
// ---------- S15 summit goal ----------
const S15Goal: React.FC = () => {
  const t = useT(); const f = useF();
  const lit = ramp(t, 51.1, 53.6);
  return (<Scene a={B[14]} b={B[15]} kind="zoom">
    <Anchor t={t} lit={lit} id="s15" />
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
      <g transform={`translate(858,560) scale(${clamp(pop(f, 52.8))})`} opacity={0.85}>
        <path d="M 0 -72 L 18 -20 L 72 -18 L 30 13 L 44 66 L 0 35 L -44 66 L -30 13 L -72 -18 L -18 -20 Z"
          fill="#475569" />
      </g>
      <Cross cx={858} cy={560} s={0.95} k={ramp(t, 53.0, 53.45)} />
    </svg>
    <Pill x={858} y={715} k={pop(f, 52.9)} title="الخوارق" sub="ليست الهدف" color={C.grey} />
    <Card at={52.1} kicker="الهدف">
      <Big size={50}><span style={{color: C.gold}}>محبة الله</span> والقرب منه.</Big>
    </Card>
  </Scene>);
};
// ---------- S16 phone share + door loop ----------
const S16Cta: React.FC = () => {
  const t = useT(); const f = useF();
  const k = pop(f, 54.65); const sent = ramp(t, 55.7, 56.3);
  const doorK = ramp(t, 56.7, 57.6);
  return (<Scene a={B[15]} b={B[16]} kind="rise">
    <div style={{position: 'absolute', left: 150, top: 540, width: 450, height: 860,
      background: 'rgba(12,16,26,0.97)', border: '3px solid #334155', borderRadius: 52,
      fontFamily: FONT, transform: `translateY(${(1 - k) * 90 + Math.sin(t * 1.6) * 8}px) scale(${0.94 + 0.06 * k})`,
      opacity: clamp(k), boxShadow: '0 40px 90px rgba(0,0,0,0.55)'}}>
      <div style={{width: 150, height: 12, borderRadius: 6, background: '#334155', margin: '26px auto 0'}} />
      <div style={{padding: '44px 40px'}}>
        <div style={{fontFamily: MONO, fontSize: 20, letterSpacing: 0, color: C.grey}}>شاركها</div>
        <div style={{fontWeight: 800, fontSize: 46, color: '#FFF', lineHeight: 1.2, marginTop: 16}}>
          كرامات أولياء الله</div>
        <div style={{marginTop: 34, height: 300, borderRadius: 24,
          background: 'radial-gradient(circle at 50% 42%, #FDE68A 0%, #B45309 38%, #16213A 78%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', direction: 'rtl'}}>
          <div style={{width: 120, height: 120, borderRadius: 60, background: 'rgba(11,14,20,0.75)',
            color: '#FFF', fontSize: 54, display: 'flex', alignItems: 'center',
            justifyContent: 'center', paddingLeft: 10}}>▶</div>
        </div>
        <div style={{marginTop: 38, height: 92, borderRadius: 46,
          background: sent > 0.5 ? C.green : C.blue, color: '#FFF', fontWeight: 800,
          fontSize: 40, display: 'flex', alignItems: 'center', justifyContent: 'center',
          transform: `scale(${1 + sent * 0.04})`}}>
          {sent > 0.5 ? 'تم الإرسال ✓' : 'أرسل'}</div>
      </div>
    </div>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
      <g opacity={doorK}><Door cx={820} cy={1010} s={0.78} glow={0.55 + doorK * 0.45} t={t} id="s16" /></g>
    </svg>
    <Pill x={820} y={1405} k={pop(f, 57.4)} title="اسأل من جديد" sub="الباب المقفل ↺" color={C.amber} />
    <Pill x={375} y={1500} k={pop(f, 55.2)} title="يدور على هالنور" sub="أرسلها له" color={C.cyan} />
  </Scene>);
};

export const Film: React.FC = () => (
  <AbsoluteFill style={{background: C.bg, overflow: 'hidden', fontFamily: FONT, direction: 'rtl'}}>
    <Background />
    <S1Door /><S2Path /><S3Def /><S4Calm /><S5Gift /><S6Not /><S7Maryam /><S8Throne />
    <S9Catch /><S10Test />
    <SDive />
    <S13Steps /><S14Serve /><S15Goal /><S16Cta />
    {[4.25, 16.45, 28.33, 42.13].map((at) => <Sweep key={at} at={at} />)}
    <Sweep at={50.85} color="rgba(245,158,11,0.38)" />
    <AbsoluteFill style={{pointerEvents: 'none',
      background: 'radial-gradient(ellipse 75% 60% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)'}} />
    <AbsoluteFill style={{pointerEvents: 'none',
      background: 'linear-gradient(180deg, rgba(11,14,20,0.82) 0%, rgba(11,14,20,0.45) 22%, rgba(11,14,20,0) 34%)'}} />
    <Micro />
    <Captions />
  </AbsoluteFill>
);
