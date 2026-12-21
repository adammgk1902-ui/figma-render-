import React from 'react';
import {useCurrentFrame,spring} from 'remotion';
import {B,S} from '../timeline';
import {clamp,ramp,rng,track,lerp} from '../util';
import {INTER,MONO,EMOJI} from '../fonts';

// Emoji anchor (Adam 2026-12-21): 🧠 hero + label, glow/scan rings/particles in-scene.
const R=rng(42);
const SLEEP=Array.from({length:26},(_,i)=>({a:(i/26)*Math.PI*2,rad:0.62+R()*0.3,d:R(),ph:R()*6.28,s:44+R()*36}));
const SPARK=Array.from({length:18},()=>({a:R()*Math.PI*2,rad:0.55+R()*0.5,d:R(),s:36+R()*30}));

export const Brain:React.FC=()=>{
 const f=useCurrentFrame();const t=f/60;
 if(t>S.dive[0]+0.3&&t<S.back[0]-0.3)return null;
 const build=ramp(t,B.adenosine,B.brake);
 const plug=ramp(t,B.plugs,B.a2a+0.4)*(1-ramp(t,B.crash,B.crash+0.9));
 const alert=ramp(t,B.neurons,B.alert+0.5);
 const crash=ramp(t,B.crash,B.crash+0.8);
 const glow=alert*(1-crash*0.7);
 const cx=track(t,[[0,540],[S.cup[0],540],[S.cup[0]+0.6,800],[S.dive[0]-0.4,800],[S.dive[0]+0.3,540],[S.back[0]-0.3,540],[S.back[0]+0.4,540],[30,540]]);
 const cy=track(t,[[0,830],[S.build[0],830],[S.build[0]+0.6,1090],[S.cup[0],1090],[S.cup[0]+0.6,1290],[S.dive[0]-0.4,1290],[S.dive[0]+0.3,960],[S.back[0]-0.3,960],[S.back[0]+0.4,830],[S.cta[0],830],[30,850]]);
 const size=track(t,[[0,540],[S.build[0],540],[S.build[0]+0.6,430],[S.cup[0],430],[S.cup[0]+0.6,330],[S.dive[0]-0.4,330],[S.dive[0]+0.3,1500],[S.back[0]-0.3,1500],[S.back[0]+0.4,470],[S.cta[0],470],[S.cta[0]+0.5,560],[30,560]]);
 const diveFade=1-ramp(t,S.dive[0]+0.05,S.dive[0]+0.3)+ramp(t,S.back[0]-0.3,S.back[0]+0.1);
 const pop=spring({frame:f, fps:60, config:{damping:13,stiffness:170,mass:0.8}});
 const bob=Math.sin(t*1.4)*10;
 const sway=Math.sin(t*0.7)*2.2;
 const pillY=cy-size*0.52;
 const showLegend=t<S.cup[0]||t>=S.cta[0];
 const legendY=t>=S.cta[0]?1230:1400;
 const ringCol=glow>0.4?'#F59E0B':'#38BDF8';
 return (<div style={{position:'absolute',inset:0,opacity:clamp(diveFade)}}>
  <div style={{position:'absolute',left:cx,top:cy+bob,width:size*1.9,height:size*1.9,transform:'translate(-50%,-50%)',borderRadius:'50%',
   background:`radial-gradient(circle, rgba(${glow>0.4?'245,158,11':'59,130,246'},${0.28+0.3*glow}) 0%, rgba(11,14,20,0) 65%)`}}/>
  <svg style={{position:'absolute',left:cx,top:cy+bob,transform:'translate(-50%,-50%)',overflow:'visible'}} width={size*1.5} height={size*1.5} viewBox="-100 -100 200 200">
   {[0,1,2].map(i=>(<ellipse key={i} cx="0" cy="0" rx={86+i*7} ry={86+i*7} fill="none" stroke={ringCol} strokeWidth="0.7" opacity={0.35-i*0.08}
     strokeDasharray="6 5" strokeDashoffset={-t*(14+i*7)*(i%2?-1:1)} transform={`rotate(${i*32+t*4}) scale(1 ${0.82+i*0.1})`}/>))}
   <circle cx="0" cy="0" r="78" fill="none" stroke="#263048" strokeWidth="0.6" opacity="0.7"/>
  </svg>
  {SLEEP.map((d,i)=>{const on=build>d.d||t>=S.back[0];if(!on)return null;
   const a=d.a+t*0.12;const x=cx+Math.cos(a)*size*d.rad*0.78;const y=cy+bob+Math.sin(a)*size*d.rad*0.62;
   const k=spring({frame:f-Math.round((B.adenosine+d.d*2.6)*60),fps:60,config:{damping:12,stiffness:200}});
   return (<div key={'s'+i} style={{position:'absolute',left:x,top:y,transform:`translate(-50%,-50%) scale(${clamp(k)})`,
    fontFamily:EMOJI,fontSize:d.s,opacity:0.95,filter:'drop-shadow(0 0 12px rgba(56,189,248,.8))'}}>😴</div>);})}
  {t>B.caffeine-0.2&&t<S.dive[0]&&SPARK.map((d,i)=>{
   const k=ramp(t,B.caffeine+d.d*1.4,B.caffeine+1.1+d.d*1.4);
   const x=lerp(285,cx+Math.cos(d.a)*size*d.rad*0.7,k);const y=lerp(760,cy+bob+Math.sin(d.a)*size*d.rad*0.55,k);
   return (<div key={'c'+i} style={{position:'absolute',left:x,top:y,transform:'translate(-50%,-50%)',
    fontFamily:EMOJI,fontSize:d.s,opacity:0.95*k,filter:'drop-shadow(0 0 14px rgba(245,158,11,.9))'}}>⚡</div>);})}
  <div style={{position:'absolute',left:cx,top:cy+bob,transform:`translate(-50%,-50%) rotate(${sway}deg) scale(${0.6+0.4*clamp(pop)})`,
   fontFamily:EMOJI,fontSize:size,lineHeight:1,
   filter:`drop-shadow(0 0 ${34+50*glow}px rgba(${glow>0.4?'245,158,11':'59,130,246'},.75)) saturate(${1-crash*0.45}) brightness(${1-crash*0.25})`}}>🧠</div>
  {t>S.cup[0]&&Array.from({length:5},(_,i)=>{const on=plug>i/5;
   const x=cx+(i-2)*size*0.24;const y=cy+bob+size*0.44;
   return (<div key={'r'+i} style={{position:'absolute',left:x,top:y,transform:`translate(-50%,-50%) scale(${on?1.18:0.9})`,
    fontFamily:EMOJI,fontSize:size*0.17,opacity:on?1:0.45,
    filter:on?'drop-shadow(0 0 16px rgba(245,158,11,.95))':'grayscale(.4)'}}>🧩</div>);})}
  <div style={{position:'absolute',left:cx,top:pillY,transform:'translate(-50%,-50%)',whiteSpace:'nowrap',
   fontFamily:INTER,fontWeight:800,fontSize:38,letterSpacing:5,color:'#F5F7FB',
   background:'rgba(13,18,28,.92)',border:'2.5px solid #3B82F6',borderRadius:999,padding:'12px 34px',
   opacity:(t>=S.back[0]&&t<S.cta[0])?0:1}}>
   <span style={{fontFamily:EMOJI}}>🧠</span> BRAIN</div>
  {showLegend&&<div style={{position:'absolute',left:540,top:legendY,transform:'translate(-50%,-50%)',whiteSpace:'nowrap',
   display:'flex',gap:30,fontFamily:INTER,fontWeight:700,fontSize:32,color:'#F5F7FB',
   background:'rgba(13,18,28,.88)',border:'1.5px solid #263048',borderRadius:999,padding:'14px 36px'}}>
   <span><span style={{fontFamily:EMOJI}}>😴</span> adenosine</span>
   <span><span style={{fontFamily:EMOJI}}>⚡</span> caffeine</span>
   <span><span style={{fontFamily:EMOJI}}>🧩</span> receptor</span>
  </div>}
  <div style={{position:'absolute',left:540,bottom:118,transform:'translateX(-50%)',whiteSpace:'nowrap',
   fontFamily:MONO,fontSize:25,letterSpacing:3.5,color:'#8B93A7'}}>
   {plug>0.5?'🧩 RECEPTORS PLUGGED':build>0.3?'😴 SLEEP PRESSURE RISING':'ADENOSINE SYSTEM'}</div>
 </div>);
};
export {clamp};
