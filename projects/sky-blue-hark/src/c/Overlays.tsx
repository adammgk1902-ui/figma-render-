import React from 'react';
import {AbsoluteFill, useCurrentFrame, spring} from 'remotion';
import {INTER, MONO} from '../fonts';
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
const RAINBOW = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#3B82F6', '#8B5CF6'];
const wavePath = (w: number, amp: number, lambda: number, t: number, speed: number) =>
  'M0,0 ' + Array.from({length: 81}, (_, i) => {
    const x = (i / 80) * w;
    return `L${x.toFixed(1)},${(amp * Math.sin((x / lambda) * Math.PI * 2 - t * speed)).toFixed(1)}`;
  }).join(' ');

// ---- hook: curiosity equation card ----
export const HookCard: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, T.white - 0.1, S.hook[1], 0.4, 0.4);
  if (vis <= 0.001) return null;
  const q = sp(T.where - 0.1, 200);
  const items: [string, string, number][] = [
    ['WHITE', 'sunlight', T.white], ['INVISIBLE', 'air', T.invisible]];
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{...card, left: 70, right: 70, top: 1420, height: 300, padding: '24px 34px',
      ...pop(sp(T.white - 0.2))}}>
      <div style={lab}>The puzzle</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 26, marginTop: 26}}>
        {items.map(([a, b, at], i) => (
          <React.Fragment key={a}>
            {i > 0 && <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 54,
              color: '#5B6378'}}>+</div>}
            <div style={{opacity: clamp(sp(at) * 1.5), textAlign: 'center'}}>
              <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 52, letterSpacing: -1,
                color: i ? '#AAB4CC' : '#FFFFFF'}}>{a}</div>
              <div style={{...lab, marginTop: 4}}>{b}</div>
            </div>
          </React.Fragment>))}
        <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 54, color: '#5B6378'}}>=</div>
        <div style={{position: 'relative', padding: '6px 22px', opacity: clamp(q * 1.5),
          transform: `scale(${0.7 + 0.3 * q})`}}>
          <div style={{position: 'absolute', inset: 0, background: 'rgba(59,130,246,0.28)',
            border: '2.5px solid #3B82F6'}} />
          {[[0, 0], [100, 0], [0, 100], [100, 100]].map(([x, y], i) => (
            <div key={i} style={{position: 'absolute', width: 11, height: 11, background: '#fff',
              border: '2px solid #3B82F6', left: `${x}%`, top: `${y}%`,
              transform: 'translate(-50%,-50%)', boxSizing: 'border-box'}} />))}
          <div style={{position: 'relative', fontFamily: INTER, fontWeight: 800, fontSize: 58,
            color: '#7DD3FC'}}>???</div>
        </div>
      </div>
      <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 27, color: '#AAB4CC',
        marginTop: 26, opacity: clamp(sp(T.end - 0.1) * 1.5)}}>
        Something in between is doing the coloring…</div>
    </div>
  </AbsoluteFill>);
};

// ---- spectrum: prism card + red/blue wave cards (anchor shrunk left) ----
export const Spectrum: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.spectrum[0], S.spectrum[1] + 0.25, 0.4, 0.45);
  if (vis <= 0.001) return null;
  const split = ramp(t, T.mix - 0.1, T.color + 0.3);
  const redK = sp(T.red - 0.15), blueK = sp(T.bluew - 0.15);
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{...card, left: 470, right: 70, top: 470, height: 470, padding: '22px 28px',
      ...pop(sp(S.spectrum[0] + 0.1))}}>
      <div style={lab}>Sunlight, split open</div>
      <svg width={480} height={330} style={{marginTop: 14}}>
        <defs><linearGradient id="specG" x1="0" x2="1">
          {RAINBOW.map((c, i) => <stop key={c} offset={i / 6} stopColor={c} />)}
        </linearGradient></defs>
        <line x1={6} y1={92} x2={150} y2={150} stroke="#FFFFFF" strokeWidth={10}
          strokeLinecap="round" opacity={0.95} />
        <line x1={6} y1={92} x2={150} y2={150} stroke="#FFFFFF" strokeWidth={26}
          strokeLinecap="round" opacity={0.14} />
        <path d="M150,62 L238,238 L62,238 Z" fill="rgba(125,211,252,0.13)"
          stroke="#7DD3FC" strokeWidth={3} strokeLinejoin="round" />
        <text x={150} y={196} textAnchor="middle" fill="#BAE6FD" fontFamily={MONO}
          fontSize={19} letterSpacing={2}>PRISM</text>
        {RAINBOW.map((c, i) => (
          <line key={c} x1={196} y1={168} x2={196 + 272 * split}
            y2={168 + (i - 3) * 34 * split} stroke={c} strokeWidth={13}
            strokeLinecap="round" opacity={0.92} />))}
        <rect x={6} y={282} width={468 * split} height={26} rx={8} fill="url(#specG)"
          opacity={split} />
      </svg>
      <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 27, color: '#C9D3E8'}}>
        White = every color at once</div>
    </div>
    {[{k: redK, at: T.long, name: 'RED', nm: '~700 nm', sub: 'long + lazy', c: '#EF4444',
       lambda: 240, top: 990},
      {k: blueK, at: T.short, name: 'BLUE', nm: '~450 nm', sub: 'short + tight', c: '#38BDF8',
       lambda: 92, top: 1330}].map((w) => (
      <div key={w.name} style={{...card, left: 470, right: 70, top: w.top, height: 310,
        padding: '20px 28px', borderColor: t > w.at ? w.c : '#263048', ...pop(w.k)}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
          <span style={{fontFamily: INTER, fontWeight: 800, fontSize: 44, color: w.c,
            letterSpacing: -1}}>{w.name}</span>
          <span style={lab}>{w.nm} · {w.sub}</span>
        </div>
        <svg width={480} height={150} style={{marginTop: 16, overflow: 'visible'}}>
          <line x1={0} x2={480} y1={75} y2={75} stroke="#263048" strokeWidth={2}
            strokeDasharray="6 10" />
          <g transform="translate(0,75)">
            <path d={wavePath(480, 52, w.lambda, t, 7)} stroke={w.c} strokeWidth={13}
              fill="none" strokeLinecap="round" opacity={0.22} />
            <path d={wavePath(480, 52, w.lambda, t, 7)} stroke={w.c} strokeWidth={5}
              fill="none" strokeLinecap="round" />
          </g>
          <g opacity={ramp(t, w.at, w.at + 0.4)}>
            <line x1={60} x2={60 + w.lambda} y1={140} y2={140} stroke="#E5E9F2" strokeWidth={3} />
            <line x1={60} x2={60} y1={130} y2={150} stroke="#E5E9F2" strokeWidth={3} />
            <line x1={60 + w.lambda} x2={60 + w.lambda} y1={130} y2={150}
              stroke="#E5E9F2" strokeWidth={3} />
            <text x={60 + w.lambda / 2} y={126} textAnchor="middle" fill="#E5E9F2"
              fontFamily={MONO} fontSize={19}>1 wavelength</text>
          </g>
        </svg>
      </div>))}
  </AbsoluteFill>);
};

// ---- proof: 6x bars + violet card + blue wins (anchor small left) ----
export const Proof: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.proof[0] + 0.05, S.proof[1], 0.4, 0.4);
  if (vis <= 0.001) return null;
  const cnt = ramp(t, 30.15, T.six + 0.12, (x) => x * x * (3 - 2 * x));
  const vio = ramp(t, T.violet - 0.1, T.violet + 0.9, (x) => 1 - Math.pow(1 - x, 3));
  const wins = sp(T.wins - 0.1, 200);
  const bar = (label: string, v: number, c: string, txt: string) => (
    <div style={{marginTop: 22}}>
      <div style={{display: 'flex', justifyContent: 'space-between'}}>
        <span style={lab}>{label}</span>
        <span style={{fontFamily: INTER, fontWeight: 700, fontSize: 26, color: '#EEF2FA',
          fontVariantNumeric: 'tabular-nums'}}>{txt}</span>
      </div>
      <div style={{height: 30, borderRadius: 8, background: '#1A2133', marginTop: 8,
        overflow: 'hidden'}}>
        <div style={{height: '100%', width: `${clamp(v) * 100}%`, background: c,
          borderRadius: 8}} />
      </div>
    </div>);
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{...card, left: 470, right: 70, top: 470, height: 540, padding: '22px 30px',
      borderColor: cnt > 0.95 ? '#3B82F6' : '#263048', ...pop(sp(S.proof[0] + 0.2))}}>
      <div style={lab}>Scattering strength · 1 / λ⁴</div>
      <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 118, color: '#FFFFFF',
        letterSpacing: -4, lineHeight: 1, marginTop: 14, fontVariantNumeric: 'tabular-nums'}}>
        {(5.9 * cnt).toFixed(1)}<span style={{fontSize: 64, color: '#38BDF8'}}>×</span></div>
      {bar('Blue · 450 nm', cnt, '#38BDF8', 'scatters most')}
      {bar('Red · 700 nm', cnt / 5.9, '#EF4444', 'barely bounces')}
      <div style={{fontFamily: INTER, fontWeight: 500, fontSize: 24, color: '#AAB4CC',
        marginTop: 20}}>Bars to true scale · (700/450)⁴ ≈ 5.9</div>
    </div>
    <div style={{...card, left: 470, right: 70, top: 1060, height: 470, padding: '22px 30px',
      ...pop(sp(T.violet - 0.2))}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
        <span style={{fontFamily: INTER, fontWeight: 800, fontSize: 40, color: '#A78BFA',
          letterSpacing: -1}}>Why not violet?</span>
        <span style={lab}>~400 nm</span>
      </div>
      {bar('Violet scattering', vio, '#8B5CF6', 'even stronger')}
      {bar('Violet from the Sun', vio * 0.55, '#FACC15', 'less sent')}
      {bar('Eye sensitivity', vio * 0.18, '#8B93A7', 'barely noticed')}
    </div>
    <div style={{position: 'absolute', left: 70, right: 70, top: 1580, height: 130,
      borderRadius: 22, background: 'rgba(37,99,235,0.92)', border: '2px solid #60A5FA',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22,
      opacity: clamp(wins * 1.4),
      transform: `translateY(${(1 - wins) * 40}px) scale(${0.92 + 0.08 * wins})`}}>
      <span style={{fontFamily: INTER, fontWeight: 800, fontSize: 56, color: '#FFFFFF',
        letterSpacing: -1}}>So blue wins</span>
      <svg width={150} height={60}><g transform="translate(0,30)">
        <path d={wavePath(150, 20, 46, t, 9)} stroke="#BAE6FD" strokeWidth={5} fill="none"
          strokeLinecap="round" /></g></svg>
    </div>
  </AbsoluteFill>);
};

// ---- sunset: path-length card under anchor ----
export const SunsetCard: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.sunset[0] + 0.1, T.catch + 0.05, 0.4, 0.5);
  if (vis <= 0.001) return null;
  const long = ramp(t, T.crosses - 0.1, T.moreair + 0.5, (x) => 1 - Math.pow(1 - x, 3));
  const away = ramp(t, T.away - 0.1, T.away + 0.7);
  const row = (label: string, v: number, c: string, txt: string, op = 1) => (
    <div style={{marginTop: 20, opacity: op}}>
      <div style={{display: 'flex', justifyContent: 'space-between'}}>
        <span style={lab}>{label}</span>
        <span style={{fontFamily: INTER, fontWeight: 700, fontSize: 26, color: '#EEF2FA'}}>{txt}</span>
      </div>
      <div style={{height: 28, borderRadius: 8, background: '#1A2133', marginTop: 8,
        overflow: 'hidden'}}>
        <div style={{height: '100%', width: `${clamp(v) * 100}%`, background: c,
          borderRadius: 8}} />
      </div>
    </div>);
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{...card, left: 70, right: 70, top: 1330, height: 400, padding: '22px 34px',
      ...pop(sp(S.sunset[0] + 0.2))}}>
      <div style={lab}>Same air, longer trip</div>
      {row('Noon · short path', 0.16, '#38BDF8', 'blue reaches you')}
      {row('Sunset · long path', 0.16 + 0.84 * long, '#F97316', 'far more air')}
      <div style={{display: 'flex', gap: 18, marginTop: 28, opacity: away}}>
        {[['BLUE', '#38BDF8', 'scattered away', 1 - away * 0.75],
          ['RED + ORANGE', '#F97316', 'survive the trip', 1]].map(([a, c, b, op]) => (
          <div key={a as string} style={{flex: 1, borderRadius: 16, padding: '16px 20px',
            background: '#141B2B', border: `1.5px solid ${c}`, opacity: op as number}}>
            <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 32, color: c as string}}>{a}</div>
            <div style={{...lab, marginTop: 4}}>{b}</div>
          </div>))}
      </div>
    </div>
  </AbsoluteFill>);
};

// ---- moon: ocean myth + black daytime sky ----
const SR = rng(77);
const STARS = Array.from({length: 90}, () => ({x: SR() * 940, y: SR() * 430, r: 1 + SR() * 2.4,
  ph: SR() * 6.28}));
export const Moon: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = win(t, S.moon[0], S.moon[1] + 0.2, 0.4, 0.45);
  if (vis <= 0.001) return null;
  const myth = sp(T.catch - 0.46), moonK = sp(T.moon - 0.9, 120);
  const xK = ramp(t, T.ocean - 0.05, T.ocean + 0.35, (x) => 1 - Math.pow(1 - x, 3));
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{...card, left: 70, right: 70, top: lerp(820, 470, clamp(moonK)), height: 320, padding: '22px 34px',
      ...pop(myth)}}>
      <div style={lab}>The usual guess</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 30, marginTop: 18}}>
        <svg width={430} height={150}>
          {[0, 1, 2].map((i) => <path key={i}
            d={`M0,${42 + i * 38} ${Array.from({length: 11}, (_, k) =>
              `L${k * 43},${42 + i * 38 + Math.sin(k * 0.9 + t * 2.4 + i) * 11}`).join(' ')}`}
            stroke="#38BDF8" strokeOpacity={0.85 - i * 0.22} strokeWidth={5} fill="none"
            strokeLinecap="round" />)}
        </svg>
        <div>
          <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 46, color: '#FFFFFF',
            letterSpacing: -1, lineHeight: 1.08}}>“The ocean<br />reflecting”</div>
          <div style={{...lab, marginTop: 10, color: xK > 0.5 ? '#F87171' : '#8B93A7'}}>
            {xK > 0.5 ? 'Not the reason' : 'Sounds plausible…'}</div>
        </div>
      </div>
      <svg width={940} height={300} style={{position: 'absolute', left: 0, top: 0,
        pointerEvents: 'none'}}>
        <line x1={60} y1={46} x2={60 + 820 * xK} y2={46 + 208 * xK} stroke="#EF4444"
          strokeWidth={11} strokeLinecap="round" opacity={0.92} />
        <line x1={880} y1={46} x2={880 - 820 * xK} y2={46 + 208 * xK} stroke="#EF4444"
          strokeWidth={11} strokeLinecap="round" opacity={0.92} />
      </svg>
    </div>
    <div style={{...card, left: 70, right: 70, top: 820, height: 900, overflow: 'hidden',
      background: '#05070B', ...pop(moonK)}}>
      <svg width={940} height={900} style={{position: 'absolute', inset: 0}}>
        {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#E0EAFF"
          opacity={0.35 + 0.55 * Math.abs(Math.sin(t * 1.6 + s.ph))} />)}
        <circle cx={790} cy={130} r={86} fill="rgba(253,224,71,0.16)" />
        <circle cx={790} cy={130} r={46} fill="#FDE047" stroke="#FFF3C4" strokeWidth={3} />
        <text x={790} y={138} textAnchor="middle" fill="#7C2D12" fontFamily={INTER}
          fontWeight={800} fontSize={21}>SUN</text>
        {[0, 1, 2].map((i) => (
          <line key={i} x1={760 - i * 26} y1={168 + i * 8} x2={300 - i * 90} y2={640}
            stroke="#FFFFFF" strokeWidth={3} strokeDasharray="14 26"
            strokeDashoffset={-t * 260} strokeLinecap="round" opacity={0.9} />))}
        <path d="M0,900 L0,700 Q240,624 470,682 Q720,742 940,676 L940,900 Z"
          fill="#23262E" stroke="#4B5263" strokeWidth={3} />
        {[[180, 756, 54], [620, 790, 76], [820, 736, 40], [420, 826, 60]].map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.3} fill="#171A21"
            stroke="#3A3F4C" strokeWidth={2.5} />))}
        {/* flag + astronaut silhouette */}
        <line x1={300} y1={692} x2={300} y2={560} stroke="#C9D3E8" strokeWidth={6}
          strokeLinecap="round" />
        <path d={`M300,562 L392,578 L300,606 Z`} fill="#3B82F6" />
        <circle cx={470} cy={640} r={27} fill="#E5E9F2" stroke="#8B93A7" strokeWidth={3} />
        <path d="M442,640 A27,27 0 0 1 498,640 L498,652 L442,652 Z" fill="#F59E0B" opacity={0.85} />
        <rect x={438} y={666} width={64} height={74} rx={18} fill="#E5E9F2"
          stroke="#8B93A7" strokeWidth={3} />
        <path d="M446,690 L404,724 M494,690 L532,660 M456,740 L448,792 M486,740 L498,792"
          stroke="#E5E9F2" strokeWidth={17} strokeLinecap="round" fill="none" />
      </svg>
      <div style={{position: 'absolute', left: 34, top: 28}}>
        <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 54, color: '#FFFFFF',
          letterSpacing: -1}}>The Moon, daytime</div>
        <div style={{...lab, marginTop: 8}}>Almost no air · nothing to scatter</div>
      </div>
      <div style={{position: 'absolute', left: 34, bottom: 30, padding: '14px 24px',
        borderRadius: 16, background: 'rgba(12,16,26,0.92)', border: '1.5px solid #3B82F6',
        fontFamily: INTER, fontWeight: 800, fontSize: 38, color: '#FFFFFF',
        opacity: clamp(sp(T.black - 0.15, 200) * 1.4)}}>
        Sky = <span style={{color: '#7DD3FC'}}>black</span></div>
    </div>
  </AbsoluteFill>);
};

// ---- CTA phone share sheet ----
export const CTA: React.FC = () => {
  const t = useT(); const sp = useSp();
  const vis = ramp(t, S.cta[0] + 0.05, S.cta[0] + 0.5);
  if (vis <= 0.001) return null;
  const kP = sp(S.cta[0] + 0.1, 120);
  const sel = ramp(t, T.someone - 0.1, T.someone + 0.3);
  const sent = t > T.blueend + 0.35;
  const press = sent ? 1 - 0.06 * Math.exp(-(t - T.blueend - 0.35) * 8) : 1;
  const endK = ramp(t, 56.3, 57.2);
  const floatY = Math.sin((t - 56.3) * 1.5) * 11 * endK;
  const endZoom = 1 + 0.025 * ramp(t, 56.3, 59.5);
  const people: [string, string, string][] = [['AK', '#64748B', 'Alex'],
    ['SK', '#3B82F6', 'Sky watcher'], ['SM', '#64748B', 'Sam'], ['JR', '#64748B', 'Jo']];
  return (<AbsoluteFill style={{opacity: vis}}>
    <div style={{position: 'absolute', left: 250, top: 470, width: 580, height: 1220,
      borderRadius: 70, background: '#0F1422', border: '4px solid #33415E',
      boxShadow: '0 0 80px rgba(59,130,246,0.18)', overflow: 'hidden', ...pop(kP),
      transform: `translateY(${(1 - kP) * 30 + floatY}px) scale(${(0.94 + 0.06 * kP) * endZoom})`}}>
      <div style={{position: 'absolute', left: 215, top: 22, width: 150, height: 34,
        borderRadius: 17, background: '#05070B'}} />
      <div style={{position: 'absolute', left: 40, top: 100, right: 40, height: 570,
        borderRadius: 30, background: 'linear-gradient(180deg,#1D4ED8,#38BDF8 62%,#BAE6FD)',
        border: '1.5px solid #263048', overflow: 'hidden'}}>
        <svg width={500} height={570} style={{position: 'absolute', inset: 0}}>
          <circle cx={408} cy={96} r={70 + 7 * Math.sin(t * 2) * endK} fill="rgba(253,224,71,0.35)" />
          <circle cx={408} cy={96} r={38} fill="#FDE047" />
          {Array.from({length: 14}, (_, i) => {
            const x = 36 + ((i * 173) % 420), y = 160 + ((i * 97) % 290);
            const dx = Math.sin(t * 1.3 + i * 1.7) * 8 * endK;
            const dy = Math.cos(t * 1.1 + i * 2.3) * 6 * endK;
            return (<g key={i} opacity={0.75}>
              <circle cx={x - 6 + dx} cy={y + dy} r={6} fill="#DBEAFE" />
              <circle cx={x + 6 + dx} cy={y + dy} r={6} fill="#BFDBFE" />
            </g>);
          })}
          <path d="M0,570 L0,492 Q140,442 270,486 Q400,526 500,486 L500,570 Z" fill="#12241C" />
        </svg>
        <div style={{position: 'absolute', left: 30, top: 40, right: 30, fontFamily: INTER,
          fontWeight: 800, fontSize: 48, color: '#FFFFFF', lineHeight: 1.1,
          textShadow: '0 3px 18px rgba(11,14,20,0.55)'}}>
          Why the sky is blue</div>
        <div style={{position: 'absolute', left: 30, bottom: 96, fontFamily: MONO, fontSize: 20,
          letterSpacing: 2.5, color: '#EFF6FF'}}>RAYLEIGH SCATTERING</div>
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
          color: '#fff', transform: `scale(${press * (1 + 0.02 * Math.sin(t * 2.4) * endK)})`}}>{sent ? 'Sent ✓' : 'Send'}</div>
      </div>
    </div>
  </AbsoluteFill>);
};
