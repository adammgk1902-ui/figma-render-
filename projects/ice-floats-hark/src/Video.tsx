import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import './fonts';
import {S, T} from './timeline';
import {track, ramp, win, mono, KF} from './util';
import {Background, Vignette, MicroLabels, Captions} from './c/Chrome';
import {Lake} from './c/Lake';
import {HookCard, Numbers, Interrupt, LakeCard, CTA} from './c/Overlays';
import {DeepDive} from './dive/DeepDive';

const D0 = S.dive[0], D1 = S.dive[1], DUR = D1 - D0;
// warp: seconds -> dive p, reveals land on voice lines (same keys in sfx.py)
export const WK: [number, number][] = [[21.8, 0], [22.91, 0.14], [24.27, 0.26],
  [25.79, 0.36], [26.87, 0.44], [28.53, 0.54], [29.77, 0.64], [30.85, 0.74],
  [32.31, 0.84], [33.33, 0.9], [35.51, 0.97], [37.0, 1.0]];
const WARP = mono(WK.map((k) => k[0]), WK.map((k) => k[1]));
const warp = (p0: number) => WARP(D0 + p0 * DUR);
// anchor camera: local 940x900, point (fx,fy) -> screen (540,1010)
const CS: KF[] = [[0, 1.02], [S.numbers[0] - 0.2, 1.02], [S.numbers[0] + 0.7, 0.56],
  [S.zoom[0] - 0.2, 0.56], [S.zoom[0] + 0.2, 1.0], [D0 + 0.15, 2.3],
  [D1, 2.1], [D1 + 0.35, 0.56],
  [S.lake[0] - 0.2, 0.56], [S.lake[0] + 0.7, 0.94], [S.cta[0], 0.94]];
const CX: KF[] = [[0, 470], [S.numbers[0] - 0.2, 470], [S.numbers[0] + 0.7, 940],
  [S.zoom[0] - 0.2, 940], [S.zoom[0] + 0.2, 470], [D1 + 0.35, 940],
  [S.lake[0] - 0.2, 940], [S.lake[0] + 0.7, 470]];
const CY: KF[] = [[0, 450], [S.numbers[0] - 0.2, 450], [S.numbers[0] + 0.7, 980],
  [S.zoom[0] - 0.2, 980], [S.zoom[0] + 0.2, 450], [D0 + 0.15, 250],
  [D1, 260], [D1 + 0.35, 980], [S.lake[0] - 0.2, 980], [S.lake[0] + 0.7, 470]];

export const Video: React.FC = () => {
  const t = useCurrentFrame() / 60;
  const s = track(t, CS), fx = track(t, CX), fy = track(t, CY);
  const inv = 1 / s;
  const anchorOp = Math.max(
    win(t, 0, S.zoom[1], 0.01, 0.35),
    win(t, S.zoom[0] - 0.1, D0 + 0.2, 0.3, 0.15),
    win(t, D1 + 0.16, S.cta[0] + 0.2, 0.3, 0.5));
  const diveOp = win(t, D0 + 0.1, D1, 0.3, 0.12);
  const inLake = t > S.lake[0] - 0.3 && t < S.cta[0] + 0.2;
  const lake = {
    t, inv,
    cube: t < S.numbers[0] ? ramp(t, 0.15, T.floats + 0.25) : 0,
    lid: inLake ? ramp(t, T.freezes2 - 0.2, T.lid + 0.4) : 0,
    layers: inLake ? ramp(t, T.densest - 0.2, T.four + 0.5) : 0,
    sink: inLake ? ramp(t, T.sinks2 - 0.25, T.sinks2 + 0.4)
      * (1 - ramp(t, T.colder, T.colder + 0.5)) : 0,
    insulate: inLake ? ramp(t, T.insulates - 0.2, T.insulates + 0.5) : 0,
    fish: inLake ? ramp(t, T.fish - 0.6, T.fish + 0.4) : 0,
    labels: [
      {text: 'Ice floats', sub: 'SOLID ON TOP OF LIQUID', px: 470, py: 210, lx: 620, ly: 130,
        k: t < S.numbers[0] ? ramp(t, T.floats - 0.1, T.floats + 0.5)
          * (1 - ramp(t, T.end - 0.2, T.end + 0.3)) : 0, color: '#7DD3FC'},
      {text: 'Lake below', sub: 'FISH UNDER THE ICE', px: 620, py: 700, lx: 590, ly: 782,
        k: t < S.numbers[0] ? ramp(t, T.lakes - 0.3, T.lakes + 0.4) : 0, color: '#38BDF8'},
      {text: 'Floating lid', sub: 'ICE SHEET ON THE SURFACE', px: 470, py: 235, lx: 560, ly: 128,
        k: inLake ? ramp(t, T.lid - 0.2, T.lid + 0.4)
          * (1 - ramp(t, S.cta[0] - 0.4, S.cta[0])) : 0, color: '#BAE6FD'},
    ],
  };
  const bottomLeft = t < S.numbers[0] ? 'SCHEMATIC LAKE'
    : t < S.zoom[0] ? 'SOURCES: USGS'
    : t < D1 ? 'MAGNIFIED ILLUSTRATION'
    : t < S.lake[0] ? 'ILLUSTRATIVE TANKS'
    : t < S.cta[0] ? 'SOURCES: USGS · NOAA' : undefined;
  const bottomRight = t < S.cta[0] ? 'NOT TO SCALE' : undefined;
  return (
    <AbsoluteFill style={{background: '#0B0E14', overflow: 'hidden'}}>
      <Background />
      {anchorOp > 0.001 && (
        <div style={{position: 'absolute', left: 0, top: 0, width: 940, height: 900,
          opacity: anchorOp, transformOrigin: '0 0',
          transform: `translate(540px,1010px) scale(${s}) translate(${-fx}px,${-fy}px)`}}>
          <Lake {...lake} />
        </div>)}
      <HookCard /><Numbers /><Interrupt /><LakeCard /><CTA />
      {diveOp > 0.001 && (
        <AbsoluteFill style={{opacity: diveOp}}>
          <Sequence from={Math.round(D0 * 60)} durationInFrames={Math.round(DUR * 60)}
            layout="none">
            <DeepDive dur={Math.round(DUR * 60)} warp={warp} />
          </Sequence>
        </AbsoluteFill>)}
      <Vignette />
      <MicroLabels bottomLeft={bottomLeft} bottomRight={bottomRight} />
      <Captions />
    </AbsoluteFill>
  );
};
