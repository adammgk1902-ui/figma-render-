import React from 'react';import {AbsoluteFill} from 'remotion';import './fonts';
import {Stitch,boundaries} from './fx/Transitions';import {SCENES,TRANS} from './timeline';
import {Grade} from './ov/Grade';import {MicroLabels} from './ov/MicroLabels';import {Cards} from './ov/Cards';
import {Captions,Cue} from './ov/Captions';import caps from './captions.json';
const B=boundaries(SCENES);
export const Video:React.FC=()=>(<AbsoluteFill style={{background:'#0B0E14'}}><Stitch scenes={SCENES} trans={TRANS}/><Grade/>
<MicroLabels topic="ONE FATHER · ONE TREE" items={[
{from:0,fig:'FIG.01',name:'ONE FATHER',note:'Illustration · CC0 body',readout:'lines converge'},
{from:B[0],fig:'FIG.02',name:'FATHER TO SON',note:'Illustration · not to scale',readout:'branches merge'},
{from:B[1],fig:'FIG.03',name:'MOTHER LINE',note:'Illustration',readout:'different ancestor'},
{from:B[2],fig:'FIG.04',name:'OUT OF AFRICA',note:'Illustration',readout:'60,000 years ago'},
{from:B[3],fig:'FIG.05',name:'ONE FAMILY TREE',note:'Illustration',readout:'all cousins'}]}/>
<Cards cards={[
{a:4.6,b:8.2,kicker:'Y-CHROMOSOMAL ADAM',rows:[['200–300K','years ago · Africa'],['1','surviving father line']],src:'Poznik et al. 2013 · Science',y:1320},
{a:B[1]+1.2,b:B[1]+5.4,kicker:'MITOCHONDRIAL EVE',rows:[['150–200K','years ago · Africa'],['not a couple','different times']],src:'Cann et al. 1987 · Nature',y:1320},
{a:B[2]+6.4,b:B[2]+10.6,kicker:'ANY TWO HUMANS',rows:[['99.9%','identical DNA'],['60K','years · out of Africa']],src:'Human genome variation',y:1320}]}/>
<Captions cues={caps as Cue[]}/></AbsoluteFill>);
