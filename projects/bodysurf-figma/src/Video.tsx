import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Background,Vignette,MicroLabels,Captions,ProgressBar} from './c/Chrome';
import {Scenes} from './c/Scenes';
import {DeepDive} from './dive/DeepDive';
export const Video:React.FC=()=>(<AbsoluteFill style={{background:'#0B0E14'}}>
 <Background/><DeepDive/><Scenes/><Vignette/>
 <MicroLabels bottomLeft="Physics: slope gravity + planing" bottomRight="Values illustrative"/>
 <Captions/><ProgressBar/></AbsoluteFill>);
