import React from 'react';
import {INTER, MONO} from '../fonts';
import {clamp, rng} from '../util';

// Anchor diagram: a faceless front-view body silhouette (local coords 600 x 1180) with glowing
// schematic lines for blood flow, heat and hormones. Everything driven by props (0..1).
export type BodyProps = {
  t: number; inv: number;        // inv = 1/cameraScale for constant-size strokes/labels
  water: number;                 // 0..1 water level (0 none, 1 = up to the chest)
  waterCold: number;             // tint
  sensors: number;               // skin cold-sensor firing
  constrict: number;             // peripheral vasoconstriction
  brown: number;                 // brown fat glow
  heat: number;                  // heat waves rising
  hormones: number;              // noradrenaline (blue) + dopamine (amber) flow
  heart: number;                 // heart strain pulse
  flow: number;                  // blood flow visibility
  labels: {text: string; sub?: string; px: number; py: number; lx: number; ly: number; k: number; color?: string; align?: 'left' | 'right'}[];
};

type P = [number, number];
type Cub = [P, P, P, P];
const bez = (c: Cub, u: number): P => {
  const a = 1 - u;
  return [a * a * a * c[0][0] + 3 * a * a * u * c[1][0] + 3 * a * u * u * c[2][0] + u * u * u * c[3][0],
    a * a * a * c[0][1] + 3 * a * a * u * c[1][1] + 3 * a * u * u * c[2][1] + u * u * u * c[3][1]];
};
const d = (c: Cub) => `M${c[0]} C${c[1]} ${c[2]} ${c[3]}`;
const mir = (c: Cub): Cub => c.map(([x, y]) => [600 - x, y]) as Cub;

const ARM_L: Cub = [[196, 258], [160, 340], [146, 470], [126, 662]];
const LEG_L: Cub = [[252, 620], [246, 800], [240, 960], [236, 1140]];
const ARMS = [ARM_L, mir(ARM_L)], LEGS = [LEG_L, mir(LEG_L)];
const TORSO = 'M188,244 C228,214 372,214 412,244 C432,306 422,384 402,462 C394,522 398,580 394,646 L206,646 C202,580 206,522 198,462 C178,384 168,306 188,244 Z';
export const HEART: P = [326, 338];
export const BAT: P[] = [[236, 236], [364, 236]];
// vessels: heart -> head, hands, feet (peripheral) and a short core loop
const VES: Cub[] = [
  [[326, 338], [330, 270], [300, 230], [300, 150]],
  [[326, 338], [250, 300], [190, 330], [132, 640]],
  [[326, 338], [400, 300], [420, 330], [468, 640]],
  [[326, 338], [300, 520], [250, 700], [238, 1120]],
  [[326, 338], [330, 520], [350, 700], [362, 1120]],
];
const CORE: Cub = [[326, 338], [420, 420], [380, 560], [300, 560]];
const CORE2: Cub = [[300, 560], [220, 560], [180, 420], [326, 338]];
// skin sensor sample points along the outline
const R = rng(11);
const SENS: P[] = [];
for (const c of [...ARMS, ...LEGS]) for (let i = 0; i < 7; i++) { const [x, y] = bez(c, 0.08 + i * 0.13); SENS.push([x + (x < 300 ? -24 : 24) * (c === ARMS[0] || c === ARMS[1] ? 1 : 1.3), y]); }
for (let i = 0; i < 6; i++) { SENS.push([190 - 6 + i * 2, 280 + i * 60]); SENS.push([410 + 6 - i * 2, 280 + i * 60]); }
const SPH = SENS.map(() => R());

export const Body: React.FC<BodyProps> = (p) => {
  const {t, inv} = p;
  const wl = 1180 - p.water * (1180 - 300); // water surface y (local)
  const pulse = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 1.6);
  const periW = (7 - 4.6 * p.constrict);
  return (
    <svg width={600} height={1180} viewBox="0 0 600 1180" style={{overflow: 'visible'}}>
      <defs>
        <linearGradient id="bodyFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#17213A" /><stop offset="1" stopColor="#0E1424" />
        </linearGradient>
        <radialGradient id="coreGlow"><stop offset="0" stopColor="#F59E0B" stopOpacity="0.55" /><stop offset="1" stopColor="#F59E0B" stopOpacity="0" /></radialGradient>
        <radialGradient id="batGlow"><stop offset="0" stopColor="#FDBA74" stopOpacity="1" /><stop offset="0.45" stopColor="#F97316" stopOpacity="0.7" /><stop offset="1" stopColor="#F97316" stopOpacity="0" /></radialGradient>
        <radialGradient id="heartGlow"><stop offset="0" stopColor="#F87171" stopOpacity="0.9" /><stop offset="1" stopColor="#EF4444" stopOpacity="0" /></radialGradient>
        <linearGradient id="waterG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38BDF8" stopOpacity={0.30} /><stop offset="1" stopColor="#1D4ED8" stopOpacity={0.12} />
        </linearGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={6} /></filter>
        <filter id="glow2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={14} /></filter>
        <clipPath id="bodyClip">
          <path d={TORSO} />
          <ellipse cx={300} cy={106} rx={60} ry={74} />
          <rect x={272} y={170} width={56} height={60} />
          {[...ARMS, ...LEGS].map((c, i) => <path key={i} d={d(c)} />)}
        </clipPath>
      </defs>
      {/* outer glow outline (union trick: wide strokes first) */}
      <g filter="url(#glow)" opacity={0.75}>
        {ARMS.map((c, i) => <path key={i} d={d(c)} stroke="#3B82F6" strokeWidth={62} strokeLinecap="round" fill="none" />)}
        {LEGS.map((c, i) => <path key={i} d={d(c)} stroke="#3B82F6" strokeWidth={82} strokeLinecap="round" fill="none" />)}
        <path d={TORSO} fill="none" stroke="#3B82F6" strokeWidth={8} />
        <ellipse cx={300} cy={106} rx={62} ry={76} fill="none" stroke="#3B82F6" strokeWidth={8} />
      </g>
      <g>
        {ARMS.map((c, i) => <path key={i} d={d(c)} stroke="#4C7BD9" strokeWidth={56} strokeLinecap="round" fill="none" />)}
        {LEGS.map((c, i) => <path key={i} d={d(c)} stroke="#4C7BD9" strokeWidth={76} strokeLinecap="round" fill="none" />)}
        <path d={TORSO} fill="#4C7BD9" stroke="#4C7BD9" strokeWidth={4} />
        <ellipse cx={300} cy={106} rx={62} ry={76} fill="#4C7BD9" />
        <rect x={270} y={168} width={60} height={64} fill="#4C7BD9" />
        {ARMS.map((c, i) => <path key={i} d={d(c)} stroke="url(#bodyFill)" strokeWidth={52} strokeLinecap="round" fill="none" />)}
        {LEGS.map((c, i) => <path key={i} d={d(c)} stroke="url(#bodyFill)" strokeWidth={72} strokeLinecap="round" fill="none" />)}
        <path d={TORSO} fill="url(#bodyFill)" />
        <ellipse cx={300} cy={106} rx={60} ry={74} fill="url(#bodyFill)" />
        <rect x={272} y={170} width={56} height={64} fill="url(#bodyFill)" />
      </g>
      {/* interior scan grid */}
      <g clipPath="url(#bodyClip)" opacity={0.35}>
        {Array.from({length: 40}, (_, i) => <line key={i} x1={0} x2={600} y1={i * 30} y2={i * 30} stroke="#2A3A60" strokeWidth={1} />)}
        <rect x={0} y={((t * 160) % 1400) - 200} width={600} height={60} fill="url(#waterG)" opacity={0.6} />
      </g>
      {/* core warmth */}
      <ellipse cx={300} cy={420} rx={170 + 20 * p.constrict} ry={220} fill="url(#coreGlow)" opacity={0.25 + 0.6 * p.constrict} />
      {/* vessels */}
      <g opacity={p.flow}>
        {VES.map((c, i) => {
          const periph = i > 0;
          const w = periph ? periW : 6;
          return (
            <g key={i}>
              <path d={d(c)} stroke="#EF4444" strokeWidth={w * 2.2} strokeOpacity={0.18} fill="none" filter="url(#glow)" />
              <path d={d(c)} stroke="#F87171" strokeWidth={w} strokeOpacity={periph ? 0.85 - 0.45 * p.constrict : 0.9} fill="none" strokeLinecap="round" />
              <path d={d(c)} stroke="#FFE4E6" strokeWidth={Math.max(1.2, w * 0.4)} fill="none" strokeDasharray="10 46" strokeDashoffset={-t * (periph ? 120 - 80 * p.constrict : 120)} strokeOpacity={periph ? 0.9 - 0.6 * p.constrict : 0.9} strokeLinecap="round" />
            </g>
          );
        })}
        {[CORE, CORE2].map((c, i) => (
          <g key={i}>
            <path d={d(c)} stroke="#F87171" strokeWidth={6 + 2 * p.constrict} strokeOpacity={0.5 + 0.4 * p.constrict} fill="none" />
            <path d={d(c)} stroke="#FFE4E6" strokeWidth={2.4} fill="none" strokeDasharray="10 40" strokeDashoffset={-t * 140} />
          </g>
        ))}
      </g>
      {/* hormones: noradrenaline (blue) + dopamine (amber) particles riding the vessels */}
      {p.hormones > 0.001 && VES.map((c, i) => Array.from({length: 6}, (_, k) => {
        const u = ((t * 0.32 + k / 6 + i * 0.13) % 1);
        const [x, y] = bez(c, u);
        const da = k % 3 === 2;
        return <circle key={`${i}-${k}`} cx={x} cy={y} r={(da ? 7 : 8) * Math.min(1.4, Math.max(0.8, inv))} fill={da ? '#FBBF24' : '#60A5FA'} opacity={p.hormones * (0.4 + 0.6 * Math.sin(u * Math.PI))} />;
      }))}
      {/* brain hub for hormones */}
      {p.hormones > 0.001 && <circle cx={300} cy={96} r={26 + 6 * pulse} fill="#60A5FA" opacity={0.25 * p.hormones} filter="url(#glow)" />}
      {/* heart */}
      <circle cx={HEART[0]} cy={HEART[1]} r={22 + 60 * p.heart * pulse} fill="url(#heartGlow)" opacity={0.35 + 0.65 * p.heart} />
      <path transform={`translate(${HEART[0]},${HEART[1]}) scale(${1 + 0.18 * p.heart * pulse})`} d="M0,14 C-26,-4 -18,-26 0,-14 C18,-26 26,-4 0,14 Z" fill={p.heart > 0.05 ? '#EF4444' : '#F87171'} opacity={0.9} />
      {/* brown fat depots near the collarbones */}
      {BAT.map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={40} ry={20} fill="#7C4A2D" opacity={0.25 + 0.4 * p.brown} />
          <ellipse cx={x} cy={y} rx={70 + 14 * pulse * p.brown} ry={42} fill="url(#batGlow)" opacity={p.brown} />
        </g>
      ))}
      {/* heat waves */}
      {p.heat > 0.001 && BAT.map(([x, y], i) => Array.from({length: 3}, (_, k) => {
        const ph = ((t * 0.7 + k / 3) % 1);
        const yy = y - 20 - ph * 110;
        return <path key={`${i}${k}`} d={`M${x - 26},${yy} q13,-12 26,0 t26,0`} stroke="#FDBA74" strokeWidth={4} fill="none" strokeLinecap="round" opacity={p.heat * Math.sin(ph * Math.PI)} />;
      }))}
      {/* skin cold sensors */}
      {p.sensors > 0.001 && SENS.map(([x, y], i) => {
        const fire = 0.5 + 0.5 * Math.sin(t * 9 + SPH[i] * 20);
        return (
          <g key={i} opacity={p.sensors}>
            <circle cx={x} cy={y} r={5} fill="#7DD3FC" />
            <circle cx={x} cy={y} r={6 + 12 * fire} fill="none" stroke="#7DD3FC" strokeWidth={2} opacity={1 - fire} />
          </g>
        );
      })}
      {/* water */}
      {p.water > 0.001 && (
        <g>
          <path d={`M-700,${wl} ${Array.from({length: 41}, (_, i) => `L${-700 + i * 50},${wl + Math.sin(i * 0.9 + t * 3) * 6}`).join(' ')} L1300,1500 L-700,1500 Z`} fill="url(#waterG)" />
          <path d={`M-700,${wl} ${Array.from({length: 41}, (_, i) => `L${-700 + i * 50},${wl + Math.sin(i * 0.9 + t * 3) * 6}`).join(' ')}`} stroke="#7DD3FC" strokeWidth={3} fill="none" opacity={0.8} />
        </g>
      )}
      {/* labels */}
      {p.labels.map((l, i) => <Label key={i} {...l} inv={inv} />)}
    </svg>
  );
};

const Label: React.FC<{text: string; sub?: string; px: number; py: number; lx: number; ly: number; k: number; inv: number; color?: string; align?: 'left' | 'right'}> =
({text, sub, px, py, lx, ly, k, inv, color = '#9FB4D9', align = 'left'}) => {
  if (k <= 0.001) return null;
  const fs = 30 * inv, fs2 = 19 * inv;
  const tw = Math.max(text.length * fs * 0.56, (sub?.length ?? 0) * fs2 * 0.64) + 30 * inv;
  const bx = align === 'left' ? lx : lx - tw;
  const bh = (sub ? 80 : 52) * inv;
  const len = Math.hypot(lx - px, ly - py) + 1;
  return (
    <g opacity={clamp(k * 1.5)}>
      <circle cx={px} cy={py} r={6 * inv} fill={color} />
      <path d={`M${px},${py} L${lx},${ly}`} stroke={color} strokeWidth={2 * inv} fill="none" strokeDasharray={len} strokeDashoffset={len * (1 - clamp(k * 1.6))} />
      <g opacity={clamp((k - 0.4) / 0.6)}>
        <rect x={bx} y={ly - bh / 2} width={tw} height={bh} rx={8 * inv} fill="rgba(13,18,28,0.9)" stroke={color} strokeOpacity={0.6} strokeWidth={1.5 * inv} />
        <text x={bx + 15 * inv} y={ly + (sub ? -6 : 10) * inv} fill="#EEF2FA" fontFamily={INTER} fontWeight={600} fontSize={fs}>{text}</text>
        {sub && <text x={bx + 15 * inv} y={ly + 26 * inv} fill="#8B93A7" fontFamily={MONO} fontSize={fs2} letterSpacing={1 * inv}>{sub}</text>}
      </g>
    </g>
  );
};
