import React from 'react';
import {Composition, useCurrentFrame} from 'remotion';
import {Proof} from './Proof';
const Motion: React.FC = () => { const f = useCurrentFrame(); return <Proof pro={true} frame={f} />; };
export const Root: React.FC = () => (
  <Composition id="IceLatticePro" component={Motion} durationInFrames={480} fps={60} width={1080} height={1920} />
);
