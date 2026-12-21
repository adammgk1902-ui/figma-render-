import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Composition, Sequence, continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {DeepDive} from './DeepDive';

const BG = '#0B0E14';
const BLUE = '#3B82F6';
const ORANGE = '#f97316';
const FONT = 'Inter, system-ui, -apple-system, sans-serif';
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const ease = (x: number) => Easing.inOut(Easing.cubic)(clamp01(x));
const rnd = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- captions: cues from faster-whisper word timings, patched to script ----------
type Cue = {s: number; e: number; words: string[]; key: number[]};
const CUES: Cue[] = [
  {s: 0.0, e: 2.16, words: ['Turn', 'your', 'shower', 'cold'], key: [3]},
  {s: 2.16, e: 3.96, words: ['for', 'thirty', 'seconds,', 'hidden', 'switch'], key: [1, 2, 3, 4]},
  {s: 4.24, e: 6.38, words: ['Cold', 'sensors', 'fire', 'instantly'], key: [0, 1]},
  {s: 6.86, e: 8.84, words: ['Blood', 'vessels', 'clamp', 'down'], key: [2, 3]},
  {s: 9.22, e: 10.12, words: ['Then', 'we', 'dive', 'deeper'], key: [2, 3]},
  {s: 10.7, e: 11.74, words: ['Brown', 'fat', 'wakes', 'up'], key: [0, 1]},
  {s: 11.86, e: 14.22, words: ['mitochondria', 'burn', 'fuel', 'as', 'pure', 'heat'], key: [0, 4, 5]},
  {s: 14.52, e: 17.2, words: ['In', 'one', 'study,', 'fourteen-degree', 'water'], key: [3, 4]},
  {s: 17.2, e: 20.14, words: ['noradrenaline', '+530%'], key: [0, 1]},
  {s: 20.14, e: 21.9, words: ["That's", 'alertness,', 'switched', 'on'], key: [1]},
  {s: 22.16, e: 23.66, words: ['Start', 'small,', 'breathe', 'slow'], key: []},
  {s: 23.98, e: 25.0, words: ['never', 'dive', 'alone'], key: [0, 1, 2]},
  {s: 25.44, e: 27.38, words: ['Send', 'this', 'to', 'that', 'friend'], key: []},
  {s: 27.38, e: 30.0, words: ['still', 'showering', 'lukewarm'], key: [2]},
];

const Handles: React.FC = () => (
  <>
    {[['-7px', '-7px'], ['calc(100% - 7px)', '-7px'], ['-7px', 'calc(100% - 7px)'], ['calc(100% - 7px)', 'calc(100% - 7px)']].map(([l, t], i) => (
      <div key={i} style={{position: 'absolute', left: l, top: t, width: 14, height: 14, background: '#fff', border: `3px solid ${BLUE}`, boxSizing: 'border-box'}} />
    ))}
  </>
);

const Captions: React.FC<{t: number}> = ({t}) => {
  const cue = CUES.find((c) => t >= c.s && t < c.e) || [...CUES].reverse().find((c) => t >= c.s) || CUES[0];
  const pop = spring({frame: Math.max(0, (t - cue.s) * 60), fps: 60, config: {damping: 16, stiffness: 220}});
  return (
    <div style={{position: 'absolute', top: 250, left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 50, fontFamily: FONT}}>
      <div style={{display: 'flex', gap: 18, alignItems: 'center', transform: `scale(${0.92 + pop * 0.08})`, flexWrap: 'wrap', justifyContent: 'center', maxWidth: 980, padding: '0 30px'}}>
        {cue.words.map((w, i) =>
          cue.key.includes(i) ? (
            <span key={i} style={{position: 'relative', border: `4px solid ${BLUE}`, padding: '4px 16px 8px', color: '#fff', fontSize: 64, fontWeight: 800, letterSpacing: -1, background: 'rgba(59,130,246,0.14)', lineHeight: 1.15}}>
              {w}
              <Handles />
            </span>
          ) : (
            <span key={i} style={{color: '#e5e7eb', fontSize: 64, fontWeight: 750, letterSpacing: -1, lineHeight: 1.15, textShadow: '0 4px 24px rgba(0,0,0,0.8)'}}>{w}</span>
          )
        )}
      </div>
    </div>
  );
};

// ---------- background: particles + grain + micro labels ----------
const Background: React.FC<{t: number; label: string}> = ({t, label}) => (
  <AbsoluteFill style={{background: `radial-gradient(ellipse 90% 60% at 50% 42%, #12203a 0%, ${BG} 62%)`, fontFamily: FONT}}>
    {Array.from({length: 70}).map((_, i) => {
      const x = rnd(i, 1) * 1080;
      const y = ((rnd(i, 2) * 1920 + t * (8 + rnd(i, 3) * 22)) % 1920);
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: 3 + rnd(i, 4) * 4, height: 3 + rnd(i, 4) * 4, borderRadius: '50%', background: i % 5 === 0 ? BLUE : '#93c5fd', opacity: 0.12 + rnd(i, 5) * 0.3}} />;
    })}
    <svg style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.05}}>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" /></filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
    <div style={{position: 'absolute', top: 70, left: 56, color: '#6b7280', fontSize: 25, letterSpacing: 3, fontWeight: 600}}>COLD WATER · FIG.01–05</div>
    <div style={{position: 'absolute', bottom: 64, left: 56, color: '#6b7280', fontSize: 25, letterSpacing: 2}}>{label}</div>
    <div style={{position: 'absolute', bottom: 64, right: 56, color: '#6b7280', fontSize: 25, letterSpacing: 2}}>Not to scale</div>
  </AbsoluteFill>
);

const Callout: React.FC<{x: number; y: number; title: string; sub?: string; opacity: number; color?: string; align?: 'left' | 'right'}> = ({x, y, title, sub, opacity, color = BLUE, align = 'left'}) => (
  <div style={{position: 'absolute', left: x, top: y, opacity, fontFamily: FONT, textAlign: align, transform: align === 'right' ? 'translateX(-100%)' : 'none', zIndex: 30}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 12, flexDirection: align === 'right' ? 'row-reverse' : 'row'}}>
      <div style={{width: 16, height: 16, borderRadius: '50%', background: color, boxShadow: `0 0 18px ${color}`, flexShrink: 0}} />
      <div style={{height: 3, width: 64, background: color, opacity: 0.8}} />
      <div>
        <div style={{color: '#fff', fontSize: 37, fontWeight: 750, whiteSpace: 'nowrap', textShadow: '0 3px 16px rgba(0,0,0,0.9)'}}>{title}</div>
        {sub && <div style={{color: '#9ca3af', fontSize: 27, whiteSpace: 'nowrap'}}>{sub}</div>}
      </div>
    </div>
  </div>
);

// ---------- anchor diagram: body cross-section, returned to between scenes ----------
const Anchor: React.FC<{t: number; mode: 'sensors' | 'proof' | 'safety' | 'cta'; scale?: number; cx?: number; cy?: number}> = ({t, mode, scale = 1, cx = 540, cy = 1080}) => {
  const clamp = ease(seg(t, 6.9, 8.6));
  const heat = mode === 'sensors' ? ease(seg(t, 8.2, 9.4)) * 0.5 : 1;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const W = 620, H = 880;
  return (
    <div style={{position: 'absolute', left: cx - (W * scale) / 2, top: cy - (H * scale) / 2, width: W, height: H, transform: `scale(${scale * 1.18}, ${scale})`, transformOrigin: 'center', zIndex: 10}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <linearGradient id="skinG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d99a76" /><stop offset="100%" stopColor="#b4714e" /></linearGradient>
          <linearGradient id="coreG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1e3a5f" /><stop offset="100%" stopColor="#0f2440" /></linearGradient>
          <radialGradient id="heatG"><stop offset="0%" stopColor="#fdba74" stopOpacity="0.95" /><stop offset="55%" stopColor="#f97316" stopOpacity="0.55" /><stop offset="100%" stopColor="#f97316" stopOpacity="0" /></radialGradient>
        </defs>
        {/* head + arms so anchor reads as a body */}
        <circle cx="310" cy="52" r="50" fill="url(#skinG)" />
        <rect x="288" y="88" width="44" height="52" fill="url(#skinG)" />
        <path d="M92 300 C40 420 34 620 58 800 L118 800 C104 620 112 450 140 340 Z" fill="url(#skinG)" opacity="0.9" />
        <path d="M528 300 C580 420 586 620 562 800 L502 800 C516 620 508 450 480 340 Z" fill="url(#skinG)" opacity="0.9" />
        {/* torso silhouette cross-section layers */}
        <path d="M310 30 C400 30 430 95 425 150 C520 185 565 250 560 360 L545 850 L75 850 L60 360 C55 250 100 185 195 150 C190 95 220 30 310 30 Z" fill="url(#skinG)" opacity="0.95" />
        <path d="M310 62 C382 62 405 112 402 158 C485 192 528 252 524 362 L512 818 L108 818 L96 362 C92 252 135 192 218 158 C215 112 238 62 310 62 Z" fill="#e8c39a" opacity="0.9" />
        <path d="M310 95 C362 95 380 132 378 168 C452 200 492 258 489 364 L479 786 L141 786 L131 364 C128 258 168 200 242 168 C240 132 258 95 310 95 Z" fill="url(#coreG)" />
        {/* spine + ribs */}
        <rect x="296" y="180" width="28" height="560" rx="14" fill="#cbd5e1" opacity="0.75" />
        {[240, 310, 380, 450].map((y, i) => (
          <path key={i} d={`M310 ${y} C230 ${y - 8} 180 ${y + 42} 168 ${y + 92} M310 ${y} C390 ${y - 8} 440 ${y + 42} 452 ${y + 92}`} stroke="#cbd5e1" strokeWidth="13" fill="none" opacity="0.55" strokeLinecap="round" />
        ))}
        {/* heart */}
        <path d={`M310 ${330 + pulse * 4} c-52-58-128-18-112 44 c12 48 72 82 112 112 c40-30 100-64 112-112 c16-62-60-102-112-44 Z`} fill="#dc2626" opacity="0.92" />
        {/* vessels: width clamps */}
        <path d="M310 300 C250 420 210 560 205 760" stroke="#ef4444" strokeWidth={26 - clamp * 13} fill="none" strokeLinecap="round" opacity="0.9" />
        <path d="M310 300 C370 420 410 560 415 760" stroke="#3B82F6" strokeWidth={26 - clamp * 13} fill="none" strokeLinecap="round" opacity="0.9" />
        {/* nerve energy lines */}
        <path d="M310 120 C240 260 190 420 180 700" stroke={BLUE} strokeWidth="4" fill="none" strokeDasharray="10 14" strokeDashoffset={-t * 90} opacity="0.85" />
        <path d="M310 120 C380 260 430 420 440 700" stroke={BLUE} strokeWidth="4" fill="none" strokeDasharray="10 14" strokeDashoffset={-t * 90} opacity="0.85" />
        {/* brown fat depots: neck/shoulders, heat glow */}
        <ellipse cx="205" cy="205" rx={95 + heat * 30} ry={70 + heat * 22} fill="url(#heatG)" opacity={0.25 + heat * 0.75} />
        <ellipse cx="415" cy="205" rx={95 + heat * 30} ry={70 + heat * 22} fill="url(#heatG)" opacity={0.25 + heat * 0.75} />
        {Array.from({length: 22}).map((_, i) => {
          const side = i % 2 === 0 ? 205 : 415;
          return <circle key={i} cx={side + (rnd(i, 40) - 0.5) * 130} cy={205 + (rnd(i, 41) - 0.5) * 90} r={10 + rnd(i, 42) * 13} fill="#92400e" stroke="#f97316" strokeWidth="2.5" opacity={0.65 + heat * 0.35} />;
        })}
        {/* cold sensors on skin edge */}
        {mode === 'sensors' && Array.from({length: 30}).map((_, i) => {
          const y = 190 + rnd(i, 50) * 620;
          const x = i % 2 === 0 ? 78 + rnd(i, 51) * 26 : 516 + rnd(i, 51) * 26;
          const on = seg(t, 4.3 + rnd(i, 52) * 1.4, 4.7 + rnd(i, 52) * 1.4);
          return <circle key={i} cx={x} cy={y} r={5 + on * 6 + pulse * 2} fill={BLUE} opacity={0.25 + on * 0.75} style={{filter: `drop-shadow(0 0 ${6 + on * 12}px ${BLUE})`}} />;
        })}
        {/* water droplets outside */}
        {Array.from({length: 26}).map((_, i) => {
          const x = 30 + rnd(i, 60) * 560;
          const y = ((rnd(i, 61) * 880 + t * 260) % 880);
          return <ellipse key={i} cx={x} cy={y} rx="5" ry="11" fill="#7dd3fc" opacity="0.55" />;
        })}
      </svg>
    </div>
  );
};

// ---------- shower dial UI (everyday scenario) ----------
const ShowerUI: React.FC<{t: number}> = ({t}) => {
  const turn = ease(seg(t, 0.4, 2.4));
  const temp = Math.round(interpolate(turn, [0, 1], [38, 14]));
  const angle = interpolate(turn, [0, 1], [115, -115]);
  const timer = Math.max(0, 30 - Math.floor(Math.max(0, t - 1.2) * 4));
  return (
    <div style={{position: 'absolute', inset: 0, fontFamily: FONT, zIndex: 10}}>
      {/* shower head + streams */}
      <div style={{position: 'absolute', top: 520, left: '50%', transform: 'translateX(-50%)', width: 430, height: 54, borderRadius: 27, background: 'linear-gradient(180deg,#475569,#1e293b)', border: '3px solid #64748b'}} />
      {Array.from({length: 30}).map((_, i) => {
        const x = 345 + i * 13.5;
        const y = 600 + ((t * 620 + rnd(i, 70) * 520) % 520);
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: 5, height: 34, borderRadius: 3, background: turn > 0.5 ? '#38bdf8' : '#fbbf24', opacity: 0.75}} />;
      })}
      {/* dial card */}
      <div style={{position: 'absolute', top: 1180, left: '50%', transform: 'translateX(-50%)', width: 760, padding: '44px 48px', borderRadius: 36, background: 'rgba(15,23,42,0.92)', border: '3px solid #1e3a5f', display: 'flex', alignItems: 'center', gap: 44}}>
        <svg width="250" height="250" viewBox="0 0 250 250">
          <circle cx="125" cy="125" r="108" fill="#0f172a" stroke="#334155" strokeWidth="6" />
          <path d="M48 185 A108 108 0 0 1 125 17" stroke="#f97316" strokeWidth="14" fill="none" strokeLinecap="round" opacity={1 - turn * 0.75} />
          <path d="M125 17 A108 108 0 0 1 202 185" stroke={BLUE} strokeWidth="14" fill="none" strokeLinecap="round" opacity={0.3 + turn * 0.7} />
          <g transform={`rotate(${angle} 125 125)`}><rect x="118" y="34" width="14" height="66" rx="7" fill="#fff" /></g>
          <circle cx="125" cy="125" r="26" fill="#1e293b" stroke="#64748b" strokeWidth="4" />
          <text x="52" y="228" fill="#f97316" fontSize="30" fontWeight="700" fontFamily={FONT}>HOT</text>
          <text x="158" y="228" fill="#38bdf8" fontSize="30" fontWeight="700" fontFamily={FONT}>COLD</text>
        </svg>
        <div>
          <div style={{color: '#9ca3af', fontSize: 30, letterSpacing: 3, fontWeight: 600}}>SHOWER</div>
          <div style={{color: turn > 0.5 ? '#38bdf8' : '#fbbf24', fontSize: 118, fontWeight: 850, lineHeight: 1.05}}>{temp}°C</div>
          <div style={{color: '#e5e7eb', fontSize: 42, fontWeight: 650}}>⏱ 0:{String(timer).padStart(2, '0')}</div>
        </div>
      </div>
    </div>
  );
};

// ---------- proof data card ----------
const Proof: React.FC<{t: number}> = ({t}) => {
  const p = ease(seg(t, 15.4, 19.4));
  const val = Math.round(p * 530);
  return (
    <div style={{position: 'absolute', top: 560, left: 90, right: 90, fontFamily: FONT, zIndex: 20, background: 'rgba(15,23,42,0.94)', border: '3px solid #1e3a5f', borderRadius: 36, padding: '48px 52px'}}>
      <div style={{color: '#9ca3af', fontSize: 29, letterSpacing: 3, fontWeight: 650}}>FIG.04 · PLASMA NORADRENALINE</div>
      <div style={{color: '#fff', fontSize: 150, fontWeight: 880, lineHeight: 1.08}}>+{val}<span style={{color: BLUE}}>%</span></div>
      {/* bars */}
      <div style={{marginTop: 26}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 20, marginBottom: 18}}>
          <div style={{width: 170, color: '#9ca3af', fontSize: 30}}>baseline</div>
          <div style={{height: 34, width: 90, background: '#475569', borderRadius: 8}} />
        </div>
        <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
          <div style={{width: 170, color: '#e5e7eb', fontSize: 30, fontWeight: 650}}>14°C · 1 h</div>
          <div style={{height: 34, width: 90 + p * 480, background: `linear-gradient(90deg, ${BLUE}, #38bdf8)`, borderRadius: 8, boxShadow: `0 0 26px ${BLUE}66`}} />
        </div>
      </div>
      <div style={{color: '#9ca3af', fontSize: 29, marginTop: 34, lineHeight: 1.45}}>
        Šrámek et al. 2000 · n = 10 men · 1 h immersion
        <br />Small study — a shower is far shorter.
      </div>
    </div>
  );
};

const Safety: React.FC<{t: number}> = ({t}) => {
  const items = [['Start small', '30 seconds is enough'], ['Breathe slow', 'control the gasp'], ['Never dive alone', 'cold shock strains the heart']];
  return (
    <div style={{position: 'absolute', top: 680, left: 100, right: 100, fontFamily: FONT, zIndex: 20, display: 'flex', flexDirection: 'column', gap: 34}}>
      {items.map(([a, b], i) => {
        const on = ease(seg(t, 22.2 + i * 0.85, 22.7 + i * 0.85));
        return (
          <div key={i} style={{opacity: on, transform: `translateY(${(1 - on) * 36}px)`, background: 'rgba(15,23,42,0.94)', border: `3px solid ${i === 2 ? ORANGE : '#1e3a5f'}`, borderRadius: 28, padding: '42px 44px', display: 'flex', gap: 26, alignItems: 'center'}}>
            <div style={{fontSize: 52, color: i === 2 ? ORANGE : BLUE, fontWeight: 900}}>{i === 2 ? '!' : '✓'}</div>
            <div>
              <div style={{color: '#fff', fontSize: 46, fontWeight: 780}}>{a}</div>
              <div style={{color: '#9ca3af', fontSize: 31}}>{b}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const CTA: React.FC<{t: number}> = ({t}) => {
  const p = spring({frame: Math.max(0, (t - 25.5) * 60), fps: 60, config: {damping: 14, stiffness: 160}});
  return (
    <div style={{position: 'absolute', top: 1360, left: '50%', transform: `translateX(-50%) scale(${0.85 + p * 0.15})`, fontFamily: FONT, zIndex: 20, background: BLUE, borderRadius: 999, padding: '30px 58px', display: 'flex', gap: 22, alignItems: 'center', boxShadow: `0 18px 60px ${BLUE}88`}}>
      <div style={{fontSize: 54}}>↗</div>
      <div style={{color: '#fff', fontSize: 48, fontWeight: 820, whiteSpace: 'nowrap'}}>Send this to them</div>
    </div>
  );
};

// dive labels (clear of caption zone y500–1680 content, labels inside)
const DiveLabels: React.FC<{t: number}> = ({t}) => {
  const raw = seg(t, 9.2, 14.6); const p = interpolate(raw, [0,0.15,0.3,0.45,0.75,1], [0,0.25,0.5,0.7,0.92,1]);
  const items: [number, number, number, number, string, string, string][] = [
    // pStart, pEnd, x, y, title, sub, color
    [0.04, 0.3, 90, 620, 'Skin surface', 'cold hits first', BLUE],
    [0.2, 0.46, 990, 760, 'Skin · ~2 mm', 'sensors firing', BLUE],
    [0.44, 0.68, 90, 900, 'Blood vessels', 'clamping down', '#ef4444'],
    [0.66, 0.88, 990, 1020, 'Brown fat', 'waking up', ORANGE],
    [0.84, 1.01, 90, 1180, 'Mitochondria · UCP1', 'fuel → pure heat', ORANGE],
  ];
  return (
    <>
      {items.map(([a, b, x, y, title, sub, color], i) => {
        const op = ease(seg(p, a, a + 0.06)) * (1 - ease(seg(p, b - 0.05, b)));
        if (op <= 0.01) return null;
        return <Callout key={i} x={x} y={y} title={title} sub={sub} opacity={op} color={color} align={x > 540 ? 'right' : 'left'} />;
      })}
      {/* depth readout */}
      <div style={{position: 'absolute', right: 56, top: 520, fontFamily: FONT, color: '#9ca3af', fontSize: 28, letterSpacing: 2, zIndex: 30, textAlign: 'right'}}>
        DEPTH<br /><span style={{color: '#fff', fontSize: 44, fontWeight: 800}}>{(p * 100).toFixed(0)}%</span>
        <div style={{width: 150, height: 8, background: '#1e293b', borderRadius: 4, marginTop: 10, marginLeft: 'auto'}}>
          <div style={{width: `${p * 100}%`, height: '100%', background: p > 0.8 ? ORANGE : BLUE, borderRadius: 4}} />
        </div>
      </div>
    </>
  );
};

const Film: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const [handle] = useState(() => delayRender('font'));
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap';
    document.head.appendChild(link);
    const done = () => continueRender(handle);
    if ((document as any).fonts?.load) {
      Promise.race([(document as any).fonts.load('800 64px Inter'), new Promise((r) => setTimeout(r, 4000))]).then(done).catch(done);
    } else done();
  }, [handle]);

  const showerOp = 1 - ease(seg(t, 3.9, 4.5));
  const anchorOp = ease(seg(t, 4.0, 4.7)) * (1 - ease(seg(t, 8.9, 9.4)));
  const proofAnchorOp = ease(seg(t, 14.6, 15.2)) * (1 - ease(seg(t, 21.7, 22.2)));
  const safetyAnchorOp = ease(seg(t, 22.0, 22.5)) * 0; // safety cards take stage; anchor returns for CTA
  const ctaAnchorOp = ease(seg(t, 25.2, 25.9));
  const label = t < 9.2 ? 'Magnified illustration' : t < 15.6 ? 'Magnified illustration · dive' : 'Values from cited study';

  return (
    <AbsoluteFill style={{background: BG}}>
      <Background t={t} label={label} />

      {showerOp > 0.01 && <div style={{opacity: showerOp}}><ShowerUI t={t} /></div>}

      {anchorOp > 0.01 && (
        <div style={{opacity: anchorOp}}>
          <Anchor t={t} mode="sensors" cy={1100} />
          <Callout x={56} y={600} title="FIG.01 Sensors" sub="fire instantly" opacity={ease(seg(t, 4.5, 5.1))} />
          <Callout x={1024} y={920} title="FIG.02 Clamp" sub="vessels · core" opacity={ease(seg(t, 7.0, 7.6))} align="right" color="#ef4444" />
          <Callout x={56} y={1300} title="FIG.03 Brown fat" sub="heat switch" opacity={ease(seg(t, 8.3, 8.9))} color={ORANGE} />
        </div>
      )}

      {/* signature dive 9.2–15.6s (6.4s), match-cut back to anchor */}
      <Sequence from={Math.round(9.2 * fps)} durationInFrames={Math.round(5.4 * fps)}>
        <DeepDive dur={Math.round(5.4 * fps)} warp={(r) => interpolate(r, [0,0.15,0.3,0.45,0.75,1], [0,0.25,0.5,0.7,0.92,1])} />
      </Sequence>
      {t >= 9.2 && t < 14.6 && <DiveLabels t={t} />}

      {t >= 14.6 && t < 22.2 && (
        <div style={{opacity: ease(seg(t, 14.6, 15.1)) * (1 - ease(seg(t, 21.8, 22.2)))}}>
          <Proof t={t} />
          <div style={{opacity: proofAnchorOp * 0.9}}><Anchor t={t} mode="proof" scale={0.46} cy={1440} /></div>
        </div>
      )}

      {t >= 22.0 && t < 25.4 && (
        <div style={{opacity: ease(seg(t, 22.0, 22.4)) * (1 - ease(seg(t, 25.0, 25.4)))}}>
          <Safety t={t} />
        </div>
      )}

      {ctaAnchorOp > 0.01 && (
        <div style={{opacity: ctaAnchorOp}}>
          <Anchor t={t} mode="cta" cy={920} scale={0.78} />
          <CTA t={t} />
        </div>
      )}

      <Captions t={t} />
    </AbsoluteFill>
  );
};

export const Root: React.FC = () => (
  <Composition id="ColdWaterHark" component={Film} durationInFrames={1800} fps={60} width={1080} height={1920} />
);
