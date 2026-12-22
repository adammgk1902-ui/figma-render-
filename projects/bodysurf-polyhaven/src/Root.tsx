import React from 'react';
import {Composition} from 'remotion';
import {Video} from './Video';
export const Root: React.FC = () => (
  <Composition id="BodysurfPolyhaven" component={Video} durationInFrames={1800} fps={60} width={1080} height={1920} />
);
