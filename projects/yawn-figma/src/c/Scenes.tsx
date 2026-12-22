import React from 'react';
import {AbsoluteFill,useCurrentFrame,spring,interpolate} from 'remotion';
import {INTER,MONO} from '../fonts';
import {BranchGrow,PulseRings,Eyes,Bubbles,Frost,Heart,Paw,Spiral,MotionHero} from './Motion';
const pop=(f:number,at:number,st=150)=>spring({frame:f-Math.round(at*60),fps:60,config:{damping:16,stiffness:st,mass:0.7}});
const fade=(t:number,a:number,b:number)=>interpolate(t,[a,a+0.3,b-0.3,b],[0,1,1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
const Card:React.FC<{x:number;y:number;w:number;at:number;label:string;children:React.ReactNode;accent?:boolean}>=({x,y,w,at,label,children,accent})=>{
 const f=useCurrentFrame();const k=pop(f,at);
 return(<div style={{position:'absolute',left:x,top:y,width:w,borderRadius:22,background:'rgba(12,16,26,.92)',border:`1.5px solid ${accent?'#3B82F6':'#263048'}`,padding:'26px 30px',opacity:k,transform:`translateY(${(1-k)*30}px) scale(${0.94+0.06*k})`,boxSizing:'border-box'}}>
 <div style={{fontFamily:MONO,fontSize:19,letterSpacing:2.5,color:'#8B93A7',textTransform:'uppercase',marginBottom:12}}>{label}</div>{children}</div>);};
const Big:React.FC<{children:React.ReactNode;color?:string;size?:number}>=({children,color='#F5F7FB',size=54})=>(
 <div style={{fontFamily:INTER,fontWeight:800,fontSize:size,lineHeight:1.08,letterSpacing:-1.5,color}}>{children}</div>);
// small inline motion glyphs inside cards
const Glyph:React.FC<{kind:'paw'|'heart'|'mirror'|'bubble';at:number}>=({kind,at})=>(
 <span style={{display:'inline-block',width:56,height:56,verticalAlign:'-12px',marginRight:6}}>
  {kind==='paw'&&<Paw size={56} at={at}/>}
  {kind==='heart'&&<Heart size={56} at={at}/>}
  {kind==='mirror'&&<BranchGrow size={56} start={at} layout="radial" depth={4} seed={5}/>}
  {kind==='bubble'&&<Bubbles size={56} start={at}/>}
 </span>);
export const Scenes:React.FC=()=>{
 const f=useCurrentFrame();const t=f/60;
 const half=Math.round(50*interpolate(t,[8.9,10.1],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:(x)=>1-Math.pow(1-x,3)}));
 return(<AbsoluteFill>
 {/* HOOK: beat-pulse-rings yawn wave + branch-grow contagion tree */}
 {t>=0&&t<=4.49&&<div style={{opacity:fade(t,0,4.44)}}>
  <MotionHero x={540} y={470} size={430} at={0.05} seed={1} label="THE YAWN · CONTAGION WAVE">
   <div style={{position:'relative',width:430,height:430}}>
    <div style={{position:'absolute',inset:0}}><BranchGrow size={430} start={0.15} layout="radial" depth={5} seed={3}/></div>
    <div style={{position:'absolute',inset:55}}><PulseRings size={320} start={0.3} beats={[0.55,2.75]}/></div>
   </div></MotionHero>
  <Card x={90} y={1240} w={900} at={2.4} label="Open loop · payoff coming" accent>
   <Big size={58}>Why does even your <Glyph kind="paw" at={3.02}/>dog catch it?</Big>
   <div style={{fontFamily:INTER,fontSize:34,color:'#8B93A7',marginTop:10}}>Stay to the end. The answer loops.</div></Card>
 </div>}
 {/* SEE/COPY: eyes-blink -> branch-grow neuron brain */}
 {t>=4.390000000000001&&t<=8.73&&<div style={{opacity:fade(t,4.44,8.68)}}>
  <MotionHero x={300} y={600} size={300} at={4.44} seed={2} label="SEEING">
   <Eyes size={300} start={4.44}/></MotionHero>
  <div style={{position:'absolute',left:468,top:760,fontSize:90,color:'#3B82F6',fontFamily:INTER,fontWeight:800,
   opacity:0.55+0.45*Math.sin(t*5),transform:`translateX(${Math.sin(t*5)*10}px)`}}>→</div>
  <MotionHero x={770} y={540} size={400} at={5.56} seed={3} label="BRAIN">
   <BranchGrow size={400} start={5.56} layout="neuron" depth={6} seed={7}/></MotionHero>
  <Card x={90} y={1220} w={900} at={6.72} label="Curiosity box" accent>
   <Big size={62}>Copied by <span style={{color:'#3B82F6'}}>[???]</span> neurons</Big>
   <div style={{fontFamily:INTER,fontSize:34,color:'#8B93A7',marginTop:10}}>Reveal inside the dive ↓</div></Card>
 </div>}
 {/* DIVE + twist spiral */}
 {t>=8.629999999999999&&t<=14.65&&<div style={{opacity:fade(t,8.68,14.6)}}>
  <Card x={90} y={470} w={900} at={8.8} label="Reveal · mirror neurons" accent>
   <Big size={56}><Glyph kind="mirror" at={8.85}/>Mirror neurons copy the yawn</Big></Card>
  <Card x={90} y={1320} w={900} at={8.9} label="Proof · contagion rate">
   <Big size={92} color="#38BDF8">{half}% <span style={{fontSize:40,color:'#F5F7FB'}}>of us catch it</span></Big>
   <div style={{height:22,borderRadius:11,background:'#263048',marginTop:16}}><div style={{height:22,width:`${half*2}%`,maxWidth:'100%',borderRadius:11,background:'#3B82F6'}}/></div>
   <div style={{fontFamily:INTER,fontSize:32,color:'#8B93A7',marginTop:14}}><Glyph kind="heart" at={11.06}/>More from family than strangers</div></Card>
  {t>=12.9&&<div style={{position:'absolute',left:540,top:900,transform:`translate(-50%,-50%) scale(${pop(f,13,260)})`,textAlign:'center'}}>
   <div style={{display:'flex',justifyContent:'center'}}><Spiral size={300} start={13}/></div>
   <div style={{fontFamily:INTER,fontWeight:900,fontSize:64,color:'#F59E0B',textShadow:'0 6px 30px #000',marginTop:26}}>THE TWIST</div></div>}
 </div>}
 {/* OXYGEN bubbles pop dead */}
 {t>=14.549999999999999&&t<=18.67&&<div style={{opacity:fade(t,14.6,18.62)}}>
  <MotionHero x={540} y={500} size={420} at={14.7} seed={6} label="OXYGEN">
   <Bubbles size={420} start={14.7} deadAt={17.55}/></MotionHero>
  <Card x={90} y={1240} w={900} at={15.18} label="Provine 1987 · oxygen changed" accent>
   <Big size={60}>Yawning: <span style={{color:'#EF4444'}}>didn't budge</span></Big>
   <div style={{fontFamily:INTER,fontSize:34,color:'#8B93A7',marginTop:12}}>100% O₂ · extra CO₂ · exercise → same yawns</div></Card>
  <Card x={90} y={1520} w={900} at={16.4} label="Myth status"><Big size={48}><Glyph kind="bubble" at={16.4}/>Oxygen theory: <span style={{color:'#EF4444'}}>dead</span></Big></Card>
 </div>}
 {/* COOLING frost + brain branch, dog paw payoff */}
 {t>=18.57&&t<=23.19&&<div style={{opacity:fade(t,18.62,23.14)}}>
  <MotionHero x={380} y={520} size={400} at={18.7} seed={3} label="BRAIN">
   <BranchGrow size={400} start={18.7} layout="neuron" depth={6} seed={11} color="#38BDF8"/></MotionHero>
  <MotionHero x={800} y={600} size={300} at={19.08} seed={10} label="COOLING">
   <Frost size={300} start={19.08}/></MotionHero>
  <Card x={90} y={1140} w={900} at={19.4} label="Hypothesis · brain radiator">
   <Big size={52}>A yawn may cool the brain</Big>
   <div style={{fontFamily:INTER,fontSize:32,color:'#8B93A7',marginTop:10}}>Honest limit: mechanism still debated</div></Card>
  <Card x={90} y={1480} w={900} at={21.2} label="Open loop closed · dog" accent>
   <Big size={52}><Glyph kind="paw" at={21.25}/>21 of 29 dogs caught human yawns</Big></Card>
 </div>}
 {/* CTA contagion tree spreads + pulse rings */}
 {t>=23.09&&t<=30.05&&<div style={{opacity:fade(t,23.14,30)}}>
  <MotionHero x={540} y={440} size={470} at={23.3} seed={1} label="SEND IT ON">
   <div style={{position:'relative',width:470,height:470}}>
    <BranchGrow size={470} start={23.4} layout="tree" depth={6} seed={17} color="#FBBF24" tip="#7DD3FC"/>
    <div style={{position:'absolute',left:75,top:20}}><PulseRings size={320} start={23.6} beats={[24.2,26.24]}/></div>
   </div></MotionHero>
  <Card x={90} y={1200} w={900} at={23.6} label="Share · pass the yawn" accent>
   <Big size={64}>Send this to someone who always yawns back</Big>
   <div style={{fontFamily:INTER,fontSize:36,color:'#8B93A7',marginTop:12}}>Seeing a yawn is exactly how it starts… ↺</div></Card>
 </div>}
 </AbsoluteFill>);};
