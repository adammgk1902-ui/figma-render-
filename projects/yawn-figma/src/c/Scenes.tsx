import React from 'react';
import {AbsoluteFill,useCurrentFrame,spring,interpolate} from 'remotion';
import {INTER,MONO,EMOJI} from '../fonts';
const pop=(f:number,at:number,st=150)=>spring({frame:f-Math.round(at*60),fps:60,config:{damping:16,stiffness:st,mass:0.7}});
const fade=(t:number,a:number,b:number)=>interpolate(t,[a,a+0.3,b-0.3,b],[0,1,1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
const Card:React.FC<{x:number;y:number;w:number;at:number;label:string;children:React.ReactNode;accent?:boolean}>=({x,y,w,at,label,children,accent})=>{
 const f=useCurrentFrame();const k=pop(f,at);
 return(<div style={{position:'absolute',left:x,top:y,width:w,borderRadius:22,background:'rgba(12,16,26,.92)',border:`1.5px solid ${accent?'#3B82F6':'#263048'}`,padding:'26px 30px',opacity:k,transform:`translateY(${(1-k)*30}px) scale(${0.94+0.06*k})`,boxSizing:'border-box'}}>
 <div style={{fontFamily:MONO,fontSize:19,letterSpacing:2.5,color:'#8B93A7',textTransform:'uppercase',marginBottom:12}}>{label}</div>{children}</div>);};
const Big:React.FC<{children:React.ReactNode;color?:string;size?:number}>=({children,color='#F5F7FB',size=54})=>(
 <div style={{fontFamily:INTER,fontWeight:800,fontSize:size,lineHeight:1.08,letterSpacing:-1.5,color}}>{children}</div>);
const Hero:React.FC<{e:string;x:number;y:number;size:number;at:number;label:string;glow?:string}>=({e,x,y,size,at,label,glow='#3B82F6'})=>{
 const f=useCurrentFrame();const t=f/60;const k=pop(f,at,170);
 return(<div style={{position:'absolute',left:x,top:y,width:size+160,marginLeft:-(size+160)/2,textAlign:'center',opacity:k,transform:`scale(${k}) translateY(${Math.sin(t*1.6+at)*10}px)`}}>
 <div style={{position:'absolute',left:'50%',top:size/2,width:size*1.25,height:size*1.25,transform:'translate(-50%,-50%)',borderRadius:'50%',border:`2px solid ${glow}55`,boxShadow:`0 0 90px ${glow}66, inset 0 0 70px ${glow}33`}}/>
 <div style={{fontFamily:EMOJI,fontSize:size,lineHeight:1.15,position:'relative'}}>{e}</div>
 <div style={{display:'inline-block',marginTop:14,padding:'10px 22px',borderRadius:999,background:'rgba(12,16,26,.92)',border:'1.5px solid #3B82F6',fontFamily:INTER,fontWeight:700,fontSize:30,color:'#F5F7FB'}}>{label}</div></div>);};
export const Scenes:React.FC=()=>{
 const f=useCurrentFrame();const t=f/60;
 const half=Math.round(50*interpolate(t,[8.9,10.1],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:(x)=>1-Math.pow(1-x,3)}));
 return(<AbsoluteFill>
 {/* HOOK open loop */}
 <div style={{opacity:fade(t,0,4.44)}}>
  <Hero e="🥱" x={540} y={560} size={360} at={0.1} label="🥱 THE YAWN"/>
  <Card x={90} y={1240} w={900} at={2.4} label="Open loop · payoff coming" accent>
   <Big size={58}>Why does even your <span style={{fontFamily:EMOJI}}>🐶</span> catch it?</Big>
   <div style={{fontFamily:INTER,fontSize:34,color:'#8B93A7',marginTop:10}}>Stay to the end. The answer loops.</div></Card>
 </div>
 {/* SEE / COPY */}
 <div style={{opacity:fade(t,4.44,8.68)}}>
  <Hero e="👀" x={300} y={600} size={210} at={4.44} label="👀 SEEING"/>
  <div style={{position:'absolute',left:470,top:760,fontSize:90,color:'#3B82F6',fontFamily:INTER,fontWeight:800}}>→</div>
  <Hero e="🧠" x={760} y={560} size={300} at={5.56} label="🧠 BRAIN"/>
  <Card x={90} y={1220} w={900} at={6.72} label="Curiosity box" accent>
   <Big size={62}>Copied by <span style={{color:'#3B82F6'}}>[???]</span> neurons</Big>
   <div style={{fontFamily:INTER,fontSize:34,color:'#8B93A7',marginTop:10}}>Reveal inside the dive ↓</div></Card>
 </div>
 {/* DIVE labels + twist interrupt */}
 <div style={{opacity:fade(t,8.68,14.6)}}>
  <Card x={90} y={470} w={900} at={8.8} label="Reveal · 🪞 mirror neurons" accent>
   <Big size={56}><span style={{fontFamily:EMOJI}}>🪞</span> Mirror neurons copy the yawn</Big></Card>
  <Card x={90} y={1320} w={900} at={8.9} label="Proof · contagion rate">
   <Big size={92} color="#38BDF8">{half}% <span style={{fontSize:40,color:'#F5F7FB'}}>of us catch it</span></Big>
   <div style={{height:22,borderRadius:11,background:'#263048',marginTop:16}}><div style={{height:22,width:`${half*2}%`,maxWidth:'100%',borderRadius:11,background:'#3B82F6'}}/></div>
   <div style={{fontFamily:INTER,fontSize:32,color:'#8B93A7',marginTop:14}}>❤️ More from family than strangers</div></Card>
  {t>=12.9&&<div style={{position:'absolute',left:540,top:900,transform:`translate(-50%,-50%) scale(${pop(f,13,260)}) rotate(${(1-pop(f,13,260))*-8}deg)`,textAlign:'center'}}>
   <div style={{fontFamily:EMOJI,fontSize:240}}>🌀</div>
   <div style={{fontFamily:INTER,fontWeight:900,fontSize:64,color:'#F59E0B',textShadow:'0 6px 30px #000'}}>THE TWIST</div></div>}
 </div>
 {/* PROOF oxygen */}
 <div style={{opacity:fade(t,14.6,18.62)}}>
  <Hero e="🫧" x={540} y={520} size={300} at={14.7} label="🫧 OXYGEN" glow="#EF4444"/>
  <Card x={90} y={1240} w={900} at={15.18} label="Provine 1987 · oxygen changed" accent>
   <Big size={60}>Yawning: <span style={{color:'#EF4444'}}>didn't budge</span></Big>
   <div style={{fontFamily:INTER,fontSize:34,color:'#8B93A7',marginTop:12}}>100% O₂ · extra CO₂ · exercise → same yawns</div></Card>
  <Card x={90} y={1520} w={900} at={16.4} label="Myth status"><Big size={48}>🫧 Oxygen theory: <span style={{color:'#EF4444'}}>dead</span></Big></Card>
 </div>
 {/* COOLING + debate + dog payoff */}
 <div style={{opacity:fade(t,18.62,23.14)}}>
  <Hero e="🧠" x={380} y={540} size={280} at={18.7} label="🧠 BRAIN"/>
  <Hero e="❄️" x={760} y={600} size={210} at={19.08} label="❄️ COOLING" glow="#38BDF8"/>
  <Card x={90} y={1140} w={900} at={19.4} label="Hypothesis · brain radiator">
   <Big size={52}>A yawn may cool the brain</Big>
   <div style={{fontFamily:INTER,fontSize:32,color:'#8B93A7',marginTop:10}}>Honest limit: mechanism still debated</div></Card>
  <Card x={90} y={1480} w={900} at={21.2} label="Open loop closed · 🐶 dog" accent>
   <Big size={52}><span style={{fontFamily:EMOJI}}>🐶</span> 21 of 29 dogs caught human yawns</Big></Card>
 </div>
 {/* CTA comment bait + loop */}
 <div style={{opacity:fade(t,23.14,30)}}>
  <Hero e="🥱" x={320} y={560} size={260} at={23.3} label="🥱 TEAM CAUGHT-IT"/>
  <Hero e="🛡️" x={760} y={560} size={260} at={24.24} label="🛡️ TEAM IMMUNE" glow="#22C55E"/>
  <Card x={90} y={1200} w={900} at={24.98} label="Comment your team" accent>
   <Big size={64}>Caught it, or immune?</Big>
   <div style={{fontFamily:INTER,fontSize:36,color:'#8B93A7',marginTop:12}}>Seeing a yawn is exactly how it starts… ↺</div></Card>
 </div>
 </AbsoluteFill>);};
