import React from 'react';
import {AbsoluteFill,useCurrentFrame,spring,interpolate} from 'remotion';
import {INTER,MONO,EMOJI} from '../fonts';
import {Actor,Inline,YawnChain} from './Act';
const pop=(f:number,at:number,st=150)=>spring({frame:f-Math.round(at*60),fps:60,config:{damping:16,stiffness:st,mass:0.7}});
const fade=(t:number,a:number,b:number)=>interpolate(t,[a,a+0.3,b-0.3,b],[0,1,1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
const Card:React.FC<{x:number;y:number;w:number;at:number;label:string;children:React.ReactNode;accent?:boolean}>=({x,y,w,at,label,children,accent})=>{
 const f=useCurrentFrame();const k=pop(f,at);
 return(<div style={{position:'absolute',left:x,top:y,width:w,borderRadius:22,background:'rgba(12,16,26,.92)',border:`1.5px solid ${accent?'#3B82F6':'#263048'}`,padding:'26px 30px',opacity:k,transform:`translateY(${(1-k)*30}px) scale(${0.94+0.06*k})`,boxSizing:'border-box'}}>
 <div style={{fontFamily:MONO,fontSize:19,letterSpacing:2.5,color:'#8B93A7',textTransform:'uppercase',marginBottom:12}}>{label}</div>{children}</div>);};
const Big:React.FC<{children:React.ReactNode;color?:string;size?:number}>=({children,color='#F5F7FB',size=54})=>(
 <div style={{fontFamily:INTER,fontWeight:800,fontSize:size,lineHeight:1.08,letterSpacing:-1.5,color}}>{children}</div>);
// travelling copy-particles between two actors (contagion in flight)
const CopyStream:React.FC<{x0:number;y0:number;x1:number;y1:number;start:number;end:number;e?:string}>=({x0,y0,x1,y1,start,end,e='🥱'})=>{
 const t=useCurrentFrame()/60; if(t<start||t>end) return null;
 return <>{[0,1,2].map(i=>{const k=((t-start)*0.9+i/3)%1;
  const x=x0+(x1-x0)*k, y=y0+(y1-y0)*k-Math.sin(k*Math.PI)*90;
  return <div key={i} style={{position:'absolute',left:x,top:y,fontFamily:EMOJI,fontSize:54,
   opacity:Math.sin(k*Math.PI),transform:`translate(-50%,-50%) scale(${0.6+k*0.7}) rotate(${Math.sin(k*9)*14}deg)`}}>{e}</div>;})}</>;};
export const Scenes:React.FC=()=>{
 const f=useCurrentFrame();const t=f/60;
 const half=Math.round(50*interpolate(t,[8.9,10.1],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:(x)=>1-Math.pow(1-x,3)}));
 return(<AbsoluteFill>
 {/* HOOK open loop: hero yawns, contagion chain spreads, dog wags on "dog" */}
 <div style={{opacity:fade(t,0,4.44)}}>
  <Actor e="🥱" x={540} y={500} size={330} at={0.05} seed={1} label="🥱 THE YAWN"
   reactions={[{at:0.55,kind:'yawn',dur:1.3},{at:2.75,kind:'yawn',dur:1.15}]}
   swaps={[{at:2.0,e:'😲'},{at:2.7,e:'🥱'}]}/>
  <YawnChain x={540} y={1010} size={104} start={1.55} gap={0.5} count={3}/>
  <Card x={90} y={1240} w={900} at={2.4} label="Open loop · payoff coming" accent>
   <Big size={58}>Why does even your <Inline e="🐶" seed={7} reactions={[{at:3.02,kind:'wag'},{at:3.8,kind:'bounce'}]}/> catch it?</Big>
   <div style={{fontFamily:INTER,fontSize:34,color:'#8B93A7',marginTop:10}}>Stay to the end. The answer loops.</div></Card>
 </div>
 {/* SEE / COPY: eyes glance, yawn copies fly to brain, brain pulses on "mirror" */}
 <div style={{opacity:fade(t,4.44,8.68)}}>
  <Actor e="👀" x={300} y={600} size={210} at={4.44} seed={2} label="👀 SEEING"
   reactions={[{at:4.5,kind:'look',dur:1.5},{at:6.3,kind:'look',dur:1.4}]}/>
  <CopyStream x0={430} y0={720} x1={700} y1={700} start={5.2} end={8.5}/>
  <Actor e="🧠" x={760} y={560} size={300} at={5.56} seed={3} label="🧠 BRAIN"
   reactions={[{at:5.94,kind:'pulse'},{at:6.72,kind:'pulse',dur:1.3},{at:7.7,kind:'zap'}]}/>
  <Card x={90} y={1220} w={900} at={6.72} label="Curiosity box" accent>
   <Big size={62}>Copied by <span style={{color:'#3B82F6'}}>[???]</span> neurons</Big>
   <div style={{fontFamily:INTER,fontSize:34,color:'#8B93A7',marginTop:10}}>Reveal inside the dive ↓</div></Card>
 </div>
 {/* DIVE labels + twist: mirror flips/shines, heart beats, twist spins */}
 <div style={{opacity:fade(t,8.68,14.6)}}>
  <Card x={90} y={470} w={900} at={8.8} label="Reveal · 🪞 mirror neurons" accent>
   <Big size={56}><Inline e="🪞" seed={4} reactions={[{at:8.85,kind:'flip',dur:1.1},{at:10.4,kind:'flip',dur:1.1}]}/> Mirror neurons copy the yawn</Big></Card>
  <Card x={90} y={1320} w={900} at={8.9} label="Proof · contagion rate">
   <Big size={92} color="#38BDF8">{half}% <span style={{fontSize:40,color:'#F5F7FB'}}>of us catch it</span></Big>
   <div style={{height:22,borderRadius:11,background:'#263048',marginTop:16}}><div style={{height:22,width:`${half*2}%`,maxWidth:'100%',borderRadius:11,background:'#3B82F6'}}/></div>
   <div style={{fontFamily:INTER,fontSize:32,color:'#8B93A7',marginTop:14}}><Inline e="❤️" seed={8} reactions={[{at:11.06,kind:'pulse'},{at:11.5,kind:'pulse'}]}/> More from family than strangers</div></Card>
  {t>=12.9&&<div style={{position:'absolute',left:540,top:900,transform:`translate(-50%,-50%) scale(${pop(f,13,260)})`,textAlign:'center'}}>
   <Actor e="🌀" x={0} y={-300} size={230} at={13} seed={9} noRing
    reactions={[{at:13,kind:'spin',dur:1.15},{at:13,kind:'zap'}]}/>
   <div style={{fontFamily:INTER,fontWeight:900,fontSize:64,color:'#F59E0B',textShadow:'0 6px 30px #000',marginTop:190}}>THE TWIST</div></div>}
 </div>
 {/* PROOF oxygen: bubbles wobble, get stamped dead */}
 <div style={{opacity:fade(t,14.6,18.62)}}>
  <Actor e="🫧" x={540} y={520} size={300} at={14.7} seed={6} label="🫧 OXYGEN" glow="#EF4444"
   reactions={[{at:15.0,kind:'wobble'},{at:16.32,kind:'shake'},{at:17.48,kind:'droop',dur:1.2}]}
   swaps={[{at:17.55,e:'😵'}]}/>
  <Card x={90} y={1240} w={900} at={15.18} label="Provine 1987 · oxygen changed" accent>
   <Big size={60}>Yawning: <span style={{color:'#EF4444'}}>didn't budge</span></Big>
   <div style={{fontFamily:INTER,fontSize:34,color:'#8B93A7',marginTop:12}}>100% O₂ · extra CO₂ · exercise → same yawns</div></Card>
  <Card x={90} y={1520} w={900} at={16.4} label="Myth status"><Big size={48}><Inline e="🫧" seed={12} reactions={[{at:17.6,kind:'shake'}]} swaps={[{at:17.7,e:'🚫'}]}/> Oxygen theory: <span style={{color:'#EF4444'}}>dead</span></Big></Card>
 </div>
 {/* COOLING + dog payoff: snowflake shivers into brain, dog wags/bounces */}
 <div style={{opacity:fade(t,18.62,23.14)}}>
  <Actor e="🧠" x={380} y={540} size={280} at={18.7} seed={3} label="🧠 BRAIN"
   reactions={[{at:19.54,kind:'pulse',dur:1.3},{at:20.6,kind:'shiver',dur:1.2}]}/>
  <Actor e="❄️" x={800} y={600} size={210} at={19.08} seed={10} label="❄️ COOLING" glow="#38BDF8"
   moveX={[19.3,20.8,0,-190]}
   reactions={[{at:19.1,kind:'shiver',dur:2.4},{at:20.9,kind:'bounce'}]}/>
  <CopyStream x0={660} y0={680} x1={500} y1={680} start={19.6} end={21.0} e="❄️"/>
  <Card x={90} y={1140} w={900} at={19.4} label="Hypothesis · brain radiator">
   <Big size={52}>A yawn may cool the brain</Big>
   <div style={{fontFamily:INTER,fontSize:32,color:'#8B93A7',marginTop:10}}>Honest limit: mechanism still debated</div></Card>
  <Card x={90} y={1480} w={900} at={21.2} label="Open loop closed · 🐶 dog" accent>
   <Big size={52}><Inline e="🐶" seed={7} reactions={[{at:21.25,kind:'wag',dur:1.4},{at:22.3,kind:'bounce'}]}/> 21 of 29 dogs caught human yawns</Big></Card>
 </div>
 {/* CTA share + loop: hero yawns, chain contagion, droops to sleep */}
 <div style={{opacity:fade(t,23.14,30)}}>
  <Actor e="🥱" x={540} y={500} size={320} at={23.3} seed={1} label="🥱 SEND IT ON"
   reactions={[{at:24.2,kind:'yawn',dur:1.3},{at:26.24,kind:'yawn',dur:1.2},{at:28.3,kind:'droop',dur:1.5}]}
   swaps={[{at:25.6,e:'😲'},{at:26.2,e:'🥱'},{at:28.5,e:'😴'}]}/>
  <YawnChain x={540} y={1000} size={104} start={25.0} gap={0.55} count={3}/>
  <Card x={90} y={1200} w={900} at={23.6} label="Share · pass the yawn" accent>
   <Big size={64}>Send this to someone who always yawns back</Big>
   <div style={{fontFamily:INTER,fontSize:36,color:'#8B93A7',marginTop:12}}>Seeing a yawn is exactly how it starts… ↺</div></Card>
 </div>
 </AbsoluteFill>);};
