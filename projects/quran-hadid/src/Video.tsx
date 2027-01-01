import React from 'react';
import {AbsoluteFill, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadAmiri} from '@remotion/google-fonts/Amiri';
loadInter('normal', {weights: ['500', '700', '800']});
loadAmiri('normal', {weights: ['400', '700']});

const BLUE = '#3B82F6', CYAN = '#38BDF8', GOLD = '#F5C76B', GREEN = '#22C55E', RED = '#E85D6B', GREY = '#8B93A7';
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const rng = (s: number) => { let x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };

type Phrase = {s: number; e: number; ar: string; en: string; key: string; label: string};
const PHRASES: Phrase[] = [
  {s: 0.24, e: 3.24, ar: 'أَلَمْ يَأْنِ لِلَّذِينَ آمَنُوا', en: 'Has the time not come for those who have believed', key: 'يَأْنِ', label: 'THE TIME'},
  {s: 3.24, e: 7.32, ar: 'أَن تَخْشَعَ قُلُوبُهُمْ لِذِكْرِ اللَّهِ', en: 'that their hearts should become humbly submissive at the remembrance of Allah', key: 'تَخْشَعَ', label: 'HEARTS SOFTEN'},
  {s: 7.32, e: 10.64, ar: 'وَمَا نَزَلَ مِنَ الْحَقِّ', en: 'and what has come down of the truth?', key: 'الْحَقِّ', label: 'THE TRUTH DESCENDS'},
  {s: 10.64, e: 16.0, ar: 'وَلَا يَكُونُوا كَالَّذِينَ أُوتُوا الْكِتَابَ مِن قَبْلُ', en: 'And let them not be like those who were given the Scripture before', key: 'الْكِتَابَ', label: 'THOSE BEFORE'},
  {s: 16.0, e: 20.82, ar: 'فَطَالَ عَلَيْهِمُ الْأَمَدُ فَقَسَتْ قُلُوبُهُمْ', en: 'a long period passed over them, so their hearts hardened', key: 'فَقَسَتْ', label: 'HEARTS HARDENED'},
  {s: 20.82, e: 26.06, ar: 'وَكَثِيرٌ مِّنْهُمْ فَاسِقُونَ', en: 'and many of them are defiantly disobedient', key: 'كَثِيرٌ', label: 'MANY OF THEM'},
  {s: 26.06, e: 31.96, ar: 'اعْلَمُوا أَنَّ اللَّهَ يُحْيِي الْأَرْضَ بَعْدَ مَوْتِهَا', en: 'Know that Allah gives life to the earth after its lifelessness', key: 'يُحْيِي', label: 'EARTH REVIVED'},
  {s: 31.96, e: 37.1, ar: 'قَدْ بَيَّنَّا لَكُمُ الْآيَاتِ', en: 'We have made clear to you the signs', key: 'بَيَّنَّا', label: 'SIGNS MADE CLEAR'},
  {s: 37.1, e: 42.33, ar: 'لَعَلَّكُمْ تَعْقِلُونَ', en: 'perhaps you will understand', key: 'تَعْقِلُونَ', label: 'UNDERSTAND'},
];

const Heart: React.FC<{x: number; y: number; s: number; fill: string; glow?: number; crack?: number; pulse?: number}> = ({x, y, s, fill, glow = 0, crack = 0, pulse = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s * (1 + pulse)})`}>
    {glow > 0 && <circle r={165} fill={GOLD} opacity={0.10 * glow} />}
    <path d="M0 110 C-150 10 -170 -80 -105 -140 C-55 -185 0 -150 0 -105 C0 -150 55 -185 105 -140 C170 -80 150 10 0 110 Z"
      fill={fill} stroke="rgba(255,255,255,.35)" strokeWidth={3} />
    <path d="M-105 -120 C-70 -150 -25 -140 -8 -105" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth={10} strokeLinecap="round" opacity={0.5} />
    {crack > 0 && <g stroke="#2A2F3A" strokeWidth={5} fill="none" opacity={crack} strokeLinecap="round">
      <path d="M-20 -130 L5 -70 L-30 -20 L10 40 L-5 95" /><path d="M5 -70 L70 -45 L55 5" /><path d="M-30 -20 L-95 -5" />
    </g>}
  </g>
);

const Book: React.FC<{x: number; y: number; s: number; old?: number}> = ({x, y, s, old = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 -120 C-90 -160 -190 -150 -240 -120 L-240 130 C-190 100 -90 90 0 130 Z" fill={old ? '#8A7648' : '#F3E9D2'} stroke="#263048" strokeWidth={4} />
    <path d="M0 -120 C90 -160 190 -150 240 -120 L240 130 C190 100 90 90 0 130 Z" fill={old ? '#7A683E' : '#EADFC4'} stroke="#263048" strokeWidth={4} />
    <path d="M0 -120 L0 130" stroke="#263048" strokeWidth={5} />
    {[-70, -30, 10, 50].map((yy, i) => <g key={i} stroke={old ? '#5C4E2E' : '#9A8B66'} strokeWidth={7} strokeLinecap="round" opacity={0.8}>
      <path d={`M-205 ${yy} L-35 ${yy - 18}`} /><path d={`M35 ${yy - 18} L205 ${yy}`} /></g>)}
  </g>
);

const Sprout: React.FC<{x: number; y: number; grow: number; s?: number}> = ({x, y, grow, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp(grow * 2)}>
    <path d={`M0 0 C0 ${-70 * grow} 0 ${-120 * grow} 0 ${-165 * grow}`} stroke={GREEN} strokeWidth={11} fill="none" strokeLinecap="round" />
    <path d={`M0 ${-95 * grow} C-70 ${-105 * grow} -105 ${-150 * grow} -100 ${-195 * grow} C-45 ${-190 * grow} -5 ${-155 * grow} 0 ${-95 * grow} Z`} fill="#2FBF71" transform={`scale(${clamp(grow * 1.4)})`} />
    <path d={`M0 ${-125 * grow} C70 ${-135 * grow} 105 ${-180 * grow} 100 ${-225 * grow} C45 ${-220 * grow} 5 ${-185 * grow} 0 ${-125 * grow} Z`} fill="#57D98D" transform={`scale(${clamp(grow * 1.4 - 0.15)})`} />
  </g>
);

export const Video: React.FC = () => {
  const f = useCurrentFrame(); const t = f / 60;
  const idx = Math.max(0, PHRASES.findIndex(p => t >= p.s && t < p.e));
  const ph = PHRASES[idx === -1 ? PHRASES.length - 1 : idx];
  const local = clamp((t - ph.s) / (ph.e - ph.s));
  const pop = spring({frame: f - Math.round(ph.s * 60), fps: 60, config: {damping: 16, stiffness: 170, mass: 0.7}});
  const pulse = Math.sin(t * 3.2) * 0.018;

  const scene = () => {
    switch (idx) {
      case 0: { const k = ss(0.1, 0.85, local); return <g>
        <circle cx={540} cy={1020} r={330} fill="none" stroke="#263048" strokeWidth={26} />
        <circle cx={540} cy={1020} r={330} fill="none" stroke={BLUE} strokeWidth={26} strokeLinecap="round"
          strokeDasharray={`${k * 2073} 2073`} transform="rotate(-90 540 1020)" />
        {Array.from({length: 12}).map((_, i) => { const a = i * Math.PI / 6; return <line key={i} x1={540 + Math.cos(a) * 272} y1={1020 + Math.sin(a) * 272} x2={540 + Math.cos(a) * 300} y2={1020 + Math.sin(a) * 300} stroke={GREY} strokeWidth={7} strokeLinecap="round" />; })}
        <line x1={540} y1={1020} x2={540 + Math.cos(-Math.PI / 2 + k * Math.PI * 4) * 200} y2={1020 + Math.sin(-Math.PI / 2 + k * Math.PI * 4) * 200} stroke="#F5F7FB" strokeWidth={14} strokeLinecap="round" />
        <line x1={540} y1={1020} x2={540 + Math.cos(-Math.PI / 2 + k * Math.PI * 0.5) * 150} y2={1020 + Math.sin(-Math.PI / 2 + k * Math.PI * 0.5) * 150} stroke={GOLD} strokeWidth={18} strokeLinecap="round" />
        <Heart x={540} y={1045} s={0.62} fill="#C94F63" glow={k} pulse={pulse} />
      </g>; }
      case 1: { const k = ss(0.05, 0.8, local); return <g>
        {Array.from({length: 42}).map((_, i) => { const x = 180 + rng(i) * 720; const y = 560 + ((rng(i + 99) * 700 + t * (60 + rng(i + 7) * 70)) % 620); return <circle key={i} cx={x} cy={y} r={4 + rng(i + 3) * 6} fill={GOLD} opacity={0.25 + 0.65 * k} />; })}
        <ellipse cx={540} cy={1420} rx={330} ry={46} fill="#000" opacity={0.45} />
        <g transform={`translate(0 ${k * 26}) rotate(${k * 2} 540 1050)`}><Heart x={540} y={1060} s={1.55} fill="#D95D6E" glow={k} pulse={pulse * (1.6 - k)} /></g>
        <path d="M250 760 Q540 660 830 760" fill="none" stroke={CYAN} strokeWidth={5} strokeDasharray="4 16" strokeLinecap="round" opacity={k} />
      </g>; }
      case 2: { const k = ss(0.05, 0.75, local); return <g>
        <polygon points={`470,560 610,560 ${700} ,1080 380,1080`} fill={GOLD} opacity={0.16 * k} />
        {Array.from({length: 26}).map((_, i) => <circle key={i} cx={430 + rng(i) * 220} cy={580 + ((rng(i + 5) * 480 + t * 130) % 480)} r={5} fill={GOLD} opacity={0.8 * k} />)}
        <Book x={540} y={1180} s={1.25} />
        <circle cx={540} cy={1050} r={90 + Math.sin(t * 4) * 10} fill={GOLD} opacity={0.28 * k} />
      </g>; }
      case 3: { const k = ss(0.05, 0.85, local); return <g>
        <Book x={540} y={980} s={1.3} old={1} />
        <line x1={140} y1={1420} x2={140 + 800 * k} y2={1420} stroke={GREY} strokeWidth={8} strokeLinecap="round" />
        {Array.from({length: 9}).map((_, i) => <g key={i} opacity={clamp(k * 9 - i)}><line x1={160 + i * 95} y1={1390} x2={160 + i * 95} y2={1450} stroke={BLUE} strokeWidth={7} strokeLinecap="round" /></g>)}
        <text x={140} y={1510} fill={GREY} fontFamily="Inter" fontSize={30} fontWeight={700} letterSpacing={3}>BEFORE</text>
        <text x={940} y={1510} fill={GREY} fontFamily="Inter" fontSize={30} fontWeight={700} letterSpacing={3} textAnchor="end">LONG AGO</text>
      </g>; }
      case 4: { const k = ss(0.1, 0.9, local); const mix = (a: number, b: number) => Math.round(a + (b - a) * k);
        return <g>
          <line x1={120} y1={730} x2={120 + 840 * k} y2={730} stroke={GREY} strokeWidth={10} strokeLinecap="round" />
          {Array.from({length: 13}).map((_, i) => <line key={i} x1={140 + i * 68} y1={700} x2={140 + i * 68} y2={760} stroke={i / 12 < k ? GOLD : '#263048'} strokeWidth={7} strokeLinecap="round" />)}
          <text x={540} y={660} fill={GREY} fontFamily="Inter" fontSize={32} fontWeight={700} letterSpacing={4} textAnchor="middle">A LONG PERIOD PASSES</text>
          <Heart x={540} y={1120} s={1.6} fill={`rgb(${mix(217, 105)},${mix(93, 112)},${mix(110, 124)})`} crack={ss(0.45, 0.95, local)} pulse={pulse * (1 - k)} />
        </g>; }
      case 5: { const k = ss(0.05, 0.8, local); return <g>
        {Array.from({length: 20}).map((_, i) => { const x = 220 + (i % 5) * 160; const y = 760 + Math.floor(i / 5) * 210; const dim = i < 14;
          return <g key={i} opacity={clamp(k * 20 - i)}><Heart x={x} y={y} s={0.42} fill={dim ? '#5B6472' : '#D95D6E'} crack={dim ? 0.7 : 0} /></g>; })}
        <rect x={330} y={1470} width={420} height={86} rx={20} fill="rgba(12,16,26,.92)" stroke={BLUE} strokeWidth={2.5} />
        <text x={540} y={1528} fill="#F5F7FB" fontFamily="Inter" fontSize={40} fontWeight={800} textAnchor="middle">MANY = 14 / 20</text>
      </g>; }
      case 6: { const rain = ss(0.25, 0.55, local); const grow = ss(0.5, 0.95, local); return <g>
        <circle cx={820} cy={700} r={80} fill={GOLD} opacity={0.25 + rain * 0.5} />
        {Array.from({length: 46}).map((_, i) => { const x = 130 + rng(i) * 820; const y = 640 + ((rng(i + 9) * 560 + t * 520) % 560);
          return <line key={i} x1={x} y1={y} x2={x - 14} y2={y + 52} stroke={CYAN} strokeWidth={6} strokeLinecap="round" opacity={0.75 * rain} />; })}
        <path d="M90 1260 L990 1260 L990 1500 L90 1500 Z" fill={grow > 0.4 ? '#3A2E22' : '#4A4038'} />
        <path d="M90 1260 Q300 1215 540 1252 Q780 1215 990 1260 L990 1310 L90 1310 Z" fill={grow > 0.4 ? '#2E5B3A' : '#5C5044'} />
        <g stroke="#241E18" strokeWidth={7} fill="none" opacity={1 - grow * 0.75} strokeLinecap="round">
          <path d="M220 1280 L300 1360 L260 1440" /><path d="M560 1275 L620 1370 L570 1460" /><path d="M800 1285 L760 1380 L830 1455" /></g>
        <Sprout x={320} y={1265} grow={grow} s={0.95} /><Sprout x={540} y={1275} grow={grow} s={1.25} /><Sprout x={760} y={1265} grow={grow} s={0.9} />
      </g>; }
      case 7: { const labels = ['HEART', 'EARTH', 'SIGN']; return <g>
        {labels.map((L, i) => { const k = ss(0.12 + i * 0.24, 0.4 + i * 0.24, local); const x = 270 + i * 270;
          return <g key={L} opacity={k} transform={`translate(0 ${(1 - k) * 60})`}>
            <rect x={x - 115} y={760} width={230} height={430} rx={28} fill="rgba(12,16,26,.94)" stroke={k > 0.9 ? BLUE : '#263048'} strokeWidth={3} />
            {i === 0 && <Heart x={x} y={930} s={0.55} fill="#D95D6E" glow={k} />}
            {i === 1 && <Sprout x={x} y={1010} grow={k} s={0.85} />}
            {i === 2 && <g><circle cx={x} cy={925} r={78} fill="none" stroke={GOLD} strokeWidth={10} /><path d={`M${x - 38} 925 L${x - 8} 958 L${x + 48} 888`} fill="none" stroke={GREEN} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" /></g>}
            <text x={x} y={1115} fill="#F5F7FB" fontFamily="Inter" fontSize={34} fontWeight={800} textAnchor="middle" letterSpacing={2}>{L}</text>
          </g>; })}
        <path d="M220 1330 L860 1330" stroke={BLUE} strokeWidth={6} strokeDasharray="2 18" strokeLinecap="round" opacity={ss(0.7, 1, local)} />
      </g>; }
      default: { const k = ss(0.05, 0.7, local); return <g>
        <circle cx={540} cy={1030} r={360} fill="none" stroke={BLUE} strokeWidth={4} strokeDasharray="3 20" opacity={0.7} transform={`rotate(${t * 8} 540 1030)`} />
        <Heart x={395} y={1040} s={1.05} fill="#D95D6E" glow={k} pulse={pulse} />
        <Sprout x={700} y={1220} grow={k} s={1.35} />
        <rect x={240} y={1430} width={600} height={110} rx={24} fill="rgba(12,16,26,.94)" stroke={BLUE} strokeWidth={2.5} opacity={k} />
        <text x={540} y={1502} fill="#F5F7FB" fontFamily="Inter" fontSize={44} fontWeight={800} textAnchor="middle">AL-HADID 57 : 16–17</text>
      </g>; }
    }
  };

  return (
    <AbsoluteFill style={{background: '#0B0E14', fontFamily: 'Inter, sans-serif', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(900px 700px at 50% 55%, rgba(59,130,246,.16), transparent 65%), radial-gradient(700px 500px at 50% 18%, rgba(245,199,107,.10), transparent 60%)'}} />
      {Array.from({length: 70}).map((_, i) => <div key={i} style={{position: 'absolute', left: rng(i) * 1080, top: (rng(i + 40) * 1920 + t * (12 + rng(i) * 20)) % 1920, width: 3, height: 3, borderRadius: 3, background: '#9DB8E8', opacity: 0.35}} />)}
      <div style={{position: 'absolute', top: 92, left: 70, right: 70, display: 'flex', justifyContent: 'space-between', color: GREY, fontSize: 24, letterSpacing: 3, fontWeight: 700}}>
        <span><span style={{color: BLUE}}>■</span> SURAH AL-HADID</span><span>57 : 16–17</span>
      </div>

      {/* Figma-box captions: Arabic + English */}
      <div style={{position: 'absolute', top: 165, left: 60, right: 60, textAlign: 'center', transform: `translateY(${(1 - pop) * 26}px) scale(${0.96 + pop * 0.04})`, opacity: clamp(pop * 1.4)}}>
        <div style={{display: 'inline-block', position: 'relative', border: `3px solid ${BLUE}`, background: 'rgba(59,130,246,.16)', borderRadius: 14, padding: '18px 34px 24px', maxWidth: 960}}>
          {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b], i) => <div key={i} style={{position: 'absolute', [a ? 'right' : 'left']: -8, [b ? 'bottom' : 'top']: -8, width: 15, height: 15, background: '#fff', border: `3px solid ${BLUE}`}} />)}
          <div dir="rtl" style={{fontFamily: 'Amiri, serif', fontSize: ph.ar.length > 42 ? 54 : 66, lineHeight: 1.55, color: '#F5F7FB', fontWeight: 700}}>{ph.ar}</div>
        </div>
        <div style={{marginTop: 26, color: '#E8EDF7', fontSize: 40, lineHeight: 1.32, fontWeight: 700, padding: '0 30px'}}>{ph.en}</div>
        <div style={{marginTop: 16, color: CYAN, fontSize: 24, letterSpacing: 4, fontWeight: 800}}>{ph.label}</div>
      </div>

      <svg width={1080} height={1920}  style={{position: 'absolute', inset: 0, opacity: clamp(pop * 1.5), transform: `translateY(${(1 - pop) * 40 + 70}px) scale(1.14)`, transformOrigin: '540px 1080px'}}>{scene()}</svg>

      <div style={{position: 'absolute', bottom: 78, left: 70, right: 70, display: 'flex', justifyContent: 'space-between', color: '#5F6B82', fontSize: 21, letterSpacing: 2, fontWeight: 600}}>
        <span>ILLUSTRATION</span><span>EN: SAHIH INTERNATIONAL</span>
      </div>
      <div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 260px rgba(0,0,0,.75)', pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
