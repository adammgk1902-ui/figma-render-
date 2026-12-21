import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import './fonts';
import {S, T} from './timeline';
import {track, ramp, win, mono, KF} from './util';
import {Background, Vignette, MicroLabels, Captions} from './c/Chrome';
import {Body} from './c/Body';
import {Sparkles, HookPanels, Shower, BackCards, CTA} from './c/Overlays';
import {DeepDive} from './dive/DeepDive';

const D0 = S.dive[0], D1 = S.dive[1], DUR = D1 - D0;
// warp: seconds -> dive p, reveals land on voice lines (same keys in sfx.py)
export const WK: [number, number][] = [[13.9, 0], [14.6, 0.17], [15.1, 0.34], [16.5, 0.52],
  [18.2, 0.70], [19.9, 0.80], [21.6, 0.885], [23.0, 1.0]];
const WARP = mono(WK.map((k) => k[0]), WK.map((k) => k[1]));
const warp = (p0: number) => WARP(D0 + p0 * DUR);
// anchor camera tracks: local point -> screen (540,1120)
const CS: KF[] = [[0, 0.95], [T.study - 0.1, 0.95], [T.study + 0.8, 0.6],
  [S.zoom[0] - 0.2, 0.95], [S.zoom[0], 0.95], [D0 + 0.1, 2.7],
  [D1, 2.6], [D1 + 0.8, 2.6], [T.honest + 0.3, 0.62], [S.cta[1], 0.62]];
const CX: KF[] = [[0, 300], [T.study - 0.1, 300], [T.study + 0.8, 700],
  [S.zoom[0] - 0.2, 300], [S.zoom[0], 300], [D0 + 0.1, 150],
  [D1, 300], [D1 + 0.8, 300], [T.honest + 0.3, 560]];
const CY: KF[] = [[0, 640], [T.study - 0.1, 640], [T.study + 0.8, 1040],
  [S.zoom[0] - 0.2, 640], [S.zoom[0], 640], [D0 + 0.1, 470],
  [D1, 250], [D1 + 0.8, 250], [T.honest + 0.3, 820]];

export const Video: React.FC = () => {
  const t = useCurrentFrame() / 60;
  const s = track(t, CS), fx = track(t, CX), fy = track(t, CY);
  const inv = 1 / s;
  const anchorOp = Math.max(
    win(t, 0, S.hook[1], 0.01, 0.35),
    win(t, S.zoom[0] - 0.1, D0 + 0.2, 0.3, 0.15),
    win(t, D1, S.back[1] + 0.1, 0.12, 0.4));
  const diveOp = win(t, D0 + 0.1, D1, 0.3, 0.12);
  const inBack = t > D1 - 0.1 && t < S.back[1] + 0.3;
  const body = {
    t, inv,
    water: t < S.hook[1] + 0.5 ? ramp(t, 0.2, 3.4) * 0.92 : 0,
    sensors: t > S.zoom[0] - 0.3 && t < D0 + 0.5 ? ramp(t, S.zoom[0], S.zoom[0] + 0.4) : 0,
    constrict: inBack ? 1 : 0,
    brown: inBack ? 1 - 0.45 * ramp(t, T.honest, T.honest + 1) : 0,
    heat: inBack ? 1 - 0.6 * ramp(t, T.honest, T.honest + 1) : 0,
    hormones: t < S.hook[1] + 0.5 ? ramp(t, T.norad - 0.2, T.norad + 0.5) : 0,
    heart: inBack ? ramp(t, T.strains - 0.2, T.strains + 0.5) : 0,
    labels: [
      {text: 'Brown fat', sub: 'UCP1 → HEAT', px: 364, py: 236, lx: 400, ly: 330,
        k: inBack ? ramp(t, D1 + 0.1, D1 + 0.5) * (1 - ramp(t, D1 + 0.9, D1 + 1.2)) : 0,
        color: '#FDBA74'},
      {text: 'Noradrenaline', sub: 'RELEASED', px: 300, py: 96, lx: 380, ly: 30,
        k: t < S.hook[1] ? ramp(t, T.norad, T.norad + 0.5) : 0, color: '#60A5FA'},
      {text: 'Heart works harder', sub: 'RATE + PRESSURE UP', px: 326, py: 338, lx: 420, ly: 440,
        k: inBack ? ramp(t, T.strains, T.strains + 0.5) : 0, color: '#F87171'},
    ],
  };
  const bottomLeft = t < S.hook[1] ? 'SCHEMATIC BODY' : t < S.shower[1] ? 'EVERYDAY SCALE'
    : t < D1 ? 'MAGNIFIED ILLUSTRATION' : t < S.cta[0] ? 'SOURCES: PUBMED · RNLI' : undefined;
  const bottomRight = t < S.hook[1] ? 'EUR J APPL PHYSIOL 2000'
    : t < S.shower[1] ? 'VALUES ILLUSTRATIVE' : t < D1 ? 'NOT TO SCALE' : undefined;
  return (
    <AbsoluteFill style={{background: '#0B0E14', overflow: 'hidden'}}>
      <Background />
      {anchorOp > 0.001 && (
        <div style={{position: 'absolute', left: 0, top: 0, width: 600, height: 1180,
          opacity: anchorOp, transformOrigin: '0 0',
          transform: `translate(540px,1120px) scale(${s}) translate(${-fx}px,${-fy}px)`}}>
          <Body {...body} />
        </div>)}
      <Sparkles /><HookPanels /><Shower /><BackCards /><CTA />
      {diveOp > 0.001 && (
        <AbsoluteFill style={{opacity: diveOp}}>
          <Sequence from={Math.round(D0 * 60)} durationInFrames={Math.round(DUR * 60)} layout="none">
            <DeepDive dur={Math.round(DUR * 60)} warp={warp} />
          </Sequence>
        </AbsoluteFill>)}
      <Vignette />
      <MicroLabels bottomLeft={bottomLeft} bottomRight={bottomRight} />
      <Captions />
    </AbsoluteFill>
  );
};
