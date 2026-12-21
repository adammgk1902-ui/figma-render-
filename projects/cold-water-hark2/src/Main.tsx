import React from 'react';
import {useCurrentFrame, spring, interpolate, Easing, delayRender, continueRender} from 'remotion';
import {DeepDive, ss, eout, rng} from './DeepDive';
import {TL} from './timeline';
import {INTER_WOFF2_B64} from './font';
import captions from './captions.json';

// Inter embedded (google-fonts fetch blocked in local headless; same Inter variable font, works local+cloud)
const fontHandle = delayRender('Inter');
new FontFace('Inter', `url(data:font/woff2;base64,${INTER_WOFF2_B64}) format('woff2')`, {weight: '100 900'})
  .load().then((f) => { document.fonts.add(f); continueRender(fontHandle); })
  .catch(() => continueRender(fontHandle));

const BLUE = '#3B82F6';
const B = TL.beats as unknown as Record<string, number>;

// §13 easing toolkit
const usePop = (t: number) => (at: number, stiffness = 150) =>
  spring({frame: Math.round((t - at) * 60), fps: 60, config: {damping: 16, stiffness, mass: 0.7}});

const Background: React.FC<{t: number}> = ({t}) => {
  const dots = React.useMemo(() => {
    const r = rng(1234);
    return Array.from({length: 90}, () => ({x: r() * 1080, y0: r() * 1920, sp: 12 + r() * 30, s: 1.5 + r() * 3, o: 0.12 + r() * 0.4}));
  }, []);
  return (
    <div style={{position: 'absolute', inset: 0, background: '#0B0E14', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 90% 55% at 50% 46%, #13203A 0%, #0B0E14 70%)'}} />
      {dots.map((d, i) => (
        <div key={i} style={{position: 'absolute', left: d.x, top: (d.y0 + d.sp * t) % 1920, width: d.s, height: d.s,
          borderRadius: '50%', background: '#93C5FD', opacity: d.o}} />
      ))}
      <svg style={{position: 'absolute', inset: 0, opacity: 0.05}} width={1080} height={1920}>
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} /></filter>
        <rect width={1080} height={1920} filter="url(#grain)" />
      </svg>
      <div style={{position: 'absolute', left: 44, top: 70, color: '#475569', fontSize: 27, fontWeight: 600, fontFamily: 'Inter'}}>FIGMA STYLE · COLD WATER</div>
      <div style={{position: 'absolute', right: 44, top: 70, color: '#475569', fontSize: 27, fontWeight: 600, fontFamily: 'Inter'}}>Not to scale</div>
      <div style={{position: 'absolute', left: 44, bottom: 64, color: '#475569', fontSize: 27, fontWeight: 600, fontFamily: 'Inter'}}>Values illustrative</div>
      <div style={{position: 'absolute', right: 44, bottom: 64, color: '#475569', fontSize: 27, fontWeight: 600, fontFamily: 'Inter'}}>Magnified illustration</div>
    </div>
  );
};

type Cue = {start: number; end: number; words: {text: string; s: number; e: number; hl?: boolean; emoji?: string}[]};
const Captions: React.FC<{t: number}> = ({t}) => {
  const cue = (captions as Cue[]).find((c) => t >= c.start - 0.05 && t <= c.end);
  if (!cue) return null;
  const inn = spring({frame: Math.round((t - cue.start) * 60), fps: 60, config: {damping: 16, stiffness: 220, mass: 0.7}});
  const fade = interpolate(t, [cue.end - 0.08, cue.end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: 250, left: 60, right: 60, display: 'flex', justifyContent: 'center',
      flexWrap: 'wrap', gap: '14px 20px', opacity: fade, transform: `translateY(${(1 - inn) * 26}px) scale(${0.92 + inn * 0.08})`,
      fontFamily: 'Inter', zIndex: 30}}>
      {cue.words.map((w, i) => {
        const box = w.hl ? spring({frame: Math.round((t - w.s) * 60), fps: 60, config: {damping: 16, stiffness: 260, mass: 0.7}}) : 0;
        const emo = w.emoji && t >= w.e ? spring({frame: Math.round((t - w.e) * 60), fps: 60, config: {damping: 12, stiffness: 260}}) : 0;
        return (
          <span key={i} style={{position: 'relative', color: '#fff', fontSize: 64, fontWeight: 800, lineHeight: 1.15,
            padding: w.hl ? '2px 16px' : '2px 2px',
            border: w.hl ? `4px solid ${BLUE}` : '4px solid transparent',
            transform: `scale(${w.hl ? 0.9 + box * 0.1 : 1})`, display: 'inline-block'}}>
            {w.hl && [[-9, -9], ['calc(100% - 5px)', -9], [-9, 'calc(100% - 5px)'], ['calc(100% - 5px)', 'calc(100% - 5px)']].map((pos, j) => (
              <span key={j} style={{position: 'absolute', left: pos[0] as never, top: pos[1] as never, width: 14, height: 14,
                background: '#0B0E14', border: `3px solid ${BLUE}`, transform: `scale(${box})`}} />
            ))}
            {w.text}{w.emoji ? <span style={{display: 'inline-block', transform: `scale(${emo})`, marginLeft: 10}}>{w.emoji}</span> : null}
          </span>
        );
      })}
    </div>
  );
};

// anchor diagram: body cross-section, returns between scenes
const Anchor: React.FC<{t: number; mode: 'sensors' | 'proof' | 'cta'; scale?: number; cx?: number; cy?: number}> =
({t, mode, scale = 1, cx = 540, cy = 1080}) => {
  const pop = usePop(t);
  const clampK = mode === 'sensors' ? ss(B.clamp, B.clamp + 0.7, t) : 1;
  const sensorK = mode === 'sensors' ? ss(B.sensors, B.sensors + 0.5, t) : 1;
  const floodK = mode === 'sensors' ? ss(B.norepi, B.norepi + 1.1, t) : 1;
  const drops = React.useMemo(() => { const r = rng(55); return Array.from({length: 40}, () => ({x: -240 + r() * 480, y0: r() * 700, sp: 260 + r() * 300})); }, []);
  const fig = (at: number, x: number, y: number, label: string, sub: string) => {
    const k = pop(at, 170);
    return (
      <g opacity={k} transform={`translate(${x} ${y + (1 - k) * 24})`}>
        <rect x={-8} y={-52} width={330} height={104} rx={16} fill="#111827" stroke={BLUE} strokeWidth={2.5} />
        <text x={18} y={-8} fill="#93C5FD" fontSize={30} fontWeight={700} fontFamily="Inter">{label}</text>
        <text x={18} y={32} fill="#E2E8F0" fontSize={29} fontWeight={600} fontFamily="Inter">{sub}</text>
      </g>
    );
  };
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width={1080} height={1920}>
      <defs>
        <linearGradient id="bodyG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E3A5F" /><stop offset="100%" stopColor="#0F2038" />
        </linearGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
        {/* cold rain */}
        {mode === 'sensors' && drops.map((d, i) => (
          <line key={i} x1={d.x} y1={-560 + ((d.y0 + d.sp * t) % 700)} x2={d.x - 6} y2={-528 + ((d.y0 + d.sp * t) % 700)}
            stroke="#60A5FA" strokeWidth={4} strokeLinecap="round" opacity={0.55} />
        ))}
        {/* body silhouette */}
        <circle cx={0} cy={-430} r={92} fill="url(#bodyG)" stroke="#60A5FA" strokeWidth={3.5} />
        <path d="M-190,-300 Q-215,80 -150,430 L150,430 Q215,80 190,-300 Q95,-355 0,-355 Q-95,-355 -190,-300 Z"
          fill="url(#bodyG)" stroke="#60A5FA" strokeWidth={3.5} />
        <path d="M-190,-270 Q-300,-40 -275,250" fill="none" stroke="#60A5FA" strokeWidth={30} strokeLinecap="round" opacity={0.75} />
        <path d="M190,-270 Q300,-40 275,250" fill="none" stroke="#60A5FA" strokeWidth={30} strokeLinecap="round" opacity={0.75} />
        {/* skin sensors */}
        {[-150, -95, -40, 15, 70, 125, 165].map((x, i) => {
          const pulse = 0.6 + 0.4 * Math.sin(t * 9 + i * 1.4);
          return <circle key={i} cx={x} cy={-250 + Math.abs(x) * 0.55} r={9 + sensorK * 6 * pulse} fill="#FACC15"
            opacity={0.25 + sensorK * 0.75} filter="url(#glow)" />;
        })}
        {/* vessels: Bézier energy lines, clamp narrows them */}
        {[-1, 1].map((side) => (
          <g key={side}>
            <path d={`M${side * 40},-300 C${side * 130},-140 ${side * 90},60 ${side * 130},330`} fill="none"
              stroke="#DC2626" strokeWidth={26 - clampK * 15} strokeLinecap="round" opacity={0.9} />
            <path d={`M${side * 40},-300 C${side * 130},-140 ${side * 90},60 ${side * 130},330`} fill="none"
              stroke="#FCA5A5" strokeWidth={5} strokeDasharray="16 22" strokeDashoffset={-t * 130} opacity={0.9} />
          </g>
        ))}
        {/* heart */}
        <circle cx={0} cy={-130} r={52 + Math.sin(t * 7) * 5} fill="#B91C1C" filter="url(#glow)" />
        <text x={0} y={-118} textAnchor="middle" fill="#fff" fontSize={34} fontWeight={800} fontFamily="Inter">♥</text>
        {/* brown fat depots neck/shoulders */}
        {[-120, 120].map((x) => (
          <ellipse key={x} cx={x} cy={-305} rx={72} ry={40} fill="#F97316" opacity={0.25 + floodK * 0.6} filter="url(#glow)" />
        ))}
        {/* noradrenaline flood particles */}
        {floodK > 0 && Array.from({length: 34}, (_, i) => {
          const r = rng(800 + i); const x = -170 + r() * 340;
          const y = -320 + ((r() * 720 + t * (90 + r() * 140)) % 720);
          return <circle key={i} cx={x} cy={y} r={5.5} fill="#93C5FD" opacity={floodK * 0.9} filter="url(#glow)" />;
        })}
        {mode === 'sensors' && fig(B.sensors, -505, -420, 'FIG.01', 'skin sensors fire')}
        {mode === 'sensors' && fig(B.clamp, 185, -60, 'FIG.02', 'vessels clamp shut')}
        {mode === 'sensors' && fig(B.norepi, -505, 250, 'FIG.03', 'noradrenaline floods')}
      </g>
    </svg>
  );
};

const Hook: React.FC<{t: number}> = ({t}) => {
  const pop = usePop(t);
  const coldK = eout(ss(B.cold - 0.4, B.cold + 0.9, t));
  const temp = Math.round(38 - coldK * 24);
  const zoom = 1 + ss(3.4, 4.59, t) * 0.55;
  const drops = React.useMemo(() => { const r = rng(21); return Array.from({length: 46}, () => ({x: 240 + r() * 600, y0: r() * 620, sp: 420 + r() * 380})); }, []);
  return (
    <div style={{position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: '50% 56%'}}>
      {drops.map((d, i) => (
        <div key={i} style={{position: 'absolute', left: d.x, top: 470 + ((d.y0 + d.sp * t) % 620), width: 6, height: 34,
          borderRadius: 3, background: coldK > 0.5 ? '#60A5FA' : '#FCA5A5', opacity: 0.65}} />
      ))}
      <div style={{position: 'absolute', left: 190, top: 620, width: 700, padding: '54px 0 46px', borderRadius: 44,
        background: 'rgba(17,24,39,0.92)', border: `3px solid ${coldK > 0.5 ? BLUE : '#7F1D1D'}`, textAlign: 'center',
        fontFamily: 'Inter', transform: `scale(${0.85 + pop(0.15, 150) * 0.15})`}}>
        <div style={{color: '#94A3B8', fontSize: 34, fontWeight: 700, letterSpacing: 4}}>SHOWER</div>
        <div style={{color: coldK > 0.5 ? '#93C5FD' : '#FCA5A5', fontSize: 190, fontWeight: 800, lineHeight: 1.05}}>{temp}°C</div>
        <svg width={520} height={150} style={{margin: '6px auto 0', display: 'block'}}>
          <path d="M60,135 A210,210 0 0 1 460,135" fill="none" stroke="#1E293B" strokeWidth={30} strokeLinecap="round" />
          <path d="M60,135 A210,210 0 0 1 460,135" fill="none" stroke={coldK > 0.5 ? BLUE : '#EF4444'} strokeWidth={30}
            strokeLinecap="round" strokeDasharray={660} strokeDashoffset={660 * (1 - (1 - coldK * 0.82))} />
          <g transform={`rotate(${-72 + coldK * 144} 260 135)`}>
            <line x1={260} y1={135} x2={260} y2={28} stroke="#fff" strokeWidth={11} strokeLinecap="round" />
          </g>
          <circle cx={260} cy={135} r={22} fill="#E2E8F0" />
        </svg>
        <div style={{color: '#E2E8F0', fontSize: 42, fontWeight: 700, marginTop: 8}}>
          {coldK > 0.5 ? '❄ winter mode: ON' : 'warm and cozy'}
        </div>
      </div>
    </div>
  );
};

const Card: React.FC<{t: number; at: number; y: number; children: React.ReactNode; w?: number}> = ({t, at, y, children, w = 860}) => {
  const pop = usePop(t); const k = pop(at, 170);
  return (
    <div style={{position: 'absolute', left: (1080 - w) / 2, top: y, width: w, padding: '42px 48px', borderRadius: 36,
      background: 'rgba(17,24,39,0.94)', border: `3px solid ${BLUE}`, fontFamily: 'Inter', color: '#E2E8F0',
      opacity: Math.min(1, k * 1.4), transform: `translateY(${(1 - k) * 60}px) scale(${0.9 + k * 0.1})`, boxSizing: 'border-box'}}>
      {children}
    </div>
  );
};

export const Main: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 60;
  const [diveStart, diveEnd] = TL.dive as unknown as [number, number];
  const inDive = t >= diveStart && t < diveEnd;
  const proofK = ss(B.pct - 0.6, B.pct + 1.2, t);
  return (
    <div style={{position: 'absolute', inset: 0, fontFamily: 'Inter'}}>
      <Background t={t} />
      {t < TL.anchor[0] && <Hook t={t} />}
      {t >= TL.anchor[0] && t < diveStart && <Anchor t={t} mode="sensors" />}
      {inDive && <DeepDive dur={Math.round((diveEnd - diveStart) * 60)} frame={f - Math.round(diveStart * 60)} />}
      {/* match-cut back: anchor returns, hero position matched */}
      {t >= diveEnd && t < TL.limits[0] && (
        <>
          <Anchor t={t} mode="proof" scale={0.62} cx={540} cy={760} />
          <Card t={t} at={TL.proof[0] + 0.1} y={1120}>
            <div style={{fontSize: 36, fontWeight: 700, color: '#93C5FD', letterSpacing: 2}}>ONE SMALL STUDY · 14°C · 1 HOUR</div>
            <div style={{fontSize: 150, fontWeight: 800, color: '#fff', lineHeight: 1.1}}>
              +{Math.round(interpolate(proofK, [0, 1], [0, 530], {easing: Easing.out(Easing.cubic)}))}%
            </div>
            <div style={{fontSize: 44, fontWeight: 700}}>noradrenaline</div>
            {[['dopamine', 250], ['metabolic rate', 350]].map(([label, v]) => (
              <div key={label as string} style={{marginTop: 22}}>
                <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 34, fontWeight: 600}}>
                  <span>{label}</span><span>+{Math.round((v as number) * proofK)}%</span>
                </div>
                <div style={{height: 20, background: '#1E293B', borderRadius: 10, marginTop: 8}}>
                  <div style={{height: 20, width: `${((v as number) / 530) * 100 * proofK}%`, background: BLUE, borderRadius: 10}} />
                </div>
              </div>
            ))}
            <div style={{fontSize: 30, color: '#94A3B8', marginTop: 26}}>Šrámek et al. 2000 · plasma levels, head-out immersion</div>
          </Card>
        </>
      )}
      {t >= TL.limits[0] && t < TL.safety[0] && (
        <>
          <Anchor t={t} mode="proof" scale={0.66} cx={540} cy={790} />
          <Card t={t} at={TL.limits[0] + 0.05} y={1180}>
            <div style={{fontSize: 58, fontWeight: 800, color: '#fff'}}>⚠ honest limits</div>
            <div style={{fontSize: 44, fontWeight: 600, marginTop: 18, lineHeight: 1.35}}>
              That was <span style={{color: '#93C5FD', fontWeight: 800}}>10 men</span>, one full hour —<br />not your morning shower.
            </div>
            <div style={{fontSize: 34, color: '#94A3B8', marginTop: 18}}>Mood benefits: still emerging evidence.</div>
          </Card>
        </>
      )}
      {t >= TL.safety[0] && t < TL.cta[0] && (
        <>
          {[['⏱ start brief', '30 seconds is plenty', TL.safety[0] + 0.1],
            ['🌬 breathe slow', 'ride out the gasp reflex', B.never - 0.85],
            ['🚫 never alone', 'not in open water', B.never + 0.05]].map(([h, s, at], i) => (
            <Card key={h as string} t={t} at={at as number} y={640 + i * 300}>
              <div style={{fontSize: 62, fontWeight: 800, color: '#fff'}}>{h}</div>
              <div style={{fontSize: 40, fontWeight: 600, color: '#94A3B8', marginTop: 10}}>{s}</div>
            </Card>
          ))}
        </>
      )}
      {t >= TL.cta[0] && (
        <>
          <Anchor t={t} mode="cta" scale={0.7} cx={540} cy={860} />
          <Card t={t} at={TL.cta[0] + 0.15} y={1300} w={800}>
            <div style={{fontSize: 56, fontWeight: 800, color: '#fff', textAlign: 'center'}}>📩 send this to your<br />cold-shower friend 🧊</div>
          </Card>
        </>
      )}
      <Captions t={t} />
    </div>
  );
};
