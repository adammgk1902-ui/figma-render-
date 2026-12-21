import React from 'react';
import {AbsoluteFill, spring} from 'remotion';
import {S, T, C, inS} from '../timeline';
import {INTER, MONO, NASKH, EMOJI} from '../fonts';
import {ramp, clamp, lerp, rng} from '../util';
import {Glass} from '../c/Glass';
import {SrcCard} from '../c/Card';
import {Q39_68a, Q39_68b, Q18_47, Q69_19, Q69_25, Q21_47, B806, M195a, M195b, B6406, DHIKR} from '../texts';

const sp = (u: number, d = 14, s = 170) => (u <= 0 ? 0 : spring({frame: u * 60, fps: 60, config: {damping: d, stiffness: s, mass: 0.7}}));
const Mono: React.FC<{x: number; y: number; c?: string; s?: number; o?: number; children: React.ReactNode}> = ({x, y, c = C.grey, s = 22, o = 1, children}) => (
  <div style={{position: 'absolute', left: x - 500, top: y, width: 1000, textAlign: 'center', fontFamily: MONO, fontSize: s, letterSpacing: 3, color: c, opacity: o, whiteSpace: 'nowrap'}}>{children}</div>
);

// source cards + micro callouts over the 3D scenes
export const Cards: React.FC<{t: number}> = ({t}) => {
  if (inS(t, 'trumpet')) return (<AbsoluteFill>
    <Mono x={540} y={500} c={C.cyan} o={ramp(t, T.horn, T.horn + 0.4)}>SOUND · SHOWN AS LIGHT</Mono>
    <SrcCard src={Q39_68a} y={1300} h={440} u={t - (S.trumpet[0] + 0.3)} fs={33} arFs={40} /></AbsoluteFill>);
  if (inS(t, 'rise')) return (<AbsoluteFill>
    <Mono x={540} y={500} c={C.gold} o={ramp(t, T.again, T.again + 0.4)}>THE SECOND BLOWING</Mono>
    {t < T.resurrection - 0.1 ? <SrcCard src={Q39_68b} y={1420} h={300} u={t - (S.rise[0] + 0.3)} fs={34} arFs={42} />
      : <SrcCard src={Q18_47} y={1440} h={280} u={t - (T.resurrection - 0.1)} fs={34} arFs={42} />}</AbsoluteFill>);
  if (inS(t, 'books')) return (<AbsoluteFill>
    <Mono x={760} y={520} c={C.gold} o={ramp(t, T.right - 0.1, T.right + 0.3)}>RIGHT</Mono>
    <Mono x={320} y={520} c={C.grey} o={ramp(t, T.left - 0.1, T.left + 0.3)}>LEFT</Mono>
    {t < T.left - 0.1 ? <SrcCard src={Q69_19} y={1340} h={360} u={t - (T.right - 0.1)} fs={34} arFs={42} />
      : <SrcCard src={Q69_25} y={1340} h={360} u={t - (T.left - 0.1)} fs={34} arFs={42} />}</AbsoluteFill>);
  if (inS(t, 'scale')) return (<AbsoluteFill>
    <Mono x={540} y={500} c={C.gold} o={ramp(t, T.mustard + 0.2, T.mustard + 0.6)}>EVEN A MUSTARD SEED'S WEIGHT</Mono>
    <SrcCard src={Q21_47} y={1290} h={450} u={t - (S.scale[0] + 0.3)} fs={32} arFs={40} /></AbsoluteFill>);
  if (inS(t, 'bridge')) return (<AbsoluteFill>
    <Mono x={540} y={500} c={C.gold} o={ramp(t, T.sirat, T.sirat + 0.4)}>AS-SIRAT · الصِّراط</Mono>
    <SrcCard src={B806} y={1440} h={280} u={t - (S.bridge[0] + 0.4)} fs={36} arFs={44} /></AbsoluteFill>);
  if (inS(t, 'dhikr')) return <DhikrFX t={t} />;
  return null;
};

// passing over the bridge: lightning, wind, bird (illustration: points of light only)
export const PassFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'pass')) return null;
  const Y = 900, X0 = 60, X1 = 1020;
  const lab = (x: number, s: string, at: number) => { const k = sp(t - at); return (
    <div style={{position: 'absolute', left: x, top: 640, transform: `translate(-50%,0) scale(${0.7 + 0.3 * k})`, opacity: Math.min(1, k * 1.4), fontFamily: MONO, fontSize: 24, letterSpacing: 3,
      color: C.white, border: `2px solid ${C.blue}`, background: 'rgba(59,130,246,0.18)', padding: '8px 16px', borderRadius: 10}}>{s}</div>); };
  const lt = t - T.lightning, wd = t - T.wind, bd = t - T.bird;
  const deeds = sp(t - T.deeds);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs><filter id="bg1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8" /></filter>
          <radialGradient id="ab" cx="0.5" cy="0" r="0.9"><stop offset="0" stopColor="#5A2410" stopOpacity={0.45} /><stop offset="1" stopColor="#0B0E14" stopOpacity={0} /></radialGradient></defs>
        <rect x={0} y={Y + 10} width={1080} height={340} fill="url(#ab)" />
        <line x1={X0} y1={Y} x2={X1} y2={Y} stroke="#FFF3DA" strokeWidth={10} opacity={0.35} filter="url(#bg1)" />
        <line x1={X0} y1={Y} x2={X1} y2={Y} stroke="#FFF3DA" strokeWidth={2.5} />
        {/* lightning: one bright streak, 0.25 s, repeated */}
        {lt > 0 && [0, 1.1, 2.2, 3.3].map((o, i) => { const k = (lt - o) / 0.3; if (k < 0 || k > 1.3) return null; const x = lerp(X0, X1, clamp(k));
          return <g key={i}><line x1={Math.max(X0, x - 260)} y1={Y - 6} x2={x} y2={Y - 6} stroke="#FFFFFF" strokeWidth={5} opacity={1 - clamp(k - 1) * 3} /><circle cx={x} cy={Y - 6} r={14} fill="#fff" filter="url(#bg1)" /></g>; })}
        {wd > 0 && [0, 0.25, 0.5, 1.6, 1.85].map((o, i) => { const k = (wd - o) / 0.9; if (k < 0 || k > 1) return null; const x = lerp(X0, X1, k);
          return <line key={i} x1={Math.max(X0, x - 120)} y1={Y - 10 - i * 3} x2={x} y2={Y - 10 - i * 3} stroke={C.cyan} strokeWidth={3.5} opacity={Math.sin(k * Math.PI)} />; })}
        {bd > 0 && [0, 0.5, 1.0].map((o, i) => { const k = (bd - o) / 1.9; if (k < 0 || k > 1) return null; const x = lerp(X0, X1, k);
          return <g key={i}><circle cx={x} cy={Y - 14 - Math.sin(k * Math.PI * 3) * 10} r={7} fill={C.gold} opacity={Math.sin(k * Math.PI)} /><circle cx={x} cy={Y - 14} r={18} fill={C.gold} opacity={0.3 * Math.sin(k * Math.PI)} filter="url(#bg1)" /></g>; })}
      </svg>
      {lab(220, '⚡ LIGHTNING', T.lightning)}{lab(540, 'WIND', T.wind)}{lab(860, 'BIRD', T.bird)}
      <Mono x={540} y={960} c={C.gold} s={26} o={deeds}>ACCORDING TO THEIR DEEDS</Mono>
      <SrcCard src={M195a} y={1110} h={620} u={t - (S.pass[0] + 0.3)} fs={33} arFs={44} />
    </AbsoluteFill>
  );
};

// "Save, O my Lord, save" (text only, no depiction)
export const SaveFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'save')) return null;
  const k = sp(t - T.mylord + 0.2, 16, 120); const pulse = 0.6 + 0.4 * Math.sin(t * 2.4);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs><filter id="sg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10" /></filter></defs>
        <line x1={40} y1={1000} x2={1040} y2={1000} stroke="#FFF3DA" strokeWidth={12} opacity={0.3 * pulse} filter="url(#sg)" />
        <line x1={40} y1={1000} x2={1040} y2={1000} stroke="#FFF3DA" strokeWidth={2.5} />
      </svg>
      <div dir="rtl" style={{position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center', fontFamily: NASKH, fontWeight: 700, fontSize: 112, color: C.gold, opacity: Math.min(1, k * 1.4),
        transform: `scale(${0.92 + 0.08 * k})`, textShadow: '0 0 40px rgba(245,199,107,0.45)'}}>رَبِّ سَلِّمْ سَلِّمْ</div>
      <Mono x={540} y={860} c={C.grey} o={k}>RABBI SALLIM, SALLIM</Mono>
      <SrcCard src={M195b} y={1330} h={360} u={t - (S.save[0] + 0.3)} fs={35} arFs={42} />
    </AbsoluteFill>
  );
};

const DhikrFX: React.FC<{t: number}> = ({t}) => (
  <AbsoluteFill>
    {DHIKR.map((d, i) => { const at = i ? T.subhan2 : T.subhan1; const k = sp(t - (at - 0.1));
      return (<div key={i} style={{position: 'absolute', left: i ? 560 : 70, top: 480, width: 450, opacity: Math.min(1, k * 1.4), transform: `translateY(${(1 - k) * 30}px)`}}>
        <Glass x={0} y={0} w={450} h={150} r={22} tint="#1E2A44">
          <div dir="rtl" style={{position: 'absolute', left: 0, right: 0, top: 14, textAlign: 'center', fontFamily: NASKH, fontWeight: 700, fontSize: 46, color: C.gold}}>{d.ar}</div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 102, textAlign: 'center', fontFamily: MONO, fontSize: 18, letterSpacing: 2, color: C.cyan}}>{d.tr}</div>
        </Glass></div>); })}
    <Mono x={540} y={1240} c={C.gold} o={ramp(t, T.heavy, T.heavy + 0.4)}>HEAVY IN THE BALANCE</Mono>
    <SrcCard src={B6406} y={1300} h={440} u={t - (S.dhikr[0] + 0.3)} fs={33} arFs={40} />
  </AbsoluteFill>
);

export const CtaFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'cta')) return null;
  const k = sp(t - (S.cta[0] + 0.1)); const press = sp(t - T.beside, 10, 220); const sent = t >= T.beside + 0.25;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, k * 1.4), transform: `translateY(${(1 - k) * 50}px)`}}>
        <Glass x={130} y={720} w={820} h={560} r={36} tint="#17213A">
          <svg width={820} height={260} style={{position: 'absolute', top: 30}}>
            <g transform="translate(410 130)" stroke={C.cyan} strokeWidth={5} fill="none" strokeLinejoin="round">
              <path d="M-80,0 L90,-70 L40,80 L10,20 Z" /><path d="M10,20 L90,-70" />
            </g>
          </svg>
          <div style={{position: 'absolute', left: 40, right: 40, top: 280, textAlign: 'center', fontFamily: INTER, fontWeight: 700, fontSize: 42, lineHeight: 1.25, color: C.white}}>Send this to someone you want beside you that Day</div>
          <div style={{position: 'absolute', left: 260, width: 300, top: 440, height: 78, borderRadius: 39, background: sent ? C.green : C.blue, transform: `scale(${1 - 0.06 * Math.sin(press * Math.PI)})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: INTER, fontWeight: 800, fontSize: 34, color: '#fff', boxShadow: `0 0 40px ${sent ? C.green : C.blue}66`}}>
            {sent ? '✓ SENT' : 'SEND'}<span style={{fontFamily: EMOJI, marginLeft: 12}}>🤍</span></div>
        </Glass>
      </div>
    </AbsoluteFill>
  );
};
