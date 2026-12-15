import React from 'react';
import {AbsoluteFill, spring} from 'remotion';
import {S, T, C, inS} from '../timeline';
import {INTER, MONO} from '../fonts';
import {ramp, clamp, lerp, rng, track} from '../util';
import {SrcCard} from './Card';
import {B1, T1956a, B676, B6035, M2593} from '../texts';

// ANCHOR DIAGRAM: the "habit map". An 8-point star (heart / intention) at the centre, a knowledge ring, a habits ring,
// and five branches (Worship, People, Home, Daily habits, and a locked crown node that unlocks as CHARACTER).
// Returned to in: anchorHeart, anchorPeople, home, anchorChar.
const CX = 540, CY = 1000, R1 = 190, R2 = 300;
type Node = {id: string; label: string; ang: number; on: number; icon: string};
const NODES: Node[] = [
  {id: 'char', label: 'CHARACTER', ang: -90, on: T.character, icon: 'crown'},
  {id: 'people', label: 'PEOPLE', ang: -18, on: T.smile, icon: 'bubble'},
  {id: 'home', label: 'HOME', ang: 54, on: T.athome + 0.2, icon: 'house'},
  {id: 'daily', label: 'DAILY HABITS', ang: 126, on: T.say + 0.1, icon: 'sun'},
  {id: 'worship', label: 'WORSHIP', ang: 198, on: T.ipray, icon: 'moon'},
];
const P = (ang: number, r: number) => [CX + Math.cos((ang * Math.PI) / 180) * r, CY + Math.sin((ang * Math.PI) / 180) * r];
const R = rng(7);
const FLOW = Array.from({length: 60}, () => ({n: Math.floor(R() * 5), o: R(), s: 0.35 + R() * 0.4, w: (R() - 0.5) * 14, r: 2 + R() * 3}));
const sp = (u: number, d = 14, s = 160) => (u <= 0 ? 0 : spring({frame: u * 60, fps: 60, config: {damping: d, stiffness: s, mass: 0.7}}));
const curve = (n: Node) => {
  const [x, y] = P(n.ang, R2);
  const [mx, my] = P(n.ang + 24, R2 * 0.55);
  const [sx, sy] = P(n.ang, 112);
  return {d: `M${sx},${sy} Q${mx},${my} ${x},${y}`, p0: [sx, sy], p1: [mx, my], p2: [x, y]};
};
const qb = (k: number, a: number[], b: number[], c: number[]) => [(1 - k) * (1 - k) * a[0] + 2 * (1 - k) * k * b[0] + k * k * c[0], (1 - k) * (1 - k) * a[1] + 2 * (1 - k) * k * b[1] + k * k * c[1]];

const starPts = (r: number, rot = 0) => [0, 1].map((q) => Array.from({length: 4}, (_, i) => {
  const a = rot + (q * Math.PI) / 4 + (i * Math.PI) / 2 + Math.PI / 4; return `${CX + Math.cos(a) * r},${CY + Math.sin(a) * r}`;
}).join(' '));

const Icon: React.FC<{k: string; x: number; y: number; c: string}> = ({k, x, y, c}) => {
  const st = {stroke: c, strokeWidth: 3.2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  if (k === 'moon') return <path d={`M${x + 8},${y - 18} a20,20 0 1,0 6,34 a16,16 0 1,1 -6,-34 Z`} {...st} />;
  if (k === 'house') return <path d={`M${x - 18},${y - 2} L${x},${y - 18} L${x + 18},${y - 2} M${x - 13},${y - 6} L${x - 13},${y + 16} L${x + 13},${y + 16} L${x + 13},${y - 6} M${x - 4},${y + 16} L${x - 4},${y + 5} L${x + 4},${y + 5} L${x + 4},${y + 16}`} {...st} />;
  if (k === 'bubble') return <path d={`M${x - 18},${y - 14} h36 a4,4 0 0 1 4,4 v18 a4,4 0 0 1 -4,4 h-20 l-10,9 v-9 h-6 a4,4 0 0 1 -4,-4 v-18 a4,4 0 0 1 4,-4 Z M${x - 9},${y - 1} h18`} {...st} />;
  if (k === 'sun') return <g {...st}><circle cx={x} cy={y} r={9} />{Array.from({length: 8}, (_, i) => { const a = (i * Math.PI) / 4; return <line key={i} x1={x + Math.cos(a) * 14} y1={y + Math.sin(a) * 14} x2={x + Math.cos(a) * 20} y2={y + Math.sin(a) * 20} />; })}</g>;
  // crown: small 8-point star
  return <g {...st}>{[0, 1].map((q) => <rect key={q} x={x - 11} y={y - 11} width={22} height={22} transform={`rotate(${q * 45} ${x} ${y})`} />)}</g>;
};
const Lock: React.FC<{x: number; y: number; o: number}> = ({x, y, o}) => (
  <g opacity={o} stroke={C.grey} strokeWidth={3.2} fill="none" strokeLinecap="round">
    <rect x={x - 14} y={y - 4} width={28} height={22} rx={4} /><path d={`M${x - 8},${y - 4} v-7 a8,8 0 0 1 16,0 v7`} />
    <text x={x} y={y + 52} textAnchor="middle" fontFamily={MONO} fontSize={28} fill={C.grey} stroke="none">?</text>
  </g>
);

export const Anchor: React.FC<{t: number}> = ({t}) => {
  const scene = inS(t, 'anchorHeart') ? 'heart' : inS(t, 'anchorPeople') ? 'people' : inS(t, 'home') ? 'home' : inS(t, 'anchorChar') ? 'char' : null;
  if (!scene) return null;
  // camera push per visit (scale about a focus point)
  let sc = 1, fx = CX, fy = CY;
  if (scene === 'heart') { sc = track(t, [[S.anchorHeart[0], 1.45], [T.intentions, 1.32], [T.knowledge + 0.2, 1.05], [S.anchorHeart[1], 1.0]]); }
  if (scene === 'people') { const [x, y] = P(-18, R2); sc = track(t, [[S.anchorPeople[0], 1.0], [T.smile + 0.6, 1.16], [S.anchorPeople[1], 1.18]]); fx = lerp(CX, x, 0.5); fy = lerp(CY, y, 0.5); }
  if (scene === 'home') { const [x, y] = P(54, R2); sc = track(t, [[S.home[0], 1.0], [T.served, 1.14], [S.home[1], 1.16]]); fx = lerp(CX, x, 0.5); fy = lerp(CY, y, 0.5); }
  if (scene === 'char') { const [x, y] = P(-90, R2); sc = track(t, [[S.anchorChar[0], 1.06], [T.character - 0.3, 1.0], [T.character + 0.5, 1.12], [T.best + 0.2, 1.0], [S.anchorChar[1], 0.97]]); fx = CX; fy = lerp(CY, y, 0.4); }
  const tf = `translate(${fx}px,${fy}px) scale(${sc}) translate(${-fx}px,${-fy}px)`;

  const star = scene === 'heart' ? ramp(t, T.heart - 0.1, T.heart + 0.7) : 1;
  const heartGlow = scene === 'heart' ? ramp(t, T.heart + 0.6, T.heart + 1.2) : 1;
  const ring1 = scene === 'heart' ? ramp(t, T.knowledge, T.knowledge + 0.7) : 1;
  const ring2 = scene === 'heart' ? ramp(t, T.habit, T.habit + 0.7) : 1;
  const branches = scene === 'heart' ? ramp(t, T.habit + 0.3, T.repeated + 0.3) : 1;
  const pulse = scene === 'heart' ? ramp(t, T.repeated, T.repeated + 0.3) : 1;
  const allLit = scene === 'char' ? ramp(t, T.character, T.character + 0.6) : 0;
  const rot = t * 0.06;
  const C2 = 2 * Math.PI;

  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: tf}}>
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
          <defs>
            <filter id="aglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9" /></filter>
            <filter id="aglow2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22" /></filter>
            <radialGradient id="core" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#FFE7B0" stopOpacity={0.95} /><stop offset="0.45" stopColor="#F5C76B" stopOpacity={0.45} /><stop offset="1" stopColor="#F5C76B" stopOpacity={0} /></radialGradient>
            <linearGradient id="br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={C.gold} /><stop offset="1" stopColor={C.cyan} /></linearGradient>
          </defs>
          {/* faint geometric lattice behind (8-fold rosette) */}
          <g opacity={0.12} stroke={C.blue} strokeWidth={1.2} fill="none">
            {Array.from({length: 16}, (_, i) => { const a = (i * Math.PI) / 8 + rot * 0.3; return <line key={i} x1={CX} y1={CY} x2={CX + Math.cos(a) * 470} y2={CY + Math.sin(a) * 470} />; })}
            <circle cx={CX} cy={CY} r={420} /><circle cx={CX} cy={CY} r={460} strokeDasharray="4 10" />
          </g>
          {/* rings */}
          <circle cx={CX} cy={CY} r={R1} fill="none" stroke={C.cyan} strokeOpacity={0.55} strokeWidth={2.5} strokeDasharray={`${C2 * R1 * ring1} ${C2 * R1}`} transform={`rotate(-90 ${CX} ${CY})`} />
          <circle cx={CX} cy={CY} r={R2} fill="none" stroke={C.blue} strokeOpacity={0.6} strokeWidth={2.5} strokeDasharray={`${C2 * R2 * ring2} ${C2 * R2}`} transform={`rotate(-90 ${CX} ${CY})`} />
          <g opacity={ring1}><text x={CX + R1 * 0.72 + 8} y={CY + R1 * 0.72 + 30} fontFamily={MONO} fontSize={20} letterSpacing={2} fill={C.cyan}>KNOWLEDGE</text></g>
          <g opacity={ring2}><text x={CX - R2 * 0.71 - 8} y={CY - R2 * 0.71 - 18} textAnchor="end" fontFamily={MONO} fontSize={20} letterSpacing={2} fill={C.blue}>HABITS</text></g>
          {/* pulses running around the habit ring ("repeated") */}
          {pulse > 0 && Array.from({length: 3}, (_, i) => { const a = t * 1.6 + (i * C2) / 3; return <circle key={i} cx={CX + Math.cos(a) * R2} cy={CY + Math.sin(a) * R2} r={6} fill="#BFE3FF" opacity={0.9 * pulse} filter="url(#aglow)" />; })}
          {pulse > 0 && Array.from({length: 3}, (_, i) => { const a = t * 1.6 + (i * C2) / 3; return <circle key={'b' + i} cx={CX + Math.cos(a) * R2} cy={CY + Math.sin(a) * R2} r={4} fill="#fff" opacity={pulse} />; })}
          {/* branches */}
          {NODES.map((n, i) => {
            const c = curve(n); const lit = n.id === 'char' ? ramp(t, n.on, n.on + 0.5) : Math.max(ramp(t, n.on, n.on + 0.5), 0);
            const len = 420; const draw = clamp(branches * 1.4 - i * 0.08);
            return (
              <g key={n.id}>
                <path d={c.d} fill="none" stroke="#2A3550" strokeWidth={3} strokeDasharray={`${len * draw} ${len}`} />
                {lit > 0 && <path d={c.d} fill="none" stroke="url(#br)" strokeWidth={9} opacity={0.55 * lit} filter="url(#aglow)" />}
                {lit > 0 && <path d={c.d} fill="none" stroke={n.id === 'char' ? C.gold : C.cyan} strokeWidth={3.5} strokeDasharray={`${len * lit} ${len}`} />}
              </g>
            );
          })}
          {/* light particles flowing from centre to each lit node */}
          {FLOW.map((f, i) => {
            const n = NODES[f.n]; const lit = ramp(t, n.on, n.on + 0.5); if (lit <= 0) return null;
            const c = curve(n); const k = (t * f.s + f.o) % 1; const [x, y] = qb(k, c.p0, c.p1, c.p2);
            return <circle key={i} cx={x + f.w * Math.sin(k * 6)} cy={y} r={f.r} fill={n.id === 'char' ? '#FFE3A3' : '#BDE6FF'} opacity={lit * Math.sin(k * Math.PI) * 0.9} />;
          })}
          {/* nodes */}
          {NODES.map((n) => {
            const [x, y] = P(n.ang, R2); const appear = clamp(branches * 1.5 - 0.3);
            const lit = ramp(t, n.on, n.on + 0.4); const pop = n.on <= t ? sp(t - n.on) : 0;
            const isChar = n.id === 'char'; const col = isChar ? C.gold : C.cyan;
            const lx = n.ang === -90 ? x : n.ang === -18 || n.ang === 54 ? x : x;
            const ly = n.ang === -90 ? y - 72 : y + 82;
            return (
              <g key={n.id} opacity={appear}>
                {lit > 0 && <circle cx={x} cy={y} r={70} fill={col} opacity={0.22 * lit} filter="url(#aglow2)" />}
                <circle cx={x} cy={y} r={46 + 6 * pop * (1 - lit * 0.3)} fill="#0F1524" stroke={lit > 0 ? col : '#33405C'} strokeWidth={lit > 0 ? 3.5 : 2.5} />
                {isChar && lit < 1 ? <Lock x={x} y={y - 6} o={1 - lit} /> : null}
                {(!isChar || lit > 0) && <g opacity={isChar ? lit : 1}><Icon k={n.icon} x={x} y={y} c={lit > 0 ? col : '#5B6782'} /></g>}
                <text x={lx} y={ly} textAnchor="middle" fontFamily={MONO} fontSize={isChar ? 26 : 22} letterSpacing={2.5} fill={lit > 0 ? (isChar ? C.gold : C.white) : '#5B6782'}
                  opacity={isChar ? lit : 1}>{n.label}</text>
                {lit > 0 && !isChar && <text x={lx} y={ly + 28} textAnchor="middle" fontFamily={MONO} fontSize={17} letterSpacing={2} fill={C.green} opacity={lit}>✓ ADDED</text>}
              </g>
            );
          })}
          {/* centre: 8-point star = heart / intention */}
          <circle cx={CX} cy={CY} r={150} fill="url(#core)" opacity={0.75 * heartGlow * (0.85 + 0.15 * Math.sin(t * 3)) + 0.25 * allLit} />
          <g opacity={star}>
            {starPts(104, rot).map((pts, i) => <polygon key={i} points={pts} fill="none" stroke={C.gold} strokeWidth={9} opacity={0.45} filter="url(#aglow)" />)}
            {starPts(104, rot).map((pts, i) => <polygon key={'s' + i} points={pts} fill={i ? 'rgba(245,199,107,0.08)' : 'rgba(15,21,36,0.85)'} stroke={C.gold} strokeWidth={3.5}
              strokeDasharray={`${590 * star} 600`} />)}
            <circle cx={CX} cy={CY} r={62} fill="none" stroke={C.gold} strokeOpacity={0.6} strokeWidth={2} />
          </g>
          <g opacity={star}>
            <text x={CX} y={CY + 4} textAnchor="middle" fontFamily={INTER} fontWeight={800} fontSize={34} fill={C.white}>HEART</text>
            <text x={CX} y={CY + 32} textAnchor="middle" fontFamily={MONO} fontSize={17} letterSpacing={2} fill={C.gold}>INTENTION</text>
          </g>
        </svg>
      </div>
      {/* source cards (outside the camera transform so they stay put) */}
      {scene === 'heart' && <SrcCard src={B1} y={1410} h={320} u={t - T.deeds} />}
      {scene === 'people' && <SrcCard src={T1956a} y={1410} h={320} u={t - (T.smile + 0.25)} />}
      {scene === 'home' && <SrcCard src={B676} y={1440} h={250} u={t - (S.home[0] + 0.2)} />}
      {scene === 'char' && t < T.because - 0.05 && <SrcCard src={B6035} y={1410} h={320} u={t - T.best} />}
      {scene === 'char' && t >= T.because - 0.05 && <SrcCard src={M2593} y={1410} h={320} u={t - (T.because - 0.05)} />}
    </AbsoluteFill>
  );
};
