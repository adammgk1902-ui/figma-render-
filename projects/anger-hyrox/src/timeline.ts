import type {SceneDef,TransDef} from './fx/Transitions';
import {S_Hook,S_Scenario,S_Brain,S_Limits,S_Cta} from './scenes/AngerScenes';
export const FPS=60;
export const SCENES:SceneDef[]=[{id:'hook',comp:S_Hook,sec:6.07},{id:'scenario',comp:S_Scenario,sec:18.76},{id:'mechanism',comp:S_Brain,sec:23.32},{id:'limits',comp:S_Limits,sec:14.47},{id:'cta',comp:S_Cta,sec:2.32}];
export const TRANS:TransDef[]=[{kind:'whip',sec:0.5},{kind:'fly',sec:0.8},{kind:'focus',sec:0.7},{kind:'sweep',sec:0.8}];
export const TOTAL=SCENES.reduce((a,s)=>a+s.sec,0);export const NFRAMES=Math.round(TOTAL*FPS);
