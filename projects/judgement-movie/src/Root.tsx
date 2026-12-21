import React from 'react';
import {Composition, Sequence} from 'remotion';
import {Video} from './Video';
import {NFRAMES, S} from './timeline';
// JMTest: S3+S4 window only (render-speed probe on GitHub)
const A = Math.round((S.s3[0] - 0.3) * 60), B = Math.round((S.s4[1] + 0.3) * 60);
const Test: React.FC = () => <Sequence from={-A} layout="none"><Video /></Sequence>;
export const Root: React.FC = () => (<>
  <Composition id="JudgementMovie" component={Video} durationInFrames={NFRAMES} fps={60} width={1080} height={1920} />
  <Composition id="JMTest" component={Test} durationInFrames={B - A} fps={60} width={1080} height={1920} />
</>);
