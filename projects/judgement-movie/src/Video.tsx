import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, interpolate} from 'remotion';
import './fonts';
import {S, XF, SK} from './timeline';
import {S1Trumpet} from './scenes/S1Trumpet';
import {S2Gathering} from './scenes/S2Gathering';
import {S3Records} from './scenes/S3Records';
import {S4Scale} from './scenes/S4Scale';
import {S5Sirat} from './scenes/S5Sirat';
import {S6Close} from './scenes/S6Close';
import {Grade} from './ov/Grade';
import {Subtitles} from './ov/Subtitles';
import {Cards} from './ov/Cards';
import {Titles} from './ov/Titles';
const LIST: [SK, React.FC<{dur: number}>][] = [['s1', S1Trumpet], ['s2', S2Gathering], ['s3', S3Records], ['s4', S4Scale], ['s5', S5Sirat], ['s6', S6Close]];
const H = XF / 2;
// each scene runs from (start - XF/2) to (end + XF/2) and fades in over its first XF seconds, on top of the previous one
const Fade: React.FC<{first: boolean; children: React.ReactNode}> = ({first, children}) => {
  const f = useCurrentFrame();
  const o = first ? 1 : interpolate(f, [0, XF * 60], [0, 1], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};
export const Video: React.FC = () => (
  <AbsoluteFill style={{background: '#05060A', overflow: 'hidden'}}>
    {LIST.map(([k, Comp], i) => {
      const a = i === 0 ? 0 : S[k][0] - H;
      const b = i === LIST.length - 1 ? S[k][1] : S[k][1] + H;
      const from = Math.round(a * 60), dur = Math.round(b * 60) - from;
      return (
        <Sequence key={k} from={from} durationInFrames={dur} layout="none">
          <Fade first={i === 0}><Comp dur={dur} /></Fade>
        </Sequence>
      );
    })}
    <Grade />
    <Titles />
    <Cards />
    <Subtitles />
  </AbsoluteFill>
);
