import React from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {fontFamily, loadEmbeddedFont} from './fonts';
import captions from './captions.json';
import {T, DIVE_START, DIVE_END} from './timeline';
import {DeepDive, SafetyScene} from './Dive';

loadEmbeddedFont();
const BG = '#0B0E14', BLUE = '#3B82F6', CYAN = '#38BDF8', ICE = '#7DD3FC';
const AMBER = '#F59E0B', GREEN = '#22C55E', GREY = '#8B93A7', WHITE = '#F5F7FB';
const FPS = 60;
const ss = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const win = (t: number, a: number, b: number, fade = 0.22) =>
  ss(a, a + fade, t) * (1 - ss(b - fade, b, t));

const useT = () => useCurrentFrame() / FPS;
const popAt = (f: number, at: number, stiffness = 150) =>
  spring({frame: f - Math.round(at * FPS), fps: FPS, config: {damping: 16, stiffness, mass: 0.7}});

// ---------- background ----------
const Background: React.FC = () => {
  const t = useT();
  const parts = React.useMemo(() => {
    let seed = 1234567; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    return Array.from({length: 90}, () => ({x: rnd() * 1080, y: rnd() * 1920, r: 1 + rnd() * 2.4, s: 6 + rnd() * 22, o: 0.12 + rnd() * 0.4}));
  }, []);
  return (
    <AbsoluteFill style={{background: BG}}>
      <div style={{position: 'absolute', inset: 0,
        background: 'radial-gradient(900px 700px at 50% 42%, rgba(59,130,246,.20), transparent 65%), radial-gradient(1200px 900px at 50% 115%, rgba(56,189,248,.10), transparent 60%)'}} />
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        {parts.map((p, i) => (
          <circle key={i} cx={p.x} cy={((p.y - t * p.s) % 1920 + 1920) % 1920} r={p.r} fill={ICE} opacity={p.o} />
        ))}
      </svg>
      <div style={{position: 'absolute', inset: 0, opacity: 0.05, mixBlendMode: 'overlay'}}>
        <svg width={1080} height={1920}><filter id="gr"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" /></filter>
          <rect width={1080} height={1920} filter="url(#gr)" /></svg>
      </div>
      <div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 340px rgba(0,0,0,.75)'}} />
    </AbsoluteFill>
  );
};

const MicroLabels: React.FC = () => (
  <>
    <div style={{position: 'absolute', left: 44, bottom: 40, fontSize: 21, letterSpacing: 2.5, color: '#4B5263', fontFamily: 'monospace'}}>VALUES ILLUSTRATIVE</div>
    <div style={{position: 'absolute', right: 44, bottom: 40, fontSize: 21, letterSpacing: 2.5, color: '#4B5263', fontFamily: 'monospace'}}>NOT TO SCALE · POLY HAVEN CC0</div>
  </>
);

// ---------- captions (Figma box) ----------
type Cue = {start: number; end: number; words: {text: string; s: number; e: number; hl: boolean}[]};
const Captions: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const cue = (captions as Cue[]).find((c) => t >= c.start - 0.04 && t < c.end + 0.10);
  if (!cue) return null;
  const pop = popAt(f, cue.start, 220);
  const fade = 1 - ss(cue.end + 0.02, cue.end + 0.10, t);
  return (
    <div style={{position: 'absolute', top: 225, left: 0, right: 0, display: 'flex', justifyContent: 'center',
      opacity: fade, transform: `translateY(${(1 - pop) * 18}px) scale(${0.96 + pop * 0.04})`}}>
      <div style={{display: 'flex', gap: 18, alignItems: 'center'}}>
        {cue.words.map((w, i) => {
          const spoken = t >= w.s;
          const hlPop = w.hl ? popAt(f, w.s, 260) : 0;
          return (
            <span key={i} style={{position: 'relative', fontSize: 64, fontWeight: 800, color: WHITE,
              opacity: spoken ? 1 : 0.42, padding: w.hl ? '4px 16px' : '4px 2px',
              border: w.hl ? `3px solid ${BLUE}` : '3px solid transparent',
              transform: `scale(${w.hl ? 0.9 + hlPop * 0.1 : 1})`, display: 'inline-block'}}>
              {w.text}
              {w.hl && [[-7, -7], ['calc(100% - 5px)', -7], [-7, 'calc(100% - 5px)'], ['calc(100% - 5px)', 'calc(100% - 5px)']].map((pos, j) => (
                <span key={j} style={{position: 'absolute', left: pos[0] as any, top: pos[1] as any, width: 12, height: 12,
                  background: BG, border: `3px solid ${BLUE}`, opacity: hlPop}} />
              ))}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ---------- drawn body silhouette (prone, arm forward) ----------
const BodySilhouette: React.FC<{x: number; y: number; ang: number; scale?: number; stroke?: string; armSwing?: number}> =
  ({x, y, ang, scale = 1, stroke = '#c98d64', armSwing = 0}) => (
    <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${scale})`}>
      {/* legs */}
      <path d="M-120 6 L-300 26" stroke="#4C7BD9" strokeWidth={52} strokeLinecap="round" fill="none" />
      <path d="M-120 6 L-300 26" stroke="#17213A" strokeWidth={44} strokeLinecap="round" fill="none" />
      <path d="M-118 26 L-292 62" stroke="#4C7BD9" strokeWidth={48} strokeLinecap="round" fill="none" />
      <path d="M-118 26 L-292 62" stroke="#131c30" strokeWidth={40} strokeLinecap="round" fill="none" />
      {/* torso = hull */}
      <path d="M-150 0 L130 -14" stroke="#4C7BD9" strokeWidth={104} strokeLinecap="round" fill="none" />
      <path d="M-150 0 L130 -14" stroke="#0e7490" strokeWidth={94} strokeLinecap="round" fill="none" />
      <path d="M-40 -38 L90 -48" stroke="#155e75" strokeWidth={30} strokeLinecap="round" fill="none" />
      <path d="M-130 26 L120 12" stroke={CYAN} strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.8} />
      {/* arm forward */}
      <g transform={`rotate(${armSwing} 120 -20)`}>
        <path d="M115 8 L325 2" stroke={stroke} strokeWidth={38} strokeLinecap="round" fill="none" />
        <circle cx={338} cy={2} r={23} fill={stroke} />
      </g>
      {/* trailing arm */}
      <path d="M105 18 L-40 78" stroke={stroke} strokeWidth={36} strokeLinecap="round" fill="none" opacity={0.9} />
      {/* head */}
      <circle cx={208} cy={-72} r={62} fill={stroke} />
      <path d="M150 -120 A62 62 0 0 1 266 -100 L208 -72 Z" fill="#2a1c12" /><circle cx={236} cy={-66} r={7} fill="#1c1410" />
    </g>
  );

const LabelPill: React.FC<{x: number; y: number; title: string; sub?: string; op: number; color?: string}> =
  ({x, y, title, sub, op, color = BLUE}) => (
    <g opacity={op}>
      <rect x={x - 168} y={y - 46} width={336} height={sub ? 104 : 76} rx={18}
        fill="rgba(13,18,28,.92)" stroke={color} strokeWidth={2.5} />
      <text x={x} y={y + (sub ? -2 : 12)} textAnchor="middle" fontSize={37} fontWeight={800} fill={WHITE} letterSpacing={1}>{title}</text>
      {sub ? <text x={x} y={y + 38} textAnchor="middle" fontSize={24} fill={GREY} fontFamily="monospace">{sub}</text> : null}
    </g>
  );

// ---------- anchor diagram: wave cross-section + body planing ----------
const Anchor: React.FC<{labels: number; slopeGlow: number; pull: number; lift: number; zoom?: number; cy?: number}> =
  ({labels, slopeGlow, pull, lift, zoom = 1, cy = 1080}) => {
    const t = useT();
    const bob = Math.sin(t * 2.1) * 7;
    const foam = Array.from({length: 26}, (_, i) => {
      const k = i / 25; const x = 120 + k * 300; const y = 700 - Math.sin(k * Math.PI * 0.62) * 330 + Math.sin(t * 3 + i) * 6;
      return {x, y, r: 7 + ((i * 37) % 13)};
    });
    return (
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="waveGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1d5fb8" /><stop offset="55%" stopColor="#123f86" /><stop offset="100%" stopColor="#0a2350" />
          </linearGradient>
          <linearGradient id="faceGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38BDF8" /><stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
        </defs>
        <g transform={`translate(540 ${cy}) scale(${zoom}) translate(-540 -1080)`}>
          {/* wave body */}
          <path d="M60 1560 L60 980 C120 640 300 430 470 470 C620 505 700 760 820 1010 C900 1175 990 1250 1040 1270 L1040 1560 Z"
            fill="url(#waveGrad)" opacity={0.96} />
          {/* scan grid inside wave */}
          {Array.from({length: 9}, (_, i) => (
            <path key={i} d={`M${140 + i * 105} 1560 L${140 + i * 105} ${760 + i * 62}`} stroke={ICE} strokeWidth={1.6} opacity={0.16} />
          ))}
          {/* wave face slope highlight */}
          <path d="M470 470 C620 505 700 760 820 1010" fill="none" stroke="url(#faceGrad)"
            strokeWidth={16 + slopeGlow * 12} strokeLinecap="round" opacity={0.55 + slopeGlow * 0.45} />
          <path d="M470 470 C620 505 700 760 820 1010" fill="none" stroke="#EAF6FF" strokeWidth={4}
            strokeLinecap="round" opacity={0.9} strokeDasharray="3 26" strokeDashoffset={-t * 130} />
          {/* foam crest */}
          {foam.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#EAF6FF" opacity={0.75} />)}
          {/* flow streaks under body */}
          {Array.from({length: 7}, (_, i) => {
            const yy = 905 + i * 46; const off = ((t * 340 + i * 150) % 520);
            return <path key={i} d={`M${430 + off} ${yy + off * 0.42} l64 27`} stroke={ICE} strokeWidth={6}
              strokeLinecap="round" opacity={0.55} />;
          })}
          {/* body planing on face */}
          <BodySilhouette x={585} y={735 + bob} ang={31} scale={0.92} />
          {/* pull arrow [???] / gravity */}
          <g opacity={pull}>
            <path d="M760 560 L905 800" stroke={AMBER} strokeWidth={15} strokeLinecap="round" />
            <path d="M905 800 L838 788 L880 724 Z" fill={AMBER} />
          </g>
          {/* lift arrows */}
          <g opacity={lift}>
            {[600, 700].map((x, i) => (
              <g key={i}>
                <path d={`M${x} 1010 L${x - 26} 880`} stroke={GREEN} strokeWidth={12} strokeLinecap="round" />
                <path d={`M${x - 26} 880 L${x - 66} 938 L${x + 8} 942 Z`} fill={GREEN} />
              </g>
            ))}
          </g>
          {/* labels + leader lines */}
          <g opacity={labels}>
            <path d="M330 560 L452 520" stroke={BLUE} strokeWidth={3.5} />
            <LabelPill x={300} y={545} title="WAVE FACE" sub="moving slope" op={labels} />
            <path d="M690 730 L800 825" stroke={BLUE} strokeWidth={3.5} />
            <LabelPill x={812} y={888} title="BODY = HULL" sub="stiff · planing" op={labels} />
            <path d="M845 945 L875 1015" stroke={BLUE} strokeWidth={3.5} />
            <LabelPill x={838} y={1072} title="ARM FORWARD" sub="steers the hull" op={labels} />
          </g>
          {/* sand shore strip */}
          <path d="M60 1560 L1040 1560 L1040 1640 C760 1590 340 1590 60 1640 Z" fill="#6d5c40" opacity={0.85} />
          <text x={540} y={1618} textAnchor="middle" fontSize={27} fill="#E8DCC2" fontFamily="monospace" letterSpacing={3}>BEACH SAND · SHORE</text>
        </g>
      </svg>
    );
  };

// ---------- wave gauge UI ----------
const Gauge: React.FC<{op: number; speedKmh: number; slopeDeg: number}> = ({op, speedKmh, slopeDeg}) => {
  const ang = -120 + clamp01(speedKmh / 20) * 240;
  return (
    <div style={{position: 'absolute', right: 56, top: 448, width: 262, opacity: op,
      background: 'rgba(12,16,26,.92)', border: '1.5px solid #263048', borderRadius: 22, padding: '20px 22px'}}>
      <div style={{fontSize: 20, letterSpacing: 2.5, color: GREY, fontFamily: 'monospace'}}>WAVE GAUGE</div>
      <svg width={218} height={145} viewBox="0 0 256 170">
        <path d="M28 150 A105 105 0 0 1 228 150" fill="none" stroke="#263048" strokeWidth={16} strokeLinecap="round" />
        <path d="M28 150 A105 105 0 0 1 228 150" fill="none" stroke={BLUE} strokeWidth={16} strokeLinecap="round"
          strokeDasharray={`${clamp01(speedKmh / 20) * 330} 330`} />
        <g transform={`rotate(${ang} 128 150)`}>
          <path d="M128 150 L128 62" stroke={WHITE} strokeWidth={7} strokeLinecap="round" />
        </g>
        <circle cx={128} cy={150} r={13} fill={WHITE} />
      </svg>
      <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: 'monospace', fontSize: 24, color: GREY}}>
        <span>FACE 1.0 m</span><span style={{color: ICE}}>{Math.round(slopeDeg)}°</span>
      </div>
      <div style={{fontSize: 46, fontWeight: 800, color: WHITE, fontVariantNumeric: 'tabular-nums'}}>
        {Math.round(speedKmh)}<span style={{fontSize: 25, color: CYAN}}> km/h</span>
      </div>
    </div>
  );
};

const Card: React.FC<{x?: number; y: number; w?: number; op: number; pop: number; accent?: string; children: React.ReactNode}> =
  ({x = 90, y, w = 900, op, pop, accent = '#263048', children}) => (
    <div style={{position: 'absolute', left: x, top: y, width: w, opacity: op,
      transform: `translateY(${(1 - pop) * 30}px) scale(${0.94 + pop * 0.06})`,
      background: 'rgba(12,16,26,.94)', border: `1.5px solid ${accent}`, borderRadius: 22, padding: '26px 32px'}}>
      {children}
    </div>
  );
const CardLabel: React.FC<{children: React.ReactNode; color?: string}> = ({children, color = GREY}) => (
  <div style={{fontSize: 21, letterSpacing: 2.5, color, fontFamily: 'monospace'}}>{children}</div>
);

// ---------- comparison: swimmer vs bodysurfer ----------
const Comparison: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const op = win(t, T.swim - 0.15, T.catch - 0.05);
  const pop1 = popAt(f, T.swim - 0.1); const pop2 = popAt(f, T.swim + 0.55);
  const swing = Math.sin(t * 7) * 55;
  return (
    <>
      <Card y={500} op={op} pop={pop1} accent="#7a3b12">
        <CardLabel color={AMBER}>SWIMMER · FLAT WATER</CardLabel>
        <svg width={836} height={300} viewBox="0 0 836 300">
          <path d="M20 205 C160 175 300 235 440 205 C580 175 700 235 816 205 L816 300 L20 300 Z" fill="#123f86" opacity={0.9} />
          <BodySilhouette x={400} y={150} ang={4} scale={0.78} armSwing={swing} />
          {[0, 1, 2].map((i) => (
            <g key={i} opacity={0.9}>
              <path d={`M${700 - i * 8} ${105 + i * 52} L${596 - i * 8} ${105 + i * 52}`} stroke="#EF4444" strokeWidth={11} strokeLinecap="round" />
              <path d={`M${596 - i * 8} ${105 + i * 52} l44 -20 l0 40 Z`} fill="#EF4444" />
            </g>
          ))}
          <text x={742} y={78} textAnchor="middle" fontSize={34} fontWeight={800} fill="#EF4444">DRAG</text>
        </svg>
        <div style={{fontSize: 40, fontWeight: 800, color: WHITE}}>You are the engine. Every stroke fights drag.</div>
      </Card>
      <Card y={1130} op={op} pop={pop2} accent={BLUE}>
        <CardLabel color={CYAN}>BODYSURFER · ON THE WAVE</CardLabel>
        <svg width={836} height={300} viewBox="0 0 836 300">
          <path d="M20 300 L20 190 C120 60 300 30 430 80 C560 130 640 220 816 245 L816 300 Z" fill="#1450a0" />
          <path d="M430 80 C560 130 640 220 760 240" fill="none" stroke={ICE} strokeWidth={9} strokeLinecap="round" />
          <BodySilhouette x={470} y={118} ang={24} scale={0.72} />
          {/* crossed-out surfboard: no board */}
          <g transform="translate(150 205) rotate(-14)">
            <ellipse cx={0} cy={0} rx={118} ry={30} fill="none" stroke={GREY} strokeWidth={8} />
            <path d="M-105 42 L105 -42" stroke="#EF4444" strokeWidth={13} strokeLinecap="round" />
          </g>
          <text x={150} y={292} textAnchor="middle" fontSize={32} fontWeight={800} fill={WHITE}>NO BOARD</text>
        </svg>
        <div style={{fontSize: 40, fontWeight: 800, color: WHITE}}>The wave is the engine. Your body is the hull.</div>
      </Card>
    </>
  );
};

export const Video: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const inDive = t >= DIVE_START && t < DIVE_END;
  const inSafety = t >= T.safe - 0.05 && t < T.send + 1.15;

  const hookOp = win(t, 0, T.swim - 0.15);
  const anchor2Op = win(t, T.catch - 0.05, T.face + 0.1);
  const slopeOp = win(t, T.face, T.twist - 0.35);
  const twistOp = win(t, T.twist - 0.4, DIVE_START);
  const proofOp = win(t, DIVE_END - 0.05, T.safe - 0.05);
  const ctaOp = win(t, T.send + 1.05, 30, 0.3);

  const gaugeSpeed = interpolate(t, [T.drop, T.sixteen + 0.6], [0, 16], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const slopeDeg = interpolate(t, [T.face, T.slope + 0.5], [8, 24], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{fontFamily, background: BG, color: WHITE, overflow: 'hidden'}}>
      <Background />

      {/* HOOK: anchor + gauge, open loop */}
      <div style={{opacity: hookOp}}>
        <Anchor labels={ss(1.2, 1.7, t)} slopeGlow={0.3} pull={0} lift={0} zoom={1.02} />
        <Gauge op={ss(0.7, 1.1, t)} speedKmh={interpolate(t, [0.8, 3.6], [0, 9], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} slopeDeg={14} />
        <Card y={1420} op={ss(T.engine - 0.5, T.engine, t)} pop={popAt(f, T.engine - 0.5)} accent={BLUE}>
          <CardLabel color={CYAN}>HIDDEN ENGINE</CardLabel>
          <div style={{fontSize: 46, fontWeight: 800}}>Something pulls you. Wait for it…</div>
        </Card>
      </div>

      <Comparison />

      {/* ANCHOR RETURN: catch / hull / arm */}
      <div style={{opacity: anchor2Op}}>
        <Anchor labels={ss(T.hull - 0.6, T.hull, t)} slopeGlow={0.45} pull={0} lift={0} />
        <Gauge op={1} speedKmh={interpolate(t, [T.catch, T.hull + 0.8], [3, 11], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} slopeDeg={18} />
      </div>

      {/* SLOPE + [???] pull */}
      <div style={{opacity: slopeOp}}>
        <Anchor labels={1} slopeGlow={ss(T.face, T.slope, t)} pull={ss(T.something - 0.15, T.something + 0.35, t)} lift={0} zoom={1.13} cy={1120} />
        <Gauge op={1} speedKmh={11} slopeDeg={slopeDeg} />
        <Card y={1460} op={ss(T.slope - 0.2, T.slope + 0.3, t)} pop={popAt(f, T.slope - 0.2)} accent={AMBER}>
          <CardLabel color={AMBER}>MOVING SLOPE</CardLabel>
          <div style={{fontSize: 46, fontWeight: 800}}>[???] pulls you down it.</div>
        </Card>
      </div>

      {/* TWIST pattern interrupt */}
      <div style={{opacity: twistOp}}>
        <div style={{transform: `scale(${1 + ss(T.twist - 0.4, T.twist + 0.25, t) * 0.10})`, transformOrigin: '50% 58%'}}>
          <Anchor labels={0} slopeGlow={1} pull={1} lift={0} zoom={1.22} cy={1180} />
        </div>
        <Card y={520} op={1} pop={popAt(f, T.twist - 0.35, 220)} accent={AMBER}>
          <CardLabel color={AMBER}>THE TWIST</CardLabel>
          <div style={{fontSize: 72, fontWeight: 800, letterSpacing: -1}}>That [???] is…</div>
          <div style={{fontSize: 30, color: GREY}}>revealed in the dive ↓</div>
        </Card>
      </div>

      {/* 3D DEEP DIVE */}
      {inDive ? (
        <Sequence from={Math.round(DIVE_START * FPS)} durationInFrames={Math.round((DIVE_END - DIVE_START) * FPS)}>
          <DeepDive dur={Math.round((DIVE_END - DIVE_START) * FPS)} />
        </Sequence>
      ) : null}

      {/* PROOF + WORK: match-cut back to anchor */}
      <div style={{opacity: proofOp}}>
        <Anchor labels={1} slopeGlow={0.8} pull={0.85} lift={ss(DIVE_END + 0.2, DIVE_END + 0.8, t)} />
        <Gauge op={1} speedKmh={16} slopeDeg={24} />
        <Card y={1400} op={1} pop={popAt(f, DIVE_END)} accent={GREEN}>
          <CardLabel color={GREEN}>PROOF · v = √(2gh)</CardLabel>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <div style={{fontSize: 38, fontWeight: 700, lineHeight: 1.3}}>
              Drop 1.0 m → ≈16 km/h<br />
              <span style={{color: GREY, fontSize: 30}}>before drag · planing lift holds you up</span>
            </div>
            <div style={{fontSize: 84, fontWeight: 800, letterSpacing: -3}}>16<span style={{fontSize: 32, color: CYAN}}> km/h</span></div>
          </div>
          <div style={{marginTop: 16, height: 20, borderRadius: 10, background: '#1c2438', overflow: 'hidden'}}>
            <div style={{height: '100%', width: `${ss(DIVE_END + 0.2, DIVE_END + 1.2, t) * 80}%`, background: GREEN, borderRadius: 10}} />
          </div>
          <div style={{fontSize: 24, color: GREY, fontFamily: 'monospace', marginTop: 8}}>g·sinθ downslope · the wave does the work</div>
        </Card>
      </div>

      {/* SAFETY: Poly Haven lifebuoy */}
      {inSafety ? (
        <Sequence from={Math.round((T.safe - 0.05) * FPS)} durationInFrames={Math.round((T.send + 1.2 - T.safe) * FPS)}>
          <SafetyScene dur={Math.round((T.send + 1.2 - T.safe) * FPS)} />
        </Sequence>
      ) : null}

      {/* CTA + LOOP */}
      <div style={{opacity: ctaOp}}>
        <Anchor labels={ss(T.loop, T.loop + 0.6, t)} slopeGlow={0.6} pull={0.5} lift={0.6} zoom={1.04} />
        <Card y={1410} op={1} pop={popAt(f, T.send + 1.05)} accent={BLUE}>
          <CardLabel color={CYAN}>SEND THIS</CardLabel>
          <div style={{fontSize: 50, fontWeight: 800, lineHeight: 1.25}}>Send this to a swimmer who needs a wave.</div>
          <div style={{fontSize: 30, color: GREY, marginTop: 8}}>…because why is bodysurfing better than swimming?</div>
        </Card>
      </div>

      <MicroLabels />
      <Captions />
    </AbsoluteFill>
  );
};
