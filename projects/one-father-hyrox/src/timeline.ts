import type {SceneDef,TransDef} from './fx/Transitions';
import {S_Hook,S_Tree,S_Eve,S_Migration,S_Cta} from './scenes/OneFatherScenes';
export const FPS=60;
export const SCENES:SceneDef[]=[{id:'hook',comp:S_Hook,sec:8.48},{id:'scenario',comp:S_Tree,sec:12.47},{id:'mechanism',comp:S_Eve,sec:14.16},{id:'limits',comp:S_Migration,sec:14.66},{id:'cta',comp:S_Cta,sec:5.65}];
export const TRANS:TransDef[]=[{kind:'whip',sec:0.5},{kind:'fly',sec:0.8},{kind:'focus',sec:0.7},{kind:'sweep',sec:0.8}];
export const TOTAL=SCENES.reduce((a,s)=>a+s.sec,0);export const NFRAMES=Math.round(TOTAL*FPS);
