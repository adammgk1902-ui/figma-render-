import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Background,Vignette,MicroLabels,Captions} from './c/Chrome';
import {Brain} from './c/Brain';
import {Overlays} from './c/Overlays';
import {DeepDive} from './dive/DeepDive';
export const Video:React.FC=()=>(<AbsoluteFill style={{background:'#0B0E14'}}>
 <Background/><Brain/><DeepDive/><Overlays/><Vignette/>
 <MicroLabels bottomLeft="Sources: FDA · EFSA 2015 · NCBI" bottomRight="Values illustrative"/>
 <Captions/></AbsoluteFill>);
