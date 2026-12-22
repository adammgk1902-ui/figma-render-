import React from 'react';
import {Composition, Sequence} from 'remotion';
import {Video} from './Video';
import {NFRAMES, S} from './timeline';
// NazTest: S4->S5 window (probe)
const A = Math.round((S.s4[1] - 2) * 60), Bf = Math.round((S.s5[0] + 3) * 60);
const Test: React.FC = () => <Sequence from={-A} layout="none"><Video /></Sequence>;
export const Root: React.FC = () => (<>
  <Composition id="NazareFigma2" component={Video} durationInFrames={NFRAMES} fps={60} width={1080} height={1920} />
  <Composition id="NazTest" component={Test} durationInFrames={Bf - A} fps={60} width={1080} height={1920} />
</>);
