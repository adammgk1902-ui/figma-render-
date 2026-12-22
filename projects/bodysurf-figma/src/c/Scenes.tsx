import React from 'react';
import {AbsoluteFill, Sequence, spring, useCurrentFrame} from 'remotion';
import {INTER, MONO, EMOJI} from '../fonts';
import {S, B, C} from '../timeline';
import {win, ramp, clamp} from '../util';
import {Actor} from './Act';
// EXACT Opus Motion Library files (MIT), verbatim in src/opus/, Adam authorized.
// ocean-waves-layers = literal ocean waves; bubbles = literal underwater bubbles.
import {oceanWavesLayers} from '../opus/motions/environment/ocean-waves-layers';
import {bubbles as bubblesMotion} from '../opus/motions/environment/bubbles';

const Card: React.FC<{x:number;y:number;w:number;at:number;label:string;children:React.ReactNode;accent?:boolean}>
=({x,y,w,at,label,children,accent})=>{
 const f=useCurrentFrame();
 const k=spring({frame:f-Math.round(at*60),fps:60,config:{damping:16,stiffness:150,mass:0.7}});
 return(<div style={{position:'absolute',left:x,top:y,width:w,borderRadius:22,padding:'26px 32px',
  background:'rgba(12,16,26,.92)',border:`1.5px solid ${accent?C.blue:'#263048'}`,
  opacity:Math.min(1,k*1.5),transform:`translateY(${(1-k)*30}px) scale(${0.94+0.06*k})`,
  boxShadow:'0 24px 60px rgba(0,0,0,.45)'}}>
  <div style={{fontFamily:MONO,fontSize:19,letterSpacing:2.5,color:C.grey,textTransform:'uppercase',marginBottom:10}}>{label}</div>
  {children}</div>);};
const Big:React.FC<{children:React.ReactNode;color?:string;size?:number}>=({children,color=C.white,size=54})=>(
 <div style={{fontFamily:INTER,fontWeight:800,fontSize:size,lineHeight:1.12,letterSpacing:-1,color}}>{children}</div>);
const Pill:React.FC<{x:number;y:number;at:number;children:React.ReactNode}>=({x,y,at,children})=>{
 const f=useCurrentFrame();const k=spring({frame:f-Math.round(at*60),fps:60,config:{damping:13,stiffness:200,mass:.6}});
 return(<div style={{position:'absolute',left:x,top:y,transform:`translate(-50%,-50%) scale(${k})`,opacity:Math.min(1,k*1.6),
  padding:'12px 28px',borderRadius:999,background:'rgba(12,16,26,.94)',border:`1.5px solid ${C.blue}`,
  fontFamily:INTER,fontWeight:700,fontSize:32,letterSpacing:1.5,color:C.white,whiteSpace:'nowrap'}}>{children}</div>);};

// Anchor: wave-face cross-section, stiff body planing, gravity arrow. Reused, re-framed.
export const Anchor:React.FC<{x:number;y:number;scale:number;at:number;gravity?:boolean;label?:string}>
=({x,y,scale,at,gravity,label})=>{
 const f=useCurrentFrame();const t=f/60;
 const k=spring({frame:f-Math.round(at*60),fps:60,config:{damping:15,stiffness:140,mass:.8}});
 const bob=Math.sin(t*2.1)*8, slide=((t*90)%160)-80;
 return(<div style={{position:'absolute',left:x,top:y,transform:`translate(-50%,-50%) scale(${scale*k})`,opacity:Math.min(1,k*1.5)}}>
 <svg width={860} height={620} viewBox="0 0 860 620" style={{overflow:'visible'}}>
  <defs><linearGradient id="wv" x1="0" y1="0" x2="0" y2="1">
   <stop offset="0" stopColor="#38BDF8"/><stop offset=".55" stopColor="#1D4ED8"/><stop offset="1" stopColor="#0B2447"/>
  </linearGradient></defs>
  {/* wave face: crest top-left curling, slope down to trough right */}
  <path d="M40,560 L40,300 Q60,120 260,80 Q470,40 560,190 Q640,320 820,400 L820,560 Z" fill="url(#wv)" opacity=".92"/>
  <path d="M40,300 Q60,120 260,80 Q470,40 560,190 Q640,320 820,400" fill="none" stroke="#BAE6FD" strokeWidth={10} strokeLinecap="round"/>
  {/* foam dots on crest */}
  {Array.from({length:26},(_,i)=>{const u=i/25;const px=60+u*560,py=290-Math.sin(u*Math.PI)*205+u*105;
   return <circle key={i} cx={px} cy={py-14+Math.sin(t*3+i)*5} r={5+(i%4)*2.4} fill="#E0F2FE" opacity={.55+.4*Math.sin(t*2.4+i*1.7)}/>;})}
  {/* stiff bodysurfer planing down slope: head, straight body, one arm forward */}
  <g transform={`translate(${430+slide*.55},${255+bob+slide*.34}) rotate(24)`}>
   <line x1="-190" y1="26" x2="150" y2="6" stroke="#F5F7FB" strokeWidth={34} strokeLinecap="round"/>
   <line x1="-190" y1="26" x2="150" y2="6" stroke="#F59E0B" strokeWidth={20} strokeLinecap="round"/>
   <circle cx="196" cy="2" r="34" fill="#FCD9B8" stroke="#F5F7FB" strokeWidth={5}/>
   <line x1="120" y1="10" x2="265" y2="34" stroke="#FCD9B8" strokeWidth={17} strokeLinecap="round"/>
   <line x1="-185" y1="24" x2="-265" y2="2" stroke="#FCD9B8" strokeWidth={15} strokeLinecap="round"/>
   <line x1="-185" y1="30" x2="-260" y2="46" stroke="#FCD9B8" strokeWidth={15} strokeLinecap="round"/>
   {/* spray */}
   {Array.from({length:14},(_,i)=><circle key={i} cx={-200-i*13} cy={34+Math.sin(i*2.2+t*7)*16} r={4+(i%3)*2} fill="#E0F2FE" opacity={.85-i*.05}/>)}
  </g>
  {gravity&&<g stroke={C.amber} strokeWidth={11} strokeLinecap="round" style={{filter:'drop-shadow(0 0 14px #F59E0B)'}}>
   <line x1="470" y1="90" x2="470" y2={90+120*ramp(t,B.gravity,B.gravity+.5)}/>
   <path d="M438,182 L470,224 L502,182" fill="none"/></g>}
 </svg>
 {label&&<Pill x={430} y={600} at={at+.25}>{label}</Pill>}
 </div>);};

// Exact Opus ocean, clipped into a band (literal ocean waves)
const OceanBand:React.FC<{top:number;height:number;at:number}>=({top,height,at})=>{
 const Cmp=oceanWavesLayers.component;
 return(<div style={{position:'absolute',left:0,top,width:1080,height,overflow:'hidden',borderRadius:28,
  border:'1.5px solid #263048'}}>
  <Sequence from={Math.round(at*60)} layout="none">
   <div style={{position:'absolute',left:0,top:-760,width:1080,height:1920}}>
    <Cmp {...oceanWavesLayers.defaultProps} timeOfDay="night" layers={6} waveHeight={1.25}
     horizon={0.42} sunSize={0.35} foam glints title="" subtitle="" speed={1.15}/>
   </div></Sequence></div>);};
const BubblesBox:React.FC<{x:number;y:number;size:number;at:number}>=({x,y,size,at})=>{
 const Cmp=bubblesMotion.component;
 return(<div style={{position:'absolute',left:x-size/2,top:y-size/2,width:size,height:size,overflow:'hidden',
  WebkitMaskImage:'radial-gradient(circle,black 55%,transparent 72%)',maskImage:'radial-gradient(circle,black 55%,transparent 72%)'}}>
  <Sequence from={Math.round(at*60)} layout="none">
   <div style={{position:'absolute',left:'50%',top:'50%',width:1080,height:1920,marginLeft:-540,marginTop:-960,
    transform:`scale(${size/1080*1.3})`,transformOrigin:'50% 50%'}}>
    <Cmp {...bubblesMotion.defaultProps} mode="cluster" background="transparent" backdrop={false}
     count={80} radiusRange={[16,70]} speed={1.4} foam seed={11}/>
   </div></Sequence></div>);};

export const Scenes:React.FC=()=>{
 const f=useCurrentFrame();const t=f/60;
 const inWin=(a:number,b:number)=>win(t,a,b,.3,.3);
 return(<AbsoluteFill>
 {/* HOOK: wave anchor + open loop */}
 {t<S.swim[0]+.3&&<div style={{opacity:inWin(0,S.swim[0])}}>
   <Anchor x={540} y={900} scale={1.02} at={0.1} label="🌊 THE WAVE"/>
   <Card x={90} y={1330} w={900} at={B.wave} label="Open loop" accent>
     <Big>The wave does the <span style={{color:C.cyan}}>swimming</span> for you</Big>
     <div style={{fontFamily:INTER,fontSize:34,color:C.grey,marginTop:10}}>Stay — the twist is at the end 👀</div>
   </Card></div>}
 {/* SWIM: literal swimmer fighting strokes */}
 {t>S.swim[0]-.3&&t<S.board[0]+.3&&<div style={{opacity:inWin(S.swim[0],S.board[0])}}>
   <Actor e="🏊" x={540} y={820} size={430} at={S.swim[0]} label="🏊 SWIMMING" glow="#38BDF8"
     reactions={[{at:B.fight,kind:'shake'},{at:B.stroke,kind:'wobble'}]}/>
   <Card x={90} y={1220} w={900} at={B.fight} label="Your engine = you">
     <Big>Stroke… after stroke… <span style={{color:C.red}}>fighting</span> the water</Big>
     <div style={{display:'flex',gap:14,marginTop:22}}>
      {[0,1,2,3,4].map(i=><div key={i} style={{flex:1,height:26,borderRadius:13,
        background:i<Math.floor(ramp(t,B.stroke,B.stroke+1.1)*5.99)?C.red:'#263048'}}/>)}</div>
     <div style={{fontFamily:MONO,fontSize:22,color:C.grey,marginTop:12,letterSpacing:2}}>EFFORT ▲▲▲ · SPEED —</div>
   </Card></div>}
 {/* BOARD: you become the board */}
 {t>S.board[0]-.3&&t<S.dive[0]+.3&&<div style={{opacity:inWin(S.board[0],S.dive[0])}}>
   <Anchor x={540} y={860} scale={1.0} at={S.board[0]} label="🧍 YOU = THE BOARD"/>
   <Card x={90} y={1280} w={900} at={B.board} label="Bodysurfing" accent>
     <Big>Your body <span style={{color:C.amber}}>is</span> the board</Big>
     <div style={{fontFamily:INTER,fontSize:34,color:C.grey,marginTop:8}}>Chest + stiff body + one arm = the hull</div>
   </Card></div>}
 {/* TWIST: pattern interrupt, no board / no paddling */}
 {t>S.twist[0]-.3&&t<S.plane[0]+.3&&<div style={{opacity:inWin(S.twist[0],S.plane[0])}}>
   <Pill x={540} y={560} at={B.twist}>🌀 THE TWIST</Pill>
   <Actor e="🏄" x={300} y={950} size={330} at={B.noboard} label="🚫 NO BOARD" glow="#EF4444"
     reactions={[{at:B.noboard+.15,kind:'shake'}]}/>
   <Actor e="🏊" x={780} y={950} size={330} at={B.paddling-.35} label="🚫 NO PADDLING" glow="#EF4444"
     reactions={[{at:B.paddling,kind:'shake'}]}/>
   <svg width={1080} height={1920} style={{position:'absolute',inset:0,pointerEvents:'none'}}>
    {[300,780].map((cx,i)=>{const k=ramp(t,(i?B.paddling:B.noboard)+.1,(i?B.paddling:B.noboard)+.45);
     return <g key={i} stroke={C.red} strokeWidth={17} strokeLinecap="round" style={{filter:'drop-shadow(0 0 18px #EF4444)'}}>
      <line x1={cx-150} y1={800} x2={cx-150+300*k} y2={800+300*k}/>
      <line x1={cx+150} y1={800} x2={cx+150-300*k} y2={800+300*k}/></g>;})}
   </svg>
   <Card x={90} y={1400} w={900} at={B.paddling+.2} label="So what moves you?">
     <Big>The <span style={{color:C.cyan}}>wave</span> does. 🌊</Big></Card></div>}
 {/* PLANE: chest planing, dolphin hull, exact Opus ocean */}
 {t>S.plane[0]-.3&&t<S.energy[0]+.3&&<div style={{opacity:inWin(S.plane[0],S.energy[0])}}>
   <OceanBand top={470} height={560} at={S.plane[0]}/>
   <Actor e="🐬" x={540} y={760} size={380} at={B.dolphin-.5} label="🐬 DOLPHIN HULL" glow="#38BDF8"
     reactions={[{at:B.dolphin,kind:'bounce'}]}/>
   <Card x={90} y={1120} w={900} at={B.planes} label="Planing" accent>
     <Big>Chest skims the surface — <span style={{color:C.cyan}}>lift</span> holds you up</Big>
     <div style={{fontFamily:INTER,fontSize:32,color:C.grey,marginTop:8}}>Water pressure under you rises with speed². Less drag, more glide.</div>
   </Card>
   <BubblesBox x={880} y={1500} size={340} at={S.plane[0]}/>
   <Pill x={300} y={1500} at={B.dolphin+.3}>🫧 SPRAY + BUBBLES</Pill></div>}
 {/* ENERGY: wave energy -> speed gauge + proof */}
 {t>S.energy[0]-.3&&t<S.cta[0]+.3&&<div style={{opacity:inWin(S.energy[0],S.cta[0])}}>
   <Actor e="⚡" x={300} y={720} size={320} at={B.energy-.4} label="⚡ WAVE ENERGY" glow="#F59E0B"
     reactions={[{at:B.energy,kind:'zap'}]}/>
   <div style={{position:'absolute',left:520,top:670,fontFamily:INTER,fontWeight:800,fontSize:110,color:C.cyan,
     transform:`translateX(${Math.sin(t*6)*10}px)`}}>→</div>
   <Actor e="💨" x={800} y={720} size={320} at={B.speed-.4} label="💨 YOUR SPEED" glow="#38BDF8"
     reactions={[{at:B.speed,kind:'bounce'}]}/>
   <Card x={90} y={1140} w={900} at={B.energy} label="Proof · illustrative physics" accent>
     <Big size={64}>Drop 1 m down the face ≈ <span style={{color:C.amber}}>16 km/h</span></Big>
     <div style={{fontFamily:INTER,fontSize:32,color:C.grey,marginTop:8}}>v = √(2gh), before drag. Gravity pays, you ride.</div>
     <div style={{height:28,borderRadius:14,background:'#263048',marginTop:20,overflow:'hidden'}}>
      <div style={{height:'100%',width:`${ramp(t,B.energy,B.speed+.4)*100}%`,background:`linear-gradient(90deg,${C.blue},${C.cyan},${C.amber})`}}/></div>
   </Card></div>}
 {/* CTA: less fighting more flying, share + loop */}
 {t>S.cta[0]-.3&&<div style={{opacity:ramp(t,S.cta[0]-.15,S.cta[0]+.15)}}>
   <Anchor x={540} y={830} scale={1.02} at={S.cta[0]} label="🌊 RIDE THE WAVE"/>
   <Card x={90} y={1260} w={900} at={B.flying} label="Less fighting · more flying" accent>
     <Big>Send this to a <span style={{color:C.cyan}}>swimmer</span> 🏊</Big>
     <div style={{fontFamily:INTER,fontSize:34,color:C.grey,marginTop:10}}>
       …because the wave does the swimming for you ↺</div>
     <div style={{fontFamily:MONO,fontSize:21,color:C.amber,letterSpacing:2,marginTop:16}}>
       ⚠ LIFEGUARDED BEACH · NEVER ALONE · MIND RIP CURRENTS</div>
   </Card></div>}
 </AbsoluteFill>);};
