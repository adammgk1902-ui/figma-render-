import React from 'react';
import {Composition} from 'remotion';
import {Video} from './Video';
import {FPS, W, H, DURATION_FRAMES} from './lib';
export const Root: React.FC = () => (
  <Composition id="LongevityStrength" component={Video}
    durationInFrames={DURATION_FRAMES} fps={FPS} width={W} height={H} />
);
