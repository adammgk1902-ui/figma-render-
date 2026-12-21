import React from 'react';
import {useCurrentFrame,spring} from 'remotion';
import {B,S} from '../timeline';
import {clamp,ramp,lerp} from '../util';
import {INTER,MONO} from '../fonts';

const Card:React.FC<{x:number;y:number;w:number;at:number;label:string;accent?:string;children:React.ReactNode}>=({x,y,w,at,label,accent,children})=>{
 const f=useCurrentFrame();const t=f/60;
 const p=spring({frame:f-Math.round(at*60),fps:60,config:{damping:16,stiffness:150,mass:0.7}});
 if(t<at-0.05)return null;
 return (<div style={{position:'absolute',left:x,top:y,width:w,borderRadius:22,background:'rgba(12,16,26,.92)',
  border:`1.5px solid ${accent||'#263048'}`,padding:'26px 32px',opacity:clamp(p),
  transform:`translateY(${30*(1-p)}px) scale(${0.94+0.06*p})`,fontFamily:INTER,color:'#F5F7FB'}}>
  <div style={{fontFamily:MONO,fontSize:19,letterSpacing:2.5,color:'#8B93A7',textTransform:'uppercase',marginBottom:12}}>{label}</div>
  {children}</div>);
};
const Big:React.FC<{children:React.ReactNode;color?:string;size?:number}>=({children,color,size})=>(
 <div style={{fontSize:size||92,fontWeight:800,letterSpacing:-3,lineHeight:1.02,color:color||'#F5F7FB',fontVariantNumeric:'tabular-nums'}}>{children}</div>);
const Sub:React.FC<{children:React.ReactNode}>=({children})=>(
 <div style={{fontSize:30,color:'#AEB6C8',lineHeight:1.35,marginTop:10}}>{children}</div>);
const Bar:React.FC<{k:number;color:string;label:string;val:string}>=({k,color,label,val})=>(
 <div style={{marginTop:16}}>
  <div style={{display:'flex',justifyContent:'space-between',fontFamily:MONO,fontSize:21,color:'#8B93A7'}}><span>{label}</span><span style={{color}}>{val}</span></div>
  <div style={{height:16,borderRadius:8,background:'#1A2236',marginTop:7,overflow:'hidden'}}>
   <div style={{height:'100%',width:`${clamp(k)*100}%`,background:color,borderRadius:8}}/></div></div>);
const easeOut=(k:number)=>1-Math.pow(1-clamp(k),3);

export const Overlays:React.FC=()=>{
 const f=useCurrentFrame();const t=f/60;
 const inS=(a:number,b:number)=>t>=a&&t<b;
 return (<>
  {inS(S.hook[0],S.build[0])&&<>
   <Card x={70} y={1280} w={940} at={B.energy-0.2} label="The trick" accent="#F59E0B">
    <Big color="#F59E0B">Not energy.</Big><Sub>Coffee doesn't add fuel — it hides the tiredness signal.</Sub></Card>
   <Card x={70} y={1540} w={940} at={B.hides} label="Borrowed alertness">
    <Big size={64}>A brake, released</Big></Card>
  </>}
  {inS(S.build[0],S.cup[0])&&<>
   <Card x={70} y={470} w={560} at={B.adenosine-0.2} label="All day awake">
    <Big color="#38BDF8">{Math.round(easeOut(ramp(t,B.adenosine,B.brake))*100)}%</Big>
    <Sub>adenosine building (illustrative)</Sub>
    <Bar k={easeOut(ramp(t,B.adenosine,B.brake))} color="#38BDF8" label="SLEEP PRESSURE" val="rising"/></Card>
   <Card x={660} y={470} w={350} at={B.receptors} label="Receptors">
    <Big size={72}>A1·A2A</Big><Sub>sleepy switches</Sub></Card>
   <Card x={70} y={1460} w={940} at={B.brake-0.3} label="The brake" accent="#38BDF8">
    <Big size={68}>Adenosine presses it down</Big></Card>
  </>}
  {inS(S.cup[0],S.dive[0])&&<>
   {/* cup UI mockup */}
   <div style={{position:'absolute',left:70,top:470,width:430,height:620,borderRadius:28,background:'rgba(12,16,26,.92)',border:'1.5px solid #263048',fontFamily:INTER}}>
    <div style={{fontFamily:MONO,fontSize:19,letterSpacing:2.5,color:'#8B93A7',padding:'26px 32px 0'}}>☕ COFFEE · 8 FL OZ CUP</div>
    <svg width={430} height={380} viewBox="0 0 430 380">
     {/* saucer */}
     <ellipse cx="205" cy="338" rx="165" ry="24" fill="#1A2236" stroke="#4C7BD9" strokeWidth="4"/>
     <ellipse cx="205" cy="330" rx="120" ry="16" fill="#263048"/>
     {/* mug body: clear silhouette */}
     <path d="M70,120 L340,120 L328,300 C326,322 310,334 288,334 L122,334 C100,334 84,322 82,300 Z" fill="#F5F7FB" stroke="#4C7BD9" strokeWidth="5"/>
     {/* coffee inside */}
     <path d="M78,148 L332,148 L326,238 L84,238 Z" fill="#4A2408"/>
     <ellipse cx="205" cy="148" rx="127" ry="20" fill="#6B3410"/>
     <ellipse cx="205" cy="146" rx="105" ry="15" fill="#8A4B1C"/>
     <ellipse cx="170" cy="143" rx="42" ry="7" fill="#C98A4B" opacity="0.8"/>
     {/* handle */}
     <path d="M340,165 C410,165 412,275 332,282" fill="none" stroke="#F5F7FB" strokeWidth="26" strokeLinecap="round"/>
     <path d="M340,165 C410,165 412,275 332,282" fill="none" stroke="#4C7BD9" strokeWidth="30" strokeLinecap="round" opacity="0.25"/>
     {/* coffee bean mark on mug */}
     <ellipse cx="205" cy="282" rx="26" ry="34" fill="#6B3410" transform="rotate(18 205 282)"/>
     <path d="M196,252 C214,272 196,292 214,312" fill="none" stroke="#F5F7FB" strokeWidth="5" strokeLinecap="round"/>
     {/* steam */}
     {[140,205,270].map((x,i)=><path key={i} d={`M${x},112 C${x-20},82 ${x+20},62 ${x},28`} fill="none" stroke="#E2E8F0" strokeWidth="8" strokeLinecap="round" opacity={0.55+0.4*Math.sin(t*3+i*2)} strokeDasharray="12 12" strokeDashoffset={-t*70}/>)}
    </svg>
    <div style={{padding:'0 32px',color:'#F5F7FB'}}>
     <Big color="#F59E0B" size={84}>{Math.round(easeOut(ramp(t,B.mg,B.mg+1))*95)} mg</Big>
     <Sub>caffeine in a typical brewed cup</Sub></div>
   </div>
   <Card x={540} y={470} w={470} at={B.races-0.2} label="Absorption">
    <Big size={76} color="#38BDF8">99%</Big><Sub>absorbed within ~45 min</Sub>
    <Bar k={easeOut(ramp(t,B.races,B.peak+0.6))} color="#38BDF8" label="IN BLOOD" val="fast"/></Card>
   <Card x={540} y={900} w={470} at={B.peak-0.2} label="Peak levels" accent="#F59E0B">
    <Big size={76} color="#F59E0B">30–60</Big><Sub>minutes to peak plasma</Sub></Card>
   <Card x={70} y={1460} w={940} at={B.min30+0.4} label="Destination">
    <Big size={64}>Straight to the receptors →</Big></Card>
  </>}
  {inS(S.back[0],S.cta[0])&&<>
   <Card x={70} y={470} w={560} at={B.neurons-0.2} label="Brake released" accent="#F59E0B">
    <Big color="#F59E0B" size={80}>Alert ↑</Big><Sub>neurons fire more freely</Sub>
    <Bar k={easeOut(ramp(t,B.neurons,B.alert+0.6))} color="#F59E0B" label="ALERTNESS" val="up"/></Card>
   <Card x={660} y={470} w={350} at={B.keeps} label="But…">
    <Big size={64} color="#38BDF8">Still</Big><Sub>adenosine keeps building behind the plug</Sub></Card>
   <Card x={70} y={1000} w={940} at={B.half-0.2} label="Half-life · mean ≈5 h (range 1.5–9.5 h)">
    <div style={{display:'flex',gap:36,alignItems:'baseline'}}>
     <Big size={88}>{Math.round(lerp(95,47.5,easeOut(ramp(t,B.half,B.five+0.8))))} mg</Big>
     <Sub>left after ~5 hours</Sub></div>
    <Bar k={lerp(1,0.5,easeOut(ramp(t,B.half,B.five+0.8)))} color="#F59E0B" label="CAFFEINE REMAINING" val="½"/>
    <svg width={876} height={120} viewBox="0 0 876 120" style={{marginTop:14}}>
     <path d={`M0,15 ${Array.from({length:44},(_,i)=>{const x=i*20;const k=i/43;return `L${x},${15+95*(1-Math.pow(0.5,k*2))}`;}).join(' ')}`} fill="none" stroke="#263048" strokeWidth="4"/>
     <path d={`M0,15 ${Array.from({length:44},(_,i)=>{const x=i*20;const k=i/43;const on=ramp(t,B.half,B.crash);return k<=on?`L${x},${15+95*(1-Math.pow(0.5,k*2))}`:'';}).join(' ')}`} fill="none" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round"/>
    </svg></Card>
   <Card x={70} y={1470} w={940} at={B.crash-0.2} label="The crash" accent="#EF4444">
    <Big size={64} color="#EF4444">Plug fades. Brake returns.</Big>
    <Sub>Honest limit: your half-life varies — genetics, pregnancy, meds. FDA/EFSA ceiling ≈400 mg/day for most adults.</Sub></Card>
  </>}
  {inS(S.cta[0],30)&&<>
   <Card x={70} y={1420} w={940} at={B.send-0.2} label="Send this" accent="#F59E0B">
    <Big size={70}>To your three-cup friend ☕</Big>
    <Sub>It's not energy. It's a borrowed brake release.</Sub></Card>
  </>}
 </>);
};
