import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame, spring} from 'remotion';
import {INTER, MONO, EMOJI} from '../fonts';
import {S, T} from '../timeline';
import {ramp, win, clamp, rng, lerp} from '../util';

export const card: React.CSSProperties = {position: 'absolute', borderRadius: 22,
  background: 'rgba(12,16,26,0.92)', border: '1.5px solid #263048', boxSizing: 'border-box'};
const lab: React.CSSProperties = {fontFamily: MONO, fontSize: 19, letterSpacing: 2.5,
  color: '#8B93A7', textTransform: 'uppercase'};
const useT = () => useCurrentFrame() / 60;
const useSp = () => { const f = useCurrentFrame();
  return (at: number, stiff = 150) => spring({frame: f - Math.round(at * 60), fps: 60,
    config: {damping: 16, stiffness: stiff, mass: 0.7}}); };
const pop = (k: number): React.CSSProperties => ({opacity: clamp(k * 1.4),
  transform: `translateY(${(1 - k) * 30}px) scale(${0.94 + 0.06 * k})`});
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

// ---- hook sparkles ----
const SR = rng(3);
const SPARK = Array.from({length: 26}, () => ({a: SR() * 6.28, r: 300 + SR() * 330, s: 0.6 + SR() * 0.9, ph: SR()}));
export const Sparkles: React.FC = () => {
  const t = useT();
  const k = win(t, T.magical - 0.2, T.study + 0.4, 0.5, 0.8);
  if (k <= 0.001) return null;
  return (<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
    {SPARK.map((p, i) => {
      const tw = clamp(Math.sin((t - T.magical) * 3 * p.s + p.ph * 6.28) * 0.5 + 0.5);
      const x = 540 + Math.cos(p.a + t * 0.15) * p.r * 0.75;
      const y = 1150 + Math.sin(p.a + t * 0.15) * p.r;
      const sz = 10 + 16 * tw * p.s;
      return <path key={i} transform={`translate(${x},${y}) rotate(${t * 40 * p.s})`}
        d={`M0,${-sz} Q${sz*0.18},${-sz*0.18} ${sz},0 Q${sz*0.18},${sz*0.18} 0,${sz} Q${-sz*0.18},${sz*0.18} ${-sz},0 Q${-sz*0.18},${-sz*0.18} 0,${-sz} Z`}
        fill={i % 3 ? '#BFDBFE' : '#FDE68A'} opacity={k * (0.25 + 0.75 * tw)} />;
    })}
  </svg>);
};

// ---- hook: thermometer/clock card + noradrenaline counter ----
export const HookPanels: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, T.study - 0.1, S.hook[1], 0.4, 0.4);
  if (vis <= 0.001) return null;
  const kT = sp(T.study), kC = sp(T.norad - 0.15);
  const temp = lerp(20, 14, ramp(t, T.deg14 - 0.2, T.deg14 + 0.8));
  const hour = ramp(t, T.hour, T.hour + 1.6);
  const cnt = ramp(t, T.n530 - 0.1, T.n530 + 1.1, (x) => 1 - Math.pow(1 - x, 3));
  const lvl = 1 - (temp - 10) / 30;
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{...card, left: 560, top: 520, width: 450, height: 520, padding: '22px 26px', ...pop(kT)}}>
      <div style={lab}>Immersion · head-out</div>
      <div style={{display: 'flex', marginTop: 18, gap: 26, alignItems: 'flex-end'}}>
        <svg width={90} height={380}>
          <rect x={30} y={10} width={30} height={300} rx={15} fill="#141B2B" stroke="#33415E" strokeWidth={2} />
          <rect x={36} y={16 + 288 * lvl} width={18} height={288 * (1 - lvl)} rx={9} fill="#38BDF8" />
          <circle cx={45} cy={335} r={34} fill="#38BDF8" stroke="#33415E" strokeWidth={2} />
          {[10, 20, 30, 40].map((v) => <line key={v} x1={64} x2={76}
            y1={16 + 288 * ((v - 10) / 30)} y2={16 + 288 * ((v - 10) / 30)} stroke="#4B5263" strokeWidth={2} />)}
        </svg>
        <div style={{flex: 1}}>
          <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 92, color: '#7DD3FC',
            letterSpacing: -3, lineHeight: 1}}>{temp.toFixed(0)}
            <span style={{fontSize: 44, color: '#8B93A7'}}> °C</span></div>
          <div style={{...lab, marginTop: 8}}>water</div>
          <svg width={200} height={150} style={{marginTop: 26}}>
            <circle cx={70} cy={70} r={58} fill="none" stroke="#1E2638" strokeWidth={12} />
            <circle cx={70} cy={70} r={58} fill="none" stroke="#3B82F6" strokeWidth={12}
              strokeDasharray={364} strokeDashoffset={364 * (1 - hour)}
              transform="rotate(-90 70 70)" strokeLinecap="round" />
            <text x={70} y={84} textAnchor="middle" fill="#EEF2FA" fontFamily={INTER}
              fontWeight={800} fontSize={40}>1 h</text>
          </svg>
        </div>
      </div>
    </div>
    <div style={{...card, left: 70, right: 70, top: 1330, height: 380, padding: '24px 32px',
      borderColor: cnt > 0.95 ? '#3B82F6' : '#263048', ...pop(kC)}}>
      <div style={{display: 'flex', justifyContent: 'space-between'}}>
        <span style={lab}>Plasma noradrenaline</span><span style={{...lab, color: '#5B6378'}}>vs before</span></div>
      <div style={{display: 'flex', alignItems: 'flex-end', gap: 30, marginTop: 16}}>
        <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 128, color: '#FFFFFF',
          letterSpacing: -5, lineHeight: 0.95, width: 450, fontVariantNumeric: 'tabular-nums'}}>
          +{fmt(530 * cnt)}<span style={{fontSize: 70}}>%</span></div>
        <svg width={420} height={170}>
          <rect x={20} y={144} width={150} height={26} fill="#4B5263" rx={4} />
          <text x={95} y={130} textAnchor="middle" fill="#8B93A7" fontFamily={MONO} fontSize={18}>BEFORE</text>
          <rect x={230} y={170 - 26 * (1 + 5.3 * cnt) * 0.98} width={150}
            height={26 * (1 + 5.3 * cnt) * 0.98} fill="#3B82F6" rx={4} />
        </svg>
      </div>
      <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 25, color: '#AAB4CC', marginTop: 18}}>
        Šrámek et al., 2000 · small group of young men</div>
    </div>
  </AbsoluteFill>);
};

// ---- shower: head + 120 drops, dial, timer, vitals ----
const WR = rng(21);
const DROPS = Array.from({length: 120}, () => ({x: WR(), s: 0.7 + WR() * 0.6, ph: WR(), l: 30 + WR() * 50}));
const Water: React.FC<{t: number; cold: number}> = ({t, cold}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!; ctx.clearRect(0, 0, 440, 820);
    for (const d of DROPS) {
      const y = ((d.ph * 820 + t * 900 * d.s) % 900) - 60;
      const x0 = 220 + (d.x - 0.5) * (60 + (y / 820) * 330);
      ctx.strokeStyle = cold > 0.5 ? `rgba(125,211,252,${0.05 + 0.4 * d.s})`
        : `rgba(253,186,116,${0.35 * d.s})`;
      ctx.lineWidth = 2.4 * d.s; ctx.beginPath();
      ctx.moveTo(x0, y); ctx.lineTo(x0 + (d.x - 0.5) * 8, y + d.l); ctx.stroke();
    }
  }, [t, cold]);
  return <canvas ref={ref} width={440} height={820} style={{position: 'absolute', left: 60, top: 600}} />;
};
const breathWave = (x: number, t: number, wild: number) =>
  Math.sin(x * 0.045 + t * 4) * (14 + 50 * wild) * (0.6 + 0.4 * Math.sin(x * 0.013 + t * 9 * wild))
  + Math.sin(x * 0.21 + t * 15) * 10 * wild;
export const Shower: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.shower[0], S.zoom[0] + 0.3, 0.4, 0.45);
  if (vis <= 0.001) return null;
  const cold = ramp(t, T.dial, T.dial + 0.7);
  const ang = lerp(-60, 120, cold);
  const temp = lerp(38, 12, ramp(t, T.dial + 0.1, T.dial + 1.4));
  const secs = clamp((t - (T.dial + 0.3)), 0, 30) | 0;
  const gasp = ramp(t, T.gasp - 0.1, T.gasp + 0.4);
  const hr = lerp(72, 128, ramp(t, T.heart - 0.2, T.heart + 1.2)) + Math.sin(t * 7) * 2 * gasp;
  const wild = gasp * 0.9;
  const kHead = sp(S.shower[0] + 0.1), kDial = sp(S.shower[0] + 0.35);
  const kTimer = sp(T.dial + 0.2), kVit = sp(T.gasp - 0.2);
  return (<AbsoluteFill style={{opacity: vis}}>
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, ...pop(kHead)}}>
      <path d="M100,500 L240,500 Q280,500 280,540 L280,560" stroke="#4B5B7A" strokeWidth={14}
        fill="none" strokeLinecap="round" />
      <path d="M200,560 L360,560 L340,600 L220,600 Z" fill="#26324A" stroke="#4B5B7A" strokeWidth={3} />
      {Array.from({length: 7}, (_, i) => <circle key={i} cx={232 + i * 16} cy={590} r={3} fill="#0B0E14" />)}
    </svg>
    <div style={{position: 'absolute', inset: 0, ...pop(kHead)}}><Water t={t} cold={cold} /></div>
    <div style={{...card, left: 560, top: 470, width: 450, height: 470, padding: '20px 24px', ...pop(kDial)}}>
      <div style={lab}>Shower dial</div>
      <svg width={400} height={300} style={{marginTop: 8}}>
        <defs><linearGradient id="dialG" x1="0" x2="1">
          <stop offset="0" stopColor="#EF4444" /><stop offset="0.5" stopColor="#A78BFA" />
          <stop offset="1" stopColor="#38BDF8" /></linearGradient></defs>
        <path d="M70,230 A130,130 0 1 1 330,230" fill="none" stroke="url(#dialG)"
          strokeWidth={16} strokeLinecap="round" />
        <circle cx={200} cy={170} r={92} fill="#1A2234" stroke="#3A4865" strokeWidth={3} />
        <g transform={`rotate(${ang} 200 170)`}>
          <rect x={190} y={88} width={20} height={64} rx={10} fill="#E5E9F2" /></g>
        <text x={52} y={290} fill="#F87171" fontFamily={MONO} fontSize={22}>HOT</text>
        <text x={298} y={290} fill="#7DD3FC" fontFamily={MONO} fontSize={22}>COLD</text>
      </svg>
      <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 70,
        color: cold > 0.5 ? '#7DD3FC' : '#FCA5A5', letterSpacing: -2, lineHeight: 1, marginTop: -6}}>
        {temp.toFixed(0)} °C</div>
    </div>
    <div style={{...card, left: 600, top: 970, width: 410, height: 290, borderRadius: 40,
      border: '3px solid #33415E', padding: '26px 30px', ...pop(kTimer)}}>
      <div style={{...lab, fontSize: 17}}>Cold finish timer</div>
      <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 96, color: '#FFFFFF',
        letterSpacing: -2, marginTop: 6, fontVariantNumeric: 'tabular-nums'}}>
        0:{String(30 - secs).padStart(2, '0')}</div>
      <div style={{position: 'relative', height: 12, borderRadius: 6, background: '#1A2133',
        marginTop: 8, overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0,
          width: `${(secs / 30) * 100}%`, background: '#3B82F6'}} />
      </div>
    </div>
    <div style={{...card, left: 70, right: 70, top: 1300, height: 420, padding: '22px 30px', ...pop(kVit)}}>
      <div style={{display: 'flex', justifyContent: 'space-between'}}>
        <span style={lab}>Heart rate</span><span style={lab}>Breathing</span></div>
      <div style={{display: 'flex', alignItems: 'center', gap: 30, marginTop: 6}}>
        <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 104,
          color: hr > 100 ? '#F87171' : '#EEF2FA', letterSpacing: -3, width: 440,
          whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
          <span style={{fontFamily: EMOJI, fontSize: 56, marginRight: 10, display: 'inline-block',
            transform: `scale(${1 + 0.15 * Math.max(0, Math.sin(t * hr / 60 * 6.28))})`}}>❤️</span>
          {Math.round(hr)}<span style={{fontSize: 34, color: '#8B93A7'}}> bpm</span>
        </div>
        <svg width={440} height={200}>
          <path d={'M0,100 ' + Array.from({length: 89}, (_, i) =>
            `L${i * 5},${100 + breathWave(i * 5, t, wild)}`).join(' ')}
            stroke={wild > 0.4 ? '#7DD3FC' : '#3B82F6'} strokeWidth={4} fill="none" />
        </svg>
      </div>
      <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 30,
        color: gasp > 0.5 ? '#7DD3FC' : '#5B6378', marginTop: 4}}>
        {wild > 0.5 ? 'Breathing: uncontrolled' : gasp > 0.5 ? 'Gasp reflex' : 'Calm'}</div>
    </div>
  </AbsoluteFill>);
};

// ---- back: limits chips + safety rows (anchor small left via camera) ----
export const BackCards: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.back[0] + 0.05, S.back[1], 0.4, 0.4);
  if (vis <= 0.001) return null;
  const chips: [string, string][] = [['10', 'young men · 14 °C study'],
    ['5', 'people · brown fat PET'], ['6', 'men · brown fat burn']];
  const items: [string, string, string, number, string][] = [
    ['⚠️', 'Cold shock strains the heart', 'Heart rate and blood pressure jump', T.strains - 0.2, '#EF4444'],
    ['🌊', 'Never alone in open water', 'Go with someone · float first', T.never - 0.1, '#38BDF8']];
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{...card, left: 470, right: 70, top: 500, height: 430, padding: '22px 26px', ...pop(sp(T.honest - 0.1))}}>
      <div style={lab}>Sample sizes · honest limits</div>
      {chips.map(([n, l], i) => (
        <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 20,
          opacity: clamp(sp(T.studies + i * 0.25) * 1.4)}}>
          <div style={{minWidth: 84, height: 70, borderRadius: 14, background: '#1A2234',
            border: '1.5px solid #3B82F6', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontFamily: INTER, fontWeight: 800, fontSize: 44,
            color: '#FFFFFF'}}>{n}</div>
          <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 24, color: '#C9D3E8',
            lineHeight: 1.2}}>{l}</div>
        </div>))}
    </div>
    {items.map(([e, a, b, at, col], i) => (
      <div key={i} style={{...card, left: 70, right: 70, top: 1330 + i * 180, height: 150,
        padding: '0 30px', display: 'flex', alignItems: 'center', gap: 26,
        borderColor: col, borderLeft: `8px solid ${col}`, ...pop(sp(at))}}>
        <span style={{fontFamily: EMOJI, fontSize: 60}}>{e}</span>
        <div>
          <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 38, color: '#FFFFFF'}}>{a}</div>
          <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 25, color: '#8B93A7',
            marginTop: 4}}>{b}</div>
        </div>
      </div>))}
  </AbsoluteFill>);
};

// ---- CTA phone share sheet ----
export const CTA: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = ramp(t, S.cta[0] + 0.05, S.cta[0] + 0.5);
  if (vis <= 0.001) return null;
  const kP = sp(S.cta[0] + 0.1, 120);
  const sel = ramp(t, T.friend - 0.1, T.friend + 0.3);
  const sent = t > T.ice + 0.35;
  const press = sent ? 1 - 0.06 * Math.exp(-(t - T.ice - 0.35) * 8) : 1;
  const people: [string, string][] = [['AK', '#64748B'], ['🧊', '#3B82F6'], ['SM', '#64748B'], ['JR', '#64748B']];
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{position: 'absolute', left: 250, top: 500, width: 580, height: 1180,
      borderRadius: 70, background: '#0F1422', border: '4px solid #33415E',
      boxShadow: '0 0 80px rgba(59,130,246,0.18)', overflow: 'hidden', ...pop(kP)}}>
      <div style={{position: 'absolute', left: 215, top: 22, width: 150, height: 34,
        borderRadius: 17, background: '#05070B'}} />
      <div style={{position: 'absolute', left: 40, top: 100, right: 40, height: 540,
        borderRadius: 30, background: 'linear-gradient(160deg,#10203F,#0B0E14)',
        border: '1.5px solid #263048', overflow: 'hidden'}}>
        <svg width={500} height={540}>
          {Array.from({length: 6}, (_, i) => <path key={i}
            d={`M0,${320 + i * 30} ${Array.from({length: 11}, (_, k) =>
              `L${k * 50},${320 + i * 30 + Math.sin(k * 0.8 + t * 2 + i) * 10}`).join(' ')}`}
            stroke="#38BDF8" strokeOpacity={0.5 - i * 0.07} strokeWidth={3} fill="none" />)}
        </svg>
        <div style={{position: 'absolute', left: 30, top: 40, right: 30, fontFamily: INTER,
          fontWeight: 800, fontSize: 46, color: '#FFFFFF', lineHeight: 1.1}}>
          The (almost) magical benefits of cold water</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 470,
        background: '#161D2D', borderRadius: '40px 40px 0 0', padding: '26px 34px',
        boxSizing: 'border-box'}}>
        <div style={{width: 80, height: 8, borderRadius: 4, background: '#33415E', margin: '0 auto'}} />
        <div style={{...lab, marginTop: 20}}>Send to</div>
        <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 20}}>
          {people.map(([p, c], i) => { const on = i === 1 && sel > 0.5; return (
            <div key={i} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
              <div style={{width: 100, height: 100, borderRadius: 50, background: c, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                fontFamily: i === 1 ? EMOJI : INTER, fontWeight: 700,
                fontSize: i === 1 ? 50 : 34, color: '#fff',
                outline: on ? '5px solid #3B82F6' : 'none', outlineOffset: 5,
                transform: `scale(${on ? 1.08 : 1})`}}>{p}</div>
              <div style={{fontFamily: INTER, fontSize: 20, color: on ? '#FFFFFF' : '#8B93A7',
                fontWeight: 600}}>{i === 1 ? 'Ice bath fan' : ['Alex', '', 'Sam', 'Jo'][i]}</div>
            </div>); })}
        </div>
        <div style={{marginTop: 40, height: 96, borderRadius: 48,
          background: sent ? '#22C55E' : '#3B82F6', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontFamily: INTER, fontWeight: 800, fontSize: 38,
          color: '#fff', transform: `scale(${press})`}}>{sent ? 'Sent ✓' : 'Send'}</div>
      </div>
    </div>
  </AbsoluteFill>);
};
