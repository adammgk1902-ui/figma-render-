import React from 'react';
import {Composition} from 'remotion';
import {Video} from './Video';
import {NFRAMES, FPS} from './rx/world';
export const Root: React.FC = () => (<>
  <Composition id="Main" component={Video} durationInFrames={NFRAMES} fps={FPS} width={1080} height={1920} />
</>);
