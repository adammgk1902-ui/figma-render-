import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import './fonts';
import {S, T} from './timeline';
import {track, ramp, win, KF} from './util';
import {Background, Vignette} from './c/Background';
import {MicroLabels} from './c/MicroLabels';
import {Captions} from './c/Captions';
import {Body} from './c/Body';
import {Sparkles, HookPanels, Shower, BackBars, Trial, Limits, Safety, CTA} from './c/Overlays';
import {DeepDive} from './dive/DeepDive';

const D0 = S.dive[0], D1 = S.dive[1], DUR = D1 - D0;
// dive time warp: seconds -> dive progress p, keyed so each layer reveal lands on its voice line (same keys in audio/sfx.py)
const WK: [number, number][] = [[19.5, 0], [20.1, 0.17], [20.7, 0.34], [21.6, 0.50], [23.3, 0.68], [23.6, 0.70], [26.2, 0.80], [28.8, 0.885], [29.5, 1.0]];
const mono = (xs: number[], ys: number[]) => {
  const n = xs.length, d: number[] = [], m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return (x: number) => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  };
};
const WARP = mono(WK.map((k) => k[0]), WK.map((k) => k[1]));
const warp = (p0: number) => WARP(D0 + p0 * DUR);
// anchor camera: local body point (CX,CY) placed at screen (540,1120), scale CS
const CS: KF[] = [[0, 0.95], [T.study - 0.1, 0.95], [T.study + 0.8, 0.6], [S.zoom[0] - 0.2, 0.95], [S.zoom[0], 0.95], [D0 + 0.1, 2.7],
  [D1, 2.6], [D1 + 1.0, 2.6], [T.same + 0.1, 0.6], [S.cta[1], 0.6]];
const CX: KF[] = [[0, 300], [T.study - 0.1, 300], [T.study + 0.8, 700], [S.zoom[0] - 0.2, 300], [S.zoom[0], 300], [D0 + 0.1, 150],
  [D1, 300], [D1 + 1.0, 300], [T.same + 0.1, 300]];
const CY: KF[] = [[0, 640], [T.study - 0.1, 640], [T.study + 0.8, 1040], [S.zoom[0] - 0.2, 640], [S.zoom[0], 640], [D0 + 0.1, 470],
  [D1, 250], [D1 + 1.0, 250], [T.same + 0.1, 1040]];

export const Video: React.FC = () => {
  const t = useCurrentFrame() / 60;
  const s = track(t, CS), fx = track(t, CX), fy = track(t, CY);
  const inv = 1 / s;
  const anchorOp = Math.max(win(t, 0, S.hook[1], 0.01, 0.35), win(t, S.zoom[0] - 0.1, D0 + 0.2, 0.3, 0.15), win(t, D1, S.trial[0] + 0.1, 0.12, 0.4),
    win(t, S.limits[0], S.safety[1], 0.4, 0.4));
  const diveOp = win(t, D0 + 0.1, D1, 0.3, 0.12);
  const inBack = t > D1 - 0.1 && t < S.trial[0] + 0.3;
  const inSafety = t > S.safety[0] - 0.3;
  const body = {
    t, inv,
    water: t < S.hook[1] + 0.5 ? ramp(t, 0.2, 3.4) * 0.92 : 0,
    waterCold: 1,
    sensors: t > S.zoom[0] - 0.3 && t < D0 + 0.5 ? ramp(t, S.zoom[0], S.zoom[0] + 0.4) : 0,
    constrict: inBack || inSafety ? 1 : t > S.limits[0] - 0.3 ? 0.6 : 0,
    brown: inBack ? 1 - 0.45 * ramp(t, T.same, T.same + 1) : 0,
    heat: inBack ? 1 - 0.6 * ramp(t, T.same, T.same + 1) : 0,
    hormones: t < S.hook[1] + 0.5 ? ramp(t, T.norad - 0.2, T.norad + 0.5) : inBack ? ramp(t, T.same - 0.2, T.same + 0.6) : 0,
    heart: inSafety ? ramp(t, T.strains - 0.2, T.strains + 0.5) : 0,
    flow: 1,
    labels: [
      {text: 'Brown fat', sub: 'UCP1 → HEAT', px: 364, py: 236, lx: 400, ly: 330, k: inBack ? ramp(t, D1 + 0.1, D1 + 0.5) * (1 - ramp(t, D1 + 0.75, D1 + 0.95)) : 0, color: '#FDBA74'},
      {text: 'Vessels clamp', sub: 'CORE STAYS WARM', px: 150, py: 560, lx: -60, ly: 680, k: inBack ? ramp(t, T.same + 0.6, T.same + 1.1) : 0, color: '#F87171', align: 'right' as const},
      {text: 'Hormone surge', sub: 'NORADRENALINE · DOPAMINE', px: 300, py: 96, lx: 400, ly: 30, k: inBack ? ramp(t, T.dopamine - 0.3, T.dopamine + 0.2) : 0, color: '#60A5FA'},
      {text: 'Noradrenaline', sub: 'RELEASED', px: 300, py: 96, lx: 380, ly: 30, k: t < S.hook[1] ? ramp(t, T.norad, T.norad + 0.5) : 0, color: '#60A5FA'},
      {text: 'Heart works harder', sub: 'RATE + PRESSURE UP', px: 326, py: 338, lx: 420, ly: 440, k: inSafety ? ramp(t, T.strains, T.strains + 0.5) : 0, color: '#F87171'},
    ],
  };
  const bottomLeft = t < S.hook[1] ? 'SCHEMATIC BODY' : t < S.shower[1] ? 'EVERYDAY SCALE' : t < D1 ? 'MAGNIFIED ILLUSTRATION' : t < S.trial[0] ? 'SCHEMATIC' : t < S.limits[0] ? 'PLOS ONE · 2016' : t < S.cta[0] ? 'SOURCES: PUBMED · RNLI' : undefined;
  const bottomRight = t < S.hook[1] ? 'EUR J APPL PHYSIOL 2000' : t < S.shower[1] ? 'VALUES ILLUSTRATIVE' : t < D1 ? 'NOT TO SCALE' : t < S.trial[0] ? 'EUR J APPL PHYSIOL 2000' : t < S.limits[0] ? 'N = 3,018' : undefined;
  return (
    <AbsoluteFill style={{background: '#0B0E14', overflow: 'hidden'}}>
      <Background />
      {anchorOp > 0.001 && (
        <div style={{position: 'absolute', left: 0, top: 0, width: 600, height: 1180, opacity: anchorOp,
          transform: `translate(540px,1120px) scale(${s}) translate(${-fx}px,${-fy}px)`, transformOrigin: '0 0'}}>
          <Body {...body} />
        </div>
      )}
      <Sparkles />
      <HookPanels />
      <Shower />
      <BackBars />
      <Trial />
      <Limits />
      <Safety />
      <CTA />
      {diveOp > 0.001 && (
        <AbsoluteFill style={{opacity: diveOp}}>
          <Sequence from={Math.round(D0 * 60)} durationInFrames={Math.round(DUR * 60)} layout="none">
            <DeepDive dur={Math.round(DUR * 60)} warp={warp} />
          </Sequence>
        </AbsoluteFill>
      )}
      <Vignette />
      <MicroLabels bottomLeft={bottomLeft} bottomRight={bottomRight} />
      <Captions />
    </AbsoluteFill>
  );
};
