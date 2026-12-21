import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
export const Root: React.FC = () => (
  <Composition id="ColdWaterHark2" component={Main} durationInFrames={1800} fps={60} width={1080} height={1920} />
);
