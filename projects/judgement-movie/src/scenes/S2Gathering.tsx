import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
// PLACEHOLDER until the helper's scene arrives
export const S2Gathering: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #2a2f3d 0%, #0B0E14 70%)', color: '#556', fontSize: 40, justifyContent: 'center', alignItems: 'center'}}>S2Gathering {f}/{dur}</AbsoluteFill>;
};
