import React from 'react';
import {AbsoluteFill, Sequence, spring, useCurrentFrame} from 'remotion';
import {Captions} from './c/Captions';
import {Glass} from './c/Glass';
import {Dive} from './Dive';
import {INTER, MONO} from './fonts';
import {T, C} from './timeline';
import {clamp, lerp, ramp, rng, track, win} from './util';
import {ease} from './kit/motion';

const ss = (a: number, b: number, x: number) => ramp(x, a, b);
const pop = (t: number, at: number, stiff = 170) =>
  spring({frame: Math.round((t - at) * 60), fps: 60, config: {damping: 15, stiffness: stiff, mass: 0.7}});
const rep = (t: number, period = 2.4, phase = 0) => 0.5 - 0.5 * Math.cos(((t + phase) / period) * Math.PI * 2);

/* ---------- background / labels / grade ---------- */
const Bg: React.FC<{warm?: number}> = ({warm = 0}) => {
  const f = useCurrentFrame(); const t = f / 60;
  const dots = React.useMemo(() => { const r = rng(11); return Array.from({length: 90}, () => ({x: r() * 1080, y: r() * 1920, s: 1 + r() * 2.6, v: 6 + r() * 16})); }, []);
  return (
    <AbsoluteFill style={{background: `radial-gradient(900px 1100px at 50% 42%, ${warm > 0.5 ? '#1C1626' : '#101A30'} 0%, #0B0E14 62%)`}}>
      {dots.map((d, i) => (
        <div key={i} style={{position: 'absolute', left: d.x, top: (d.y + t * d.v) % 1920, width: d.s, height: d.s, borderRadius: '50%', background: '#7DD3FC', opacity: 0.28}} />
      ))}
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(120% 90% at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};
const Micro: React.FC<{fig: string; right: string}> = ({fig, right}) => {
  const t = useCurrentFrame() / 60;
  const o = 0.85;
  const st: React.CSSProperties = {position: 'absolute', fontFamily: MONO, fontSize: 21, letterSpacing: 2.5, color: '#8B93A7', opacity: o, textTransform: 'uppercase'};
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{...st, left: 44, top: 64}}><span style={{color: C.blue}}>■</span> {fig}</div>
      <div style={{...st, right: 44, top: 64, textAlign: 'right'}}>{right}</div>
      <div style={{...st, left: 44, bottom: 52}}>Illustration · Not to scale</div>
      <div style={{...st, right: 44, bottom: 52, textAlign: 'right'}}>Squat × Leg Press</div>
      {[[36, 120], [1044, 120], [36, 1800], [1044, 1800]].map(([x, y], i) => (
        <div key={i} style={{position: 'absolute', left: x - 14, top: y - 14, width: 28, height: 28, borderLeft: i % 2 ? 'none' : '2px solid #2A3550', borderRight: i % 2 ? '2px solid #2A3550' : 'none', borderTop: i < 2 ? '2px solid #2A3550' : 'none', borderBottom: i >= 2 ? '2px solid #2A3550' : 'none'}} />
      ))}
    </AbsoluteFill>
  );
};
const Pill: React.FC<{x: number; y: number; text: string; color?: string; k?: number; size?: number}> = ({x, y, text, color = C.blue, k = 1, size = 30}) => (
  <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${0.8 + 0.2 * k})`, opacity: clamp(k * 1.4),
    background: 'rgba(10,15,26,0.92)', border: `2px solid ${color}`, borderRadius: 999, padding: '10px 26px',
    fontFamily: INTER, fontWeight: 800, fontSize: size, letterSpacing: 2, color: '#F5F7FB', whiteSpace: 'nowrap'}}>{text}</div>
);

/* ---------- figures (drawn, labeled, literal) ---------- */
type Pt = [number, number];
const lp = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const Limb: React.FC<{pts: Pt[]; w?: number; rim?: string; fill?: string}> = ({pts, w = 52, rim = '#4C7BD9', fill = '#1B2745'}) => {
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');
  return (<>
    <path d={d} fill="none" stroke={rim} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />
    <path d={d} fill="none" stroke={fill} strokeWidth={w - 9} strokeLinecap="round" strokeLinejoin="round" />
  </>);
};

export const SquatFigure: React.FC<{t: number; wobble?: number}> = ({t, wobble = 0}) => {
  const d = ease('sine.inOut')(rep(t, 2.6));
  const ankle: Pt = [270, 692];
  const knee = lp([278, 562], [368, 598], d);
  const hip = lp([268, 428], [178, 542], d);
  const shoulder = lp([270, 252], [302, 362], d);
  const head = lp([272, 192], [330, 306], d);
  const barY = shoulder[1] - 16;
  const tilt = wobble * Math.sin(t * 5.2) * 2.4;
  return (
    <svg width={540} height={760} viewBox="0 0 540 760">
      {/* rack */}
      <rect x={86} y={180} width={16} height={512} rx={6} fill="#26314D" />
      <rect x={438} y={180} width={16} height={512} rx={6} fill="#26314D" />
      <rect x={52} y={686} width={436} height={14} rx={7} fill="#1A2338" />
      <g transform={`rotate(${tilt} 270 692)`}>
        <Limb pts={[hip, knee, ankle]} />
        <Limb pts={[hip, shoulder]} w={62} />
        {/* arm up to bar */}
        <Limb pts={[shoulder, [shoulder[0] + 66, shoulder[1] + 38], [shoulder[0] + 96, barY + 4]]} w={34} />
        <circle cx={head[0]} cy={head[1]} r={40} fill="#1B2745" stroke="#4C7BD9" strokeWidth={5} />
        {/* foot */}
        <path d={`M${ankle[0] - 34},706 L${ankle[0] + 58},706`} stroke="#F5F7FB" strokeWidth={16} strokeLinecap="round" />
        {/* barbell on shoulders */}
        <line x1={58} y1={barY} x2={482} y2={barY} stroke="#C7D2E8" strokeWidth={13} strokeLinecap="round" />
        {[92, 448].map((x, i) => (
          <g key={i}>
            <circle cx={x} cy={barY} r={64} fill="#141C30" stroke="#3B82F6" strokeWidth={7} />
            <circle cx={x} cy={barY} r={44} fill="none" stroke="#26314D" strokeWidth={10} />
            <circle cx={x} cy={barY} r={13} fill="#C7D2E8" />
          </g>
        ))}
      </g>
    </svg>
  );
};

export const LegPressFigure: React.FC<{t: number}> = ({t}) => {
  const e = ease('sine.inOut')(rep(t, 2.6, 1.3));
  const hip: Pt = [218, 592];
  const shoulder: Pt = [148, 458];
  const head: Pt = [126, 402];
  const foot = lp([398, 528], [472, 438], e);
  const knee = lp([318, 428], [392, 478], e);
  const sled = lp([438, 470], [512, 380], e);
  return (
    <svg width={580} height={760} viewBox="-20 0 580 760">
      {/* frame + rails */}
      <rect x={52} y={686} width={436} height={14} rx={7} fill="#1A2338" />
      <line x1={330} y1={640} x2={522} y2={300} stroke="#26314D" strokeWidth={18} strokeLinecap="round" />
      <line x1={286} y1={660} x2={478} y2={320} stroke="#1E2942" strokeWidth={14} strokeLinecap="round" />
      {/* seat + back pad */}
      <path d="M120,430 L238,610 L300,610 L196,408 Z" fill="#141C30" stroke="#3B82F6" strokeWidth={5} />
      <rect x={196} y={592} width={128} height={34} rx={14} fill="#141C30" stroke="#3B82F6" strokeWidth={5} />
      {/* sled footplate */}
      <g transform={`translate(${sled[0]} ${sled[1]}) rotate(45)`}>
        <rect x={-16} y={-118} width={32} height={236} rx={12} fill="#1B2745" stroke="#F59E0B" strokeWidth={6} />
        {[-72, 0, 72].map((y) => <line key={y} x1={-16} y1={y} x2={16} y2={y} stroke="#F59E0B" strokeWidth={5} opacity={0.7} />)}
      </g>
      {/* weight plates on sled */}
      <circle cx={sled[0] + 6} cy={sled[1] - 128} r={52} fill="#141C30" stroke="#F59E0B" strokeWidth={7} />
      <circle cx={sled[0] + 6} cy={sled[1] - 128} r={34} fill="none" stroke="#26314D" strokeWidth={9} />
      <circle cx={sled[0] + 6} cy={sled[1] - 128} r={11} fill="#C7D2E8" />
      {/* person */}
      <Limb pts={[hip, knee, foot]} rim="#B97A2E" />
      <Limb pts={[hip, shoulder]} w={60} rim="#B97A2E" />
      <Limb pts={[shoulder, [196, 540], [252, 586]]} w={32} rim="#B97A2E" />
      <circle cx={head[0]} cy={head[1]} r={39} fill="#1B2745" stroke="#F59E0B" strokeWidth={5} />
      <path d={`M${foot[0] - 8},${foot[1] + 26} L${foot[0] + 34},${foot[1] - 16}`} stroke="#F5F7FB" strokeWidth={15} strokeLinecap="round" />
    </svg>
  );
};

/* ---------- anchor leg diagram ---------- */
const AnchorLeg: React.FC<{t: number}> = ({t}) => {
  const quadK = 0.45 + 0.55 * ss(T.quads, T.tied1, t);
  const hamK = ss(T.ham - 0.2, T.twice, t);
  const pulse = 0.85 + 0.15 * Math.sin(t * 6);
  return (
    <svg width={760} height={980} viewBox="0 0 760 980">
      <defs>
        <linearGradient id="quadG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38BDF8" /><stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id="hamG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FBBF24" /><stop offset="1" stopColor="#B45309" />
        </linearGradient>
        <filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="16" /></filter>
      </defs>
      {/* glute */}
      <ellipse cx={238} cy={218} rx={118} ry={104} fill="#7A2532" stroke="#F97316" strokeWidth={5} opacity={0.55 + 0.45 * hamK} />
      {/* thigh base */}
      <path d="M250,190 L452,520" stroke="#17213A" strokeWidth={196} strokeLinecap="round" />
      <path d="M250,190 L452,520" stroke="#4C7BD9" strokeWidth={196} strokeLinecap="round" fill="none" opacity={0.16} />
      {/* quadriceps front */}
      <path d="M318,178 L512,492" stroke="url(#quadG)" strokeWidth={104} strokeLinecap="round" opacity={quadK * pulse} filter="url(#soft)" />
      <path d="M318,178 L512,492" stroke="url(#quadG)" strokeWidth={82} strokeLinecap="round" opacity={quadK} />
      {/* hamstrings back */}
      <path d="M196,262 L398,548" stroke="url(#hamG)" strokeWidth={92} strokeLinecap="round" opacity={(0.25 + 0.75 * hamK) * pulse} filter="url(#soft)" />
      <path d="M196,262 L398,548" stroke="url(#hamG)" strokeWidth={70} strokeLinecap="round" opacity={0.3 + 0.7 * hamK} />
      {/* shin + calf */}
      <path d="M452,520 L486,884" stroke="#17213A" strokeWidth={118} strokeLinecap="round" />
      <path d="M428,580 L458,820" stroke="#8E2434" strokeWidth={62} strokeLinecap="round" opacity={0.8} />
      {/* knee */}
      <circle cx={462} cy={532} r={58} fill="#E8E2D4" stroke="#38BDF8" strokeWidth={6} />
      <circle cx={462} cy={532} r={86} fill="none" stroke="#38BDF8" strokeWidth={3} strokeDasharray="8 10" opacity={0.8} />
      {/* foot */}
      <path d="M452,916 L612,916" stroke="#F5F7FB" strokeWidth={26} strokeLinecap="round" />
      {/* fiber striations */}
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${292 + i * 26},${210 + i * 8} L${478 + i * 14},${478 - i * 6}`} stroke="#DBEAFE" strokeWidth={4} opacity={0.35 * quadK} strokeLinecap="round" />
      ))}
    </svg>
  );
};
const Leader: React.FC<{x: number; y: number; tx: number; ty: number; text: string; sub: string; color: string; k: number}> =
({x, y, tx, ty, text, sub, color, k}) => (
  <div style={{opacity: clamp(k * 1.5)}}>
    <svg style={{position: 'absolute', inset: 0, overflow: 'visible'}} width={1080} height={1920}>
      <line x1={x} y1={y} x2={tx} y2={ty} stroke={color} strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" />
      <circle cx={x} cy={y} r={9} fill={color} />
    </svg>
    <div style={{position: 'absolute', left: tx, top: ty, transform: 'translate(-50%,-50%)', background: 'rgba(13,18,28,0.92)',
      border: `1.5px solid ${color}`, borderRadius: 18, padding: '12px 22px', textAlign: 'center'}}>
      <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 34, color: '#F5F7FB', letterSpacing: 1}}>{text}</div>
      <div style={{fontFamily: MONO, fontSize: 20, color: '#8B93A7', letterSpacing: 1.5}}>{sub}</div>
    </div>
  </div>
);

/* ---------- bars / cards ---------- */
const BarRow: React.FC<{label: string; val: number; max: number; color: string; k: number; suffix?: string}> =
({label, val, max, color, k, suffix = ''}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 22, marginTop: 16}}>
    <div style={{width: 215, fontFamily: INTER, fontWeight: 700, fontSize: 30, whiteSpace: 'nowrap', color: '#F5F7FB', textAlign: 'right'}}>{label}</div>
    <div style={{flex: 1, height: 40, background: 'rgba(255,255,255,0.07)', borderRadius: 12, overflow: 'hidden'}}>
      <div style={{width: `${clamp((val / max) * k) * 100}%`, height: '100%', borderRadius: 12,
        background: `linear-gradient(90deg, ${color}88, ${color})`, boxShadow: `0 0 24px ${color}66`}} />
    </div>
    <div style={{width: 175, fontFamily: INTER, fontWeight: 800, fontSize: 34, whiteSpace: 'nowrap', color, fontVariantNumeric: 'tabular-nums'}}>
      {suffix === '%' ? `+${(val * k).toFixed(1)}%` : suffix}
    </div>
  </div>
);
const Kicker: React.FC<{text: string; color?: string}> = ({text, color = C.blue}) => (
  <div style={{fontFamily: MONO, fontSize: 24, letterSpacing: 3, color, textTransform: 'uppercase'}}>
    <span style={{color}}>■</span> {text}
  </div>
);
const Source: React.FC<{text: string}> = ({text}) => (
  <div style={{fontFamily: MONO, fontSize: 19, color: '#8B93A7', marginTop: 22, letterSpacing: 0.5}}>{text}</div>
);

/* ---------- scenes ---------- */
const Hook: React.FC<{t: number; loop?: boolean}> = ({t, loop}) => {
  const k1 = pop(t, loop ? T.loop : 0.05), k2 = pop(t, loop ? T.loop + 0.15 : 0.35);
  const vs = pop(t, loop ? T.loop + 0.3 : 0.85, 220);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: -14, top: 515, transform: `translateY(${(1 - k1) * 70}px) scale(${1.08 + 0.08 * k1})`, transformOrigin: 'top left', opacity: clamp(k1 * 1.5)}}>
        <SquatFigure t={t} />
      </div>
      <div style={{position: 'absolute', right: -14, top: 515, transform: `translateY(${(1 - k2) * 70}px) scale(${1.08 + 0.08 * k2})`, transformOrigin: 'top right', opacity: clamp(k2 * 1.5)}}>
        <LegPressFigure t={t} />
      </div>
      <div style={{position: 'absolute', left: 538, top: 560, width: 4, height: 760, background: 'linear-gradient(#3B82F600,#3B82F6,#F59E0B,#F59E0B00)', opacity: 0.75}} />
      <Pill x={264} y={462} text="SQUAT" color={C.blue} k={k1} size={36} />
      <Pill x={816} y={462} text="LEG PRESS" color={C.amber} k={k2} size={36} />
      <div style={{position: 'absolute', left: 540, top: 930, transform: `translate(-50%,-50%) scale(${vs})`, width: 132, height: 132, borderRadius: '50%',
        background: '#0D1424', border: '3px solid #F5F7FB', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: INTER, fontWeight: 800, fontSize: 52, color: '#F5F7FB', boxShadow: '0 0 50px rgba(59,130,246,0.55)'}}>VS</div>
      {!loop && (
        <div style={{position: 'absolute', left: 540, top: 1540, transform: `translate(-50%,0) scale(${pop(t, T.wait)})`, opacity: clamp(pop(t, T.wait) * 1.5),
          fontFamily: INTER, fontWeight: 700, fontSize: 40, color: '#C7D2E8', textAlign: 'center'}}>
          Same legs. Different winner<br />for different goals.
        </div>
      )}
    </AbsoluteFill>
  );
};

const AnchorScene: React.FC<{t: number}> = ({t}) => {
  const inK = ss(4.65, 5.15, t);
  const cardK = pop(t, T.quads - 0.25);
  const hamBar = ss(T.twice - 0.15, T.twice + 0.85, t);
  const wob = ss(T.balance - 0.3, T.balance + 0.3, t);
  return (
    <AbsoluteFill style={{opacity: inK}}>
      <div style={{position: 'absolute', left: 118, top: 432, transform: `scale(${0.9 + 0.04 * inK})`, transformOrigin: 'top left'}}>
        <AnchorLeg t={t} />
      </div>
      <Leader x={548} y={760} tx={852} ty={640} text="QUADRICEPS" sub="front thigh" color={C.cyan} k={ss(T.quads - 0.2, T.quads + 0.4, t)} />
      <Leader x={392} y={842} tx={196} ty={1080} text="HAMSTRINGS" sub="back thigh" color={C.amber} k={ss(T.ham - 0.3, T.ham + 0.3, t)} />
      <Leader x={330} y={660} tx={196} ty={560} text="GLUTE" sub="hip" color={C.orange} k={ss(5.0, 5.6, t)} />
      {/* balance mini-squat */}
      <div style={{position: 'absolute', right: 36, top: 780, width: 300, opacity: wob, transform: `scale(${0.72 + 0.28 * wob})`}}>
        <div style={{transform: 'scale(0.52)', transformOrigin: 'top left', width: 540, height: 760}}>
          <SquatFigure t={t} wobble={1} />
        </div>
        <Pill x={150} y={430} text="BALANCE THE BAR" color={C.blue} k={wob} size={24} />
      </div>
      <Glass x={110} y={1368} w={860} h={378} o={clamp(cardK * 1.5)} style={{transform: `translateY(${(1 - cardK) * 60}px)`}}>
        <div style={{padding: '34px 44px'}}>
          <Kicker text="Muscle activity · EMG" />
          <BarRow label="Quads · squat" val={1} max={2.15} color={C.cyan} k={ss(T.quads, T.tied1, t)} suffix="≈ tied" />
          <BarRow label="Quads · press" val={0.97} max={2.15} color={C.amber} k={ss(T.quads + 0.15, T.tied1 + 0.15, t)} suffix="≈ tied" />
          <BarRow label="Hamstrings" val={2} max={2.15} color={C.orange} k={hamBar} suffix="≈ 2×" />
          <Source text="Sjöberg 2021 · Escamilla 1998 — activity, not growth" />
        </div>
      </Glass>
    </AbsoluteFill>
  );
};

const DiveScene: React.FC<{t: number}> = ({t}) => {
  const dur = Math.round((18.9 - 12.0) * 60);
  const cardK = pop(t, 15.35);
  const barK = ss(16.9, 18.0, t);
  return (
    <AbsoluteFill>
      <Sequence from={Math.round(12.0 * 60)} durationInFrames={dur}>
        <Dive dur={dur} />
      </Sequence>
      <Leader x={560} y={820} tx={820} ty={620} text="QUADRICEPS" sub="fibers firing" color={C.cyan} k={ss(12.7, 13.3, t)} />
      <Leader x={520} y={1010} tx={250} ty={1180} text="KNEE JOINT" sub="load runs higher" color={C.red} k={ss(T.knee, T.higher + 0.3, t)} />
      <Glass x={110} y={1410} w={860} h={342} o={clamp(cardK * 1.5)} style={{transform: `translateY(${(1 - cardK) * 60}px)`}}>
        <div style={{padding: '34px 44px'}}>
          <Kicker text="10 weeks · squat strength" color={C.amber} />
          <BarRow label="Squat training" val={31.5} max={36} color={C.blue} k={barK} suffix="%" />
          <BarRow label="Leg-press only" val={7.9} max={36} color={C.amber} k={ss(18.7, 19.5, t)} suffix="%" />
          <Source text="Rossi et al. 2018 · strength is specific" />
        </div>
      </Glass>
    </AbsoluteFill>
  );
};

const GrowthScene: React.FC<{t: number}> = ({t}) => {
  const inK = ss(18.9, 19.35, t);
  const cardK = pop(t, T.growth - 0.3);
  const barK = ss(T.tied2 - 0.2, T.tied2 + 0.9, t);
  return (
    <AbsoluteFill style={{opacity: inK}}>
      <div style={{position: 'absolute', left: -40, top: 478, transform: 'scale(1.02)', transformOrigin: 'top left'}}><SquatFigure t={t} /></div>
      <div style={{position: 'absolute', right: -40, top: 478, transform: 'scale(1.02)', transformOrigin: 'top right'}}><LegPressFigure t={t} /></div>
      <Pill x={264} y={478} text="SQUAT" color={C.blue} k={inK} size={32} />
      <Pill x={816} y={478} text="LEG PRESS" color={C.amber} k={inK} size={32} />
      <Glass x={110} y={1370} w={860} h={382} o={clamp(cardK * 1.5)} style={{transform: `translateY(${(1 - cardK) * 60}px)`}}>
        <div style={{padding: '34px 44px'}}>
          <Kicker text="Muscle growth" color={C.green} />
          <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 64, color: '#F5F7FB', marginTop: 14, letterSpacing: -1}}>
            Basically <span style={{color: C.green}}>tied</span>
          </div>
          <BarRow label="Free weights" val={1} max={1.15} color={C.blue} k={barK} suffix="≈" />
          <BarRow label="Machines" val={1} max={1.15} color={C.amber} k={barK} suffix="≈" />
          <Source text="Haugen 2023 meta-analysis · 13 studies · 1,016 people" />
        </div>
      </Glass>
    </AbsoluteFill>
  );
};

const VerdictScene: React.FC<{t: number}> = ({t}) => {
  const k1 = pop(t, 22.45), k2 = pop(t, 23.65);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: -30, top: 455, transform: 'scale(0.94)', transformOrigin: 'top left', opacity: clamp(k1 * 1.5)}}><SquatFigure t={t} /></div>
      <div style={{position: 'absolute', right: -30, top: 455, transform: 'scale(0.94)', transformOrigin: 'top right', opacity: clamp(k2 * 1.5)}}><LegPressFigure t={t} /></div>
      <Glass x={70} y={1120} w={452} h={470} o={clamp(k1 * 1.5)} style={{transform: `translateY(${(1 - k1) * 60}px)`}}>
        <div style={{padding: '36px 38px'}}>
          <Kicker text="Winner · strength" />
          <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 72, color: '#F5F7FB', marginTop: 16}}>SQUAT</div>
          <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 36, lineHeight: 1.35, color: '#C7D2E8', marginTop: 14}}>
            Skill, balance,<br />hamstrings, jump.
          </div>
        </div>
      </Glass>
      <Glass x={558} y={1120} w={452} h={470} o={clamp(k2 * 1.5)} style={{transform: `translateY(${(1 - k2) * 60}px)`}}>
        <div style={{padding: '36px 38px'}}>
          <Kicker text="Winner · volume" color={C.amber} />
          <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 64, color: '#F5F7FB', marginTop: 16}}>LEG PRESS</div>
          <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 36, lineHeight: 1.35, color: '#C7D2E8', marginTop: 14}}>
            Quad volume,<br />less knee load.
          </div>
        </div>
      </Glass>
      <div style={{position: 'absolute', left: 540, top: 1680, transform: 'translate(-50%,0)', fontFamily: MONO, fontSize: 22, letterSpacing: 2, color: '#8B93A7', textAlign: 'center'}}>
        GLUTES? DEPTH WINS EITHER LIFT · KUBO 2019
      </div>
    </AbsoluteFill>
  );
};

export const Video: React.FC = () => {
  const f = useCurrentFrame(); const t = f / 60;
  const whip = Math.exp(-Math.pow((t - 12.02) / 0.11, 2));
  const sweep = ss(22.05, 22.55, t) * (1 - ss(22.55, 23.0, t));
  const flash = Math.exp(-Math.pow((t - 18.92) / 0.09, 2)) * 0.55;
  const fig = t < 4.65 ? 'FIG.01 · THE MATCHUP' : t < 12 ? 'FIG.02 · MUSCLES' : t < 18.9 ? 'FIG.03 · INSIDE THE KNEE' : t < 22.25 ? 'FIG.04 · GROWTH' : t < 26.55 ? 'FIG.05 · VERDICT' : 'FIG.01 · THE MATCHUP';
  return (
    <AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
      <Bg warm={t > 22.25 ? 1 : 0} />
      <div style={{position: 'absolute', inset: 0, opacity: win(t, -1, 4.85, 0.01, 0.4),
        transform: `translateX(${-90 * ss(4.45, 4.9, t)}px)`}}>
        <Hook t={t} />
      </div>
      <div style={{position: 'absolute', inset: 0, opacity: win(t, 4.55, 12.15, 0.4, 0.3),
        filter: whip > 0.03 ? `blur(${whip * 14}px)` : undefined,
        transform: `translateX(${-160 * whip}px) scaleX(${1 + whip * 0.12})`}}>
        <AnchorScene t={t} />
      </div>
      <div style={{position: 'absolute', inset: 0, opacity: win(t, 11.95, 19.05, 0.3, 0.3),
        filter: whip > 0.03 ? `blur(${whip * 10}px)` : undefined,
        transform: `translateX(${140 * whip}px) scale(${1.06 - 0.06 * ss(12.0, 12.5, t)})`}}>
        <DiveScene t={t} />
      </div>
      <div style={{position: 'absolute', inset: 0, opacity: win(t, 18.85, 22.45, 0.35, 0.4)}}>
        <GrowthScene t={t} />
      </div>
      <div style={{position: 'absolute', inset: 0, opacity: win(t, 22.2, 26.75, 0.4, 0.4)}}>
        <VerdictScene t={t} />
      </div>
      <div style={{position: 'absolute', inset: 0, opacity: win(t, 26.5, 30.2, 0.45, 0.01)}}>
        <Hook t={t} loop />
        <div style={{position: 'absolute', left: 540, top: 1540, transform: `translate(-50%,0) scale(${pop(t, T.send)})`, opacity: clamp(pop(t, T.send) * 1.5),
          background: 'rgba(10,15,26,0.92)', border: `2px solid ${C.blue}`, borderRadius: 24, padding: '22px 40px',
          fontFamily: INTER, fontWeight: 800, fontSize: 42, color: '#F5F7FB', textAlign: 'center'}}>
          Send this to your<br />leg-day partner
        </div>
      </div>
      {/* light sweep + match flash */}
      {sweep > 0.02 && <div style={{position: 'absolute', inset: 0, opacity: sweep * 0.5, mixBlendMode: 'screen',
        background: `linear-gradient(115deg, transparent ${20 + sweep * 45}%, rgba(125,211,252,0.85) ${38 + sweep * 45}%, transparent ${56 + sweep * 45}%)`}} />}
      {flash > 0.02 && <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: flash}} />}
      <Micro fig={fig} right="30S TEST" />
      <Captions />
    </AbsoluteFill>
  );
};
