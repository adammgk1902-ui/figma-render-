import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame, spring} from 'remotion';
import {INTER, MONO, EMOJI} from '../fonts';
import {S, T} from '../timeline';
import {ramp, win, clamp, rng, lerp} from '../util';

export const card: React.CSSProperties = {position: 'absolute', borderRadius: 22, background: 'rgba(12,16,26,0.92)', border: '1.5px solid #263048', boxSizing: 'border-box'};
const lab: React.CSSProperties = {fontFamily: MONO, fontSize: 19, letterSpacing: 2.5, color: '#8B93A7', textTransform: 'uppercase'};
const useT = () => useCurrentFrame() / 60;
const useSp = () => {
  const f = useCurrentFrame();
  return (at: number, stiff = 150) => spring({frame: f - Math.round(at * 60), fps: 60, config: {damping: 16, stiffness: stiff, mass: 0.7}});
};
const pop = (k: number): React.CSSProperties => ({opacity: clamp(k * 1.4), transform: `translateY(${(1 - k) * 30}px) scale(${0.94 + 0.06 * k})`});
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

// ---------------- HOOK: sparkles, thermometer + clock, noradrenaline counter ----------------
const SR = rng(3);
const SPARK = Array.from({length: 26}, () => ({a: SR() * 6.28, r: 300 + SR() * 330, s: 0.6 + SR() * 0.9, ph: SR()}));
export const Sparkles: React.FC = () => {
  const t = useT();
  const k = win(t, T.magical - 0.2, S.hook[0] + 4.3, 0.5, 0.8);
  if (k <= 0.001) return null;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      {SPARK.map((p, i) => {
        const tw = clamp(Math.sin((t - T.magical) * 3 * p.s + p.ph * 6.28) * 0.5 + 0.5);
        const x = 540 + Math.cos(p.a + t * 0.15) * p.r * 0.75, y = 1150 + Math.sin(p.a + t * 0.15) * p.r;
        const sz = 10 + 16 * tw * p.s;
        return <path key={i} transform={`translate(${x},${y}) rotate(${t * 40 * p.s})`} d={`M0,${-sz} Q${sz * 0.18},${-sz * 0.18} ${sz},0 Q${sz * 0.18},${sz * 0.18} 0,${sz} Q${-sz * 0.18},${sz * 0.18} ${-sz},0 Q${-sz * 0.18},${-sz * 0.18} 0,${-sz} Z`}
          fill={i % 3 ? '#BFDBFE' : '#FDE68A'} opacity={k * (0.25 + 0.75 * tw)} />;
      })}
    </svg>
  );
};

export const HookPanels: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, T.study - 0.1, S.hook[1], 0.4, 0.4);
  if (vis <= 0.001) return null;
  const kT = sp(T.study), kC = sp(T.norad - 0.15);
  const temp = lerp(20, 14, ramp(t, T.deg14 - 0.2, T.deg14 + 0.8));
  const hour = ramp(t, T.hour, T.hour + 1.6);
  const cnt = ramp(t, T.n530 - 0.1, T.n530 + 1.1, (x) => 1 - Math.pow(1 - x, 3));
  const lvl = 1 - (temp - 10) / 30; // thermometer fill (10..40 °C scale)
  return (
    <AbsoluteFill style={{opacity: vis}}>
      <div style={{...card, left: 560, top: 520, width: 450, height: 520, padding: '22px 26px', ...pop(kT)}}>
        <div style={lab}>Immersion · head-out</div>
        <div style={{display: 'flex', marginTop: 18, gap: 26, alignItems: 'flex-end'}}>
          <svg width={90} height={380}>
            <rect x={30} y={10} width={30} height={300} rx={15} fill="#141B2B" stroke="#33415E" strokeWidth={2} />
            <rect x={36} y={16 + 288 * (1 - clamp(1 - lvl))} width={18} height={288 * clamp(1 - lvl)} rx={9} fill="#38BDF8" />
            <circle cx={45} cy={335} r={34} fill="#38BDF8" stroke="#33415E" strokeWidth={2} />
            {[10, 20, 30, 40].map((v) => <g key={v}><line x1={64} x2={76} y1={16 + 288 * ((v - 10) / 30)} y2={16 + 288 * ((v - 10) / 30)} stroke="#4B5263" strokeWidth={2} /></g>)}
          </svg>
          <div style={{flex: 1}}>
            <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 92, color: '#7DD3FC', letterSpacing: -3, lineHeight: 1}}>{temp.toFixed(0)}<span style={{fontSize: 44, color: '#8B93A7'}}> °C</span></div>
            <div style={{...lab, marginTop: 8}}>water</div>
            <svg width={200} height={150} style={{marginTop: 26}}>
              <circle cx={70} cy={70} r={58} fill="none" stroke="#1E2638" strokeWidth={12} />
              <circle cx={70} cy={70} r={58} fill="none" stroke="#3B82F6" strokeWidth={12} strokeDasharray={364} strokeDashoffset={364 * (1 - hour)} transform="rotate(-90 70 70)" strokeLinecap="round" />
              <text x={70} y={84} textAnchor="middle" fill="#EEF2FA" fontFamily={INTER} fontWeight={800} fontSize={40}>1 h</text>
            </svg>
          </div>
        </div>
      </div>
      <div style={{...card, left: 70, right: 70, top: 1330, height: 380, padding: '24px 32px', borderColor: cnt > 0.95 ? '#3B82F6' : '#263048', ...pop(kC)}}>
        <div style={{display: 'flex', justifyContent: 'space-between'}}><span style={lab}>Plasma noradrenaline</span><span style={{...lab, color: '#5B6378'}}>vs before</span></div>
        <div style={{display: 'flex', alignItems: 'flex-end', gap: 30, marginTop: 16}}>
          <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 128, color: '#FFFFFF', letterSpacing: -5, lineHeight: 0.95, width: 450}}>+{fmt(530 * cnt)}<span style={{fontSize: 70}}>%</span></div>
          <svg width={420} height={170}>
            <rect x={20} y={170 - 26} width={150} height={26} fill="#4B5263" rx={4} />
            <text x={95} y={130} textAnchor="middle" fill="#8B93A7" fontFamily={MONO} fontSize={18}>BEFORE</text>
            <rect x={230} y={170 - 26 * (1 + 5.3 * cnt) * 0.98} width={150} height={26 * (1 + 5.3 * cnt) * 0.98} fill="#3B82F6" rx={4} />
          </svg>
        </div>
        <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 25, color: '#AAB4CC', marginTop: 18}}>Šrámek et al., 2000 · small group of young men</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- SHOWER: shower head + water, dial, phone timer, vitals, cold-shock curve ----------------
const WR = rng(21);
const DROPS = Array.from({length: 120}, () => ({x: WR(), s: 0.7 + WR() * 0.6, ph: WR(), l: 30 + WR() * 50}));
const Water: React.FC<{t: number; cold: number}> = ({t, cold}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, 440, 820);
    for (const d of DROPS) {
      const y = ((d.ph * 820 + t * 900 * d.s) % 900) - 60;
      const x0 = 220 + (d.x - 0.5) * (60 + (y / 820) * 330);
      const col = cold > 0.5 ? `rgba(125,211,252,${0.35 + 0.4 * d.s - 0.3})` : `rgba(253,186,116,${0.25 + 0.35 * d.s - 0.25})`;
      ctx.strokeStyle = col; ctx.lineWidth = 2.4 * d.s; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + (d.x - 0.5) * 8, y + d.l); ctx.stroke();
    }
  }, [t, cold]);
  return <canvas ref={ref} width={440} height={820} style={{position: 'absolute', left: 60, top: 600}} />;
};
const breathWave = (x: number, t: number, wild: number) => Math.sin(x * 0.045 + t * 4) * (14 + 50 * wild) * (0.6 + 0.4 * Math.sin(x * 0.013 + t * 9 * wild)) + Math.sin(x * 0.21 + t * 15) * 10 * wild;
export const Shower: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.shower[0], S.shower[1], 0.4, 0.45);
  if (vis <= 0.001) return null;
  const cold = ramp(t, T.dial, T.dial + 0.7);
  const ang = lerp(-60, 120, cold); // dial pointer (deg): hot (left/red) -> cold (right/blue)
  const temp = lerp(38, 12, ramp(t, T.dial + 0.1, T.dial + 1.4));
  const secs = clamp((t - (T.dial + 0.3)) / 1, 0, 30) | 0; // phone timer counts (sped-up display is avoided: real seconds)
  const gasp = ramp(t, T.gasp - 0.1, T.gasp + 0.4);
  const hr = lerp(72, 128, ramp(t, T.heart - 0.2, T.heart + 1.2)) + Math.sin(t * 7) * 2 * gasp;
  const wild = ramp(t, T.breathing - 0.2, T.breathing + 0.6) * 0.8 + gasp * 0.2;
  const chartK = ramp(t, T.shock - 0.3, T.shock + 0.4);
  const vitK = 1 - chartK;
  const kHead = sp(S.shower[0] + 0.1), kDial = sp(S.shower[0] + 0.35), kTimer = sp(T.dial + 0.2), kVit = sp(T.gasp - 0.2);
  const draw = ramp(t, T.shock, T.fades + 0.8);
  const mark = ramp(t, T.minute - 0.2, T.minute + 0.4);
  // cold-shock curve: breathing rate over 0..90 s, spike then fades within a minute (schematic; RNLI: initial effects pass in < 1 min)
  const curve = (s: number) => 1 + 4.2 * (s / 6) * Math.exp(1 - s / 6) * (s < 60 ? 1 : Math.exp(-(s - 60) / 6) );
  const cx = (s: number) => 80 + s * 8.8, cy = (v: number) => 360 - v * 52;
  const pts = Array.from({length: 91}, (_, s) => `${cx(s)},${cy(curve(s))}`).join(' L');
  return (
    <AbsoluteFill style={{opacity: vis}}>
      {/* shower head */}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, ...pop(kHead)}}>
        <path d="M100,500 L240,500 Q280,500 280,540 L280,560" stroke="#4B5B7A" strokeWidth={14} fill="none" strokeLinecap="round" />
        <path d="M200,560 L360,560 L340,600 L220,600 Z" fill="#26324A" stroke="#4B5B7A" strokeWidth={3} />
        {Array.from({length: 7}, (_, i) => <circle key={i} cx={232 + i * 16} cy={590} r={3} fill="#0B0E14" />)}
      </svg>
      <div style={{position: 'absolute', inset: 0, ...pop(kHead)}}><Water t={t} cold={cold} /></div>
      {/* dial */}
      <div style={{...card, left: 560, top: 470, width: 450, height: 470, padding: '20px 24px', ...pop(kDial)}}>
        <div style={lab}>Shower dial</div>
        <svg width={400} height={300} style={{marginTop: 8}}>
          <defs><linearGradient id="dialG" x1="0" x2="1"><stop offset="0" stopColor="#EF4444" /><stop offset="0.5" stopColor="#A78BFA" /><stop offset="1" stopColor="#38BDF8" /></linearGradient></defs>
          <path d="M70,230 A130,130 0 1 1 330,230" fill="none" stroke="url(#dialG)" strokeWidth={16} strokeLinecap="round" />
          <circle cx={200} cy={170} r={92} fill="#1A2234" stroke="#3A4865" strokeWidth={3} />
          <g transform={`rotate(${ang} 200 170)`}>
            <rect x={190} y={88} width={20} height={64} rx={10} fill="#E5E9F2" />
          </g>
          <text x={52} y={290} fill="#F87171" fontFamily={MONO} fontSize={22}>HOT</text>
          <text x={298} y={290} fill="#7DD3FC" fontFamily={MONO} fontSize={22}>COLD</text>
        </svg>
        <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 70, color: cold > 0.5 ? '#7DD3FC' : '#FCA5A5', letterSpacing: -2, lineHeight: 1, marginTop: -6}}>{temp.toFixed(0)} °C</div>
      </div>
      {/* phone timer */}
      <div style={{...card, left: 600, top: 970, width: 410, height: 290, borderRadius: 40, border: '3px solid #33415E', padding: '26px 30px', ...pop(kTimer)}}>
        <div style={{...lab, fontSize: 17}}>Cold finish timer</div>
        <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 96, color: '#FFFFFF', letterSpacing: -2, marginTop: 6, fontVariantNumeric: 'tabular-nums'}}>0:{String(30 - secs).padStart(2, '0')}</div>
        <div style={{position: 'relative', height: 12, borderRadius: 6, background: '#1A2133', marginTop: 8, overflow: 'hidden'}}>
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(secs / 30) * 100}%`, background: '#3B82F6'}} />
        </div>
      </div>
      {/* vitals (illustrative) */}
      <div style={{...card, left: 70, right: 70, top: 1300, height: 420, padding: '22px 30px', opacity: vitK * clamp(kVit * 1.4), transform: `translateY(${(1 - kVit) * 30}px)`}}>
        <div style={{display: 'flex', justifyContent: 'space-between'}}><span style={lab}>Heart rate</span><span style={lab}>Breathing</span></div>
        <div style={{display: 'flex', alignItems: 'center', gap: 30, marginTop: 6}}>
          <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 104, color: hr > 100 ? '#F87171' : '#EEF2FA', letterSpacing: -3, width: 440, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
            <span style={{fontFamily: EMOJI, fontSize: 56, marginRight: 10, display: 'inline-block', transform: `scale(${1 + 0.15 * Math.max(0, Math.sin(t * hr / 60 * 6.28))})`}}>❤️</span>{Math.round(hr)}<span style={{fontSize: 34, color: '#8B93A7'}}> bpm</span>
          </div>
          <svg width={440} height={200}>
            <path d={'M0,100 ' + Array.from({length: 89}, (_, i) => `L${i * 5},${100 + breathWave(i * 5, t, wild)}`).join(' ')} stroke={wild > 0.4 ? '#7DD3FC' : '#3B82F6'} strokeWidth={4} fill="none" />
          </svg>
        </div>
        <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 30, color: gasp > 0.5 ? '#7DD3FC' : '#5B6378', marginTop: 4}}>{wild > 0.5 ? 'Breathing: uncontrolled' : gasp > 0.5 ? 'Gasp reflex' : 'Calm'}</div>
      </div>
      {/* cold-shock curve */}
      <div style={{...card, left: 70, right: 70, top: 1300, height: 420, padding: '20px 26px', opacity: chartK, borderColor: '#3B82F6'}}>
        <div style={lab}>Cold shock · breathing rate</div>
        <svg width={890} height={330} style={{marginTop: 4}}>
          <line x1={80} y1={360 - 52} x2={80 + 90 * 8.8} y2={360 - 52} stroke="#263048" strokeWidth={2} strokeDasharray="6 8" />
          <line x1={80} y1={20} x2={80} y2={316} stroke="#33415E" strokeWidth={2} />
          <line x1={80} y1={316} x2={872} y2={316} stroke="#33415E" strokeWidth={2} />
          <path d={'M' + pts} stroke="#7DD3FC" strokeWidth={5} fill="none" strokeDasharray={2400} strokeDashoffset={2400 * (1 - draw)} strokeLinejoin="round" />
          <g opacity={mark}>
            <rect x={cx(0)} y={20} width={cx(60) - cx(0)} height={296} fill="rgba(59,130,246,0.10)" />
            <line x1={cx(60)} y1={20} x2={cx(60)} y2={316} stroke="#3B82F6" strokeWidth={3} />
            <text x={cx(60) + 14} y={70} fill="#EEF2FA" fontFamily={INTER} fontWeight={700} fontSize={34}>under 1 min</text>
            <text x={cx(60) + 14} y={104} fill="#8B93A7" fontFamily={MONO} fontSize={18}>FIRST GASP FADES</text>
          </g>
          <text x={cx(0)} y={300} fill="#5B6378" fontFamily={MONO} fontSize={18}>&nbsp;0 s</text>
          <text x={cx(60) - 50} y={300} fill="#5B6378" fontFamily={MONO} fontSize={18}>60 s</text>
        </svg>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- BACK: three-bar comparison (Šrámek 2000, 14 °C, 1 h) ----------------
export const BackBars: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, T.same - 0.2, S.back[1], 0.4, 0.4);
  if (vis <= 0.001) return null;
  const k0 = sp(T.same - 0.1);
  const rows: [string, number, string, number][] = [['Noradrenaline', 530, '#60A5FA', T.same + 0.1], ['Dopamine', 250, '#FBBF24', T.dopamine], ['Metabolic rate', 350, '#F97316', T.metabolic]];
  return (
    <div style={{...card, left: 70, right: 70, top: 1310, height: 410, padding: '22px 30px', opacity: vis, ...pop(k0)}}>
      <div style={{display: 'flex', justifyContent: 'space-between'}}><span style={lab}>1 h at 14 °C · rise vs before</span><span style={{...lab, color: '#5B6378'}}>Šrámek 2000</span></div>
      {rows.map(([name, v, col, at], i) => {
        const k = ramp(t, at, at + 0.9, (x) => 1 - Math.pow(1 - x, 3));
        return (
          <div key={i} style={{marginTop: 22, opacity: clamp(k * 3)}}>
            <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: INTER, fontWeight: 600, fontSize: 30, color: '#E5E9F2'}}>
              <span>{name}</span><span style={{fontWeight: 800, color: col}}>+{fmt(v * k)}%</span>
            </div>
            <div style={{position: 'relative', height: 22, borderRadius: 11, background: '#1A2133', marginTop: 8, overflow: 'hidden'}}>
              <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(v / 560) * 100 * k}%`, background: col, borderRadius: 11}} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ---------------- TRIAL: Buijze 2016 ----------------
const DotGrid: React.FC<{t: number; k: number}> = ({t, k}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, 890, 330);
    const cols = 78, n = 3018;
    for (let i = 0; i < n; i++) {
      const c = i % cols, r = (i / cols) | 0;
      const g = Math.floor(c / (cols / 4));
      const a = clamp(k * 1.6 - (i / n) * 0.6);
      if (a <= 0) continue;
      ctx.fillStyle = g === 0 ? `rgba(139,147,167,${a * 0.8})` : g === 1 ? `rgba(125,211,252,${a})` : g === 2 ? `rgba(96,165,250,${a})` : `rgba(59,130,246,${a})`;
      ctx.beginPath(); ctx.arc(8 + c * 11.0 + (g * 6), 10 + r * 8.1, 2.8, 0, 6.283); ctx.fill();
    }
  }, [t, k]);
  return <canvas ref={ref} width={890} height={330} />;
};
export const Trial: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.trial[0] + 0.1, S.trial[1], 0.45, 0.4);
  if (vis <= 0.001) return null;
  const kA = sp(T.showers), kDots = ramp(t, T.n3000 - 0.2, T.n3000 + 1.4);
  const kBar = sp(T.cut - 0.2), b29 = ramp(t, T.n29 - 0.3, T.n29 + 0.7);
  const kIll = sp(T.but), kTim = sp(T.thirty - 0.2);
  const Bar: React.FC<{label: string; a: number; b: number; k: number; tag: string; tagCol: string}> = ({label, a, b, k, tag, tagCol}) => (
    <div style={{flex: 1, opacity: clamp(k * 1.4)}}>
      <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 27, color: '#E5E9F2'}}>{label}</div>
      <div style={{display: 'flex', alignItems: 'flex-end', gap: 18, height: 210, marginTop: 10, borderBottom: '2px solid #33415E'}}>
        <div style={{width: 80, height: 190 * a, background: '#4B5263', borderRadius: '8px 8px 0 0'}} />
        <div style={{width: 80, height: 190 * b, background: '#3B82F6', borderRadius: '8px 8px 0 0'}} />
        <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 42, color: tagCol, marginLeft: 0, marginBottom: 6, whiteSpace: 'nowrap'}}>{tag}</div>
      </div>
      <div style={{display: 'flex', gap: 18, marginTop: 8, ...lab, fontSize: 16}}><span style={{width: 80}}>Usual</span><span style={{width: 80}}>Cold</span></div>
    </div>
  );
  return (
    <AbsoluteFill style={{opacity: vis}}>
      <div style={{...card, left: 70, right: 70, top: 470, height: 470, padding: '22px 30px', ...pop(kA)}}>
        <div style={{display: 'flex', justifyContent: 'space-between'}}><span style={lab}>Randomized trial · Netherlands · 2015</span><span style={{...lab, color: '#5B6378'}}>Buijze 2016</span></div>
        <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 60, color: '#FFFFFF', letterSpacing: -2, marginTop: 4}}>{fmt(3018 * kDots)} <span style={{fontSize: 32, fontWeight: 600, color: '#AAB4CC'}}>adults, 30 days</span></div>
        <div style={{marginTop: 4}}><DotGrid t={t} k={kDots} /></div>
      </div>
      <div style={{...card, left: 70, right: 70, top: 975, height: 400, padding: '22px 30px', display: 'flex', gap: 30, borderColor: b29 > 0.9 ? '#3B82F6' : '#263048', ...pop(kBar)}}>
        <Bar label="Sick days off work" a={1} b={lerp(1, 0.71, b29)} k={1} tag={b29 > 0.05 ? `−${Math.round(29 * b29)}%` : ''} tagCol="#60A5FA" />
        <Bar label="Days feeling ill" a={0.8} b={0.8} k={kIll} tag="≈ same" tagCol="#F59E0B" />
      </div>
      <div style={{...card, left: 70, right: 70, top: 1410, height: 310, padding: '22px 30px', ...pop(kTim)}}>
        <div style={lab}>Cold finish length · same benefit</div>
        <div style={{display: 'flex', gap: 24, marginTop: 18}}>
          {[30, 60, 90].map((s, i) => {
            const k = sp(T.thirty - 0.1 + i * 0.35);
            const done = t > T.ninety + 0.1;
            return (
              <div key={s} style={{flex: 1, height: 150, borderRadius: 18, border: `2px solid ${done ? '#22C55E' : '#33415E'}`, background: '#121A2A', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, ...pop(k)}}>
                <span style={{fontFamily: INTER, fontWeight: 800, fontSize: 64, color: '#FFFFFF'}}>{s}<span style={{fontSize: 30, color: '#8B93A7'}}> s</span></span>
                {done && <span style={{fontFamily: INTER, fontWeight: 800, fontSize: 46, color: '#22C55E'}}>✓</span>}
              </div>
            );
          })}
        </div>
        <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 23, color: '#8B93A7', marginTop: 16}}>Self-reported · not blinded · placebo effect possible</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- LIMITS ----------------
export const Limits: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.limits[0] + 0.1, S.limits[1], 0.4, 0.4);
  if (vis <= 0.001) return null;
  const kA = sp(T.studies - 0.2), kB = sp(T.mood - 0.1);
  const chips: [string, string][] = [['5', 'people · brown fat PET'], ['6', 'men · brown fat burn'], ['♂', 'young men only · 14 °C']];
  const needle = 0.42 + 0.06 * Math.sin(t * 2.2);
  return (
    <AbsoluteFill style={{opacity: vis}}>
      <div style={{...card, left: 70, width: 455, top: 1290, height: 430, padding: '22px 26px', ...pop(kA)}}>
        <div style={lab}>Sample sizes</div>
        {chips.map(([n, l], i) => (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 20, opacity: clamp(sp(T.studies + i * 0.25) * 1.4)}}>
            <div style={{minWidth: 84, height: 70, borderRadius: 14, background: '#1A2234', border: '1.5px solid #3B82F6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: INTER, fontWeight: 800, fontSize: 44, color: '#FFFFFF'}}>{n}</div>
            <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 24, color: '#C9D3E8', lineHeight: 1.2}}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{...card, left: 555, right: 70, top: 1290, height: 430, padding: '22px 26px', ...pop(kB)}}>
        <div style={lab}>Mood effects</div>
        <svg width={400} height={230} style={{marginTop: 10}}>
          <defs><linearGradient id="evG" x1="0" x2="1"><stop offset="0" stopColor="#4B5263" /><stop offset="0.5" stopColor="#F59E0B" /><stop offset="1" stopColor="#22C55E" /></linearGradient></defs>
          <path d="M40,200 A160,160 0 0 1 360,200" fill="none" stroke="url(#evG)" strokeWidth={22} strokeLinecap="round" opacity={0.85} />
          <line x1={200} y1={200} x2={200 - Math.cos(needle * Math.PI) * 140} y2={200 - Math.sin(needle * Math.PI) * 140} stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />
          <circle cx={200} cy={200} r={12} fill="#FFFFFF" />
          <text x={30} y={232} fill="#8B93A7" fontFamily={MONO} fontSize={16}>WEAK</text>
          <text x={318} y={232} fill="#8B93A7" fontFamily={MONO} fontSize={16}>STRONG</text>
        </svg>
        <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 40, color: '#F59E0B', marginTop: 8}}>Still emerging</div>
        <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 21, color: '#8B93A7', marginTop: 4}}>Mostly questionnaires</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- SAFETY ----------------
export const Safety: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.safety[0] + 0.1, S.safety[1], 0.4, 0.4);
  if (vis <= 0.001) return null;
  const items: [string, string, string, number, string][] = [
    ['⚠️', 'Cold shock strains the heart', 'Heart rate and blood pressure jump', T.strains - 0.2, '#EF4444'],
    ['🩺', 'Heart condition? Ask a doctor first', 'Before any cold plunge habit', T.heartc - 0.1, '#F59E0B'],
    ['🌊', 'Never alone in open water', 'Go with someone · float first', T.never - 0.1, '#38BDF8'],
  ];
  return (
    <AbsoluteFill style={{opacity: vis}}>
      {items.map(([e, a, b, at, col], i) => {
        const k = sp(at);
        return (
          <div key={i} style={{...card, left: 70, right: 70, top: 1250 + i * 160, height: 140, padding: '0 30px', display: 'flex', alignItems: 'center', gap: 26, borderColor: col, borderLeft: `8px solid ${col}`, ...pop(k)}}>
            <span style={{fontFamily: EMOJI, fontSize: 60}}>{e}</span>
            <div>
              <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 36, color: '#FFFFFF'}}>{a}</div>
              <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 24, color: '#8B93A7', marginTop: 4}}>{b}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------------- CTA: phone share sheet ----------------
export const CTA: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = ramp(t, S.cta[0] + 0.05, S.cta[0] + 0.5);
  if (vis <= 0.001) return null;
  const kP = sp(S.cta[0] + 0.1, 120);
  const sel = ramp(t, T.friend - 0.1, T.friend + 0.3);
  const sent = t > T.ice + 0.6;
  const press = sent ? 1 - 0.06 * Math.exp(-(t - T.ice - 0.6) * 8) : 1;
  const people: [string, string][] = [['AK', '#64748B'], ['🧊', '#3B82F6'], ['SM', '#64748B'], ['JR', '#64748B']];
  return (
    <AbsoluteFill style={{opacity: vis}}>
      <div style={{position: 'absolute', left: 250, top: 520, width: 580, height: 1150, borderRadius: 70, background: '#0F1422', border: '4px solid #33415E', boxShadow: '0 0 80px rgba(59,130,246,0.18)', overflow: 'hidden', ...pop(kP)}}>
        <div style={{position: 'absolute', left: 215, top: 22, width: 150, height: 34, borderRadius: 17, background: '#05070B'}} />
        {/* video thumbnail */}
        <div style={{position: 'absolute', left: 40, top: 100, right: 40, height: 520, borderRadius: 30, background: 'linear-gradient(160deg,#10203F,#0B0E14)', border: '1.5px solid #263048', overflow: 'hidden'}}>
          <svg width={500} height={520}>
            {Array.from({length: 6}, (_, i) => <path key={i} d={`M0,${300 + i * 30} ${Array.from({length: 11}, (_, k) => `L${k * 50},${300 + i * 30 + Math.sin(k * 0.8 + t * 2 + i) * 10}`).join(' ')}`} stroke="#38BDF8" strokeOpacity={0.5 - i * 0.07} strokeWidth={3} fill="none" />)}
          </svg>
          <div style={{position: 'absolute', left: 30, top: 40, right: 30, fontFamily: INTER, fontWeight: 800, fontSize: 46, color: '#FFFFFF', lineHeight: 1.1}}>The (almost) magical benefits of cold water</div>
        </div>
        {/* share sheet */}
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 470, background: '#161D2D', borderRadius: '40px 40px 0 0', padding: '26px 34px', boxSizing: 'border-box'}}>
          <div style={{width: 80, height: 8, borderRadius: 4, background: '#33415E', margin: '0 auto'}} />
          <div style={{...lab, marginTop: 20}}>Send to</div>
          <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 20}}>
            {people.map(([p, c], i) => {
              const on = i === 1 && sel > 0.5;
              return (
                <div key={i} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
                  <div style={{width: 100, height: 100, borderRadius: 50, background: c, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: i === 1 ? EMOJI : INTER, fontWeight: 700, fontSize: i === 1 ? 50 : 34, color: '#fff',
                    outline: on ? '5px solid #3B82F6' : 'none', outlineOffset: 5, transform: `scale(${on ? 1.08 : 1})`}}>{p}</div>
                  <div style={{fontFamily: INTER, fontSize: 20, color: on ? '#FFFFFF' : '#8B93A7', fontWeight: 600}}>{i === 1 ? 'Ice bath fan' : ['Alex', '', 'Sam', 'Jo'][i]}</div>
                </div>
              );
            })}
          </div>
          <div style={{marginTop: 40, height: 96, borderRadius: 48, background: sent ? '#22C55E' : '#3B82F6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: INTER, fontWeight: 800, fontSize: 38, color: '#fff', transform: `scale(${press})`}}>
            {sent ? 'Sent ✓' : 'Send'}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
