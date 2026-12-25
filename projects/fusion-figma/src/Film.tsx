import React, {useMemo, useRef, useLayoutEffect} from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, spring, interpolate, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Sparkles} from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import caps from './captions.json';

// Figma-style (cold-water method): every sentence its own object, anchor returns
// reframed, signature 3D dive, Figma-box captions, cards, micro-labels.
// Upgraded 3D (GSAP-seek + physical materials + instancing) lives INSIDE the dive.
const FPS = 60;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const ramp = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
const win = (t: number, a: number, b: number, fi = 0.4, fo = 0.4) =>
  Math.min(ramp(t, a - fi / 2, a + fi / 2), 1 - ramp(t, b - fo / 2, b + fo / 2));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const C = {bg: '#0B0E14', blue: '#3B82F6', cyan: '#38BDF8', ice: '#7DD3FC', amber: '#F59E0B',
  orange: '#F97316', red: '#EF4444', green: '#22C55E', grey: '#8B93A7', dim: '#4B5263', white: '#F5F7FB'};
const FONT = 'Inter, Helvetica, Arial, sans-serif';
const MONO = '"JetBrains Mono", Menlo, monospace';
const useT = () => useCurrentFrame() / FPS;
const pop = (f: number, at: number, stiff = 170) =>
  spring({frame: f - Math.round(at * FPS), fps: FPS, config: {damping: 15, stiffness: stiff, mass: 0.7}});

// ---------- chrome ----------
const R = rng(11);
const P = Array.from({length: 90}, () => ({x: R() * 1080, y: R() * 1920, r: 0.6 + R() * 2.2,
  vx: (R() - 0.5) * 6, vy: -4 - R() * 10, a: 0.08 + R() * 0.28, ph: R() * 6.28}));
const Background: React.FC = () => {
  const f = useCurrentFrame(); const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!; ctx.clearRect(0, 0, 1080, 1920);
    const t = f / FPS;
    for (const p of P) {
      const x = ((p.x + p.vx * t + Math.sin(t * 0.4 + p.ph) * 18) % 1080 + 1080) % 1080;
      const y = ((p.y + p.vy * t) % 1920 + 1920) % 1920;
      ctx.beginPath(); ctx.fillStyle = `rgba(160,190,255,${p.a * (0.6 + 0.4 * Math.sin(t * 1.3 + p.ph))})`;
      ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  }, [f]);
  return (<AbsoluteFill style={{background: C.bg}}>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 55% at 50% 52%, rgba(40,60,110,0.22) 0%, rgba(11,14,20,0) 70%)'}} />
    <canvas ref={ref} width={1080} height={1920} style={{position: 'absolute', inset: 0}} />
  </AbsoluteFill>);
};
const FIG: [number, string][] = [[0, 'THE SWITCH'], [7.7, '44 YEARS'], [11.5, 'THE TOKAMAK'],
  [17.1, 'THE LEAK'], [20.3, 'THE THRESHOLD'], [26.6, 'H-MODE'], [29.7, 'UNPREDICTABLE'],
  [33.5, 'INSIDE THE EDGE'], [47, 'THE CATCH'], [53.3, 'ITER'], [59.3, 'SHARE']];
const Micro: React.FC = () => {
  const t = useT(); let cur = FIG[0]; for (const x of FIG) if (t >= x[0]) cur = x;
  const st: React.CSSProperties = {position: 'absolute', fontFamily: MONO, fontSize: 21,
    letterSpacing: 2.5, color: '#7C849A', textTransform: 'uppercase'};
  const bl = t < 11.5 ? 'EPFL · PHYS. REV. LETT. 2026' : t < 33.5 ? 'ILLUSTRATION · NOT TO SCALE'
    : t < 47 ? 'MAGNIFIED ILLUSTRATION' : t < 59.3 ? 'PREDICTION, NOT RESULT' : 'SEND IT ON';
  return (<AbsoluteFill style={{pointerEvents: 'none'}}>
    <div style={{...st, left: 56, top: 132}}><span style={{color: C.blue}}>■</span>&nbsp;{cur[1]}</div>
    <div style={{...st, right: 56, top: 132}}>FUSION H-MODE</div>
    <div style={{...st, left: 56, bottom: 150}}>{bl}</div>
    <div style={{...st, right: 56, bottom: 150}}>NOT TO SCALE</div>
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
      alignItems: 'center', justifyContent: 'center'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
        columnGap: 18, rowGap: 14, opacity: outK * inK,
        transform: `translateY(${(1 - inK) * 18}px) scale(${0.94 + 0.06 * inK})`}}>
        {cue.words.map((w, i) => {
          const spoken = t >= w.s - 0.04;
          const hk = w.hl ? spring({frame: f - Math.round(w.s * FPS), fps: FPS,
            config: {damping: 14, stiffness: 260, mass: 0.5}}) : 0;
          return (<span key={i} style={{position: 'relative', fontFamily: FONT, fontWeight: 700,
            fontSize: 66, lineHeight: 1.1, letterSpacing: -1, color: '#FFF', opacity: spoken ? 1 : 0.42,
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
// label pill + glass card (card system)
const Pill: React.FC<{x: number; y: number; k: number; title: string; sub?: string; color?: string}> =
  ({x, y, k, title, sub, color = C.cyan}) => k <= 0.01 ? null : (
  <div style={{position: 'absolute', left: x, top: y, opacity: clamp(k), fontFamily: FONT,
    transform: `translate(-50%,-50%) scale(${0.9 + 0.1 * clamp(k)})`, textAlign: 'center',
    background: 'rgba(13,18,28,0.92)', border: `1.5px solid ${color}`, borderRadius: 16, padding: '10px 22px'}}>
    <div style={{color: '#FFF', fontWeight: 700, fontSize: 34, whiteSpace: 'nowrap'}}>{title}</div>
    {sub && <div style={{color: C.grey, fontFamily: MONO, fontSize: 19, letterSpacing: 2.5}}>{sub}</div>}
  </div>);
const Card: React.FC<{at: number; kicker: string; children: React.ReactNode; y?: number}> =
  ({at, kicker, children, y = 1420}) => {
  const f = useCurrentFrame(); const k = pop(f, at);
  return (<div style={{position: 'absolute', left: 110, right: 110, top: y, fontFamily: FONT,
    background: 'rgba(12,16,26,0.92)', border: '1.5px solid #263048', borderRadius: 22,
    padding: '26px 34px', opacity: clamp(k),
    transform: `translateY(${(1 - k) * 40}px) scale(${0.94 + 0.06 * k})`}}>
    <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 2.5, color: C.blue, marginBottom: 10}}>
      ■ {kicker}</div>{children}</div>);
};
const Big: React.FC<{children: React.ReactNode; color?: string; size?: number}> =
  ({children, color = '#FFF', size = 56}) => (
  <div style={{fontWeight: 800, fontSize: size, color, letterSpacing: -1, lineHeight: 1.12}}>{children}</div>);
// scene wrapper: planned transition per boundary (slide/scale/sweep), never plain fade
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
// light sweep at a boundary
const Sweep: React.FC<{at: number; color?: string}> = ({at, color = 'rgba(125,211,252,0.35)'}) => {
  const t = useT(); const k = ramp(t, at - 0.25, at + 0.35);
  if (k <= 0 || k >= 1) return null;
  return (<AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
    <div style={{position: 'absolute', top: -200, bottom: -200, width: 260,
      left: lerp(-350, 1250, k), transform: 'rotate(18deg)',
      background: `linear-gradient(90deg, transparent, ${color}, transparent)`}} />
  </AbsoluteFill>);
};

// ---------- anchor: tokamak cross-section (returns reframed) ----------
const Anchor: React.FC<{t: number; leak?: number; quiet?: number; coils?: number}> =
  ({t, leak = 0, quiet = 0, coils = 1}) => {
  const wob = (1 - quiet) * 14;
  const edge = Array.from({length: 73}, (_, i) => {
    const a = (i / 72) * Math.PI * 2;
    const r = 215 + Math.sin(a * 9 + t * 7) * wob + Math.sin(a * 5 - t * 5) * wob * 0.6;
    return `${300 + Math.cos(a) * r},${560 + Math.sin(a) * r}`;
  }).join(' ');
  return (<svg width={600} height={1180} viewBox="0 0 600 1180">
    <defs>
      <radialGradient id="plasma" cx="50%" cy="50%">
        <stop offset="0%" stopColor="#FFF7ED" /><stop offset="35%" stopColor="#FDBA74" />
        <stop offset="70%" stopColor="#F97316" /><stop offset="100%" stopColor="#7C2D12" />
      </radialGradient>
      <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#334155" /><stop offset="50%" stopColor="#1E293B" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
    </defs>
    <circle cx={300} cy={560} r={268} fill="none" stroke="url(#steel)" strokeWidth={52} />
    <circle cx={300} cy={560} r={268} fill="none" stroke="#3B82F6" strokeWidth={3} opacity={0.55} />
    <circle cx={300} cy={560} r={240} fill="none" stroke="#263048" strokeWidth={2} />
    {Array.from({length: 12}, (_, i) => {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      const x = 300 + Math.cos(a) * 268, y = 560 + Math.sin(a) * 268;
      const pulse = 0.55 + 0.45 * Math.sin(t * 4 - i * 0.9);
      return (<g key={i} transform={`translate(${x},${y}) rotate(${(a * 180) / Math.PI + 90})`}>
        <rect x={-26} y={-40} width={52} height={80} rx={12} fill="#16213A"
          stroke="#3B82F6" strokeWidth={3} opacity={0.35 + 0.65 * coils * pulse} />
        <line x1={-26} y1={-14} x2={26} y2={-14} stroke="#38BDF8" strokeWidth={3} opacity={coils * pulse} />
        <line x1={-26} y1={8} x2={26} y2={8} stroke="#38BDF8" strokeWidth={3} opacity={coils * pulse} />
      </g>);
    })}
    <polygon points={edge} fill="url(#plasma)" opacity={0.96} />
    <circle cx={300} cy={560} r={215 - 60 * quiet} fill="none" stroke="#FDE68A"
      strokeWidth={4} strokeDasharray="10 14" opacity={0.5 + 0.5 * quiet}
      transform={`rotate(${t * 24} 300 560)`} />
    <circle cx={300} cy={560} r={92} fill="#0B0E14" stroke="#334155" strokeWidth={10} />
    <circle cx={300} cy={560} r={92} fill="none" stroke="#3B82F6" strokeWidth={2} opacity={0.6} />
    {leak > 0.01 && Array.from({length: 9}, (_, i) => {
      const a = -0.9 + i * 0.34 + Math.sin(t * 3 + i) * 0.05;
      const d0 = 235, d1 = 235 + 130 * leak * (0.7 + 0.3 * Math.sin(t * 6 + i * 2));
      return (<g key={i} opacity={leak}>
        <line x1={300 + Math.cos(a) * d0} y1={560 + Math.sin(a) * d0}
          x2={300 + Math.cos(a) * d1} y2={560 + Math.sin(a) * d1}
          stroke="#EF4444" strokeWidth={7} strokeLinecap="round" />
        <circle cx={300 + Math.cos(a) * (d1 + 14)} cy={560 + Math.sin(a) * (d1 + 14)}
          r={9} fill="#F59E0B" />
      </g>);
    })}
  </svg>);
};
const AnchorWrap: React.FC<{s: number; fx: number; fy: number; op: number; children: React.ReactNode}> =
  ({s, fx, fy, op, children}) => op <= 0.001 ? null : (
  <div style={{position: 'absolute', left: 0, top: 0, width: 600, height: 1180, opacity: op,
    transformOrigin: '0 0',
    transform: `translate(540px,1080px) scale(${s}) translate(${-fx}px,${-fy}px)`}}>{children}</div>);

// ---------- S1: heating dial + burner jets + plasma blob ----------
const S1Heat: React.FC = () => {
  const t = useT(); const f = useCurrentFrame();
  const heat = ramp(t, 0.3, 4.2);
  const temp = Math.round(lerp(15, 150, heat));
  const rr = rng(3);
  const parts = Array.from({length: 70}, () => ({a: rr() * 6.28, r: 30 + rr() * 150, sp: 0.6 + rr() * 2.2, s: 3 + rr() * 6}));
  return (<Scene a={0} b={5.0} kind="zoom">
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <circle cx={540} cy={880} r={250 + heat * 40} fill="#F97316" opacity={0.14 + heat * 0.16} />
      <circle cx={540} cy={880} r={185 + heat * 30 + Math.sin(t * 6) * 9} fill="#EA580C" opacity={0.85} />
      <circle cx={540} cy={880} r={120 + heat * 22 + Math.sin(t * 6 + 1) * 7} fill="#FDBA74" />
      <circle cx={540} cy={880} r={58 + heat * 14} fill="#FFF7ED" />
      {parts.map((p, i) => {
        const a = p.a + t * p.sp * (0.4 + heat * 2.4);
        const r = p.r * (1 + 0.12 * Math.sin(t * 5 + i));
        return <circle key={i} cx={540 + Math.cos(a) * r} cy={880 + Math.sin(a) * r}
          r={p.s} fill={i % 3 ? '#FDE68A' : '#38BDF8'} opacity={0.9} />;
      })}
      {[-1, 0, 1].map((d, i) => (
        <g key={i}>
          <polygon points={`${540 + d * 240 - 42},1330 ${540 + d * 240 + 42},1330 ${540 + d * 130},1085`}
            fill="#38BDF8" opacity={0.25 + heat * 0.45 + Math.sin(t * 9 + i * 2) * 0.14} />
          <rect x={540 + d * 240 - 58} y={1330} width={116} height={54} rx={14}
            fill="#16213A" stroke="#3B82F6" strokeWidth={3} />
        </g>))}
      {/* dial */}
      <g transform={`translate(540,1560)`}>
        <circle r={118} fill="rgba(12,16,26,0.95)" stroke="#263048" strokeWidth={3} />
        <path d="M -84 60 A 104 104 0 1 1 84 60" fill="none" stroke="#263048" strokeWidth={16} strokeLinecap="round" />
        <path d="M -84 60 A 104 104 0 1 1 84 60" fill="none" stroke="#F97316" strokeWidth={16}
          strokeLinecap="round" strokeDasharray={`${heat * 490} 490`} />
        <line x1={0} y1={0} x2={Math.cos(lerp(2.35, -0.78, heat)) * 78}
          y2={Math.sin(lerp(2.35, -0.78, heat)) * 78} stroke="#FFF" strokeWidth={9} strokeLinecap="round" />
        <circle r={16} fill="#FFF" />
      </g>
    </svg>
    <Pill x={540} y={545} k={pop(f, 1.0)} title="PLASMA" sub="HEATING UP" color={C.orange} />
    <Card at={2.2} kicker="TEMPERATURE" y={1650}>
      <Big color={C.amber} size={64}>{temp} million °C</Big>
    </Card>
  </Scene>);
};
// ---------- S2: chaos storm -> ordered rings ----------
const S2Calm: React.FC = () => {
  const t = useT(); const f = useCurrentFrame();
  const calm = ramp(t, 5.4, 6.9);
  const rr = rng(21);
  const parts = Array.from({length: 130}, (_, i) => ({
    x: 140 + rr() * 800, y: 560 + rr() * 760, ph: rr() * 6.28,
    ring: i % 4, a: (i / 130) * Math.PI * 2 * 4, s: 4 + rr() * 7}));
  return (<Scene a={5.0} b={7.7} kind="slide">
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      {[0, 1, 2, 3].map((r) => (
        <circle key={r} cx={540} cy={940} r={105 + r * 82} fill="none" stroke="#3B82F6"
          strokeWidth={3} strokeDasharray="8 12" opacity={calm * 0.75}
          transform={`rotate(${t * (r % 2 ? -14 : 14)} 540 940)`} />))}
      {parts.map((p, i) => {
        const cx = p.x + Math.sin(t * 6 + p.ph) * 55 * (1 - calm);
        const cy = p.y + Math.cos(t * 7.3 + p.ph) * 55 * (1 - calm);
        const a = p.a + t * (p.ring % 2 ? -0.55 : 0.55);
        const rx = 540 + Math.cos(a) * (105 + p.ring * 82);
        const ry = 940 + Math.sin(a) * (105 + p.ring * 82);
        return <circle key={i} cx={lerp(cx, rx, calm)} cy={lerp(cy, ry, calm)} r={p.s}
          fill={calm > 0.5 ? '#7DD3FC' : i % 3 ? '#F59E0B' : '#EF4444'} opacity={0.92} />;
      })}
      <circle cx={540} cy={940} r={44} fill="#FFF7ED" opacity={0.25 + calm * 0.75} />
    </svg>
    <Pill x={540} y={545} k={pop(f, 5.3)} title={calm > 0.55 ? 'ORDERED' : 'CHAOS'}
      sub={calm > 0.55 ? 'CALMS ITSELF' : 'TURBULENCE'} color={calm > 0.55 ? C.cyan : C.red} />
    <Card at={6.2} kicker="THE IMPOSSIBLE PART">
      <Big>More heat. <span style={{color: C.cyan}}>Less chaos.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S3: calendar flip 1982 -> 2026 + magnifier ----------
const S3Calendar: React.FC = () => {
  const t = useT(); const f = useCurrentFrame();
  const k = ramp(t, 7.9, 10.6);
  const year = Math.round(lerp(1982, 2026, k));
  const flip = Math.abs(Math.sin(k * Math.PI * 9)) ;
  const mag = pop(f, 9.6);
  return (<Scene a={7.7} b={11.5} kind="rise">
    <div style={{position: 'absolute', left: 190, top: 560, width: 700, height: 760,
      background: 'rgba(12,16,26,0.96)', border: '2px solid #263048', borderRadius: 30,
      transform: `perspective(1100px) rotateX(${(1 - flip) * 14}deg)`, fontFamily: FONT,
      boxShadow: '0 40px 90px rgba(0,0,0,0.55)'}}>
      <div style={{background: C.blue, borderRadius: '28px 28px 0 0', padding: '26px 0',
        textAlign: 'center', color: '#FFF', fontWeight: 800, fontSize: 44, letterSpacing: 4}}>CALENDAR</div>
      <div style={{textAlign: 'center', marginTop: 90, fontWeight: 800, fontSize: 210,
        color: '#FFF', letterSpacing: -6, fontVariantNumeric: 'tabular-nums'}}>{year}</div>
      <div style={{textAlign: 'center', fontFamily: MONO, fontSize: 26, letterSpacing: 3, color: C.grey}}>
        {year >= 2026 ? 'EXPLAINED NOW' : 'MYSTERY UNSOLVED'}</div>
      <div style={{display: 'flex', gap: 14, justifyContent: 'center', marginTop: 60}}>
        {Array.from({length: 11}, (_, i) => (
          <div key={i} style={{width: 34, height: 34, borderRadius: 9,
            background: k * 11 > i ? C.amber : '#263048'}} />))}
      </div>
    </div>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
      <g transform={`translate(${lerp(820, 760, mag)},${lerp(1180, 1080, mag)}) scale(${0.6 + 0.4 * mag})`}
        opacity={clamp(mag)}>
        <circle r={118} fill="rgba(125,211,252,0.14)" stroke="#F5F7FB" strokeWidth={20} />
        <line x1={84} y1={84} x2={196} y2={196} stroke="#F5F7FB" strokeWidth={34} strokeLinecap="round" />
        <text y={34} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={120} fill="#F59E0B">?</text>
      </g>
    </svg>
    <Card at={9.9} kicker="44-YEAR-OLD MYSTERY">
      <Big>Found in <span style={{color: C.amber}}>1982</span>. Explained in 2026.</Big>
    </Card>
  </Scene>);
};
// ---------- S4: anchor tokamak + sun-core card ----------
const S4Tokamak: React.FC = () => {
  const t = useT(); const f = useCurrentFrame();
  const zoom = ramp(t, 11.5, 12.4);
  const sun = pop(f, 14.6);
  return (<Scene a={11.5} b={17.1} kind="zoom">
    <AnchorWrap s={lerp(1.15, 1.55, zoom)} fx={300} fy={560} op={1}>
      <Anchor t={t} quiet={0.25} />
    </AnchorWrap>
    <Pill x={540} y={520} k={pop(f, 12.1)} title="TOKAMAK" sub="DONUT OF PLASMA" />
    <Pill x={540} y={1335} k={pop(f, 16.2)} title="MAGNET COILS" sub="HOLD IT WITHOUT TOUCHING" color={C.blue} />
    <div style={{position: 'absolute', left: 110, right: 110, top: 1450, display: 'flex', gap: 22,
      fontFamily: FONT, opacity: clamp(sun), transform: `translateY(${(1 - sun) * 40}px)`}}>
      <div style={{flex: 1, background: 'rgba(12,16,26,0.92)', border: '1.5px solid #263048',
        borderRadius: 22, padding: '24px 28px'}}>
        <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 2.5, color: C.grey}}>SUN'S CORE</div>
        <Big size={58} color={C.amber}>15M °C</Big>
      </div>
      <div style={{flex: 1, background: 'rgba(12,16,26,0.92)', border: `1.5px solid ${C.orange}`,
        borderRadius: 22, padding: '24px 28px'}}>
        <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 2.5, color: C.grey}}>PLASMA</div>
        <Big size={58} color={C.orange}>100M+ °C</Big>
      </div>
    </div>
  </Scene>);
};
// ---------- S5: anchor zooms to edge, heat leaks ----------
const S5Leak: React.FC = () => {
  const t = useT(); const f = useCurrentFrame();
  const z = ramp(t, 17.1, 18.0);
  const leak = ramp(t, 18.2, 19.2);
  return (<Scene a={17.1} b={20.3} kind="zoom">
    <AnchorWrap s={lerp(1.55, 2.35, z)} fx={lerp(300, 400, z)} fy={lerp(560, 450, z)} op={1}>
      <Anchor t={t} leak={leak} quiet={0} />
    </AnchorWrap>
    <Pill x={430} y={560} k={pop(f, 17.8)} title="PLASMA EDGE" sub="TURBULENT" color={C.red} />
    <Pill x={760} y={880} k={pop(f, 19.0)} title="HEAT LEAKING" sub="ESCAPES →" color={C.orange} />
    <Card at={18.6} kicker="THE PROBLEM">
      <Big>Turbulence lets the heat <span style={{color: C.red}}>escape.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S6: threshold gauge + switch, edge goes quiet ----------
const Gauge: React.FC<{t: number; k: number; thresh: number; label: string}> = ({t, k, thresh, label}) => (
  <svg width={1080} height={760} viewBox="0 0 1080 760" style={{position: 'absolute', top: 500, left: 0}}>
    <rect x={150} y={300} width={780} height={92} rx={46} fill="#16213A" stroke="#263048" strokeWidth={3} />
    <rect x={150} y={300} width={780 * clamp(k)} height={92} rx={46}
      fill={k >= thresh ? '#22C55E' : '#F97316'} />
    <line x1={150 + 780 * thresh} y1={240} x2={150 + 780 * thresh} y2={452}
      stroke="#FFF" strokeWidth={6} strokeDasharray="14 10" />
    <text x={150 + 780 * thresh} y={212} textAnchor="middle" fontFamily={MONO}
      fontSize={30} letterSpacing={3} fill="#FFF">{label}</text>
    <text x={150} y={470} fontFamily={MONO} fontSize={26} fill="#8B93A7">HEATING POWER →</text>
    {k >= thresh && <circle cx={150 + 780 * thresh} cy={346} r={26 + 10 * Math.sin(t * 10)}
      fill="none" stroke="#22C55E" strokeWidth={5} />}
  </svg>);
const S6Threshold: React.FC = () => {
  const t = useT(); const f = useCurrentFrame();
  const k = ramp(t, 20.5, 23.2);
  const flipped = ramp(t, 22.25, 22.95);
  return (<Scene a={20.3} b={24.9} kind="slide">
    <Gauge t={t} k={k} thresh={0.72} label="THRESHOLD" />
    {/* switch */}
    <div style={{position: 'absolute', left: 340, top: 1010 + Math.sin(t * 3.2) * 9, width: 400, height: 190,
      boxShadow: flipped > 0.5 ? `0 0 ${34 + Math.sin(t * 7) * 16}px rgba(34,197,94,0.55)` : 'none',
      background: 'rgba(12,16,26,0.95)', border: `2px solid ${flipped > 0.5 ? C.green : '#263048'}`,
      borderRadius: 28, fontFamily: FONT}}>
      <div style={{position: 'absolute', left: lerp(24, 216, flipped), top: 24, width: 160, height: 142,
        borderRadius: 20, background: flipped > 0.5 ? C.green : '#334155',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#FFF', fontWeight: 800, fontSize: 54}}>{flipped > 0.5 ? 'H' : 'L'}</div>
    </div>
    <Pill x={540} y={1330 + Math.sin(t * 3.2) * 9} k={pop(f, 23.0)} title="EDGE GOES QUIET" sub="SUDDEN SWITCH" color={C.green} />
    <Card at={21.2} kicker="PUSH PAST IT">
      <Big>Past the line, the edge <span style={{color: C.green}}>calms down.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S7: confinement bars double ----------
const Bars: React.FC<{rows: {label: string; v: number; max: number; color: string; k: number; val: string}[]}> =
  ({rows}) => (
  <div style={{position: 'absolute', left: 140, right: 140, top: 700, fontFamily: FONT}}>
    {rows.map((r, i) => (
      <div key={i} style={{marginBottom: 64}}>
        <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 14}}>
          <span style={{color: '#FFF', fontWeight: 700, fontSize: 38}}>{r.label}</span>
          <span style={{color: r.color, fontWeight: 800, fontSize: 46}}>{r.val}</span>
        </div>
        <div style={{height: 74, borderRadius: 18, background: '#16213A', overflow: 'hidden'}}>
          <div style={{height: '100%', width: `${(r.v / r.max) * 100 * clamp(r.k)}%`,
            background: r.color, borderRadius: 18}} />
        </div>
      </div>))}
  </div>);
const S7Double: React.FC = () => {
  const t = useT();
  return (<Scene a={24.9} b={26.6} kind="zoom">
    <Bars rows={[
      {label: 'L-mode confinement', v: 1, max: 2, color: C.grey, k: ramp(t, 25.0, 25.6), val: '1×'},
      {label: 'H-mode confinement', v: 2, max: 2, color: C.green, k: ramp(t, 25.3, 26.1), val: '≈2×'},
    ]} />
    <Card at={25.2} kicker="CONFINEMENT">
      <Big>Heat stays in <span style={{color: C.green}}>twice as well.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S8: H-MODE 1982 stamp ----------
const S8Stamp: React.FC = () => {
  const t = useT(); const f = useCurrentFrame();
  const k = spring({frame: f - Math.round(27.2 * FPS), fps: FPS,
    config: {damping: 11, stiffness: 320, mass: 0.9}});
  const shake = t > 27.2 && t < 27.55 ? Math.sin(t * 90) * 7 * (1 - (t - 27.2) / 0.35) : 0;
  return (<Scene a={26.6} b={29.7} kind="rise">
    <div style={{position: 'absolute', left: 150, top: 620, width: 780, height: 620,
      background: 'rgba(12,16,26,0.95)', border: '2px solid #263048', borderRadius: 30,
      fontFamily: FONT, transform: `translateX(${shake}px)`}}>
      <div style={{fontFamily: MONO, fontSize: 24, letterSpacing: 3, color: C.grey,
        padding: '34px 40px 0'}}>EXPERIMENT LOG</div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} style={{height: 26, margin: '42px 40px 0', borderRadius: 8,
          background: '#1E293B', width: `${86 - i * 13}%`}} />))}
    </div>
    <div style={{position: 'absolute', left: 190, top: 800, width: 700, padding: '36px 0',
      border: `10px solid ${C.green}`, borderRadius: 24, textAlign: 'center', fontFamily: FONT,
      color: C.green, fontWeight: 800, fontSize: 104, letterSpacing: 2,
      transform: `rotate(-8deg) scale(${lerp(2.4, 1, clamp(k))})`, opacity: clamp(k * 1.6)}}>
      H-MODE
      <div style={{fontSize: 52, letterSpacing: 8}}>FOUND 1982</div>
    </div>
    <Card at={28.2} kicker="NAMED">
      <Big>High confinement = <span style={{color: C.green}}>H-mode.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S9: scanner, flip point unknown ----------
const S9Predict: React.FC = () => {
  const t = useT(); const f = useCurrentFrame();
  const scan = 0.5 + 0.42 * Math.sin(t * 2.6);
  return (<Scene a={29.7} b={33.5} kind="slide">
    <Gauge t={t} k={0.55} thresh={scan} label="FLIPS WHERE?" />
    {[0.25, 0.5, 0.75].map((x, i) => (
      <div key={i} style={{position: 'absolute', left: 150 + 780 * x - 40, top: 1030,
        fontFamily: FONT, fontWeight: 800, fontSize: 110, color: C.amber,
        opacity: 0.45 + 0.55 * Math.abs(Math.sin(t * 3 + i * 2)),
        transform: `translateY(${Math.sin(t * 4 + i) * 14}px)`}}>?</div>))}
    <Pill x={540} y={1240} k={pop(f, 30.6)} title="NO RELIABLE PREDICTION" sub="FOR 44 YEARS" color={C.amber} />
    <Card at={31.4} kicker="THE GAP">
      <Big>Nobody could say <span style={{color: C.amber}}>where</span> it flips.</Big>
    </Card>
  </Scene>);
};

// ---------- S10: signature 3D deep dive (upgraded 3D inside figma method) ----------
// GSAP choreography seeked by frame: deterministic, chunk-safe.
const D = {cam: 0, flow: 0, tear: 0, barrier: 0, pull: 0};
const dtl = gsap.timeline({paused: true});
dtl.to(D, {cam: 1, duration: 3.0, ease: 'power2.inOut'}, 0)
  .to(D, {flow: 1, duration: 4.0, ease: 'power1.inOut'}, 1.6)
  .to(D, {tear: 1, duration: 2.6, ease: 'power2.inOut'}, 6.4)
  .to(D, {barrier: 1, duration: 2.4, ease: 'power2.out'}, 9.3)
  .to(D, {pull: 1, duration: 1.6, ease: 'power2.inOut'}, 11.8);
const EDDIES = (() => { const r = rng(5);
  return Array.from({length: 18}, (_, i) => ({
    x: -4.6 + (i % 6) * 1.7 + r() * 0.4, y: -1.7 + Math.floor(i / 6) * 1.7 + (r() - 0.5) * 0.4,
    z: (r() - 0.5) * 1.6, s: 0.55 + r() * 0.4, ph: r() * 6.28})); })();
const DiveScene: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const d = t - 33.5;
  dtl.seek(Math.max(0, d));
  const cam = useThree((s) => s.camera);
  const inst = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const z = lerp(16, 11.2, D.cam) + D.pull * 2.4;
    const x = lerp(-3.4, 0.4, D.cam) + Math.sin(d * 0.35) * 0.35;
    const y = lerp(2.6, 0.7, D.cam) + D.pull * 0.8;
    cam.position.set(x, y, z);
    cam.lookAt(lerp(-1, 0.4, D.cam), 0, 0);
    if (inst.current) {
      const m = new THREE.Matrix4(); const r = rng(9);
      for (let i = 0; i < 420; i++) {
        const bx = -5 + r() * 10, by = -2.6 + r() * 5.2, bz = -1.8 + r() * 3.6;
        let px = bx + Math.sin(d * (0.8 + D.flow * 2) + i) * 0.35 * (1 - D.barrier * 0.5);
        const py = by + Math.cos(d * 1.3 + i * 1.7) * 0.22 * (1 - D.tear * 0.6);
        // heat particles bounce off barrier at x=3.1 once it forms
        if (D.barrier > 0.4 && px > 2.55) px = 2.55 - (px - 2.55) * D.barrier;
        const s = 0.016 + (i % 5) * 0.007;
        m.makeScale(s, s, s); m.setPosition(px, py, bz);
        inst.current.setMatrixAt(i, m);
      }
      inst.current.instanceMatrix.needsUpdate = true;
    }
  }, [f, cam, d]);
  const bandCols = ['#38BDF8', '#3B82F6', '#F59E0B'];
  const bandSpeed = [2.6, 1.1, -0.7];
  return (<>
    <fog attach="fog" args={['#0B0E14', 10, 26]} />
    <ambientLight intensity={0.55} />
    <directionalLight position={[6, 8, 8]} intensity={2.4} color="#FFF7ED" />
    <pointLight position={[-7, 2, 4]} intensity={60} color="#3B82F6" />
    <pointLight position={[5, -3, 5]} intensity={40} color="#F97316" />
    {/* tokamak ring + coils: dive entry, peels to the left as camera pushes in */}
    <group position={[lerp(-1, -7.5, D.cam), 0, -3]} rotation={[0.35, 0.5, 0]}>
      <mesh>
        <torusGeometry args={[4.6, 1.35, 40, 90]} />
        <meshPhysicalMaterial color="#EA580C" emissive="#9A3412" emissiveIntensity={0.85}
          roughness={0.22} clearcoat={1} clearcoatRoughness={0.25} transmission={0.25} thickness={1.4} />
      </mesh>
      {Array.from({length: 10}, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (<mesh key={i} position={[Math.cos(a) * 4.6, Math.sin(a) * 4.6, 0]}
          rotation={[0, 0, a + Math.PI / 2]}>
          <boxGeometry args={[0.85, 3.1, 3.1]} />
          <meshPhysicalMaterial color="#16213A" metalness={0.75} roughness={0.3}
            emissive="#1D4ED8" emissiveIntensity={0.35} clearcoat={0.6} />
        </mesh>);
      })}
    </group>
    {/* layer bands sliding at different speeds (sheared flow) */}
    {bandCols.map((col, i) => (
      <group key={i} position={[Math.sin(d * bandSpeed[i] * (0.25 + D.flow)) * 1.15 * D.flow,
        -1.7 + i * 1.7, -0.9]}>
        <mesh>
          <boxGeometry args={[11.5, 1.05, 0.28]} />
          <meshPhysicalMaterial color={col} transparent opacity={0.16 + D.flow * 0.2}
            roughness={0.15} transmission={0.55} thickness={0.6} emissive={col} emissiveIntensity={0.25} />
        </mesh>
        {[0, 1, 2].map((j) => (
          <mesh key={j} position={[-3.6 + j * 3.6 + ((d * bandSpeed[i] * D.flow) % 1.2), 0, 0.45]}
            rotation={[0, 0, bandSpeed[i] > 0 ? -Math.PI / 2 : Math.PI / 2]}>
            <coneGeometry args={[0.3, 0.95, 20]} />
            <meshPhysicalMaterial color={col} emissive={col} emissiveIntensity={0.9}
              roughness={0.25} clearcoat={1} transparent opacity={D.flow} />
          </mesh>))}
      </group>))}
    {/* eddies: spin, then stretch + shred under shear */}
    {EDDIES.map((e, i) => {
      const stretch = 1 + D.tear * 2.8;
      const fade = 1 - D.tear * 0.82;
      return (<group key={i} position={[e.x + D.tear * (i % 2 ? 1.3 : -1.3), e.y, e.z]}
        scale={[stretch * e.s, (1 - D.tear * 0.72) * e.s, e.s]}
        rotation={[0.45 + Math.sin(d * (1 - D.tear) * 1.4 + e.ph) * 0.55, Math.cos(d + e.ph) * 0.45, d * (1 - D.tear) * 2.1 + e.ph]}>
        <mesh>
          <torusGeometry args={[0.46, 0.13, 18, 42]} />
          <meshPhysicalMaterial color={i % 3 ? '#FDBA74' : '#7DD3FC'} emissive={i % 3 ? '#EA580C' : '#0369A1'}
            emissiveIntensity={0.75} roughness={0.2} clearcoat={1} transparent opacity={fade} />
        </mesh>
      </group>);
    })}
    {/* transport barrier wall */}
    <mesh position={[2.75, lerp(-4.4, 0, D.barrier), 0]} scale={[1, Math.max(0.001, D.barrier), 1]}>
      <boxGeometry args={[0.22, 6.4, 3.6]} />
      <meshPhysicalMaterial color="#22C55E" emissive="#16A34A" emissiveIntensity={1.1}
        transparent opacity={0.68} roughness={0.12} transmission={0.35} thickness={0.8} clearcoat={1} />
    </mesh>
    <instancedMesh ref={inst} args={[undefined, undefined, 420]}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshPhysicalMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={1.2}
        roughness={0.3} clearcoat={0.8} />
    </instancedMesh>
    <Sparkles count={110} scale={[13, 7, 5]} size={2.0} speed={0.35} color="#7DD3FC" opacity={0.7} />
  </>);
};
const S10Dive: React.FC = () => {
  const t = useT(); const f = useCurrentFrame();
  const o = win(t, 33.5, 47.0, 0.5, 0.5);
  if (o <= 0.001) return null;
  return (<AbsoluteFill style={{opacity: o}}>
    <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}}
      camera={{fov: 42, near: 0.1, far: 60, position: [-3.4, 2.6, 15]}}>
      <DiveScene />
    </ThreeCanvas>
    <Pill x={540} y={560} k={win(t, 33.8, 35.2)} title="PLASMA EDGE" sub="ZOOMING IN" color={C.orange} />
    <Pill x={540} y={560} k={win(t, 35.4, 39.5)} title="LAYERS SLIDE AT DIFFERENT SPEEDS"
      sub="SHEARED FLOW" color={C.cyan} />
    <Pill x={540} y={560} k={win(t, 39.9, 42.5)} title="EDDIES TORN APART" sub="SHEAR WINS" color={C.amber} />
    <Pill x={540} y={560} k={win(t, 42.9, 46.8)} title="TRANSPORT BARRIER" sub="HEAT STOPS ESCAPING" color={C.green} />
    <Card at={44.6} kicker="SELF-ORGANISED">
      <Big>The turbulence builds <span style={{color: C.green}}>its own wall.</span></Big>
    </Card>
  </AbsoluteFill>);
};
// ---------- S11: bar magnet flips, threshold moves ----------
const S11Flip: React.FC = () => {
  const t = useT(); const f = useCurrentFrame();
  const flip = ramp(t, 48.5, 49.6);
  const thresh = lerp(0.72, 0.48, ramp(t, 49.4, 50.3));
  return (<Scene a={47.0} b={50.9} kind="flip">
    <div style={{position: 'absolute', left: 240, top: 600, width: 600, height: 200,
      fontFamily: FONT, perspective: 1000}}>
      {[['N', 'S', 0], ['S', 'N', 180]].map(([a, b, ry]) => (
        <div key={a} style={{position: 'absolute', inset: 0, display: 'flex', borderRadius: 26,
          overflow: 'hidden', backfaceVisibility: 'hidden',
          transform: `rotateY(${flip * 180 + (ry as number)}deg)`,
          boxShadow: '0 30px 70px rgba(0,0,0,0.5)'}}>
          <div style={{flex: 1, background: a === 'N' ? C.red : C.blue, color: '#FFF',
            fontWeight: 800, fontSize: 92, display: 'flex', alignItems: 'center',
            justifyContent: 'center'}}>{a}</div>
          <div style={{flex: 1, background: b === 'N' ? C.red : C.blue, color: '#FFF',
            fontWeight: 800, fontSize: 92, display: 'flex', alignItems: 'center',
            justifyContent: 'center'}}>{b}</div>
        </div>))}
    </div>
    <Pill x={540} y={920} k={pop(f, 48.4)} title="MAGNETIC FIELD" sub={flip > 0.5 ? 'FLIPPED' : 'FLIP IT'} color={C.blue} />
    <div style={{transform: 'translateY(430px) scale(0.92)'}}>
      <Gauge t={t} k={0.62} thresh={thresh} label="THRESHOLD MOVES" />
    </div>
    <Card at={49.8} kicker="HERE'S THE CATCH">
      <Big>Flip the field, the line <span style={{color: C.amber}}>moves.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S12: theory paper, checkmarks ----------
const S12Theory: React.FC = () => {
  const t = useT(); const f = useCurrentFrame();
  const rows = ['Threshold predicted', 'Field-flip explained', 'ITER number given'];
  return (<Scene a={50.9} b={53.3} kind="rise">
    <div style={{position: 'absolute', left: 170, top: 560, width: 740, height: 780,
      background: 'rgba(12,16,26,0.96)', border: '2px solid #263048', borderRadius: 28,
      fontFamily: FONT, padding: '44px 48px', boxSizing: 'border-box'}}>
      <div style={{fontFamily: MONO, fontSize: 22, letterSpacing: 3, color: C.blue}}>
        PHYS. REV. LETT. · 2026</div>
      <div style={{fontWeight: 800, fontSize: 54, color: '#FFF', margin: '18px 0 8px', lineHeight: 1.15}}>
        New theory of the L–H transition</div>
      <div style={{color: C.grey, fontSize: 30, marginBottom: 36}}>EPFL Swiss Plasma Center</div>
      {rows.map((r, i) => {
        const k = pop(f, 51.3 + i * 0.45, 260);
        return (<div key={i} style={{display: 'flex', alignItems: 'center', gap: 22, marginBottom: 34}}>
          <div style={{width: 58, height: 58, borderRadius: 16, background: C.green, color: '#FFF',
            fontWeight: 800, fontSize: 38, display: 'flex', alignItems: 'center',
            justifyContent: 'center', transform: `scale(${clamp(k)})`, opacity: clamp(k)}}>✓</div>
          <div style={{color: '#FFF', fontWeight: 700, fontSize: 40}}>{r}</div>
        </div>);
      })}
    </div>
    <Card at={52.0} kicker="EXPLAINS BOTH">
      <Big>One theory. <span style={{color: C.green}}>Both effects.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S13: ITER bars 43 vs 73 + anchor returns small ----------
const S13Iter: React.FC = () => {
  const t = useT();
  return (<Scene a={53.3} b={59.3} kind="zoom">
    <div style={{position: 'absolute', right: 60, top: 470, width: 270, height: 531,
      overflow: 'hidden', opacity: 0.9}}>
      <div style={{transform: 'scale(0.45)', transformOrigin: '0 0', width: 600, height: 1180}}>
        <Anchor t={t} quiet={1} />
      </div>
    </div>
    <Pill x={360} y={600} k={1} title="ITER" sub="NEXT MACHINE" color={C.cyan} />
    <div style={{transform: 'translateY(300px)'}}>
      <Bars rows={[
        {label: 'Predicted minimum', v: 43, max: 73, color: C.green, k: ramp(t, 54.6, 55.8), val: '43 MW'},
        {label: 'Heating planned', v: 73, max: 73, color: C.grey, k: ramp(t, 56.2, 57.4), val: '73 MW'},
      ]} />
    </div>
    <Card at={57.2} kicker="SAFELY UNDER">
      <Big>43 needed. <span style={{color: C.green}}>73 available.</span></Big>
    </Card>
  </Scene>);
};
// ---------- S14: phone share + dial returns (loop) ----------
const S14Cta: React.FC = () => {
  const t = useT(); const f = useCurrentFrame();
  const k = pop(f, 59.7); const sent = ramp(t, 61.2, 61.9);
  const heat = ramp(t, 62.2, 63.9);
  return (<Scene a={59.3} b={64.05} kind="rise">
    <div style={{position: 'absolute', left: 315, top: 540, width: 450, height: 860,
      background: 'rgba(12,16,26,0.97)', border: '3px solid #334155', borderRadius: 52,
      fontFamily: FONT, transform: `translateY(${(1 - k) * 90 + Math.sin(t * 1.6) * 8}px) scale(${0.94 + 0.06 * k})`,
      opacity: clamp(k), boxShadow: '0 40px 90px rgba(0,0,0,0.55)'}}>
      <div style={{width: 150, height: 12, borderRadius: 6, background: '#334155',
        margin: '26px auto 0'}} />
      <div style={{padding: '44px 40px'}}>
        <div style={{fontFamily: MONO, fontSize: 20, letterSpacing: 2.5, color: C.grey}}>SHARE</div>
        <div style={{fontWeight: 800, fontSize: 46, color: '#FFF', lineHeight: 1.2, marginTop: 16}}>
          Fusion's chaos calms itself</div>
        <div style={{marginTop: 34, height: 300, borderRadius: 24,
          background: 'radial-gradient(circle at 50% 45%, #FDBA74 0%, #F97316 42%, #16213A 78%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div style={{width: 120, height: 120, borderRadius: 60, background: 'rgba(11,14,20,0.75)',
            color: '#FFF', fontSize: 54, display: 'flex', alignItems: 'center',
            justifyContent: 'center', paddingLeft: 10}}>▶</div>
        </div>
        <div style={{marginTop: 38, height: 92, borderRadius: 46,
          background: sent > 0.5 ? C.green : C.blue, color: '#FFF', fontWeight: 800,
          fontSize: 40, display: 'flex', alignItems: 'center', justifyContent: 'center',
          transform: `scale(${1 + sent * 0.04 + Math.sin(t * 5) * 0.012 * sent})`}}>
          {sent > 0.5 ? 'Sent ✓' : 'Send'}</div>
      </div>
    </div>
    {/* heating dial returns: loop into S1 */}
    <svg width={340} height={340} viewBox="0 0 340 340"
      style={{position: 'absolute', right: 70, bottom: 300, opacity: ramp(t, 61.8, 62.5)}}>
      <circle cx={170} cy={170} r={150} fill="rgba(12,16,26,0.95)" stroke="#263048" strokeWidth={3} />
      <path d="M 62 238 A 132 132 0 1 1 278 238" fill="none" stroke="#263048"
        strokeWidth={20} strokeLinecap="round" />
      <path d="M 62 238 A 132 132 0 1 1 278 238" fill="none" stroke="#F97316"
        strokeWidth={20} strokeLinecap="round" strokeDasharray={`${heat * 620} 620`} />
      <line x1={170} y1={170} x2={170 + Math.cos(lerp(2.35, -0.78, heat)) * 102}
        y2={170 + Math.sin(lerp(2.35, -0.78, heat)) * 102} stroke="#FFF"
        strokeWidth={11} strokeLinecap="round" />
      <circle cx={170} cy={170} r={19} fill="#FFF" />
    </svg>
    <Pill x={330} y={1500} k={pop(f, 62.3)} title="HEAT THE PLASMA" sub="AGAIN ↺" color={C.orange} />
  </Scene>);
};

export const Film: React.FC = () => (
  <AbsoluteFill style={{background: C.bg, overflow: 'hidden', fontFamily: FONT}}>
    <Background />
    <S1Heat /><S2Calm /><S3Calendar /><S4Tokamak /><S5Leak /><S6Threshold />
    <S7Double /><S8Stamp /><S9Predict />
    <S10Dive />
    <S11Flip /><S12Theory /><S13Iter /><S14Cta />
    {[7.7, 20.3, 33.5, 47.0].map((at) => <Sweep key={at} at={at} />)}
    <Sweep at={59.3} color="rgba(245,158,11,0.35)" />
    <AbsoluteFill style={{pointerEvents: 'none',
      background: 'radial-gradient(ellipse 75% 60% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)'}} />
    <AbsoluteFill style={{pointerEvents: 'none',
      background: 'linear-gradient(180deg, rgba(11,14,20,0.82) 0%, rgba(11,14,20,0.45) 22%, rgba(11,14,20,0) 34%)'}} />
    <Micro />
    <Captions />
  </AbsoluteFill>
);
