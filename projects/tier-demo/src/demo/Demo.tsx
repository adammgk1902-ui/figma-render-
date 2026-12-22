// Side-by-side proof comps for the two render tiers, same shot, same overlays:
//   Demo-Pro : Blender/Cycles plate (public/pro/copper_field.mp4 + track.json from the blender workflow) + Remotion overlays
//   Demo-Std : WebGL plate (S_CopperStd) + the same overlays
import React from 'react';
import {AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {RefCaption, CapWord} from '../ov/RefCaption';
import {PinLabel} from '../ov/PinLabel';
import {S_CopperStd, HERO_BL} from './S_CopperStd';
import {project} from './copperCam';
import track from './track.json';

const WORDS: CapWord[] = [
  {w: 'Everything', s: 0.0, e: 0.66}, {w: 'warm', s: 0.66, e: 1.04, key: true}, {w: 'gives', s: 1.04, e: 1.28},
  {w: 'off', s: 1.28, e: 1.48}, {w: 'tiny', s: 1.48, e: 1.78}, {w: 'bits', s: 1.78, e: 2.02}, {w: 'of', s: 2.02, e: 2.16}, {w: 'energy,', s: 2.16, e: 2.48},
];
const Grade: React.FC = () => (
  <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(20,24,31,0.35) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 75%, rgba(10,12,16,0.35) 100%)'}} />
);
const Overlays: React.FC<{pin: {x: number; y: number} | null}> = ({pin}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [95, 110], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (<>
    <Grade />
    {pin && <PinLabel x={pin.x} y={pin.y} label="COPPER ATOM" len={170} o={o} />}
    <RefCaption words={WORDS} />
  </>);
};
export const DemoPro: React.FC = () => {
  const f = useCurrentFrame();
  const a = (track as any).anchors?.hero?.[f];
  return (<AbsoluteFill style={{background: '#000'}}>
    <OffthreadVideo src={staticFile('pro/copper_field.mp4')} />
    <Overlays pin={a ? {x: a[0] * 1080, y: a[1] * 1920} : null} />
  </AbsoluteFill>);
};
export const DemoStd: React.FC = () => {
  const f = useCurrentFrame();
  const p = project(f, HERO_BL, [HERO_BL[0], HERO_BL[2], -HERO_BL[1]]);
  return (<AbsoluteFill style={{background: '#000'}}>
    <S_CopperStd />
    <Overlays pin={p} />
  </AbsoluteFill>);
};
