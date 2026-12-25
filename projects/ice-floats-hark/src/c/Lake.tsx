import React from 'react';
import {INTER, MONO} from '../fonts';
import {clamp, rng, lerp} from '../util';

// Anchor diagram: lake cross-section, local coords 940x900.
// cube: ice cube dropped/bobbing on surface (hook). lid: floating ice sheet forms.
// layers: 0C top / 4C bottom bands. sink: densest-water arrow. insulate: cold arrows deflected.
export type LakeProps = {
  t: number; inv: number;
  cube: number; lid: number; layers: number; sink: number; insulate: number; fish: number;
  labels: {text: string; sub?: string; px: number; py: number; lx: number; ly: number;
    k: number; color?: string; align?: 'left' | 'right'}[];
};
const R = rng(53);
const SNOW = Array.from({length: 70}, () => ({x: R() * 940, y: R() * 240, r: 1.4 + R() * 2.6,
  sp: 14 + R() * 26, ph: R() * 6.28}));
const BUB = Array.from({length: 46}, () => ({x: 90 + R() * 760, y: 300 + R() * 470,
  r: 1.6 + R() * 3.4, sp: 9 + R() * 20, ph: R() * 6.28}));
const CRACKS = ['M120,238 L300,228 L430,240 L610,230 L790,240',
  'M240,252 L420,244 L600,254 L760,246', 'M180,232 L260,258 L390,250'];

const Fish: React.FC<{x: number; y: number; s: number; flip: boolean; c: string; op: number}> =
({x, y, s, flip, c, op}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} opacity={op}>
    <path d="M-52,0 Q-18,-26 26,-14 Q52,-6 62,0 Q52,6 26,14 Q-18,26 -52,0 Z" fill={c} />
    <path d="M-48,0 L-78,-22 Q-70,0 -78,22 Z" fill={c} opacity={0.85} />
    <path d="M-4,-16 Q8,-30 22,-18 Q10,-10 -4,-16 Z" fill={c} opacity={0.8} />
    <circle cx={40} cy={-4} r={4.6} fill="#0B0E14" />
    <path d="M22,-12 Q30,0 22,12" stroke="rgba(11,14,20,0.55)" strokeWidth={3.4} fill="none" />
  </g>);

export const Lake: React.FC<LakeProps> = (p) => {
  const {t, inv} = p;
  const bob = Math.sin(t * 2.1) * 7;
  const cubeY = lerp(96, 220 + bob, clamp(p.cube * 1.15));
  const cubeRot = lerp(-16, -6 + Math.sin(t * 1.7) * 3.5, clamp(p.cube));
  const lidW = 800 * clamp(p.lid);
  return (
    <svg width={940} height={900} viewBox="0 0 940 900" style={{overflow: 'visible'}}>
      <defs>
        <linearGradient id="lakeSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#101A33" /><stop offset="1" stopColor="#1E3A5F" />
        </linearGradient>
        <linearGradient id="lakeWater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#155E8A" /><stop offset="0.45" stopColor="#0E4470" />
          <stop offset="1" stopColor="#082C52" />
        </linearGradient>
        <linearGradient id="iceG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E0F2FE" /><stop offset="1" stopColor="#7DD3FC" />
        </linearGradient>
        <filter id="lglow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={7} /></filter>
        <clipPath id="lakeClip">
          <path d="M70,232 L870,232 L870,560 Q820,790 560,836 Q300,868 150,760 Q70,690 70,520 Z" />
        </clipPath>
      </defs>

      {/* sky, snow, pines */}
      <rect x={40} y={10} width={860} height={232} rx={26} fill="url(#lakeSky)"
        stroke="#2A3A60" strokeWidth={2} />
      <circle cx={790} cy={78} r={34} fill="#E2E8F0" opacity={0.92} />
      <circle cx={776} cy={68} r={30} fill="#16233F" opacity={0.55} />
      {SNOW.map((s, i) => {
        const y = 14 + ((s.y + t * s.sp) % 224);
        return <circle key={i} cx={s.x + Math.sin(t * 0.9 + s.ph) * 9} cy={y} r={s.r}
          fill="#E0F2FE" opacity={0.5 + 0.4 * Math.sin(t * 2 + s.ph)} />;
      })}
      {[96, 150, 806, 856].map((x, i) => (
        <g key={i} opacity={0.95}>
          <path d={`M${x},232 L${x - 30},232 L${x},${150 + (i % 2) * 16} L${x + 30},232 Z`}
            fill="#0F2E22" stroke="#2F7D52" strokeWidth={2.4} strokeLinejoin="round" />
          <path d={`M${x - 20},${196 + (i % 2) * 8} L${x + 20},${196 + (i % 2) * 8}`}
            stroke="#BAE6FD" strokeWidth={4} strokeLinecap="round" opacity={0.8} />
        </g>))}
      <path d="M40,242 Q240,206 470,232 Q700,256 900,228 L900,262 L40,262 Z"
        fill="#DCEFFB" opacity={0.92} />

      {/* basin rim + water */}
      <path d="M70,232 L870,232 L870,560 Q820,790 560,836 Q300,868 150,760 Q70,690 70,520 Z"
        fill="none" stroke="#3B82F6" strokeWidth={10} filter="url(#lglow)" opacity={0.5} />
      <path d="M70,232 L870,232 L870,560 Q820,790 560,836 Q300,868 150,760 Q70,690 70,520 Z"
        fill="url(#lakeWater)" stroke="#4C7BD9" strokeWidth={3.5} />
      <g clipPath="url(#lakeClip)">
        {/* scan grid */}
        <g opacity={0.22}>
          {Array.from({length: 20}, (_, i) => <line key={i} x1={70} x2={870}
            y1={232 + i * 32} y2={232 + i * 32} stroke="#38BDF8" strokeWidth={1} />)}
          <rect x={70} y={232 + ((t * 130) % 700) - 60} width={800} height={48}
            fill="#7DD3FC" opacity={0.12} />
        </g>
        {/* temperature layers */}
        <g opacity={p.layers}>
          <rect x={70} y={252} width={800} height={92} fill="#7DD3FC" opacity={0.2} />
          <rect x={70} y={668} width={800} height={190} fill="#F59E0B" opacity={0.16} />
          <line x1={70} x2={870} y1={344} y2={344} stroke="#7DD3FC" strokeWidth={2}
            strokeDasharray="8 10" opacity={0.7} />
          <line x1={70} x2={870} y1={668} y2={668} stroke="#FBBF24" strokeWidth={2}
            strokeDasharray="8 10" opacity={0.7} />
        </g>
        {/* light rays under surface */}
        {[210, 380, 560, 720].map((x, i) => (
          <path key={i} d={`M${x},244 L${x - 70},620 L${x + 26},620 Z`} fill="#BAE6FD"
            opacity={0.05 + 0.03 * Math.sin(t * 1.4 + i * 2)} />))}
        {BUB.map((b, i) => {
          const y = 800 - ((800 - b.y + t * b.sp) % 540);
          return <circle key={i} cx={b.x + Math.sin(t * 1.6 + b.ph) * 6} cy={y} r={b.r}
            fill="none" stroke="#BAE6FD" strokeWidth={1.6} opacity={0.55} />;
        })}
        {/* sediment + plants */}
        <path d="M70,900 L70,768 Q300,838 560,820 Q790,800 870,700 L870,900 Z"
          fill="#1C2418" stroke="#3F5A34" strokeWidth={2.5} />
        {[190, 300, 640, 740].map((x, i) => (
          <path key={i} d={`M${x},806 Q${x + Math.sin(t * 1.8 + i * 2) * 16},730 ${x + 8},${668 + (i % 2) * 30}`}
            stroke="#22C55E" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.75} />))}
        {/* fish */}
        <Fish x={330 + Math.sin(t * 0.55) * 120} y={600 + Math.sin(t * 1.3) * 16} s={1.15}
          flip={Math.cos(t * 0.55) < 0} c="#F59E0B" op={0.35 + 0.65 * p.fish} />
        <Fish x={620 + Math.sin(t * 0.42 + 2.4) * 110} y={700 + Math.cos(t * 1.1) * 14} s={0.92}
          flip={Math.cos(t * 0.42 + 2.4) < 0} c="#38BDF8" op={0.35 + 0.65 * p.fish} />
        <Fish x={470 + Math.sin(t * 0.7 + 4.2) * 90} y={470 + Math.sin(t * 1.6 + 1) * 12} s={0.66}
          flip={Math.cos(t * 0.7 + 4.2) < 0} c="#A5B4FC" op={0.3 + 0.6 * p.fish} />
        {/* sinking densest water arrow */}
        {p.sink > 0.01 && (
          <g opacity={p.sink}>
            <path d={`M250,${330 + (t * 60 % 90)} L250,${560 + (t * 60 % 90)}`}
              stroke="#FBBF24" strokeWidth={9} strokeLinecap="round"
              strokeDasharray="20 24" strokeDashoffset={-t * 150} />
            <path d={`M222,${556 + (t * 60 % 90)} L250,${606 + (t * 60 % 90)} L278,${556 + (t * 60 % 90)} Z`}
              fill="#FBBF24" />
          </g>)}
      </g>

      {/* floating ice lid */}
      {p.lid > 0.01 && (
        <g opacity={clamp(p.lid * 1.6)}>
          <rect x={470 - lidW / 2} y={214} width={lidW} height={42} rx={14}
            fill="url(#iceG)" stroke="#E0F2FE" strokeWidth={3} />
          <rect x={470 - lidW / 2} y={246} width={lidW} height={14} rx={7}
            fill="#38BDF8" opacity={0.45} />
          {CRACKS.map((d, i) => <path key={i} d={d} stroke="#0369A1" strokeWidth={2.4}
            fill="none" opacity={0.55 * clamp(p.lid * 1.4 - 0.3)} />)}
        </g>)}
      {/* cold arrows deflected by lid */}
      {p.insulate > 0.01 && [300, 470, 640].map((x, i) => {
        const ph = (t * 0.55 + i * 0.33) % 1;
        const y = lerp(56, 196, ph);
        return (<g key={i} opacity={p.insulate * (ph < 0.82 ? 0.95 : 1 - (ph - 0.82) / 0.18)}>
          <line x1={x} y1={y} x2={x} y2={y + 44} stroke="#7DD3FC" strokeWidth={7}
            strokeLinecap="round" />
          <path d={`M${x - 15},${y + 40} L${x},${y + 68} L${x + 15},${y + 40} Z`} fill="#7DD3FC" />
          {ph > 0.8 && <path d={`M${x - 34},214 L${x + 34},214`} stroke="#EF4444"
            strokeWidth={8} strokeLinecap="round" />}
        </g>);
      })}

      {/* hero ice cube bobbing (hook) */}
      {p.cube > 0.01 && (
        <g opacity={clamp(p.cube * 1.8)}>
          {[0, 1].map((i) => {
            const ph = (t * 0.7 + i * 0.5) % 1;
            return <ellipse key={i} cx={470} cy={252} rx={86 + ph * 130} ry={13 + ph * 20}
              fill="none" stroke="#BAE6FD" strokeWidth={3.4} opacity={0.65 * (1 - ph)} />;
          })}
          <g transform={`translate(470,${cubeY}) rotate(${cubeRot})`}>
            <rect x={-78} y={-78} width={156} height={156} rx={26} fill="url(#iceG)"
              stroke="#F0F9FF" strokeWidth={4} />
            <path d="M-78,-30 L-18,-78 L44,-20 L78,-52 L78,30 L18,78 L-52,36 L-78,58 Z"
              fill="#FFFFFF" opacity={0.32} />
            <path d="M-44,52 L6,-6 L40,44 M6,-6 L58,-40" stroke="#0284C7" strokeWidth={3.4}
              fill="none" opacity={0.6} strokeLinecap="round" />
            <circle cx={-30} cy={-34} r={8} fill="#FFFFFF" opacity={0.75} />
            <circle cx={34} cy={18} r={6} fill="#FFFFFF" opacity={0.6} />
          </g>
          <text x={470} y={cubeY - 104} textAnchor="middle" fill="#E0F2FE"
            fontFamily={MONO} fontSize={22 * Math.min(1.5, inv)} letterSpacing={3}>ICE CUBE</text>
        </g>)}

      {/* layer temperature tags */}
      {p.layers > 0.01 && (
        <g opacity={p.layers} fontFamily={INTER} fontWeight={800}>
          <rect x={756} y={268} width={104} height={54} rx={14} fill="rgba(12,16,26,0.9)"
            stroke="#7DD3FC" strokeWidth={2} />
          <text x={808} y={306} textAnchor="middle" fill="#BAE6FD" fontSize={34}>0°C</text>
          <rect x={756} y={700} width={104} height={54} rx={14} fill="rgba(12,16,26,0.9)"
            stroke="#FBBF24" strokeWidth={2} />
          <text x={808} y={738} textAnchor="middle" fill="#FDE68A" fontSize={34}>4°C</text>
        </g>)}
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
