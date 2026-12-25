import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import './fonts';
import {S, T} from './timeline';
import {track, ramp, win, mono, KF} from './util';
import {Background, Vignette, MicroLabels, Captions} from './c/Chrome';
import {Atmosphere} from './c/Atmosphere';
import {HookCard, Spectrum, Proof, SunsetCard, Moon, CTA} from './c/Overlays';
import {DeepDive} from './dive/DeepDive';

const D0 = S.dive[0], D1 = S.dive[1], DUR = D1 - D0;
// warp: seconds -> dive p, reveals land on voice lines (same keys in sfx.py)
export const WK: [number, number][] = [[18.9, 0], [19.57, 0.18], [20.85, 0.36],
  [22.07, 0.5], [22.89, 0.58], [24.89, 0.68], [26.37, 0.78], [27.15, 0.86],
  [28.69, 0.94], [29.6, 1.0]];
const WARP = mono(WK.map((k) => k[0]), WK.map((k) => k[1]));
const warp = (p0: number) => WARP(D0 + p0 * DUR);
// anchor camera tracks: local point -> screen (540,1120)
const CS: KF[] = [[0, 0.9], [S.spectrum[0] - 0.2, 0.9], [S.spectrum[0] + 0.7, 0.58],
  [S.zoom[0] - 0.2, 0.58], [S.zoom[0] + 0.15, 0.9], [D0 + 0.1, 2.6],
  [D1, 2.4], [D1 + 0.8, 2.4], [S.proof[0] + 1.1, 0.58],
  [S.sunset[0] - 0.2, 0.58], [S.sunset[0] + 0.7, 0.82], [S.moon[0], 0.82]];
const CX: KF[] = [[0, 300], [S.spectrum[0] - 0.2, 300], [S.spectrum[0] + 0.7, 690],
  [S.zoom[0] - 0.2, 690], [S.zoom[0] + 0.15, 300], [D0 + 0.1, 300],
  [S.proof[0] + 1.1, 690], [S.sunset[0] - 0.2, 690], [S.sunset[0] + 0.7, 300]];
const CY: KF[] = [[0, 700], [S.spectrum[0] + 0.7, 700], [D0 + 0.1, 520],
  [D1, 500], [S.proof[0] + 1.1, 700], [S.sunset[0] + 0.7, 770]];

export const Video: React.FC = () => {
  const t = useCurrentFrame() / 60;
  const s = track(t, CS), fx = track(t, CX), fy = track(t, CY);
  const inv = 1 / s;
  const anchorOp = Math.max(
    win(t, 0, S.zoom[1], 0.01, 0.35),
    win(t, S.zoom[0] - 0.1, D0 + 0.2, 0.3, 0.15),
    win(t, D1, S.moon[0] + 0.1, 0.12, 0.4));
  const diveOp = win(t, D0 + 0.1, D1, 0.3, 0.12);
  const inSunset = t > S.sunset[0] - 0.3 && t < S.moon[0] + 0.2;
  const atmo = {
    t, inv,
    blue: t < S.dive[0] ? ramp(t, T.blue1 - 0.2, T.blue1 + 1.2)
      : inSunset ? 1 - 0.55 * ramp(t, T.away - 0.2, T.away + 0.8) : 1,
    sunset: inSunset ? ramp(t, S.sunset[0], T.sunset + 0.9) : 0,
    scatter: t < S.spectrum[0] ? ramp(t, T.blue1, T.blue1 + 1.4)
      : inSunset ? 1 - ramp(t, T.away - 0.1, T.away + 0.7)
      : t > D1 ? 1 : 0,
    rays: t < S.moon[0] ? ramp(t, T.sunlight - 0.2, T.sunlight + 0.6) : 0,
    labels: [
      {text: 'Atmosphere', sub: 'AIR COLUMN', px: 340, py: 330, lx: 508, ly: 310,
        k: t < S.spectrum[0] ? ramp(t, T.sky - 0.1, T.sky + 0.5)
          * (1 - ramp(t, T.where - 0.2, T.where + 0.3)) : 0, color: '#7DD3FC'},
      {text: 'Scattered blue', sub: 'REACHES YOUR EYES', px: 320, py: 680, lx: 508, ly: 640,
        k: t < S.spectrum[0] ? ramp(t, T.blueq - 0.1, T.blueq + 0.5)
          * (1 - ramp(t, S.spectrum[0] - 0.4, S.spectrum[0])) : 0, color: '#38BDF8'},
      {text: 'Air molecules', sub: 'N₂ + O₂', px: 300, py: 520, lx: 508, ly: 470,
        k: t > S.zoom[0] - 0.2 && t < D0 + 0.3
          ? ramp(t, T.zoom, T.zoom + 0.5) : 0, color: '#93C5FD'},
      {text: 'Long path', sub: 'BLUE SCATTERED AWAY', px: 250, py: 880, lx: 508, ly: 820,
        k: inSunset ? ramp(t, T.moreair - 0.1, T.moreair + 0.5)
          * (1 - ramp(t, S.moon[0] - 0.4, S.moon[0])) : 0, color: '#FDBA74'},
    ],
  };
  const bottomLeft = t < S.spectrum[0] ? 'SCHEMATIC ATMOSPHERE'
    : t < S.zoom[0] ? 'WAVELENGTHS ILLUSTRATIVE'
    : t < D1 ? 'MAGNIFIED ILLUSTRATION'
    : t < S.sunset[0] ? 'SOURCES: NASA · NOAA'
    : t < S.moon[0] ? 'PATH LENGTH ILLUSTRATIVE'
    : t < S.cta[0] ? 'MOON: ALMOST NO AIR' : undefined;
  const bottomRight = t < S.spectrum[0] ? 'NOT TO SCALE'
    : t < D1 ? 'NOT TO SCALE' : undefined;
  return (
    <AbsoluteFill style={{background: '#0B0E14', overflow: 'hidden'}}>
      <Background />
      {anchorOp > 0.001 && (
        <div style={{position: 'absolute', left: 0, top: 0, width: 600, height: 1180,
          opacity: anchorOp, transformOrigin: '0 0',
          transform: `translate(540px,1120px) scale(${s}) translate(${-fx}px,${-fy}px)`}}>
          <Atmosphere {...atmo} />
        </div>)}
      <HookCard /><Spectrum /><Proof /><SunsetCard /><Moon /><CTA />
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
