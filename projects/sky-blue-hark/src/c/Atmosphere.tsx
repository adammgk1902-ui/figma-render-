import React from 'react';
import {INTER, MONO} from '../fonts';
import {clamp, rng, lerp} from '../util';

// Anchor diagram: atmosphere column, local coords 600x1180.
// Props 0..1: blue (sky glow), sunset (sun low + orange), scatter (blue arrows),
// rays (white sun rays), labels with leader lines (Body.tsx pattern).
export type AtmoProps = {
  t: number; inv: number;
  blue: number; sunset: number; scatter: number; rays: number;
  labels: {text: string; sub?: string; px: number; py: number; lx: number; ly: number;
    k: number; color?: string; align?: 'left' | 'right'}[];
};
const R = rng(31);
// molecule dots: density falls with height (y small = top)
const MOLS = Array.from({length: 240}, () => {
  const u = R(); const y = 70 + Math.pow(u, 1.7) * 930;
  return {x: 128 + R() * 344, y, r: 2.5 + R() * 3.5, o2: R() < 0.24, ph: R() * 6.28};
});
const SCAT: [number, number][] = [[220, 300], [390, 240], [300, 470], [185, 560],
  [420, 520], [320, 680], [230, 790], [405, 820]];
const mix = (a: number[], b: number[], k: number) =>
  `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`;

export const Atmosphere: React.FC<AtmoProps> = (p) => {
  const {t, inv} = p;
  const sunX = lerp(548, 72, p.sunset), sunY = lerp(118, 880, p.sunset);
  const sunC = mix([253, 224, 71], [249, 115, 22], p.sunset);
  const topC = mix([23, 33, 58], [30, 27, 75], p.sunset);
  const midC = mix([37, 99, 235], [124, 58, 237], p.sunset * 0.7);
  const horC = mix([125, 211, 252], [249, 115, 22], p.sunset);
  const glow = 0.25 + 0.75 * p.blue;
  return (
    <svg width={600} height={1180} viewBox="0 0 600 1180" style={{overflow: 'visible'}}>
      <defs>
        <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={topC} />
          <stop offset="0.55" stopColor={midC} stopOpacity={0.55 + 0.45 * p.blue} />
          <stop offset="1" stopColor={horC} stopOpacity={0.35 + 0.55 * p.blue} />
        </linearGradient>
        <radialGradient id="sunGlow">
          <stop offset="0" stopColor={sunC} stopOpacity="0.85" />
          <stop offset="1" stopColor={sunC} stopOpacity="0" />
        </radialGradient>
        <filter id="aglow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={7} /></filter>
        <clipPath id="colClip"><rect x={105} y={60} width={390} height={1020} rx={26} /></clipPath>
      </defs>

      {/* stars above the air */}
      {Array.from({length: 26}, (_, i) => {
        const rr = rng(100 + i);
        return <circle key={i} cx={60 + rr() * 480} cy={8 + rr() * 46} r={1.6 + rr() * 1.8}
          fill="#E0EAFF" opacity={0.35 + 0.4 * Math.abs(Math.sin(t * 1.4 + i))} />;
      })}
      <text x={300} y={40} textAnchor="middle" fill="#5B6378" fontFamily={MONO}
        fontSize={19 * Math.min(1.6, inv)} letterSpacing={3}>SPACE</text>

      {/* column rim + glow (union trick) */}
      <rect x={105} y={60} width={390} height={1020} rx={26} fill="none"
        stroke="#3B82F6" strokeWidth={9} filter="url(#aglow)" opacity={0.65 * glow} />
      <rect x={105} y={60} width={390} height={1020} rx={26} fill="url(#skyG)"
        stroke="#4C7BD9" strokeWidth={3.5} />

      <g clipPath="url(#colClip)">
        {/* scan grid + moving band */}
        <g opacity={0.3}>
          {Array.from({length: 34}, (_, i) => <line key={i} x1={105} x2={495}
            y1={60 + i * 30} y2={60 + i * 30} stroke="#2A3A60" strokeWidth={1} />)}
          <rect x={105} y={60 + ((t * 150) % 1180) - 80} width={390} height={56}
            fill="#38BDF8" opacity={0.14} />
        </g>
        {/* layer bands */}
        {[300, 560, 820].map((y) => <line key={y} x1={105} x2={495} y1={y} y2={y}
          stroke="#7DD3FC" strokeWidth={1.5} strokeDasharray="7 9" opacity={0.4} />)}
        {/* molecules */}
        {MOLS.map((m, i) => {
          const bob = Math.sin(t * 1.7 + m.ph) * 3;
          const a = 0.25 + 0.65 * p.blue;
          return (<g key={i} opacity={a}>
            <circle cx={m.x - m.r * 0.8} cy={m.y + bob} r={m.r}
              fill={m.o2 ? '#F87171' : '#93C5FD'} />
            <circle cx={m.x + m.r * 0.8} cy={m.y + bob} r={m.r}
              fill={m.o2 ? '#EF4444' : '#60A5FA'} />
          </g>);
        })}
        {/* ground: hill, house, tree, viewer */}
        <path d="M105,1080 L105,1010 Q240,956 360,1002 Q440,1030 495,1014 L495,1080 Z"
          fill="#12241C" stroke="#2F5D46" strokeWidth={2.5} />
        <g>
          <rect x={228} y={972} width={52} height={40} fill="#1C2A3E" stroke="#4B5B7A" strokeWidth={2} />
          <path d="M220,974 L254,944 L288,974 Z" fill="#7C3F2D" stroke="#A85B40" strokeWidth={2} />
          <rect x={246} y={986} width={15} height={26} fill="#FDE68A" opacity={0.9} />
          <rect x={356} y={976} width={7} height={30} fill="#4A3423" />
          <circle cx={360} cy={958} r={24} fill="#1E4633" stroke="#2F7D52" strokeWidth={2.5} />
          <circle cx={322} cy={988} r={8} fill="#F5C99B" />
          <path d="M322,996 L322,1022 M322,1004 L306,990 M322,1004 L338,992 M322,1022 L312,1044 M322,1022 L333,1044"
            stroke="#E5E9F2" strokeWidth={5} strokeLinecap="round" fill="none" />
        </g>
      </g>

      {/* altitude ticks */}
      {[[60, '~100 km'], [300, '50'], [560, '20'], [820, '5'], [1062, '0 km']].map(([y, s]) => (
        <g key={s as string}>
          <line x1={85} x2={103} y1={y as number} y2={y as number} stroke="#4B5263" strokeWidth={2} />
          <text x={77} y={(y as number) + 6} textAnchor="end" fill="#7C849A"
            fontFamily={MONO} fontSize={18 * Math.min(1.5, inv)}>{s}</text>
        </g>))}

      {/* sun + white rays into the column */}
      <circle cx={sunX} cy={sunY} r={120} fill="url(#sunGlow)" opacity={0.8} />
      {p.rays > 0.01 && [0, 1, 2, 3].map((i) => {
        const tx = 205 + i * 66, ty = lerp(300 + i * 130, 860 - i * 60, p.sunset);
        return (<g key={i} opacity={p.rays}>
          <line x1={sunX} y1={sunY} x2={tx} y2={ty} stroke="#FFF7D6" strokeWidth={7}
            strokeOpacity={0.16} strokeLinecap="round" />
          <line x1={sunX} y1={sunY} x2={tx} y2={ty} stroke="#FFFFFF" strokeWidth={2.6}
            strokeDasharray="14 30" strokeDashoffset={-t * 260} strokeLinecap="round" />
        </g>);
      })}
      <circle cx={sunX} cy={sunY} r={44} fill={sunC} stroke="#FFF3C4" strokeWidth={3} />
      <text x={sunX} y={sunY + 7} textAnchor="middle" fill="#7C2D12" fontFamily={INTER}
        fontWeight={800} fontSize={21}>SUN</text>

      {/* scattered blue arrows toward the viewer */}
      {p.scatter > 0.01 && SCAT.map(([x, y], i) => {
        const k = clamp(p.scatter * 1.4 - i * 0.07);
        if (k <= 0) return null;
        const ex = lerp(x, 322, 0.62 * k), ey = lerp(y, 985, 0.62 * k);
        const ang = Math.atan2(985 - y, 322 - x);
        return (<g key={i} opacity={0.9 * k}>
          <line x1={x} y1={y} x2={ex} y2={ey} stroke="#38BDF8" strokeWidth={3.4}
            strokeDasharray="9 12" strokeDashoffset={-t * 170} strokeLinecap="round" />
          <path d={`M${ex},${ey} L${ex - 15 * Math.cos(ang - 0.42)},${ey - 15 * Math.sin(ang - 0.42)} L${ex - 15 * Math.cos(ang + 0.42)},${ey - 15 * Math.sin(ang + 0.42)} Z`}
            fill="#7DD3FC" />
          <circle cx={x} cy={y} r={6 + 3 * Math.sin(t * 5 + i)} fill="#BAE6FD" />
        </g>);
      })}

      {p.labels.map((l, i) => <Label key={i} {...l} inv={inv} />)}
    </svg>
  );
};

const Label: React.FC<{text: string; sub?: string; px: number; py: number; lx: number; ly: number;
  k: number; inv: number; color?: string; align?: 'left' | 'right'}> =
({text, sub, px, py, lx, ly, k, inv, color = '#9FB4D9', align = 'left'}) => {
  if (k <= 0.001) return null;
  const fs = 30 * inv, fs2 = 19 * inv;
  const tw = Math.max(text.length * fs * 0.56, (sub?.length ?? 0) * fs2 * 0.64) + 30 * inv;
  const bx = align === 'left' ? lx : lx - tw;
  const bh = (sub ? 80 : 52) * inv;
  const len = Math.hypot(lx - px, ly - py) + 1;
  return (<g opacity={clamp(k * 1.5)}>
    <circle cx={px} cy={py} r={6 * inv} fill={color} />
    <path d={`M${px},${py} L${lx},${ly}`} stroke={color} strokeWidth={2 * inv} fill="none"
      strokeDasharray={len} strokeDashoffset={len * (1 - clamp(k * 1.6))} />
    <g opacity={clamp((k - 0.4) / 0.6)}>
      <rect x={bx} y={ly - bh / 2} width={tw} height={bh} rx={8 * inv}
        fill="rgba(13,18,28,0.9)" stroke={color} strokeOpacity={0.6} strokeWidth={1.5 * inv} />
      <text x={bx + 15 * inv} y={ly + (sub ? -6 : 10) * inv} fill="#EEF2FA"
        fontFamily={INTER} fontWeight={600} fontSize={fs}>{text}</text>
      {sub && <text x={bx + 15 * inv} y={ly + 26 * inv} fill="#8B93A7"
        fontFamily={MONO} fontSize={fs2} letterSpacing={1 * inv}>{sub}</text>}
    </g>
  </g>);
};
