import React from 'react';
import {Composition} from 'remotion';
import {Video, WORDS} from './Video';
import {FPS, W, H} from './lib';

const fullFrames = Math.ceil((WORDS[WORDS.length - 1].end + 0.85) * FPS);

export const Root: React.FC = () => (
  <Composition
    id="StrongestMaterials"
    component={Video}
    durationInFrames={fullFrames}
    fps={FPS}
    width={W}
    height={H}
  />
);
