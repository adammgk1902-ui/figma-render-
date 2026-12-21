import React from 'react';
import {AbsoluteFill, spring} from 'remotion';
import {S, T, C, inS} from '../timeline';
import {INTER, MONO, NASKH} from '../fonts';
import {ramp, clamp, lerp, rng, track} from '../util';
import {Glass} from '../c/Glass';

// ANCHOR: "the path of the Day" - five stations on one glowing S-curved path. Visits: intro, a1..a5, today.
type Nd = {x: number; y: number; n: string; en: string; ar: string; on: number; icon: string};
export const NODES: Nd[] = [
  {x: 300, y: 640, n: '01', en: 'THE TRUMPET', ar: 'الصُّور', on: T.one, icon: 'waves'},
  {x: 780, y: 830, n: '02', en: 'RESURRECTION', ar: 'البَعْث والحَشْر', on: T.two, icon: 'rise'},
  {x: 300, y: 1020, n: '03', en: 'THE RECORDS', ar: 'الصُّحُف', on: T.three, icon: 'book'},
  {x: 780, y: 1210, n: '04', en: 'THE SCALE', ar: 'المِيزان', on: T.four, icon: 'scale'},
  {x: 300, y: 1400, n: '05', en: 'THE BRIDGE', ar: 'الصِّراط', on: T.five, icon: 'bridge'},
];
const TODAY = {x: 540, y: 505};
const seg = (a: {x: number; y: number}, b: {x: number; y: number}) => `M${a.x},${a.y} C${a.x},${a.y + 110} ${b.x},${b.y - 110} ${b.x},${b.y}`;
const cub = (k: number, a: {x: number; y: number}, b: {x: number; y: number}) => {
  const p = [[a.x, a.y], [a.x, a.y + 110], [b.x, b.y - 110], [b.x, b.y]]; const m = 1 - k;
  return [0, 1].map((i) => m * m * m * p[0][i] + 3 * m * m * k * p[1][i] + 3 * m * k * k * p[2][i] + k * k * k * p[3][i]);
};
const sp = (u: number, d = 14, s = 160) => (u <= 0 ? 0 : spring({frame: u * 60, fps: 60, config: {damping: d, stiffness: s, mass: 0.7}}));
const Icon: React.FC<{k: string; x: number; y: number; c: string}> = ({k, x, y, c}) => {
  const st = {stroke: c, strokeWidth: 3.2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  if (k === 'waves') return <g {...st}>{[8, 16, 24].map((r) => <path key={r} d={`M${x - r * 0.7},${y - r * 0.7 + 6} A${r},${r} 0 0 1 ${x + r * 0.7},${y - r * 0.7 + 6}`} />)}<circle cx={x} cy={y + 8} r={3} fill={c} /></g>;
  if (k === 'rise') return <g {...st}><line x1={x - 18} y1={y + 16} x2={x + 18} y2={y + 16} />{[-10, 0, 10].map((d, i) => <circle key={i} cx={x + d} cy={y + 4 - i * 6 + (i === 1 ? -4 : 0)} r={3.5} fill={c} />)}<path d={`M${x},${y - 6} v-12 m-5,5 l5,-5 l5,5`} /></g>;
  if (k === 'book') return <g {...st}><path d={`M${x},${y - 12} q-10,-6 -20,-4 v26 q10,-2 20,4 q10,-6 20,-4 v-26 q-10,-2 -20,4 z M${x},${y - 12} v26`} /></g>;
  if (k === 'scale') return <g {...st}><line x1={x} y1={y - 18} x2={x} y2={y + 16} /><line x1={x - 20} y1={y - 12} x2={x + 20} y2={y - 12} /><path d={`M${x - 26},${y + 2} l6,-14 l6,14 z M${x + 14},${y + 2} l6,-14 l6,14 z`} /><line x1={x - 10} y1={y + 16} x2={x + 10} y2={y + 16} /></g>;
  return <g {...st}><line x1={x - 24} y1={y} x2={x + 24} y2={y} /><path d={`M${x - 22},${y + 14} q22,-6 44,0`} opacity={0.5} /></g>;
};
const R = rng(31);
const FLOW = Array.from({length: 40}, () => ({s: Math.floor(R() * 4), o: R(), v: 0.25 + R() * 0.35, r: 2 + R() * 2.5}));

const VISITS: [keyof typeof S, number][] = [['intro', -1], ['a1', 0], ['a2', 1], ['a3', 2], ['a4', 3], ['a5', 4], ['today', -2]];
export const Anchor: React.FC<{t: number}> = ({t}) => {
  const v = VISITS.find(([k]) => inS(t, k));
  if (!v) return null;
  const [key, cur] = v; const [s0, s1] = S[key];
  const intro = key === 'intro', today = key === 'today';
  const draw = intro ? ramp(t, T.unfolds - 0.2, T.order + 0.6) : 1;
  const nodesIn = intro ? (i: number) => sp(t - (T.five0 + i * 0.18)) : () => 1;
  const lit = (i: number) => (intro ? 0 : today ? 1 : i <= cur ? (i === cur ? ramp(t, NODES[i].on, NODES[i].on + 0.35) : 1) : 0);
  // camera push toward the current node
  let sc = 1, fx = 540, fy = 1020;
  if (cur >= 0) { const n = NODES[cur]; const mx = n.y > 700 ? Math.min(1.2, (n.y - 540) / (n.y - 640)) : 1.2; sc = track(t, [[s0, 1.0], [n.on + 0.1, 1.0], [s1, mx]]); fx = n.x; fy = n.y; }
  if (intro) sc = track(t, [[s0, 1.08], [s1, 1.0]]);
  if (today) { sc = track(t, [[s0, 0.98], [s1, 1.04]]); fy = 900; }
  const tf = `translate(${fx}px,${fy}px) scale(${sc}) translate(${-fx}px,${-fy}px)`;
  const segs = NODES.slice(0, -1).map((a, i) => ({d: seg(a, NODES[i + 1]), a, b: NODES[i + 1], i}));
  const litSeg = (i: number) => (today ? 1 : cur > i ? 1 : 0);
  const todayK = today ? sp(t - (s0 + 0.15)) : 0;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: tf, transformOrigin: '0 0'}}>
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
          <defs>
            <filter id="pg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9" /></filter>
            <filter id="pg2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22" /></filter>
            <linearGradient id="pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.cyan} /><stop offset="1" stopColor={C.gold} /></linearGradient>
          </defs>
          {/* faint grid */}
          <g opacity={0.1} stroke={C.blue} strokeWidth={1}>
            {Array.from({length: 12}, (_, i) => <line key={'v' + i} x1={90 * i + 45} y1={460} x2={90 * i + 45} y2={1700} />)}
            {Array.from({length: 14}, (_, i) => <line key={'h' + i} x1={0} y1={470 + 90 * i} x2={1080} y2={470 + 90 * i} />)}
          </g>
          {today && <path d={seg(TODAY, NODES[0])} fill="none" stroke={C.gold} strokeWidth={3} strokeDasharray="10 10" opacity={todayK} />}
          {segs.map((s) => (
            <g key={s.i}>
              <path d={s.d} fill="none" stroke="#2A3550" strokeWidth={4} pathLength={1} strokeDasharray={`${clamp(draw * 4 - s.i)} 1`} />
              {litSeg(s.i) > 0 && <path d={s.d} fill="none" stroke="url(#pl)" strokeWidth={12} opacity={0.5} filter="url(#pg)" />}
              {litSeg(s.i) > 0 && <path d={s.d} fill="none" stroke={C.cyan} strokeWidth={3.5} pathLength={1} strokeDasharray="0.04 0.03" strokeDashoffset={-t * 0.12} />}
            </g>
          ))}
          {FLOW.map((f, i) => {
            if (!litSeg(f.s)) return null; const k = (t * f.v + f.o) % 1; const [x, y] = cub(k, NODES[f.s], NODES[f.s + 1]);
            return <circle key={i} cx={x} cy={y} r={f.r} fill="#CFEAFF" opacity={Math.sin(k * Math.PI) * 0.9} />;
          })}
          {NODES.map((n, i) => {
            const k = nodesIn(i); const L = lit(i); const col = L > 0 ? (i === cur ? C.gold : C.cyan) : '#5B6782';
            const pop = i === cur ? sp(t - n.on, 10, 180) : 0; const right = n.x < 540;
            return (
              <g key={i} opacity={k} transform={`translate(${n.x} ${n.y}) scale(${0.6 + 0.4 * k}) translate(${-n.x} ${-n.y})`}>
                {L > 0 && <circle cx={n.x} cy={n.y} r={80} fill={col} opacity={0.25 * L} filter="url(#pg2)" />}
                <circle cx={n.x} cy={n.y} r={50 + 8 * pop * (1 - pop * 0.5)} fill="#0F1524" stroke={col} strokeWidth={L > 0 ? 4 : 2.5} />
                <Icon k={n.icon} x={n.x} y={n.y} c={col} />
                <text x={n.x + (right ? 78 : -78)} y={n.y - 14} textAnchor={right ? 'start' : 'end'} fontFamily={MONO} fontSize={22} letterSpacing={3} fill={L > 0 ? C.gold : '#6B7590'}>{n.n}</text>
                <text x={n.x + (right ? 78 : -78)} y={n.y + 20} textAnchor={right ? 'start' : 'end'} fontFamily={INTER} fontWeight={800} fontSize={32} fill={L > 0 ? C.white : '#8B93A7'}>{n.en}</text>
                <text x={n.x + (right ? 78 : -78)} y={n.y + 66} textAnchor={right ? 'start' : 'end'} fontFamily={NASKH} fontSize={36} fill={L > 0 ? C.gold : '#5B6782'} direction="rtl">{n.ar}</text>
              </g>
            );
          })}
          {today && (
            <g opacity={todayK}>
              <circle cx={TODAY.x} cy={TODAY.y} r={70 + 10 * Math.sin(t * 4)} fill={C.green} opacity={0.18} filter="url(#pg2)" />
              <circle cx={TODAY.x} cy={TODAY.y} r={36} fill="#0F1524" stroke={C.green} strokeWidth={4} />
              <circle cx={TODAY.x} cy={TODAY.y} r={9} fill={C.green} />
              <text x={TODAY.x + 60} y={TODAY.y + 10} fontFamily={MONO} fontSize={26} letterSpacing={3} fill={C.green}>TODAY · YOU ARE HERE</text>
            </g>
          )}
        </svg>
      </div>
      {intro && <IntroTitle t={t} />}
      {today && <RecordCard t={t} />}
    </AbsoluteFill>
  );
};
const IntroTitle: React.FC<{t: number}> = ({t}) => {
  const k = sp(t - (T.yawm - 0.1));
  const q = sp(t - T.quran), s = sp(t - T.sunnah);
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity: Math.min(1, k * 1.5), transform: `translateY(${(1 - k) * 40}px)`}}>
      <Glass x={110} y={1510} w={860} h={230} r={28} tint="#17213A">
        <div dir="rtl" style={{position: 'absolute', left: 0, right: 0, top: 18, textAlign: 'center', fontFamily: NASKH, fontWeight: 700, fontSize: 70, color: C.gold, textShadow: '0 0 30px rgba(245,199,107,0.4)'}}>يَوْمُ الْقِيَامَةِ</div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 136, textAlign: 'center', fontFamily: MONO, fontSize: 22, letterSpacing: 3, color: C.grey}}>YAWM AL-QIYAMAH · THE DAY OF RESURRECTION</div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 176, display: 'flex', justifyContent: 'center', gap: 20}}>
          {[["QUR'AN", q], ['SUNNAH', s]].map(([l, kk]) => (
            <div key={l as string} style={{fontFamily: MONO, fontSize: 19, letterSpacing: 2.5, color: C.cyan, border: `1.5px solid ${C.cyan}88`, borderRadius: 8, padding: '3px 12px', opacity: kk as number}}>✓ {l as string}</div>
          ))}
        </div>
      </Glass>
    </div>
  );
};
const RecordCard: React.FC<{t: number}> = ({t}) => {
  const k = sp(t - (S.today[0] + 0.3)); const w = ramp(t, T.your, T.written + 0.6, (x) => x);
  const rows = [0.92, 0.78, 0.86, 0.6, 0.82];
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity: Math.min(1, k * 1.5), transform: `translateY(${(1 - k) * 40}px)`}}>
      <Glass x={180} y={1520} w={720} h={210} r={26} tint="#17213A">
        <div style={{position: 'absolute', left: 34, top: 22, fontFamily: MONO, fontSize: 21, letterSpacing: 3, color: C.green}}>■ YOUR RECORD · STILL OPEN</div>
        {rows.map((r, i) => { const kk = clamp(w * rows.length - i); return (
          <div key={i} style={{position: 'absolute', left: 34, top: 70 + i * 26, height: 8, borderRadius: 4, width: 650 * r * kk, background: i % 2 ? 'rgba(56,189,248,0.55)' : 'rgba(245,199,107,0.6)'}} />); })}
        <div style={{position: 'absolute', left: 34 + 650 * rows[Math.min(4, Math.floor(w * 5))] * clamp(w * 5 - Math.min(4, Math.floor(w * 5))), top: 64 + Math.min(4, Math.floor(w * 5)) * 26, width: 3, height: 20, background: C.white, opacity: Math.sin(t * 12) > 0 ? 1 : 0.2}} />
      </Glass>
    </div>
  );
};
