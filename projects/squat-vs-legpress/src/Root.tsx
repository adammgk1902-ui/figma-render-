import React from 'react';
import {Composition} from 'remotion';
import {Video} from './Video';
import {NFRAMES} from './timeline';
export const Root: React.FC = () => (
  <Composition id="SquatVsLegPress" component={Video} durationInFrames={NFRAMES} fps={60} width={1080} height={1920} />
);
