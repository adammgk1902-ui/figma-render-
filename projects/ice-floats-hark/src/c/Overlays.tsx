import React from 'react';
import {AbsoluteFill, useCurrentFrame, spring} from 'remotion';
import {INTER, MONO} from '../fonts';
import {S, T} from '../timeline';
import {ramp, win, clamp, lerp} from '../util';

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
const bar = (label: string, v: number, c: string, txt: string) => (
  <div style={{marginTop: 20}}>
    <div style={{display: 'flex', justifyContent: 'space-between'}}>
      <span style={lab}>{label}</span>
      <span style={{fontFamily: INTER, fontWeight: 700, fontSize: 25, color: '#EEF2FA',
        fontVariantNumeric: 'tabular-nums'}}>{txt}</span>
    </div>
    <div style={{height: 28, borderRadius: 8, background: '#1A2133', marginTop: 8,
      overflow: 'hidden'}}>
      <div style={{height: '100%', width: `${clamp(v) * 100}%`, background: c,
        borderRadius: 8}} />
    </div>
  </div>);

// ---- hook puzzle card ----
export const HookCard: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, T.solid - 0.15, S.hook[1], 0.4, 0.4);
  if (vis <= 0.001) return null;
  const q = sp(T.end - 0.15, 200);
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{...card, left: 70, right: 70, top: 1496, height: 236, padding: '22px 34px',
      ...pop(sp(T.solid - 0.25))}}>
      <div style={lab}>The puzzle</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 24, marginTop: 22}}>
        {[['SOLID', 'ice', '#BAE6FD', T.solid], ['LIGHTER THAN', 'its own liquid', '#FFFFFF', T.lighter],
          ['LIQUID', 'water', '#38BDF8', T.liquid1]].map(([a, b, c, at], i) => (
          <React.Fragment key={a as string}>
            {i > 0 && <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 44,
              color: '#5B6378'}}>{i === 1 ? '‹' : ''}</div>}
            <div style={{opacity: clamp(sp(at as number) * 1.5), textAlign: 'center'}}>
              <div style={{fontFamily: INTER, fontWeight: 800, fontSize: i === 1 ? 36 : 48,
                letterSpacing: -1, color: c as string, whiteSpace: 'nowrap'}}>{a}</div>
              <div style={{...lab, marginTop: 4}}>{b}</div>
            </div>
          </React.Fragment>))}
        <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 48, color: '#5B6378'}}>=</div>
        <div style={{position: 'relative', padding: '6px 20px', opacity: clamp(q * 1.5),
          transform: `scale(${0.7 + 0.3 * q})`}}>
          <div style={{position: 'absolute', inset: 0, background: 'rgba(59,130,246,0.28)',
            border: '2.5px solid #3B82F6'}} />
          {[[0, 0], [100, 0], [0, 100], [100, 100]].map(([x, y], i) => (
            <div key={i} style={{position: 'absolute', width: 11, height: 11, background: '#fff',
              border: '2px solid #3B82F6', left: `${x}%`, top: `${y}%`,
              transform: 'translate(-50%,-50%)', boxSizing: 'border-box'}} />))}
          <div style={{position: 'relative', fontFamily: INTER, fontWeight: 800, fontSize: 54,
            color: '#7DD3FC'}}>???</div>
        </div>
      </div>
    </div>
  </AbsoluteFill>);
};

// ---- numbers: density counter/bars + 9% expansion (anchor small left) ----
export const Numbers: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.numbers[0], S.numbers[1] + 0.25, 0.4, 0.45);
  if (vis <= 0.001) return null;
  const cnt = ramp(t, T.num917 - 0.1, T.grams, (x) => 1 - Math.pow(1 - x, 3));
  const dens = lerp(1.0, 0.917, cnt);
  const wat = ramp(t, T.liquid2 - 0.1, T.num100 + 0.25, (x) => 1 - Math.pow(1 - x, 3));
  const exp = ramp(t, T.expand - 0.15, T.nine + 0.15, (x) => 1 - Math.pow(1 - x, 3));
  const side = 150 * Math.sqrt(1 + 0.09 * exp);
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{...card, left: 530, right: 70, top: 470, height: 600, padding: '22px 30px',
      borderColor: cnt > 0.95 ? '#3B82F6' : '#263048', ...pop(sp(S.numbers[0] + 0.1))}}>
      <div style={lab}>Density · grams per cm³</div>
      <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 104, color: '#FFFFFF',
        letterSpacing: -4, lineHeight: 1, marginTop: 16, fontVariantNumeric: 'tabular-nums'}}>
        {dens.toFixed(3)}</div>
      <div style={{...lab, marginTop: 8, color: '#7DD3FC'}}>Ice vs liquid water · same molecules</div>
      {bar('Ice', 0.917 * cnt, '#7DD3FC', '0.917')}
      {bar('Liquid water', wat, '#2563EB', '1.00')}
      <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 24, color: '#AAB4CC',
        marginTop: 20}}>Bars to true scale · sources: USGS</div>
    </div>
    <div style={{...card, left: 530, right: 70, top: 1120, height: 600, padding: '22px 30px',
      borderColor: exp > 0.95 ? '#38BDF8' : '#263048', ...pop(sp(T.freezing - 0.35))}}>
      <div style={lab}>Freezing expands water</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 26, marginTop: 18}}>
        <svg width={196} height={196}>
          <rect x={98 - side / 2} y={98 - side / 2} width={side} height={side} rx={20}
            fill="rgba(125,211,252,0.85)" stroke="#E0F2FE" strokeWidth={3.5} />
          <rect x={23} y={23} width={150} height={150} rx={18} fill="none"
            stroke="#F5F7FB" strokeWidth={2.6} strokeDasharray="9 9" />
          <text x={98} y={104} textAnchor="middle" fill="#082C52" fontFamily={INTER}
            fontWeight={800} fontSize={27}>ICE</text>
        </svg>
        <div>
          <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 92, color: '#FFFFFF',
            letterSpacing: -3, lineHeight: 1, fontVariantNumeric: 'tabular-nums'}}>
            +{(9 * exp).toFixed(0)}<span style={{fontSize: 54, color: '#38BDF8'}}>%</span></div>
          <div style={{...lab, marginTop: 8}}>More volume</div>
        </div>
      </div>
      {bar('Liquid · 100', wat, '#2563EB', '100')}
      {bar('Frozen · 109', (100 + 9 * exp) / 109, '#7DD3FC', `${Math.round(100 + 9 * exp)}`)}
      <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 23, color: '#AAB4CC',
        marginTop: 18}}>Dashed outline = before freezing</div>
    </div>
    <div style={{...card, left: 70, width: 390, top: 1120, height: 600, padding: '22px 28px',
      ...pop(sp(T.same1 - 0.2))}}>
      <div style={lab}>Same molecules</div>
      <svg width={334} height={330} style={{marginTop: 6, transform: 'scale(0.8)', transformOrigin: '50% 0', marginBottom: -62}}>
        <line x1={167} y1={190} x2={86} y2={104} stroke="#C9D3E8" strokeWidth={17}
          strokeLinecap="round" />
        <line x1={167} y1={190} x2={248} y2={104} stroke="#C9D3E8" strokeWidth={17}
          strokeLinecap="round" />
        <circle cx={167} cy={205} r={86} fill="#EF4444" stroke="#FCA5A5" strokeWidth={4} />
        <circle cx={86} cy={96} r={52} fill="#F5F7FB" stroke="#C9D3E8" strokeWidth={3.5} />
        <circle cx={248} cy={96} r={52} fill="#F5F7FB" stroke="#C9D3E8" strokeWidth={3.5} />
        <text x={167} y={222} textAnchor="middle" fill="#FFFFFF" fontFamily={INTER}
          fontWeight={800} fontSize={52}>O</text>
        <text x={86} y={112} textAnchor="middle" fill="#334155" fontFamily={INTER}
          fontWeight={800} fontSize={40}>H</text>
        <text x={248} y={112} textAnchor="middle" fill="#334155" fontFamily={INTER}
          fontWeight={800} fontSize={40}>H</text>
      </svg>
      <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 36, color: '#FFFFFF',
        letterSpacing: -1, textAlign: 'center'}}>One water molecule</div>
      <div style={{...lab, marginTop: 10, textAlign: 'center'}}>H₂O · oxygen + 2 hydrogen</div>
      <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 24, color: '#AAB4CC',
        marginTop: 18, textAlign: 'center'}}>Ice is not lighter stuff.
        It is the same molecules, spaced wider.</div>
    </div>
  </AbsoluteFill>);
};

// ---- pattern interrupt: most solids sink, ice floats ----
export const Interrupt: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.interrupt[0] + 0.05, S.interrupt[1], 0.4, 0.4);
  if (vis <= 0.001) return null;
  const sink = ramp(t, T.sinks - 0.1, T.liquid4 + 0.7, (x) => x * x * (3 - 2 * x));
  const verdict = sp(T.breaks - 0.15, 200);
  const tanks: [string, string, boolean][] = [['SOLID', '#94A3B8', true],
    ['SOLID', '#A8A29E', true], ['SOLID', '#C4B5FD', true], ['ICE', '#BAE6FD', false]];
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{...card, left: 530, right: 70, top: 470, height: 430, padding: '22px 30px',
      ...pop(sp(T.catch - 0.3))}}>
      <div style={lab}>Here's the catch</div>
      <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 52, color: '#FFFFFF',
        letterSpacing: -1.4, lineHeight: 1.12, marginTop: 18}}>
        Almost every other solid <span style={{color: '#F87171'}}>sinks</span> in its own liquid.
      </div>
      <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 26, color: '#AAB4CC',
        marginTop: 20, opacity: clamp(sp(T.almost) * 1.5)}}>
        Solids usually pack tighter than liquids.</div>
    </div>
    <div style={{...card, left: 70, right: 70, top: 960, height: 540, padding: '22px 34px',
      ...pop(sp(T.almost - 0.2))}}>
      <div style={lab}>Same test · four tanks of liquid</div>
      <svg width={872} height={400} style={{marginTop: 16}}>
        {tanks.map(([name, c, sinks], i) => {
          const x = 16 + i * 218;
          const by = sinks ? lerp(96, 292, sink) : 84 + Math.sin(t * 2.2) * 6;
          return (<g key={i}>
            <rect x={x} y={40} width={188} height={330} rx={18} fill="#0E2A4A"
              stroke={sinks ? '#33415E' : '#38BDF8'} strokeWidth={sinks ? 2.5 : 4} />
            <rect x={x} y={108} width={188} height={262} fill="#155E8A" opacity={0.75} />
            <path d={`M${x},108 Q${x + 47},${98 + Math.sin(t * 3 + i) * 4} ${x + 94},108 Q${x + 141},118 ${x + 188},108`}
              stroke="#7DD3FC" strokeWidth={3.4} fill="none" />
            <rect x={x + 44} y={by} width={100} height={100} rx={16} fill={c}
              stroke="#F5F7FB" strokeWidth={2.6} opacity={0.96} />
            <text x={x + 94} y={by + 60} textAnchor="middle" fill="#0B0E14"
              fontFamily={INTER} fontWeight={800} fontSize={27}>{name}</text>
            {sinks && sink > 0.05 && sink < 0.98 && (
              <path d={`M${x + 94},${by - 34} L${x + 94},${by - 8} M${x + 78},${by - 24} L${x + 94},${by - 4} L${x + 110},${by - 24}`}
                stroke="#F87171" strokeWidth={6} fill="none" strokeLinecap="round" />)}
            {!sinks && (
              <path d={`M${x + 94},${by + 138} L${x + 94},${by + 112} M${x + 78},${by + 128} L${x + 94},${by + 108} L${x + 110},${by + 128}`}
                stroke="#38BDF8" strokeWidth={6} fill="none" strokeLinecap="round" />)}
          </g>);
        })}
      </svg>
    </div>
    <div style={{position: 'absolute', left: 70, right: 70, top: 1540, height: 140,
      borderRadius: 22, background: 'rgba(37,99,235,0.92)', border: '2px solid #60A5FA',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      opacity: clamp(verdict * 1.4),
      transform: `translateY(${(1 - verdict) * 40}px) scale(${0.92 + 0.08 * verdict})`}}>
      <span style={{fontFamily: INTER, fontWeight: 800, fontSize: 56, color: '#FFFFFF',
        letterSpacing: -1}}>Water breaks the rule</span>
    </div>
  </AbsoluteFill>);
};

// ---- lake payoff card ----
export const LakeCard: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.lake[0] + 0.1, S.lake[1], 0.4, 0.4);
  if (vis <= 0.001) return null;
  const rows: [string, string, string, number][] = [
    ['4°C', 'densest water sinks to the bottom', '#FBBF24', T.four],
    ['0°C', 'colder water stays on top, freezes', '#7DD3FC', T.colder],
    ['LID', 'floating ice insulates fish below', '#38BDF8', T.lid]];
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{...card, left: 70, right: 70, top: 1422, height: 310, padding: '20px 34px',
      ...pop(sp(S.lake[0] + 0.2))}}>
      <div style={lab}>Why lakes stay alive · sources: USGS · NOAA</div>
      {rows.map(([a, b, c, at]) => (
        <div key={a} style={{display: 'flex', alignItems: 'center', gap: 26, marginTop: 18,
          opacity: clamp(sp(at - 0.15) * 1.5),
          transform: `translateX(${(1 - clamp(sp(at - 0.15))) * 36}px)`}}>
          <div style={{width: 118, textAlign: 'center', padding: '8px 0', borderRadius: 14,
            background: '#141B2B', border: `1.5px solid ${c}`, fontFamily: INTER,
            fontWeight: 800, fontSize: 36, color: c}}>{a}</div>
          <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 33, color: '#EEF2FA'}}>
            {b}</div>
        </div>))}
    </div>
  </AbsoluteFill>);
};

// ---- CTA phone share sheet (fresh lake thumbnail) ----
export const CTA: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = ramp(t, S.cta[0] + 0.05, S.cta[0] + 0.5);
  if (vis <= 0.001) return null;
  const kP = sp(S.cta[0] + 0.1, 120);
  const sel = ramp(t, T.someone - 0.1, T.someone + 0.3);
  const sent = t > T.waterend + 0.3;
  const press = sent ? 1 - 0.06 * Math.exp(-(t - T.waterend - 0.3) * 8) : 1;
  const endK = ramp(t, T.then, T.then + 0.9);
  const floatY = Math.sin((t - T.then) * 1.5) * 11 * endK;
  const people: [string, string, string][] = [['AK', '#64748B', 'Alex'],
    ['IC', '#3B82F6', 'Ice watcher'], ['SM', '#64748B', 'Sam'], ['JR', '#64748B', 'Jo']];
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{position: 'absolute', left: 250, top: 470, width: 580, height: 1220,
      borderRadius: 70, background: '#0F1422', border: '4px solid #33415E',
      boxShadow: '0 0 80px rgba(59,130,246,0.18)', overflow: 'hidden',
      opacity: clamp(kP * 1.4),
      transform: `translateY(${(1 - kP) * 30 + floatY}px) scale(${0.94 + 0.06 * kP})`}}>
      <div style={{position: 'absolute', left: 215, top: 22, width: 150, height: 34,
        borderRadius: 17, background: '#05070B'}} />
      <div style={{position: 'absolute', left: 40, top: 100, right: 40, height: 570,
        borderRadius: 30, background: 'linear-gradient(180deg,#1E3A5F,#155E8A 46%,#082C52)',
        border: '1.5px solid #263048', overflow: 'hidden'}}>
        <svg width={500} height={570} style={{position: 'absolute', inset: 0}}>
          <circle cx={414} cy={84} r={34} fill="#E2E8F0" opacity={0.9} />
          <rect x={30} y={238} width={440} height={34} rx={12} fill="#BAE6FD" />
          <path d="M70,252 L210,244 L340,256 L450,246" stroke="#0369A1" strokeWidth={3}
            fill="none" opacity={0.6} />
          <g transform={`translate(250,${196 + Math.sin(t * 2) * 6 * endK}) rotate(-7)`}>
            <rect x={-62} y={-62} width={124} height={124} rx={22} fill="#E0F2FE"
              stroke="#FFFFFF" strokeWidth={4} />
            <path d="M-62,-20 L0,-62 L62,-34 L62,34 L0,62 L-62,30 Z" fill="#7DD3FC"
              opacity={0.55} />
          </g>
          {[0, 1, 2].map((i) => {
            const x = 130 + i * 120 + Math.sin(t * 0.8 + i * 2.1) * 22 * endK;
            const y = 400 + i * 52;
            return (<g key={i} transform={`translate(${x},${y})`} opacity={0.92}>
              <path d="M-44,0 Q-14,-20 22,-11 Q44,-4 52,0 Q44,4 22,11 Q-14,20 -44,0 Z"
                fill={i === 1 ? '#38BDF8' : '#F59E0B'} />
              <path d="M-40,0 L-64,-18 Q-58,0 -64,18 Z" fill={i === 1 ? '#38BDF8' : '#F59E0B'} />
              <circle cx={34} cy={-3} r={4} fill="#0B0E14" />
            </g>);
          })}
          {Array.from({length: 18}, (_, i) => (
            <circle key={i} cx={36 + ((i * 149) % 428)}
              cy={300 + ((i * 83 + t * 18 * endK) % 240)} r={3 + (i % 3)}
              fill="none" stroke="#BAE6FD" strokeWidth={1.6} opacity={0.6} />))}
        </svg>
        <div style={{position: 'absolute', left: 30, top: 36, right: 30, fontFamily: INTER,
          fontWeight: 800, fontSize: 48, color: '#FFFFFF', lineHeight: 1.1,
          textShadow: '0 3px 18px rgba(11,14,20,0.55)'}}>Why ice floats</div>
        <div style={{position: 'absolute', left: 30, bottom: 28, fontFamily: MONO,
          fontSize: 20, letterSpacing: 2.5, color: '#EFF6FF'}}>AND KEEPS LAKES ALIVE</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 470,
        background: '#161D2D', borderRadius: '40px 40px 0 0', padding: '26px 34px',
        boxSizing: 'border-box'}}>
        <div style={{width: 80, height: 8, borderRadius: 4, background: '#33415E',
          margin: '0 auto'}} />
        <div style={{...lab, marginTop: 20}}>Send to</div>
        <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 20}}>
          {people.map(([p, c, name], i) => { const on = i === 1 && sel > 0.5; return (
            <div key={i} style={{display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: 10}}>
              <div style={{width: 100, height: 100, borderRadius: 50, background: c,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: INTER, fontWeight: 700, fontSize: 34, color: '#fff',
                outline: on ? '5px solid #3B82F6' : 'none', outlineOffset: 5,
                transform: `scale(${on ? 1.08 : 1})`}}>{p}</div>
              <div style={{fontFamily: INTER, fontSize: 20,
                color: on ? '#FFFFFF' : '#8B93A7', fontWeight: 600}}>{name}</div>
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
