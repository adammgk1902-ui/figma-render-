import React from 'react';
import {Sequence,spring,useCurrentFrame} from 'remotion';
import {INTER,MONO} from '../fonts';
// EXACT Opus Motion Library components (MIT, Govindu Sasanka), copied verbatim into
// src/opus/ with their core deps, authorized by Adam 2026-12-22. Only props/timing/
// colors adapted to figma palette; component source untouched.
import {branchGrow} from '../opus/motions/shape/branch-grow';
import {eyesBlink} from '../opus/motions/fx/eyes-blink';
import {bubbles as bubblesMotion} from '../opus/motions/environment/bubbles';
import {snowfall} from '../opus/motions/environment/snowfall';
import {heartDrawFill} from '../opus/motions/shape/heart-draw-fill';
import {beatPulseRings} from '../opus/motions/music/beat-pulse-rings';
import {swirlPortal} from '../opus/motions/fx/swirl-portal';
const clamp01=(v:number)=>Math.min(1,Math.max(0,v));
const prog=(f:number,a:number,b:number)=>clamp01((f-a)/Math.max(1,b-a));
const back=(k:number)=>{const c=1.70158;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2);};

// Exact components are full-frame (1080x1920, centre 540/960): scale whole stage
// into the hero box, Sequence so their internal frame 0 lands on the word.
const Stage:React.FC<{size:number;at:number;zoom?:number;mask?:boolean;children:React.ReactNode}>
=({size,at,zoom=1,mask,children})=>(
 <div style={{position:'absolute',inset:0,overflow:'hidden',
  ...(mask?{WebkitMaskImage:'radial-gradient(circle at 50% 50%, black 58%, transparent 74%)',
            maskImage:'radial-gradient(circle at 50% 50%, black 58%, transparent 74%)'}:{})}}>
  <Sequence from={Math.max(0,Math.round(at*60))} layout="none">
   <div style={{position:'absolute',left:'50%',top:'50%',width:1080,height:1920,
    marginLeft:-540,marginTop:-960,transform:`scale(${(size/1080)*zoom})`,transformOrigin:'50% 50%'}}>
    {children}
   </div>
  </Sequence>
 </div>);
const Box:React.FC<{size:number;children:React.ReactNode}>=({size,children})=>(
 <div style={{position:'relative',width:size,height:size}}>{children}</div>);

export const BranchGrow:React.FC<{size:number;start:number;layout?:'neuron'|'radial'|'tree';color?:string;tip?:string;pulse?:string;seed?:number;depth?:number}>
=({size,start,layout='neuron',color='#7DD3FC',tip='#F59E0B',pulse='#7FE0E8',seed=3,depth=6})=>{
 const C=branchGrow.component;
 return(<Box size={size}><Stage size={size} at={start} mask zoom={layout==='tree'?1.15:1.02}>
  <C {...branchGrow.defaultProps} layout={layout} depth={depth} seed={seed} color={color}
   tipColor={tip} pulseColor={pulse} diagram={false} label="" sublabel=""
   startAt={6} framesPerLevel={13} pulses/>
 </Stage></Box>);};

export const PulseRings:React.FC<{size:number;start:number;color?:string;beats?:number[]}>
=({size,start,color='#F59E0B'})=>{
 const C=beatPulseRings.component;
 return(<Box size={size}><Stage size={size} at={start} zoom={1.15}>
  <C {...beatPulseRings.defaultProps} background="transparent" centerText="" centerCaption=""
   accent={color} accent2="#3B82F6" bpm={96} thickness={9} lifeBeats={2.2} fillDisc={false}/>
 </Stage></Box>);};

export const Eyes:React.FC<{size:number;start:number}>=({size,start})=>{
 const C=eyesBlink.component;
 return(<Box size={size}><Stage size={size} at={start} zoom={1}>
  <C {...eyesBlink.defaultProps} background="transparent" variant="character" eyeStyle="sclera"
   showSubject={false} x={0.5} y={0.5} size={1.35} spacing={0.95} color="#0B0E14"
   subjectColor="#F5F7FB" happyAt={-1} hop={false} delay={0}
   blinks={[36,150,264]} maxOffset={46}
   looks={[{at:24,x:-1,y:0},{at:72,x:1,y:-0.3},{at:132,x:0,y:0.4},{at:180,x:-0.6,y:0}]}/>
 </Stage></Box>);};

export const Bubbles:React.FC<{size:number;start:number;deadAt?:number}>
=({size,start,deadAt=99})=>{
 const f=useCurrentFrame();const C=bubblesMotion.component;
 const dead=prog(f,deadAt*60,deadAt*60+18);
 return(<Box size={size}>
  <div style={{opacity:1-dead*0.92}}><Stage size={size} at={start} zoom={1.25}>
   <C {...bubblesMotion.defaultProps} mode="cluster" background="transparent" backdrop={false}
    count={95} radiusRange={[18,78]} speed={1.5} foam seed={7}/>
  </Stage></div>
  {dead>0&&<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}
    style={{position:'absolute',inset:0,overflow:'visible'}}>
   <g stroke="#EF4444" strokeWidth={16} strokeLinecap="round"
     style={{filter:'drop-shadow(0 0 24px #EF4444)'}}>
    <line x1={size*0.28} y1={size*0.28} x2={size*0.28+size*0.44*dead} y2={size*0.28+size*0.44*dead}/>
    <line x1={size*0.72} y1={size*0.28} x2={size*0.72-size*0.44*dead} y2={size*0.28+size*0.44*dead}/></g>
  </svg>}
 </Box>);};

// cooling = exact snowfall (drift, transparent overlay)
export const Frost:React.FC<{size:number;start:number}>=({size,start})=>{
 const C=snowfall.component;
 return(<Box size={size}><Stage size={size} at={start} zoom={1.15} mask>
  <C {...snowfall.defaultProps} mode="drift" background="transparent" backdrop={false}
   color="#BAE6FD" density={1.1} size={4.2} speed={1.15} wind={0.6} seed={5}/>
 </Stage></Box>);};

export const Heart:React.FC<{size:number;at:number}>=({size,at})=>{
 const C=heartDrawFill.component;
 return(<Box size={size}><Stage size={size} at={at} zoom={1.35} mask>
  <C {...heartDrawFill.defaultProps} icon="heart" background="#0B0E14" frame={false}
   pencil={false} color="#EF4444" outlineColor="#F87171" glowColor="#F97316"
   size={0.42} drawDur={54} startAt={6} sparkleCount={6}/>
 </Stage></Box>);};

// twist = exact swirl-portal spiral
export const Spiral:React.FC<{size:number;start:number}>=({size,start})=>{
 const C=swirlPortal.component;
 return(<Box size={size}><Stage size={size} at={start} zoom={1.1}>
  <C {...swirlPortal.defaultProps} background="" x={0.5} y={0.5} radius={360}
   openAt={4} spin={0.55} ovalX={0.92} drips={false} wash={0} sparks={14}
   colors={{rim:'#1E3A8A',armA:'#3B82F6',armB:'#F59E0B',core:'#EFF6FF',glow:'#38BDF8'}}/>
 </Stage></Box>);};

// paw: no paw preset in library; kept v4 glyph (reported honestly)
export const Paw:React.FC<{size:number;at:number}>=({size,at})=>{
 const f=useCurrentFrame();const t=f/60;
 const wag=Math.sin(Math.max(0,t-at)*16)*Math.exp(-Math.max(0,t-at)*1.1)*14+Math.sin(t*2.2)*3;
 const toes=[[0.18,0.34],[0.38,0.20],[0.62,0.20],[0.82,0.34]];
 return(<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}
  style={{overflow:'visible',transform:`rotate(${wag}deg)`,filter:'drop-shadow(0 0 20px rgba(245,158,11,.7))'}}>
  {toes.map(([x,y],i)=>{const s=back(prog(f,at*60+i*5,at*60+i*5+12));
   return <ellipse key={i} cx={x*size} cy={y*size} rx={size*0.10*s} ry={size*0.14*s} fill="#F59E0B"/>;})}
  <ellipse cx={size/2} cy={size*0.66} rx={size*0.30*back(prog(f,at*60,at*60+14))}
   ry={size*0.24*back(prog(f,at*60,at*60+14))} fill="#FBBF24"/></svg>);};

export const MotionHero:React.FC<{x:number;y:number;size:number;at:number;label:string;children:React.ReactNode;seed?:number}>
=({x,y,size,at,label,children,seed=1})=>{
 const f=useCurrentFrame();const t=f/60;
 const k=spring({frame:f-Math.round(at*60),fps:60,config:{damping:12,stiffness:170,mass:0.7}});
 return(<div style={{position:'absolute',left:x,top:y,width:size+120,marginLeft:-(size+120)/2,textAlign:'center',opacity:Math.min(1,k*1.6)}}>
  <div style={{display:'flex',justifyContent:'center',transform:`scale(${k}) translateY(${Math.sin(t*1.6+seed)*9}px)`}}>{children}</div>
  <div style={{display:'inline-block',marginTop:16,padding:'10px 24px',borderRadius:999,
   background:'rgba(12,16,26,.92)',border:'1.5px solid #3B82F6',fontFamily:INTER,fontWeight:700,
   fontSize:30,letterSpacing:1.5,color:'#F5F7FB'}}>{label}</div></div>);};
export const MonoTag:React.FC<{children:React.ReactNode}>=({children})=>(
 <span style={{fontFamily:MONO,fontSize:22,letterSpacing:2,color:'#38BDF8'}}>{children}</span>);
