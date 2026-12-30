import React from 'react';
import {AbsoluteFill} from 'remotion';
import './fonts';
import {Film3D} from './rx/Scene';
import {Overlays} from './rx/Overlays';
export const Video: React.FC = () => (
  <AbsoluteFill style={{background: '#0B0E14'}}>
    <Film3D />
    <Overlays />
  </AbsoluteFill>
);
