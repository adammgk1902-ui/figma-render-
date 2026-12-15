import React from 'react';
import {AbsoluteFill, spring} from 'remotion';
import {S, T, C, inS} from '../timeline';
import {INTER, MONO, NASKH, EMOJI} from '../fonts';
import {ramp, clamp, lerp, rng} from '../util';
import {Glass} from './Glass';
import {SrcCard} from './Card';
import {Q33_21, B5376, T1956b, M783, B5063, Q3_31} from '../texts';

const sp = (u: number, d = 14, s = 170) => (u <= 0 ? 0 : spring({frame: u * 60, fps: 60, config: {damping: d, stiffness: s, mass: 0.7}}));
const Mono: React.FC<{x: number; y: number; c?: string; s?: number; o?: number; a?: 'left' | 'center' | 'right'; children: React.ReactNode}> = ({x, y, c = C.grey, s = 21, o = 1, a = 'left', children}) => (
  <div style={{position: 'absolute', left: a === 'center' ? x - 500 : a === 'right' ? x - 1000 : x, top: y, width: a === 'left' ? undefined : 1000, textAlign: a, fontFamily: MONO, fontSize: s, letterSpacing: 2.5, color: c, opacity: o, whiteSpace: 'nowrap'}}>{children}</div>
);
// small 8-point star glyph
const Star8: React.FC<{cx: number; cy: number; s: number; col: string; sw?: number; fill?: string; o?: number; rot?: number}> = ({cx, cy, s, col, sw = 3, fill = 'none', o = 1, rot = 0}) => (
  <g opacity={o} transform={`rotate(${rot} ${cx} ${cy})`}>{[0, 45].map((r) => <rect key={r} x={cx - s} y={cy - s} width={2 * s} height={2 * s} fill={fill} stroke={col} strokeWidth={sw} transform={`rotate(${r} ${cx} ${cy})`} />)}</g>
);
const Handles: React.FC<{x: number; y: number; w: number; h: number; o?: number}> = ({x, y, w, h, o = 1}) => (
  <g opacity={o}>
    <rect x={x} y={y} width={w} height={h} fill="rgba(59,130,246,0.08)" stroke={C.blue} strokeWidth={2.5} />
    {[[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b], i) => <rect key={i} x={a - 7} y={b - 7} width={14} height={14} fill="#fff" stroke={C.blue} strokeWidth={2.5} />)}
  </g>
);
const Chip: React.FC<{x: number; y: number; text: string; k: number; col?: string; bg?: string}> = ({x, y, text, k, col = C.green, bg = 'rgba(52,211,153,0.12)'}) => (
  <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * k})`, opacity: Math.min(1, k * 1.4), fontFamily: INTER, fontWeight: 800, fontSize: 40,
    color: col, background: bg, border: `2px solid ${col}`, borderRadius: 18, padding: '12px 26px', whiteSpace: 'nowrap', boxShadow: `0 0 40px ${col}55`}}>{text}</div>
);

// ---------------- TINY: dozens of tiny acts, then the locked "biggest one" ----------------
export const TinyFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'tiny')) return null;
  const COLS = 6, ROWS = 7, N = COLS * ROWS; const s = 120, x0 = 540 - (COLS * s) / 2 + s / 2, y0 = 560;
  const big = ramp(t, T.biggest - 0.1, T.biggest + 0.4);
  const count = Math.round(N * ramp(t, T.tiny + 0.1, T.tiny + 1.8, (k) => k));
  const bk = sp(t - (T.biggest - 0.05), 12, 150);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs><filter id="tg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter></defs>
        {Array.from({length: N}, (_, i) => {
          const c = i % COLS, r = Math.floor(i / COLS); const order = (r * 7 + c * 11) % N; const k = sp(t - (T.tiny + 0.1 + (order / N) * 1.7), 13, 220);
          const cx = x0 + c * s, cy = y0 + r * s * 0.9; const col = order % 5 === 0 ? C.gold : C.cyan;
          return (
            <g key={i} opacity={k * (1 - 0.65 * big)} transform={`translate(${cx} ${cy}) scale(${0.4 + 0.6 * k}) translate(${-cx} ${-cy})`}>
              <rect x={cx - 44} y={cy - 40} width={88} height={80} rx={16} fill="#111a2c" stroke="#26324d" strokeWidth={2} />
              <Star8 cx={cx} cy={cy} s={14} col={col} sw={2.6} />
              <circle cx={cx} cy={cy} r={18} fill={col} opacity={0.18} filter="url(#tg)" />
            </g>
          );
        })}
        {big > 0 && (
          <g opacity={big} transform={`translate(540 1500) scale(${0.7 + 0.3 * bk}) translate(-540 -1500)`}>
            <rect x={380} y={1360} width={320} height={280} rx={30} fill="#141B2E" stroke={C.gold} strokeWidth={3} />
            <rect x={380} y={1360} width={320} height={280} rx={30} fill="none" stroke={C.gold} strokeWidth={12} opacity={0.25} filter="url(#tg)" />
            <g stroke={C.gold} strokeWidth={5} fill="none" strokeLinecap="round"><rect x={505} y={1470} width={70} height={56} rx={8} /><path d="M520,1470 v-20 a20,20 0 0 1 40,0 v20" /></g>
            <text x={540} y={1600} textAnchor="middle" fontFamily={INTER} fontWeight={800} fontSize={44} fill={C.gold}>?</text>
          </g>
        )}
      </svg>
      <Mono x={540} y={1290} a="center" c={C.cyan} o={1 - big}>{`TINY ACTS · ${String(count).padStart(2, '0')}`}</Mono>
      <Mono x={540} y={1665} a="center" c={C.gold} o={big}>THE BIGGEST ONE · LAST</Mono>
    </AbsoluteFill>
  );
};

// ---------------- VERSE 33:21 card ----------------
export const VerseFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'verse')) return null;
  const k = sp(t - S.verse[0], 15, 160); const hl = sp(t - T.excellent, 14, 240);
  const en = Q33_21.en; const key = 'an excellent pattern'; const i = en.indexOf(key);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 40% at 50% 58%, rgba(255,170,80,0.16) 0%, rgba(11,14,20,0) 70%)'}} />
      <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, k * 1.5), transform: `translateY(${(1 - k) * 50}px)`}}>
        <Glass x={70} y={560} w={940} h={860} r={34} tint="#17213A">
          <div style={{position: 'absolute', left: 48, right: 48, top: 40, display: 'flex', justifyContent: 'space-between'}}>
            <div style={{fontFamily: MONO, fontSize: 24, letterSpacing: 2.5, color: C.cyan}}><span style={{color: C.blue}}>■</span>&nbsp;{Q33_21.ref}</div>
            <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 2, color: C.gold, border: `1.5px solid ${C.gold}66`, borderRadius: 8, padding: '4px 10px'}}>{Q33_21.grade}</div>
          </div>
          <div dir="rtl" style={{position: 'absolute', left: 48, right: 48, top: 120, fontFamily: NASKH, fontSize: 62, lineHeight: 1.7, color: C.gold, textAlign: 'center', textShadow: '0 0 30px rgba(245,199,107,0.35)'}}>{Q33_21.ar}</div>
          <div style={{position: 'absolute', left: 48, right: 48, top: 360, fontFamily: INTER, fontWeight: 500, fontSize: 42, lineHeight: 1.36, color: C.white}}>
            {en.slice(0, i)}
            <span style={{position: 'relative', padding: '0 6px'}}>
              <span style={{position: 'absolute', inset: 0, background: 'rgba(59,130,246,0.28)', border: `2.5px solid ${C.blue}`, transform: `scaleX(${hl})`, transformOrigin: 'left center', opacity: Math.min(1, hl * 1.4)}} />
              <span style={{position: 'relative', fontWeight: 800}}>{key}</span>
            </span>
            {en.slice(i + key.length)}
          </div>
          <div style={{position: 'absolute', left: 48, bottom: 36, fontFamily: MONO, fontSize: 19, letterSpacing: 2, color: C.grey}}>ARABIC: OPENING OF THE VERSE · ENGLISH: FULL VERSE</div>
        </Glass>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- PATTERN: one tile, then copies (tessellation) ----------------
export const PatternFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'pattern')) return null;
  const s = 150; const COLS = 8, ROWS = 9; const cx0 = 540, cy0 = 1000;
  const first = sp(t - S.pattern[0], 13, 200);
  const copyT = T.copy - 0.15;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs><filter id="pg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8" /></filter></defs>
        {Array.from({length: COLS * ROWS}, (_, i) => {
          const c = i % COLS - Math.floor(COLS / 2), r = Math.floor(i / COLS) - Math.floor(ROWS / 2);
          const cx = cx0 + c * s + (c >= 0 ? 0 : 0), cy = cy0 + r * s; const dist = Math.hypot(c, r);
          if (cy < 470 || cy > 1720) return null;
          const k = dist === 0 ? first : sp(t - (copyT + dist * 0.12), 14, 230);
          if (k <= 0.001) return null;
          const isO = dist === 0;
          return (
            <g key={i} opacity={k} transform={`translate(${cx} ${cy}) scale(${0.5 + 0.5 * k}) translate(${-cx} ${-cy})`}>
              <Star8 cx={cx} cy={cy} s={40} col={isO ? C.gold : 'rgba(56,189,248,0.75)'} sw={isO ? 4 : 2.6} fill={isO ? 'rgba(245,199,107,0.08)' : 'none'} />
              <rect x={cx - 10} y={cy - 10} width={20} height={20} transform={`rotate(45 ${cx} ${cy})`} fill="none" stroke={isO ? C.gold : 'rgba(56,189,248,0.5)'} strokeWidth={2} />
              {[0, 1, 2, 3].map((q) => { const a = (q * Math.PI) / 2; return <line key={q} x1={cx + Math.cos(a) * 57} y1={cy + Math.sin(a) * 57} x2={cx + Math.cos(a) * 75} y2={cy + Math.sin(a) * 75} stroke={isO ? C.gold : 'rgba(56,189,248,0.5)'} strokeWidth={2} />; })}
              {isO && <circle cx={cx} cy={cy} r={50} fill={C.gold} opacity={0.18} filter="url(#pg)" />}
            </g>
          );
        })}
        <Handles x={cx0 - 75} y={cy0 - 75} w={150} h={150} o={first} />
      </svg>
      <Mono x={cx0 - 75} y={cy0 - 112} c={C.blue} s={20} o={first}>COMPONENT · THE PATTERN</Mono>
      <Chip x={540} y={1700} text="Duplicate  ⌘D" k={sp(t - copyT, 12, 200)} col={C.blue} bg="rgba(59,130,246,0.14)" />
    </AbsoluteFill>
  );
};

// ---------------- EAT: callouts + card ----------------
const Callout: React.FC<{x: number; y: number; tx: number; ty: number; label: string; sub?: string; k: number; col?: string}> = ({x, y, tx, ty, label, sub, k, col = C.cyan}) => (
  <AbsoluteFill style={{opacity: Math.min(1, k * 1.5)}}>
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      <circle cx={tx} cy={ty} r={9} fill={col} /><circle cx={tx} cy={ty} r={20 * k} fill="none" stroke={col} strokeWidth={2} opacity={0.6} />
      <path d={`M${tx},${ty} L${lerp(tx, x, k)},${lerp(ty, y, k)}`} stroke={col} strokeWidth={2.5} />
    </svg>
    <div style={{position: 'absolute', left: x - 10, top: y - 60, fontFamily: INTER, fontWeight: 800, fontSize: 40, color: C.white, whiteSpace: 'nowrap', transform: x > 540 ? 'translateX(-90%)' : undefined}}>
      {label}{sub && <div style={{fontFamily: MONO, fontWeight: 400, fontSize: 20, letterSpacing: 2, color: col}}>{sub}</div>}
    </div>
  </AbsoluteFill>
);
export const EatFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'eat')) return null;
  return (
    <AbsoluteFill>
      <Callout x={110} y={620} tx={420} ty={1000} label="1 · Bismillah" sub="BEFORE THE FIRST BITE" k={sp(t - (T.say + 0.05))} col={C.gold} />
      <Callout x={980} y={620} tx={690} ty={1010} label="2 · Right hand" sub="EAT WITH YOUR RIGHT" k={sp(t - T.right)} />
      <SrcCard src={B5376} y={1410} h={320} u={t - (S.eat[0] + 0.35)} />
    </AbsoluteFill>
  );
};

// ---------------- ROAD: card + charity chip ----------------
export const RoadFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'road')) return null;
  return (
    <AbsoluteFill>
      <Chip x={540} y={560} text="+ Charity" k={sp(t - T.charity2, 11, 200)} col={C.gold} bg="rgba(245,199,107,0.12)" />
      <SrcCard src={T1956b} y={1360} h={370} u={t - (T.move + 0.1)} fs={36} arFs={40} />
    </AbsoluteFill>
  );
};

// ---------------- PHONE: card ----------------
export const PhoneFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'phone')) return null;
  return <SrcCard src={M783} y={1490} h={250} u={t - (T.continuous - 0.1)} />;
};

// ---------------- BURSTS vs CONTINUOUS (illustrative) ----------------
export const BurstsFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'bursts')) return null;
  const u = t - S.bursts[0]; const k = sp(u, 15, 160);
  const burstDays = [0, 1, 2, 14]; const N = 28; const bw = 22, gap = 7.5, x0 = 130;
  const grow = (i: number) => clamp((u - 0.15 - i * 0.035) / 0.25);
  const steady = ramp(t, T.everyday - 0.2, T.everyday + 0.3);
  return (
    <AbsoluteFill style={{opacity: Math.min(1, k * 1.5)}}>
      <Glass x={70} y={520} w={940} h={1150} r={34} tint="#141D33">
        <div />
      </Glass>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <text x={x0} y={620} fontFamily={MONO} fontSize={22} letterSpacing={2.5} fill={C.amber}>BIG BURSTS</text>
        <line x1={x0} y1={980} x2={x0 + N * (bw + gap)} y2={980} stroke="#2E3A58" strokeWidth={2} />
        {Array.from({length: N}, (_, i) => { const h = burstDays.includes(i) ? 300 : 0; const g = grow(i);
          return h ? <rect key={i} x={x0 + i * (bw + gap)} y={980 - h * g} width={bw} height={h * g} rx={5} fill={C.amber} opacity={0.9} /> : <rect key={i} x={x0 + i * (bw + gap)} y={976} width={bw} height={4} rx={2} fill="#3A4560" opacity={g} />; })}
        <text x={x0 + N * (bw + gap)} y={1030} textAnchor="end" fontFamily={MONO} fontSize={22} letterSpacing={2} fill={C.grey}>ACTIVE: 4 OF 28 DAYS</text>
        <text x={x0} y={1130} fontFamily={MONO} fontSize={22} letterSpacing={2.5} fill={C.cyan}>CONTINUOUS</text>
        <line x1={x0} y1={1450} x2={x0 + N * (bw + gap)} y2={1450} stroke="#2E3A58" strokeWidth={2} />
        {Array.from({length: N}, (_, i) => { const g = clamp((u - 0.5 - i * 0.04) / 0.2); return <rect key={i} x={x0 + i * (bw + gap)} y={1450 - 80 * g} width={bw} height={80 * g} rx={5} fill={C.blue} />; })}
        <rect x={x0 - 12} y={1340} width={N * (bw + gap) + 16} height={124} rx={14} fill="none" stroke={C.cyan} strokeWidth={2.5} strokeDasharray={`${2200 * steady} 2200`} opacity={steady} />
        <text x={x0 + N * (bw + gap)} y={1500} textAnchor="end" fontFamily={MONO} fontSize={22} letterSpacing={2} fill={C.cyan}>ACTIVE: 28 OF 28 DAYS</text>
        <text x={x0} y={1610} fontFamily={MONO} fontSize={20} letterSpacing={2} fill={C.dim}>ONE BAR = ONE DAY · VALUES ILLUSTRATIVE</text>
      </svg>
    </AbsoluteFill>
  );
};

// ---------------- METHOD: one Sunnah per week (suggested method) ----------------
export const MethodFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'method')) return null;
  const k = sp(t - S.method[0], 15, 160);
  const weekOn = [T.learn, T.addnext + 0.15, T.addnext + 0.55, T.addnext + 0.95];
  const LABELS = ['BISMILLAH', 'SMILE', 'CLEAR THE PATH', 'HELP AT HOME'];
  return (
    <AbsoluteFill style={{opacity: Math.min(1, k * 1.5)}}>
      <Glass x={70} y={500} w={940} h={1170} r={34} tint="#141D33"><div /></Glass>
      <Mono x={120} y={545} c={C.gold} s={20}>SUGGESTED METHOD · NOT SCRIPTURE</Mono>
      {weekOn.map((on, w) => {
        const wk = sp(t - on, 14, 190); if (wk <= 0.001) return null; const y = 620 + w * 255;
        return (
          <div key={w} style={{position: 'absolute', left: 110, top: y, width: 860, height: 225, opacity: Math.min(1, wk * 1.5), transform: `translateX(${(1 - wk) * -60}px)`}}>
            <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 38, color: C.white}}>Week {w + 1} <span style={{fontFamily: MONO, fontWeight: 400, fontSize: 20, letterSpacing: 2, color: C.grey}}>&nbsp;{w === 0 ? 'LEARN ONE' : '+ ADD THE NEXT'}</span></div>
            <div style={{display: 'flex', gap: 12, marginTop: 14, flexWrap: 'wrap'}}>
              {LABELS.slice(0, w + 1).map((l, i) => (
                <div key={i} style={{fontFamily: MONO, fontSize: 19, letterSpacing: 1.5, color: i === w ? C.gold : C.cyan, border: `2px solid ${i === w ? C.gold : '#2E4A70'}`, background: i === w ? 'rgba(245,199,107,0.1)' : 'rgba(59,130,246,0.08)', borderRadius: 12, padding: '8px 14px'}}>✦ {l}</div>
              ))}
            </div>
            {w === 0 && (
              <div style={{display: 'flex', gap: 14, marginTop: 16}}>
                {Array.from({length: 7}, (_, d) => { const dk = clamp((t - (T.practice + 0.1) - d * 0.12) / 0.12); return (
                  <div key={d} style={{width: 46, height: 46, borderRadius: 12, border: '2px solid #2E3A58', background: dk > 0 ? `rgba(59,130,246,${dk})` : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontFamily: INTER, fontWeight: 800, fontSize: 26}}>{dk > 0.7 ? '✓' : ''}</div>
                ); })}
                <div style={{fontFamily: MONO, fontSize: 20, letterSpacing: 2, color: C.grey, alignSelf: 'center', marginLeft: 8}}>7 DAYS</div>
              </div>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------------- OVERDO: three vows + intensity gauge ----------------
export const OverdoFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'overdo')) return null;
  const vows: [number, string][] = [[T.pray, 'Pray all night'], [T.fast, 'Fast forever'], [T.marry, 'Never marry']];
  const level = clamp(0.15 + 0.28 * vows.filter(([on]) => t >= on).length + 0.0 * ramp(t, T.but, T.overdo));
  const lv = lerp(0.15, level, 1) ; const k = sp(t - S.overdo[0], 15, 160);
  const ang = -180 + 180 * lv; const cx = 540, cy = 900, r = 260;
  const arc = (a0: number, a1: number) => { const p = (a: number) => [cx + Math.cos((a * Math.PI) / 180) * r, cy + Math.sin((a * Math.PI) / 180) * r]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`; };
  return (
    <AbsoluteFill style={{opacity: Math.min(1, k * 1.5)}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs><filter id="og" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8" /></filter></defs>
        <path d={arc(-180, -110)} stroke={C.green} strokeWidth={22} fill="none" opacity={0.8} />
        <path d={arc(-108, -45)} stroke={C.amber} strokeWidth={22} fill="none" opacity={0.8} />
        <path d={arc(-43, 0)} stroke={C.red} strokeWidth={22} fill="none" opacity={0.85} />
        {level > 0.8 && <path d={arc(-43, 0)} stroke={C.red} strokeWidth={40} fill="none" opacity={0.35 + 0.15 * Math.sin(t * 12)} filter="url(#og)" />}
        <line x1={cx} y1={cy} x2={cx + Math.cos((ang * Math.PI) / 180) * (r - 40)} y2={cy + Math.sin((ang * Math.PI) / 180) * (r - 40)} stroke={C.white} strokeWidth={6} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={16} fill={C.white} />
        <text x={cx - r} y={cy + 50} textAnchor="middle" fontFamily={MONO} fontSize={20} fill={C.grey} letterSpacing={2}>BALANCED</text>
        <text x={cx + r} y={cy + 50} textAnchor="middle" fontFamily={MONO} fontSize={20} fill={C.red} letterSpacing={2}>EXTREME</text>
        <text x={cx} y={cy + 60} textAnchor="middle" fontFamily={MONO} fontSize={20} fill={C.grey} letterSpacing={2}>INTENSITY · ILLUSTRATIVE</text>
      </svg>
      <Mono x={540} y={1010} a="center" c={C.amber} o={ramp(t, T.three, T.three + 0.3)}>THREE MEN VOWED</Mono>
      {vows.map(([on, text], i) => {
        const vk = sp(t - on, 13, 200); if (vk <= 0.001) return null;
        return (
          <div key={i} style={{position: 'absolute', left: 140, top: 1070 + i * 150, width: 800, height: 120, opacity: Math.min(1, vk * 1.5), transform: `translateX(${(1 - vk) * 80}px)`}}>
            <Glass x={0} y={0} w={800} h={120} r={24} tint="#2A1A1A">
              <div style={{position: 'absolute', left: 36, top: 0, bottom: 0, display: 'flex', alignItems: 'center', gap: 22, fontFamily: INTER, fontWeight: 800, fontSize: 46, color: C.white}}>
                <span style={{fontFamily: MONO, fontSize: 22, color: C.amber}}>0{i + 1}</span>{text}
              </div>
            </Glass>
          </div>
        );
      })}
      <Mono x={540} y={1560} a="center" c={C.cyan} s={20}>SAHIH AL-BUKHARI 5063</Mono>
    </AbsoluteFill>
  );
};

// ---------------- BALANCE: fast / break fast, pray / sleep ----------------
export const BalanceFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'balance')) return null;
  const k = sp(t - S.balance[0], 15, 160);
  const second = t >= T.ipray - 0.1;
  const L = second ? 'I pray' : 'I fast', Rr = second ? 'I sleep' : 'I break my fast';
  const lOn = second ? T.ipray : T.ifast, rOn = second ? T.sleep : T.break;
  const lk = sp(t - lOn, 13, 200), rk = sp(t - rOn, 13, 200);
  // tilt: left loaded only -> tilt left; both -> level (spring-ish settle)
  const tilt = (lk - rk) * 12 + Math.sin((t - rOn) * 9) * Math.exp(-Math.max(0, t - rOn) * 3) * (t > rOn ? 3 : 0);
  const cx = 540, cy = 820, arm = 330;
  const a = (tilt * Math.PI) / 180;
  const lx = cx - Math.cos(a) * arm, ly = cy - Math.sin(a) * arm, rx = cx + Math.cos(a) * arm, ry = cy + Math.sin(a) * arm;
  const Pan: React.FC<{x: number; y: number; label: string; kk: number; col: string}> = ({x, y, label, kk, col}) => (
    <g>
      <line x1={x} y1={y} x2={x - 110} y2={y + 230} stroke="#8892A8" strokeWidth={2.5} /><line x1={x} y1={y} x2={x + 110} y2={y + 230} stroke="#8892A8" strokeWidth={2.5} />
      <path d={`M${x - 140},${y + 230} Q${x},${y + 300} ${x + 140},${y + 230} Z`} fill="#1A2238" stroke={col} strokeWidth={3} />
      <g opacity={Math.min(1, kk * 1.5)} transform={`translate(${x} ${y + 200}) scale(${0.6 + 0.4 * kk}) translate(${-x} ${-(y + 200)})`}>
        <rect x={x - 150} y={y + 160} width={300} height={70} rx={16} fill="rgba(15,21,36,0.9)" stroke={col} strokeWidth={2.5} />
        <text x={x} y={y + 208} textAnchor="middle" fontFamily={INTER} fontWeight={800} fontSize={label.length > 10 ? 30 : 38} fill={C.white}>{label}</text>
      </g>
    </g>
  );
  return (
    <AbsoluteFill style={{opacity: Math.min(1, k * 1.5)}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs><linearGradient id="post" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6E4E22" /><stop offset="0.5" stopColor="#E0B460" /><stop offset="1" stopColor="#6E4E22" /></linearGradient></defs>
        <rect x={cx - 12} y={cy} width={24} height={560} fill="url(#post)" />
        <path d={`M${cx - 160},${cy + 600} L${cx + 160},${cy + 600} L${cx + 110},${cy + 555} L${cx - 110},${cy + 555} Z`} fill="url(#post)" />
        <line x1={lx} y1={ly} x2={rx} y2={ry} stroke="url(#post)" strokeWidth={14} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={22} fill="#E0B460" />
        <Star8 cx={cx} cy={cy - 60} s={20} col={C.gold} sw={3} />
        <Pan x={lx} y={ly} label={L} kk={lk} col={C.cyan} />
        <Pan x={rx} y={ry} label={Rr} kk={rk} col={C.gold} />
      </svg>
      <Mono x={540} y={1540} a="center" c={C.green} o={rk * (Math.abs(tilt) < 2 ? 1 : 0.4)}>✓ BALANCED</Mono>
      <Mono x={540} y={1600} a="center" c={C.cyan} s={20}>SAHIH AL-BUKHARI 5063</Mono>
    </AbsoluteFill>
  );
};

// ---------------- AWAY: the hadith card ----------------
export const AwayFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'away')) return null;
  return <SrcCard src={B5063} y={620} h={760} u={t - (S.away[0] - 0.1)} fs={44} arFs={66} />;
};

// ---------------- BOOK: verse 3:31 card ----------------
export const BookFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'book')) return null;
  return <SrcCard src={Q3_31} y={1340} h={390} u={t - (T.say2 - 0.1)} fs={36} arFs={48} />;
};

// ---------------- CTA: share sheet ----------------
export const CtaFX: React.FC<{t: number}> = ({t}) => {
  if (!inS(t, 'cta')) return null;
  const k = sp(t - S.cta[0], 15, 150); const sent = t >= T.jannah + 0.1; const press = sp(t - (T.jannah - 0.15), 10, 260);
  const INIT = [['A', '#3B82F6'], ['S', '#2DD4BF'], ['M', '#A78BFA'], ['Y', '#F59E0B'], ['K', '#34D399']];
  const pick = Math.min(5, Math.floor(ramp(t, T.send + 0.3, T.jannah - 0.3, (x) => x) * 5.99));
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs><filter id="cg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16" /></filter></defs>
        <circle cx={540} cy={700} r={120} fill={C.gold} opacity={0.18} filter="url(#cg)" />
        <Star8 cx={540} cy={700} s={70} col={C.gold} sw={5} rot={t * 8} />
        <circle cx={540} cy={700} r={40} fill="none" stroke={C.gold} strokeWidth={2.5} opacity={0.6} />
      </svg>
      <div style={{position: 'absolute', inset: 0, transform: `translateY(${(1 - k) * 400}px)`}}>
        <Glass x={60} y={930} w={960} h={780} r={40} tint="#141D33">
          <div style={{position: 'absolute', left: 50, top: 40, fontFamily: INTER, fontWeight: 800, fontSize: 44, color: C.white}}>Send to…</div>
          <div style={{position: 'absolute', left: 50, right: 50, top: 120, height: 150, borderRadius: 22, background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(190,210,255,0.2)', display: 'flex', alignItems: 'center', gap: 24, padding: '0 24px'}}>
            <div style={{width: 100, height: 100, borderRadius: 18, background: 'linear-gradient(160deg,#5A2A08,#FFB04A)', flexShrink: 0}} />
            <div>
              <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 30, color: C.white}}>How to follow the Prophet <span style={{fontFamily: NASKH, fontWeight: 400, color: C.gold}}>ﷺ</span></div>
              <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 1.5, color: C.grey, marginTop: 6}}>DOZENS OF TINY ACTS · 1 MIN</div>
            </div>
          </div>
          <div style={{position: 'absolute', left: 50, right: 50, top: 320, display: 'flex', justifyContent: 'space-between'}}>
            {INIT.map(([l, c], i) => (
              <div key={i} style={{width: 140, height: 140, borderRadius: 70, background: `${c}33`, border: `3px solid ${i < pick ? c : 'transparent'}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: INTER, fontWeight: 800, fontSize: 54, color: c, position: 'relative'}}>
                {l}{i < pick && <div style={{position: 'absolute', right: -4, bottom: -4, width: 44, height: 44, borderRadius: 22, background: c, color: '#0B0E14', fontSize: 28, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>✓</div>}
              </div>
            ))}
          </div>
          <div style={{position: 'absolute', left: 50, right: 50, top: 520, fontFamily: INTER, fontWeight: 600, fontSize: 32, color: C.cream}}>For someone you'd love to see in Jannah <span style={{fontFamily: EMOJI}}>🤲</span></div>
          <div style={{position: 'absolute', left: 50, right: 50, top: 620, height: 110, borderRadius: 26, background: sent ? C.green : C.blue, transform: `scale(${1 - 0.05 * press * (1 - (sent ? 1 : 0))})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: INTER, fontWeight: 800, fontSize: 44, color: '#fff', boxShadow: `0 0 40px ${sent ? C.green : C.blue}66`}}>{sent ? 'Sent ✓' : 'Send'}</div>
        </Glass>
      </div>
    </AbsoluteFill>
  );
};
