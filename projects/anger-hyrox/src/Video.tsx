import React from 'react';import {AbsoluteFill} from 'remotion';import './fonts';
import {Stitch,boundaries} from './fx/Transitions';import {SCENES,TRANS} from './timeline';
import {Grade} from './ov/Grade';import {MicroLabels} from './ov/MicroLabels';import {Cards} from './ov/Cards';import {Captions,Cue} from './ov/Captions';import caps from './captions.json';
const B=boundaries(SCENES);
export const Video:React.FC=()=>(<AbsoluteFill style={{background:'#0B0E14'}}><Stitch scenes={SCENES} trans={TRANS}/><Grade/>
<MicroLabels topic="ANGER · THE ALARM" items={[
{from:0,fig:'FIG.01',name:'THE TRIGGER',note:'Illustration · CC0 body',readout:'arousal rising'},
{from:B[0],fig:'FIG.02',name:'VENTING',note:'Illustration',readout:'heat stays up'},
{from:B[1],fig:'FIG.03',name:'BRAIN CUTAWAY',note:'Illustration · not to scale',readout:'alarm vs brake'},
{from:B[2],fig:'FIG.04',name:'COOLING DOWN',note:'Illustration',readout:'breath · sleep'},
{from:B[3],fig:'FIG.05',name:'THE PAUSE',note:'Illustration',readout:'control'}]}/>
<Cards cards={[
{a:B[0]+11.5,b:B[0]+16.5,kicker:'154 STUDIES · 10,189 PEOPLE',rows:[['g = -0.02','venting / raising arousal'],['g = -0.63','calming activities']],src:'Kjaervik & Bushman 2024',y:1320},
{a:B[1]+14,b:B[1]+19,kicker:'CBT FOR ANGER',rows:[['76%','better off than untreated'],['50','studies · 1,640 people']],src:'Beck & Fernandez 1998',y:1320},
{a:B[2]+2,b:B[2]+6.5,kicker:'SLEEP',rows:[['2 nights','restricted sleep'],['anger up','adaptation gone']],src:'Krizan & Hisler 2019',y:1320}]}/>
<Captions cues={caps as Cue[]}/></AbsoluteFill>);
