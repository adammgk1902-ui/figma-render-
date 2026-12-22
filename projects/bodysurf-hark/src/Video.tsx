import React from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Inter';
import captions from './captions.json';
import {T, DIVE_START, DIVE_END} from './timeline';
import {Dive} from './Dive';

const {fontFamily} = loadFont('normal', {weights: ['400', '600', '700', '800']});
const BLUE = '#3B82F6';
const CYAN = '#38BDF8';
const ICE = '#7DD3FC';
const ORANGE = '#F97316';
const GREY = '#8B93A7';
const WHITE = '#F5F7FB';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
const ss = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const eout = (k: number) => 1 - Math.pow(1 - k, 3);
const win = (t: number, a: number, b: number, fade = 0.28) =>
  ss(a, a + fade, t) * (1 - ss(b - fade, b, t));
const rng = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

/* ---------------- background ---------------- */
const Background: React.FC<{t: number}> = ({t}) => {
  const parts = React.useMemo(() => {
    const r = rng(4242);
    return Array.from({length: 90}, () => ({x: r() * 1080, y: r() * 1920, s: 1 + r() * 2.6, v: 6 + r() * 16, o: 0.12 + r() * 0.4}));
  }, []);
  return (
    <AbsoluteFill style={{background: '#0B0E14', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 900px 700px at 50% 46%, rgba(59,130,246,0.14), rgba(11,14,20,0) 70%)'}} />
      {parts.map((p, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: p.x + Math.sin(t * 0.4 + i) * 12,
            top: ((p.y - t * p.v) % 1920 + 1920) % 1920,
            width: p.s,
            height: p.s,
            borderRadius: '50%',
            background: ICE,
            opacity: p.o,
          }}
        />
      ))}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: 0.05}}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" />
        </filter>
        <rect width={1080} height={1920} filter="url(#grain)" />
      </svg>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 120% 90% at 50% 50%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.5) 100%)'}} />
    </AbsoluteFill>
  );
};

const MicroLabels: React.FC<{source: string}> = ({source}) => (
  <>
    <div style={{position: 'absolute', left: 44, bottom: 40, fontFamily: MONO, fontSize: 21, letterSpacing: 2.5, color: '#4B5263'}}>VALUES ILLUSTRATIVE</div>
    <div style={{position: 'absolute', right: 44, bottom: 40, fontFamily: MONO, fontSize: 21, letterSpacing: 2.5, color: '#4B5263', textAlign: 'right'}}>{source}</div>
    {[
      [36, 36, '0 0'],
      [1044, 36, '100% 0'],
      [36, 1884, '0 100%'],
      [1044, 1884, '100% 100%'],
    ].map(([x, y], i) => (
      <div key={i} style={{position: 'absolute', left: x as number, top: y as number, width: 26, height: 26, borderColor: '#263048', borderStyle: 'solid', borderWidth: 0, borderTopWidth: i < 2 ? 2 : 0, borderBottomWidth: i >= 2 ? 2 : 0, borderLeftWidth: i % 2 === 0 ? 2 : 0, borderRightWidth: i % 2 === 1 ? 2 : 0, transform: `translate(${i % 2 ? -100 : 0}%, ${i >= 2 ? -100 : 0}%)`}} />
    ))}
  </>
);

/* ---------------- anchor diagram (one SVG, local coords 900x760) ---------------- */
type AnchorProps = {
  t: number;
  inv: number;
  labels: {wave: number; hull: number; arm: number};
  gravity: number; // 0 hidden [???], 1 revealed
  mystery: number;
  slope: number;
  flow: number;
};
const Anchor: React.FC<AnchorProps> = ({t, inv, labels, gravity, mystery, slope, flow}) => {
  const dash = -t * 90;
  const labelCard = (x: number, y: number, title: string, sub: string, o: number, anchorEnd = false) => (
    <g opacity={o} transform={`translate(${x},${y}) scale(${inv})`}>
      <rect x={anchorEnd ? -252 : 0} y={-34} width={252} height={68} rx={14} fill="rgba(13,18,28,0.92)" stroke="#263048" strokeWidth={1.5} />
      <text x={anchorEnd ? -232 : 20} y={-2} fill={WHITE} fontSize={27} fontWeight={700} fontFamily="Inter, sans-serif" letterSpacing={1}>{title}</text>
      <text x={anchorEnd ? -232 : 20} y={24} fill={GREY} fontSize={19} fontFamily={MONO}>{sub}</text>
    </g>
  );
  const leader = (x1: number, y1: number, x2: number, y2: number, o: number) => (
    <g opacity={o}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={BLUE} strokeWidth={2.4 * inv} strokeDasharray={`${7 * inv} ${6 * inv}`} />
      <circle cx={x2} cy={y2} r={6 * inv} fill={BLUE} />
    </g>
  );
  // body center on face, angle 33deg
  const bx = 632;
  const by = 412;
  const bodyPaths: {d: string; w: number}[] = [
    {d: 'M -150 2 L 98 -8', w: 47}, // torso
    {d: 'M -148 0 L -238 -30', w: 30}, // leg up
    {d: 'M -148 6 L -234 24', w: 30}, // leg down
    {d: 'M 82 12 L 222 38', w: 24}, // arm forward, below head
    {d: 'M 78 -18 L -34 -48', w: 22}, // arm back along body
  ];
  return (
    <svg width={900} height={760} viewBox="0 0 900 760" style={{overflow: 'visible'}}>
      <defs>
        <linearGradient id="waveFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1d5f96" />
          <stop offset="45%" stopColor="#123f6b" />
          <stop offset="100%" stopColor="#0a2748" />
        </linearGradient>
        <linearGradient id="bodyFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c2c50" />
          <stop offset="100%" stopColor="#0E1424" />
        </linearGradient>
        <clipPath id="waveClip">
          <path d="M70 720 C85 430 150 190 330 82 C460 5 605 72 602 188 C600 258 538 302 476 282 C545 335 645 485 868 562 L868 720 Z" />
        </clipPath>
        <filter id="soft" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      {/* glow copy */}
      <path d="M70 720 C85 430 150 190 330 82 C460 5 605 72 602 188 C600 258 538 302 476 282 C545 335 645 485 868 562 L868 720 Z" fill="#1d5f96" opacity={0.5} filter="url(#soft)" />
      {/* wave body */}
      <path d="M70 720 C85 430 150 190 330 82 C460 5 605 72 602 188 C600 258 538 302 476 282 C545 335 645 485 868 562 L868 720 Z" fill="url(#waveFill)" stroke="#4C7BD9" strokeWidth={3.5 * inv} />
      {/* scan grid clipped */}
      <g clipPath="url(#waveClip)" opacity={0.32}>
        {Array.from({length: 30}, (_, i) => (
          <line key={'v' + i} x1={i * 30} y1={0} x2={i * 30} y2={760} stroke="#7DD3FC" strokeWidth={1} />
        ))}
        {Array.from({length: 26}, (_, i) => (
          <line key={'h' + i} x1={0} y1={i * 30} x2={900} y2={i * 30} stroke="#7DD3FC" strokeWidth={1} />
        ))}
        <rect x={((t * 130) % 1100) - 160} y={0} width={90} height={760} fill="rgba(125,211,252,0.13)" />
      </g>
      {/* curl detail */}
      <path d="M165 330 C180 195 300 100 425 108 C525 115 575 180 545 248 C522 300 452 308 420 262 C395 226 420 178 472 172" fill="none" stroke={ICE} strokeWidth={6 * inv} strokeLinecap="round" opacity={0.9} />
      <path d="M235 340 C252 240 340 168 432 172 C500 175 535 220 512 264 C495 296 448 300 428 268" fill="none" stroke={CYAN} strokeWidth={4 * inv} strokeLinecap="round" opacity={0.65} />
      <path d="M310 330 C330 262 390 222 448 226 C492 229 512 258 496 284" fill="none" stroke="#FFFFFF" strokeWidth={3 * inv} strokeLinecap="round" opacity={0.55} />
      {/* foam at lip */}
      {Array.from({length: 26}, (_, i) => {
        const r = rng(900 + i)();
        const a = (i / 26) * Math.PI * 1.2;
        return <circle key={i} cx={545 + Math.cos(a) * (30 + r * 44)} cy={252 + Math.sin(a) * (24 + r * 32)} r={3 + r * 7} fill="#DBEAFE" opacity={0.5 + r * 0.5} />;
      })}
      {/* face rim */}
      <path d="M505 268 C575 390 705 510 868 562" fill="none" stroke={ICE} strokeWidth={6 * inv} strokeLinecap="round" />
      <path d="M505 268 C575 390 705 510 868 562" fill="none" stroke="#FFFFFF" strokeWidth={2 * inv} strokeLinecap="round" opacity={0.8} />
      {/* energy flow lines down the face */}
      <g opacity={flow}>
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d={`M ${492 + i * 14} ${300 + i * 28} C ${575 + i * 16} ${375 + i * 30} ${705 + i * 14} ${505 + i * 22} ${845} ${548 + i * 16}`}
            fill="none"
            stroke={i % 2 ? CYAN : ICE}
            strokeWidth={3.4 * inv}
            strokeLinecap="round"
            strokeDasharray={`${26 * inv} ${20 * inv}`}
            strokeDashoffset={dash - i * 14}
            opacity={0.75}
          />
        ))}
      </g>
      {/* trough water line */}
      <path d="M60 720 C300 690 620 700 880 672" fill="none" stroke={CYAN} strokeWidth={3 * inv} opacity={0.55} strokeDasharray={`${18 * inv} ${14 * inv}`} strokeDashoffset={dash * 0.6} />

      {/* slope angle */}
      <g opacity={slope}>
        <line x1={470} y1={560} x2={820} y2={560} stroke={GREY} strokeWidth={2 * inv} strokeDasharray={`${8 * inv} ${7 * inv}`} />
        <path d="M700 560 A 230 230 0 0 0 663 432" fill="none" stroke={ORANGE} strokeWidth={3.4 * inv} />
        <text x={712} y={512} fill={ORANGE} fontSize={34 * inv} fontWeight={700} fontFamily="Inter, sans-serif">θ</text>
      </g>

      {/* gravity / mystery arrow from body */}
      <g opacity={Math.max(gravity, mystery)}>
        <line x1={bx} y1={by + 26} x2={bx} y2={by + 26 + 128 * Math.max(gravity, mystery)} stroke={gravity > 0.5 ? ORANGE : ICE} strokeWidth={7 * inv} strokeLinecap="round" />
        <path d={`M ${bx - 17 * inv} ${by + 128} L ${bx} ${by + 160} L ${bx + 17 * inv} ${by + 128} Z`} fill={gravity > 0.5 ? ORANGE : ICE} opacity={Math.max(gravity, mystery)} />
        {/* downslope component */}
        <line x1={bx} y1={by + 30} x2={bx + 118 * gravity} y2={by + 30 + 76 * gravity} stroke={ORANGE} strokeWidth={6 * inv} strokeLinecap="round" opacity={gravity} />
        <path d={`M ${bx + 92} ${by + 108} L ${bx + 126} ${by + 112} L ${bx + 108} ${by + 82} Z`} fill={ORANGE} opacity={gravity} />
      </g>

      {/* body silhouette: union-stroke rim */}
      <g transform={`translate(${bx},${by}) rotate(30)`}>
        <g filter="url(#soft)" opacity={0.75} stroke="#4C7BD9" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {bodyPaths.map((p, i) => (
            <path key={i} d={p.d} strokeWidth={p.w + 10} />
          ))}
          <circle cx={140} cy={-30} r={38} fill="#4C7BD9" stroke="none" />
        </g>
        <g stroke="#4C7BD9" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {bodyPaths.map((p, i) => (
            <path key={i} d={p.d} strokeWidth={p.w + 7} />
          ))}
        </g>
        <g stroke="url(#bodyFill)" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {bodyPaths.map((p, i) => (
            <path key={i} d={p.d} strokeWidth={p.w} />
          ))}
        </g>
        <circle cx={140} cy={-30} r={36} fill="#4C7BD9" />
        <circle cx={140} cy={-30} r={32} fill="url(#bodyFill)" />
        {/* planing spray under chest */}
        {Array.from({length: 16}, (_, i) => {
          const u = ((i * 0.173 + t * 0.55) % 1);
          return <circle key={i} cx={150 - u * 260} cy={34 + u * 42 + Math.sin(i * 7) * 7} r={3.5 + u * 6} fill="#DBEAFE" opacity={(1 - u) * 0.85} />;
        })}
      </g>

      {/* labels */}
      {leader(330, 486, 528, 372, labels.wave)}
      {labelCard(74, 486, 'WAVE FACE', 'moving slope', labels.wave)}
      {leader(742, 238, 648, 352, labels.hull)}
      {labelCard(742, 212, 'BODY = HULL', 'stiff, planing', labels.hull, true)}
      {leader(726, 648, 792, 520, labels.arm)}
      {labelCard(726, 676, 'ARM FORWARD', 'steers the trim', labels.arm, true)}
      {/* mystery / gravity tag */}
      <g opacity={mystery} transform={`translate(${bx + 44},${by + 150}) scale(${inv})`}>
        <rect x={0} y={-32} width={150} height={64} rx={14} fill="rgba(13,18,28,0.94)" stroke={BLUE} strokeWidth={2.5} />
        <text x={75} y={12} textAnchor="middle" fill={WHITE} fontSize={34} fontWeight={800} fontFamily="Inter, sans-serif">[???]</text>
      </g>
      <g opacity={gravity} transform={`translate(${bx + 44},${by + 150}) scale(${inv})`}>
        <rect x={0} y={-32} width={216} height={64} rx={14} fill="rgba(13,18,28,0.94)" stroke={ORANGE} strokeWidth={2.5} />
        <text x={108} y={12} textAnchor="middle" fill={ORANGE} fontSize={32} fontWeight={800} fontFamily="Inter, sans-serif" letterSpacing={1}>GRAVITY</text>
      </g>
    </svg>
  );
};

/* ---------------- cards ---------------- */
const Card: React.FC<{x: number; y: number; w: number; h: number; o: number; pop: number; accent?: boolean; children: React.ReactNode}> = ({x, y, w, h, o, pop, accent, children}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      opacity: o,
      transform: `translateY(${(1 - pop) * 30}px) scale(${0.94 + pop * 0.06})`,
      background: 'rgba(12,16,26,0.96)',
      border: `1.5px solid ${accent ? BLUE : '#263048'}`,
      borderRadius: 22,
      padding: '26px 32px',
      boxSizing: 'border-box',
      fontFamily: fontFamily,
    }}
  >
    {children}
  </div>
);
const MonoLabel: React.FC<{children: React.ReactNode; color?: string}> = ({children, color}) => (
  <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 2.5, color: color ?? GREY, textTransform: 'uppercase'}}>{children}</div>
);
const Bar: React.FC<{label: string; value: string; frac: number; color: string; k: number}> = ({label, value, frac, color, k}) => (
  <div style={{marginTop: 16}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
      <span style={{color: WHITE, fontSize: 27, fontWeight: 600}}>{label}</span>
      <span style={{color, fontSize: 30, fontWeight: 800, fontVariantNumeric: 'tabular-nums'}}>{value}</span>
    </div>
    <div style={{height: 16, borderRadius: 8, background: '#1a2236', marginTop: 8, overflow: 'hidden'}}>
      <div style={{height: '100%', width: `${Math.min(1, frac) * eout(k) * 100}%`, background: color, borderRadius: 8}} />
    </div>
  </div>
);

/* swimmer silhouette row for comparison card */
const Swimmer: React.FC<{t: number}> = ({t}) => {
  const a1 = Math.sin(t * 5.2) * 52;
  const a2 = Math.sin(t * 5.2 + Math.PI) * 52;
  const kick = Math.sin(t * 9) * 14;
  const paths = ['M -145 2 L 88 -4', `M -145 0 L ${-228} ${-26 + kick}`, `M -145 6 L ${-224} ${26 - kick}`];
  return (
    <svg width={560} height={210} viewBox="-280 -105 560 210" style={{overflow: 'visible'}}>
      <path d="M -260 44 C -120 30 120 52 260 38" fill="none" stroke={CYAN} strokeWidth={4} strokeDasharray="16 12" strokeDashoffset={-t * 70} opacity={0.7} />
      <g stroke="#4C7BD9" strokeLinecap="round" fill="none">
        {paths.map((d, i) => (
          <path key={i} d={d} strokeWidth={40} />
        ))}
        <path d={`M 78 -6 L ${78 + 105 * Math.cos((a1 * Math.PI) / 180)} ${-6 + 105 * Math.sin((a1 * Math.PI) / 180)}`} strokeWidth={30} />
        <path d={`M 78 8 L ${78 + 105 * Math.cos((a2 * Math.PI) / 180)} ${8 + 105 * Math.sin((a2 * Math.PI) / 180)}`} strokeWidth={30} opacity={0.75} />
      </g>
      <g stroke="#17213A" strokeLinecap="round" fill="none">
        {paths.map((d, i) => (
          <path key={i} d={d} strokeWidth={32} />
        ))}
        <path d={`M 78 -6 L ${78 + 105 * Math.cos((a1 * Math.PI) / 180)} ${-6 + 105 * Math.sin((a1 * Math.PI) / 180)}`} strokeWidth={23} />
        <path d={`M 78 8 L ${78 + 105 * Math.cos((a2 * Math.PI) / 180)} ${8 + 105 * Math.sin((a2 * Math.PI) / 180)}`} strokeWidth={23} opacity={0.8} />
      </g>
      <circle cx={128} cy={-10} r={30} fill="#4C7BD9" />
      <circle cx={128} cy={-10} r={26} fill="#17213A" />
      {/* drag arrows */}
      {[0, 1, 2].map((i) => (
        <g key={i} opacity={0.9}>
          <line x1={238} y1={-34 + i * 34} x2={168} y2={-34 + i * 34} stroke={ORANGE} strokeWidth={6} strokeLinecap="round" />
          <path d={`M 186 ${-46 + i * 34} L 160 ${-34 + i * 34} L 186 ${-22 + i * 34} Z`} fill={ORANGE} />
        </g>
      ))}
    </svg>
  );
};

/* ---------------- captions ---------------- */
const Captions: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const cue = (captions as any[]).find((c) => t >= c.start - 0.05 && t <= c.end + 0.22);
  if (!cue) return null;
  const pop = spring({frame: frame - Math.round(cue.start * 60), fps: 60, config: {damping: 16, stiffness: 220, mass: 0.7}});
  const fade = 1 - ss(cue.end + 0.1, cue.end + 0.22, t);
  return (
    <div style={{position: 'absolute', top: 228, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: fade, transform: `scale(${0.92 + pop * 0.08})`, fontFamily}}>
      <div style={{display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', maxWidth: 980}}>
        {cue.words.map((w: any, i: number) => {
          const spoken = t >= w.s - 0.03;
          const boxPop = spring({frame: frame - Math.round(w.s * 60), fps: 60, config: {damping: 16, stiffness: 260, mass: 0.6}});
          if (w.hl && spoken) {
            const h = 14;
            const corner = (style: React.CSSProperties) => (
              <div style={{position: 'absolute', width: h, height: h, background: BLUE, border: '2px solid #0B0E14', boxSizing: 'border-box', ...style}} />
            );
            return (
              <span key={i} style={{position: 'relative', display: 'inline-block', padding: '8px 20px', border: `3px solid ${BLUE}`, transform: `scale(${0.9 + boxPop * 0.1})`, color: WHITE, fontSize: 66, fontWeight: 800, letterSpacing: -1, lineHeight: 1.05}}>
                {corner({left: -h / 2 - 2, top: -h / 2 - 2})}
                {corner({right: -h / 2 - 2, top: -h / 2 - 2})}
                {corner({left: -h / 2 - 2, bottom: -h / 2 - 2})}
                {corner({right: -h / 2 - 2, bottom: -h / 2 - 2})}
                {w.text}
              </span>
            );
          }
          return (
            <span key={i} style={{color: WHITE, fontSize: 66, fontWeight: 800, letterSpacing: -1, lineHeight: 1.05, opacity: spoken ? 1 : 0.42}}>
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- main ---------------- */
export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 60;
  const popAt = (at: number) => spring({frame: frame - Math.round(at * 60), fps: 60, config: {damping: 16, stiffness: 150, mass: 0.7}});

  // camera track: [time, scale, focusX, focusY, centerY]
  const track: [number, number, number, number, number][] = [
    [0, 1.02, 450, 380, 985],
    [4.7, 1.02, 450, 380, 985],
    [5.4, 0.64, 450, 380, 795],
    [7.0, 0.64, 450, 380, 795],
    [7.8, 1.08, 520, 390, 940],
    [10.2, 1.28, 618, 398, 920],
    [11.2, 1.02, 470, 390, 940],
    [14.7, 1.02, 470, 390, 940],
    [15.15, 1.22, 560, 400, 930], // pattern interrupt pop
    [15.9, 1.05, 500, 395, 940],
    [17.9, 1.35, 618, 398, 960], // dive entry zoom on body
    [24.4, 1.05, 520, 390, 850], // match-cut return
    [27.3, 0.86, 450, 380, 845],
    [28.1, 1.02, 450, 380, 985], // loop framing = opening
    [30, 1.02, 450, 380, 985],
  ];
  let cam = track[track.length - 1];
  for (let i = 0; i < track.length - 1; i++) {
    const a = track[i];
    const b = track[i + 1];
    if (t >= a[0] && t <= b[0]) {
      const k = ss(a[0], b[0], t);
      cam = [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k, a[4] + (b[4] - a[4]) * k];
      break;
    }
  }
  const [, scale, fx, fy, cy] = cam;
  const inDive = t >= DIVE_START && t < DIVE_END;
  const anchorO = inDive ? 0 : 1;

  const labels = {
    wave: Math.max(win(t, 0.4, 4.8), win(t, 11.1, 17.8), win(t, 24.5, 27.4)),
    hull: Math.max(win(t, T.hull - 0.4, 14.8), win(t, 24.5, 27.4)),
    arm: win(t, T.arm - 0.2, 12.6),
  };
  const mystery = win(t, T.something - 0.15, T.gravity - 0.25, 0.2);
  const gravity = Math.max(ss(T.gravity - 0.2, T.gravity + 0.15, t) * (1 - ss(17.75, 17.9, t)), win(t, 24.5, 27.4) * 0.9);
  const slope = Math.max(win(t, 11.2, 17.8), win(t, 24.5, 27.4));

  // gauge counters
  const heightK = eout(ss(T.catch, T.catch + 1.1, t));
  const speedVal = t < T.drop ? 8 * eout(ss(T.hull, T.hull + 1.4, t)) : 8 + 8 * eout(ss(T.drop, T.sixteen + 0.7, t));
  const gauge = (o: number, pop: number, y: number, hidden: boolean) => (
    <Card x={70} y={y} w={940} h={300} o={o} pop={pop} accent={!hidden && speedVal > 15.4}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <MonoLabel>Wave gauge</MonoLabel>
        <MonoLabel color={hidden ? ORANGE : CYAN}>{hidden ? 'Hidden engine [???]' : 'Engine: gravity'}</MonoLabel>
      </div>
      <div style={{display: 'flex', gap: 40, marginTop: 18}}>
        <div style={{flex: 1}}>
          <MonoLabel>Wave height</MonoLabel>
          <div style={{color: WHITE, fontSize: 88, fontWeight: 800, letterSpacing: -3, fontVariantNumeric: 'tabular-nums', lineHeight: 1.05}}>
            {(1.0 * (t < T.catch ? 0.35 + 0.65 * eout(ss(0.3, 2.2, t)) : heightK)).toFixed(1)}
            <span style={{fontSize: 40, color: GREY, letterSpacing: 0}}> m</span>
          </div>
        </div>
        <div style={{flex: 1}}>
          <MonoLabel>Speed</MonoLabel>
          <div style={{color: hidden ? GREY : ICE, fontSize: 88, fontWeight: 800, letterSpacing: -3, fontVariantNumeric: 'tabular-nums', lineHeight: 1.05}}>
            {hidden ? '--' : Math.round(speedVal)}
            <span style={{fontSize: 40, color: GREY, letterSpacing: 0}}> km/h</span>
          </div>
        </div>
      </div>
      <div style={{height: 14, borderRadius: 7, background: '#1a2236', marginTop: 14, overflow: 'hidden'}}>
        <div style={{height: '100%', width: `${(hidden ? 0 : speedVal / 16) * 100}%`, background: `linear-gradient(90deg, ${BLUE}, ${CYAN})`, borderRadius: 7}} />
      </div>
      <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 18, color: '#4B5263', marginTop: 8}}>
        <span>0</span><span>8</span><span>16 km/h</span>
      </div>
    </Card>
  );

  const source =
    t < 11 ? 'NOT TO SCALE' : t < 17.9 ? 'OPENSTAX · INCLINE' : t < 24.4 ? 'V = SQRT(2GH) · ILLUSTRATIVE' : 'NOAA · RIP CURRENTS';

  return (
    <AbsoluteFill style={{fontFamily, background: '#0B0E14'}}>
      <Background t={t} />

      {/* anchor */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 900,
          height: 760,
          opacity: anchorO,
          transform: `translate(540px, ${cy}px) scale(${scale}) translate(${-fx}px, ${-fy}px)`,
          transformOrigin: '0 0',
        }}
      >
        <Anchor t={t} inv={1 / scale} labels={labels} gravity={gravity} mystery={mystery} slope={slope} flow={Math.max(win(t, 7.2, 17.9), win(t, 24.4, 30))} />
      </div>

      {/* dive */}
      {inDive && (
        <Sequence from={Math.round(DIVE_START * 60)} durationInFrames={Math.round((DIVE_END - DIVE_START) * 60)}>
          <Dive durFrames={Math.round((DIVE_END - DIVE_START) * 60)} />
        </Sequence>
      )}
      {/* dive gauge overlay */}
      {inDive && gauge(win(t, DIVE_START + 0.2, DIVE_END, 0.3), popAt(DIVE_START + 0.2), 1410, false)}

      {/* S1 hook gauge */}
      {gauge(win(t, 0.35, 4.85), popAt(0.35), 1400, true)}

      {/* S2 swimming comparison */}
      <Card x={70} y={1110} w={940} h={590} o={win(t, T.swim - 0.15, 7.15)} pop={popAt(T.swim - 0.15)}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <MonoLabel>Swimming</MonoLabel>
          <MonoLabel color={ORANGE}>You supply the power</MonoLabel>
        </div>
        <div style={{display: 'flex', justifyContent: 'center', marginTop: 6}}>
          <Swimmer t={t} />
        </div>
        <Bar label="Stroke effort" value="every stroke" frac={0.92} color={ORANGE} k={ss(T.drag1, T.drag1 + 0.9, t)} />
        <Bar label="Drag opposing you" value="always on" frac={0.78} color="#EF4444" k={ss(T.drag1 + 0.25, T.drag1 + 1.15, t)} />
        <div style={{borderTop: '1.5px solid #263048', marginTop: 20, paddingTop: 6}}>
          <Bar label="Bodysurfing: wave supplies power" value="gravity" frac={0.85} color={CYAN} k={ss(T.drag1 + 0.5, T.drag1 + 1.4, t)} />
        </div>
        <div style={{color: GREY, fontSize: 25, marginTop: 16}}>No slope. No engine. Just you against the water.</div>
      </Card>

      {/* S3 catch gauge */}
      {gauge(win(t, 7.3, 11.0), popAt(7.3), 1400, true)}

      {/* S4 slope / mystery card */}
      <Card x={70} y={1400} w={940} h={300} o={win(t, 11.15, 14.85)} pop={popAt(11.15)}>
        <div style={{display: 'flex', justifyContent: 'space-between'}}>
          <MonoLabel>Moving slope</MonoLabel>
          <MonoLabel color={ORANGE}>Pull = [???]</MonoLabel>
        </div>
        <div style={{color: WHITE, fontSize: 46, fontWeight: 800, marginTop: 16, letterSpacing: -1}}>Something pulls you down the face</div>
        <Bar label="Downslope pull" value="[???]" frac={0.42} color={ICE} k={ss(T.something, T.something + 0.9, t)} />
      </Card>

      {/* S5 twist / gravity reveal */}
      <Card x={70} y={1400} w={940} h={300} o={win(t, 15.0, 17.85)} pop={popAt(15.0)} accent>
        <div style={{display: 'flex', justifyContent: 'space-between'}}>
          <MonoLabel color={ORANGE}>The twist</MonoLabel>
          <MonoLabel>θ ≈ 25° illustrative</MonoLabel>
        </div>
        <div style={{color: WHITE, fontSize: 52, fontWeight: 800, marginTop: 12, letterSpacing: -1}}>
          {t < T.gravity - 0.15 ? (
            <>That something is <span style={{color: ORANGE}}>[???]</span></>
          ) : (
            <>Gravity, along the slope: <span style={{color: ORANGE}}>g·sinθ</span></>
          )}
        </div>
        <Bar label={t < T.gravity - 0.15 ? '[???] (full pull)' : 'g (full gravity)'} value={t < T.gravity - 0.15 ? '[???]' : '9.8 m/s²'} frac={1} color={GREY} k={ss(15.6, 16.5, t)} />
        <Bar label={t < T.gravity - 0.15 ? '[???] downslope' : 'g·sin25° downslope'} value={t < T.gravity - 0.15 ? '[???]' : '4.1 m/s²'} frac={Math.sin((25 * Math.PI) / 180)} color={ORANGE} k={ss(15.9, 16.8, t)} />
      </Card>

      {/* S7 proof + safety */}
      <Card x={70} y={1180} w={940} h={520} o={win(t, 24.45, 27.45)} pop={popAt(24.45)}>
        <div style={{display: 'flex', justifyContent: 'space-between'}}>
          <MonoLabel>Proof · illustrative</MonoLabel>
          <MonoLabel color={CYAN}>v = √(2gh)</MonoLabel>
        </div>
        <Bar label="Drop 1.0 m → speed" value="≈16 km/h" frac={16 / 20} color={CYAN} k={ss(24.6, 25.5, t)} />
        <Bar label="Before drag, idealised" value="real = less" frac={0.55} color={BLUE} k={ss(24.85, 25.75, t)} />
        <div style={{borderTop: '1.5px solid #263048', marginTop: 22, paddingTop: 18}}>
          <MonoLabel color="#F59E0B">Limits + safety</MonoLabel>
          <div style={{color: WHITE, fontSize: 31, fontWeight: 600, marginTop: 10, lineHeight: 1.35}}>
            “Better” is fun, not a fact. Lifeguarded beach only — rip currents can pull you out to sea.
          </div>
        </div>
      </Card>

      {/* S8 share CTA */}
      <Card x={70} y={1400} w={940} h={300} o={win(t, 27.55, 30.05, 0.3)} pop={popAt(27.55)} accent>
        <MonoLabel color={CYAN}>Send this to a swimmer</MonoLabel>
        <div style={{color: WHITE, fontSize: 54, fontWeight: 800, marginTop: 14, letterSpacing: -1, lineHeight: 1.12}}>…who needs a wave under them</div>
        <div style={{color: GREY, fontSize: 27, marginTop: 14}}>The wave does the work. Gravity is the engine.</div>
        <div style={{borderTop: '1.5px solid #263048', marginTop: 20, paddingTop: 16, color: ICE, fontSize: 30, fontWeight: 700}}>Why is bodysurfing better than swimming?</div>
      </Card>

      <Captions t={t} frame={frame} />
      <MicroLabels source={source} />
      {/* match-cut flash guard: brief white-blue pulse at dive entry/exit */}
      <div style={{position: 'absolute', inset: 0, background: ICE, opacity: Math.max(0, 0.16 - Math.abs(t - DIVE_START) * 0.9, 0.16 - Math.abs(t - DIVE_END) * 0.9), pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
