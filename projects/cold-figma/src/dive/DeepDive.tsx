// DeepDive: the 3D "deep dive" for the cold-water Figma style Short.
// One unbroken eased camera push: forearm under a cold shower -> skin peels (stepped cutaway) -> cold receptors fire
// -> a vessel narrows with red cells streaming -> a brown fat cell opens, mitochondria glow and release heat -> calm pull-back.
// Full frame 1080x1920, no captions, no audio. Every move is keyed to p = frame / (dur - 1).
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {loadFont} from '@remotion/google-fonts/Inter';
import {Setup, Lights, Arm, Water, Layers, Nerves, Vessel, FatCells} from './dd3d';
import {project, sched, ss, clamp, eout, lerp, V3, ZE, ZD, VX, VZ, VR, CELL, A1} from './ddcore';

const INTER = loadFont('normal', {weights: ['400', '500', '600'], subsets: ['latin']}).fontFamily;
const BLUE = '#3B82F6';

type Label = {
  title: string; anchor: V3; w: [number, number]; off: [number, number];
  sub: (k: number, p: number) => string; bar?: {units: number; text: string};
};
const LABELS: Label[] = [
  {title: 'Skin · ~2 mm', anchor: [-0.6, 0.9, ZD], w: [0.26, 0.42], off: [-330, -300],
    sub: (k) => `depth ${(2 * eout(k)).toFixed(1)} mm · layers not to scale`, bar: {units: 0.61, text: '1 mm'}},
  {title: 'Cold receptors', anchor: [A1 + 0.02, -0.05, ZD + 0.13], w: [0.36, 0.52], off: [60, 240],
    sub: () => 'nerve endings fire · signal → brain'},
  {title: 'Vessel narrows', anchor: [VX - 0.1, -0.35, VZ + VR * 0.75], w: [0.52, 0.68], off: [-380, -260],
    sub: (_k, p) => `Ø −${Math.round(40 * sched(p).constrict)}% (illustrative) · red cell ≈ 7–8 µm`, bar: {units: 0.2, text: '10 µm'}},
  {title: 'Brown fat · mitochondria', anchor: [CELL[0] + 0.05, CELL[1] + 0.06, CELL[2] + 0.12], w: [0.725, 0.885], off: [-470, -560],
    sub: () => 'UCP1 burns fuel → heat · scale illustrative'},
];

const Callout: React.FC<{l: Label; p: number}> = ({l, p}) => {
  const a = ss(l.w[0], l.w[0] + 0.035, p) * (1 - ss(l.w[1] - 0.035, l.w[1], p));
  if (a < 0.01) return null;
  const pr = project(p, l.anchor); if (!pr.inFront) return null;
  const onScreen = clamp(Math.min(pr.x, 1080 - pr.x, pr.y - 300, 1800 - pr.y) / 80);  // fade out when the anchor leaves the frame
  if (onScreen <= 0) return null;
  const k = clamp((p - l.w[0]) / (l.w[1] - l.w[0] - 0.04));
  const BW = 560, BH = l.bar ? 150 : 112;
  let bx = pr.x + l.off[0], by = pr.y + l.off[1];
  bx = clamp(bx, 56, 1080 - 56 - BW); by = clamp(by, 500, 1680 - BH);
  // leader from the anchor to the nearest point of the text's left rule
  const lx = bx, ly = clamp(pr.y, by + 10, by + BH - 10) === pr.y ? pr.y : (pr.y < by ? by + 8 : by + BH - 8);
  const draw = eout(ss(l.w[0], l.w[0] + 0.05, p));
  const ex = pr.x + (lx - pr.x) * draw, ey = pr.y + (ly - pr.y) * draw;
  const barPx = l.bar ? clamp(l.bar.units * pr.ppu, 24, 300) : 0;
  return (
    <AbsoluteFill style={{opacity: a * onScreen}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <line x1={pr.x} y1={pr.y} x2={ex} y2={ey} stroke="rgba(255,255,255,0.85)" strokeWidth={2.5} />
        <circle cx={pr.x} cy={pr.y} r={9 + 7 * Math.sin(p * 120) ** 2} fill="none" stroke={BLUE} strokeWidth={3} opacity={0.9} />
        <circle cx={pr.x} cy={pr.y} r={5.5} fill="#fff" />
      </svg>
      <div style={{position: 'absolute', left: bx, top: by, width: BW, height: BH, borderLeft: '3px solid rgba(255,255,255,0.9)', paddingLeft: 22, boxSizing: 'border-box',
        fontFamily: INTER, color: '#fff', transform: `translateX(${(1 - draw) * -18}px)`}}>
        <div style={{fontSize: 44, fontWeight: 600, letterSpacing: -0.4, lineHeight: 1.1, textShadow: '0 2px 14px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,0.6)'}}>{l.title}</div>
        <div style={{fontSize: 25, fontWeight: 500, marginTop: 10, color: 'rgba(214,228,255,0.92)', textShadow: '0 2px 10px rgba(0,0,0,0.8)', fontVariantNumeric: 'tabular-nums'}}>{l.sub(k, p)}</div>
        {l.bar && (
          <div style={{display: 'flex', alignItems: 'center', marginTop: 14, gap: 14}}>
            <div style={{position: 'relative', width: barPx, height: 14}}>
              <div style={{position: 'absolute', left: 0, right: 0, top: 6, height: 3, background: '#fff'}} />
              <div style={{position: 'absolute', left: 0, top: 0, width: 3, height: 14, background: '#fff'}} />
              <div style={{position: 'absolute', right: 0, top: 0, width: 3, height: 14, background: '#fff'}} />
            </div>
            <div style={{fontSize: 23, fontWeight: 500, color: '#fff'}}>{l.bar.text}</div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// optional warp: maps linear progress (0..1) to scene progress, so the lead can key reveals to voice lines
export const DeepDive: React.FC<{dur: number; warp?: (p: number) => number}> = ({dur, warp}) => {
  const frame = useCurrentFrame();
  const p0 = clamp(frame / Math.max(1, dur - 1));
  const p = warp ? clamp(warp(p0)) : p0;
  const t = frame / 60;
  const s = sched(p);
  return (
    <AbsoluteFill style={{background: '#0B0E14'}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 38, position: [0, 0, 200], near: 0.01, far: 2000}}>
        <Setup p={p} />
        <Lights p={p} />
        <Arm p={p} t={t} />
        <Water p={p} t={t} />
        <Layers p={p} />
        <Nerves p={p} t={t} />
        <Vessel p={p} t={t} />
        <FatCells p={p} t={t} />
      </ThreeCanvas>
      {/* cold -> warm grade */}
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 30% 25%, rgba(59,130,246,${0.16 * (1 - s.warm)}) 0%, rgba(59,130,246,0) 60%)`}} />
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, rgba(255,140,60,${0.13 * s.heat}) 0%, rgba(255,120,40,0) 55%)`}} />
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% ${lerp(50, 58, s.heat)}%, rgba(11,14,20,0) ${lerp(52, 30, s.inside * 0.6 + s.heat * 0.4)}%, rgba(11,14,20,${lerp(0.6, 0.88, s.heat)}) 100%)`}} />
      {LABELS.map((l, i) => <Callout key={i} l={l} p={p} />)}
    </AbsoluteFill>
  );
};
