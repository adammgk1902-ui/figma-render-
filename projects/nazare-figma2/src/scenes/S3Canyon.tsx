import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
// PLACEHOLDER until helper delivery
export const S3Canyon: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: 'linear-gradient(180deg,#0B1A2A,#0B0E14)', color: '#345', fontSize: 80, alignItems: 'center', justifyContent: 'center', display: 'flex'}}>S3Canyon {Math.round(f / dur * 100)}%</AbsoluteFill>;
};
