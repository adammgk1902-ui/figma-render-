import React,{useMemo} from 'react';
import {useCurrentFrame,spring} from 'remotion';
import {INTER,MONO} from '../fonts';
import {rng} from '../util';
// Opus Motion Library preset mapping (Adam 2026-12-21: replace emojis with motion-library visuals).
// Presets identified from library catalog/page: branch-grow, eyes-blink, bubbles,
// snowfall/frost-to-clear, heart-draw-fill, beat-pulse-rings, node-network, shockwave.
// NOTE: library source files failed an execution-risk check in this environment, so these are
// original implementations of the preset techniques/parameters read from the page/catalog
// (branch-grow: recursive branches, children start at 70% of parent draw, lengthDecay .74,
// angleSpread 28deg, gold tip dots, root->tip pulses, reticle), not copied library files.
const clamp01=(v:number)=>Math.min(1,Math.max(0,v));
const prog=(f:number,a:number,b:number)=>clamp01((f-a)/Math.max(1,b-a));
const easeOut=(k:number)=>1-(1-k)*(1-k);
const back=(k:number)=>{const c=1.70158;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2);};

type Br={x0:number;y0:number;cx:number;cy:number;x1:number;y1:number;d:number;t0:number;leaf:boolean;w:number};
function grow(out:Br[],x:number,y:number,ang:number,len:number,depth:number,maxD:number,t0:number,fpl:number,spread:number,decay:number,r:()=>number,w0:number){
 const x1=x+Math.cos(ang)*len,y1=y+Math.sin(ang)*len;
 const bend=(r()-0.5)*len*0.25,mx=(x+x1)/2-Math.sin(ang)*bend,my=(y+y1)/2+Math.cos(ang)*bend;
 const leaf=depth>=maxD;
 out.push({x0:x,y0:y,cx:mx,cy:my,x1,y1,d:depth,t0,leaf,w:w0*Math.pow(0.72,depth)});
 if(leaf)return;
 const n=depth<2&&r()<0.35?3:2;
 for(let i=0;i<n;i++){const side=n===2?(i===0?-1:1):i-1;
  const a=ang+side*(spread*(0.8+r()*0.4)*Math.PI/180)+(r()-0.5)*0.2;
  if(depth>2&&r()<0.12)continue;
  grow(out,x1,y1,a,len*decay*(0.85+r()*0.3),depth+1,maxD,t0+fpl*0.7,fpl,spread,decay,r,w0);}
}
// branch-grow preset: neuron (dendrites up/roots down) | radial | tree
export const BranchGrow:React.FC<{size:number;start:number;layout?:'neuron'|'radial'|'tree';color?:string;tip?:string;pulse?:string;seed?:number;depth?:number}>
=({size,start,layout='neuron',color='#7DD3FC',tip='#F59E0B',pulse='#7FE0E8',seed=3,depth=6})=>{
 const f=useCurrentFrame();const t=f/60;const c=size/2,R=size*0.46,fpl=9,startF=start*60;
 const branches=useMemo(()=>{const r=rng(seed*7919+13);const out:Br[]=[];
  if(layout==='radial'){for(let i=0;i<6;i++)grow(out,c,c,(i/6)*Math.PI*2+0.3,R*0.34,0,depth-1,startF,fpl,24,0.74,r,5);}
  else if(layout==='tree'){grow(out,c,size*0.92,-Math.PI/2,size*0.30,0,depth,startF,fpl,28,0.74,r,8);}
  else{grow(out,c,c+R*0.18,-Math.PI/2,R*0.34,0,depth,startF,fpl,28,0.77,r,6);
       grow(out,c,c+R*0.18,Math.PI/2,R*0.22,0,Math.max(2,depth-2),startF+fpl*0.5,fpl,32,0.70,r,4);}
  return out;},[layout,seed,depth,size]);
 const lastT=Math.max(...branches.map(b=>b.t0))+fpl;
 const sway=Math.sin(t*1.4+seed)*1.6;
 return(<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{overflow:'visible',transform:`rotate(${sway}deg) scale(${1+Math.sin(t*2+seed)*0.02})`}}>
  <circle cx={c} cy={c} r={R*1.08} fill="none" stroke="#3B82F6" strokeWidth={1.5} strokeDasharray="3 9" opacity={0.55*prog(f,startF,startF+20)} transform={`rotate(${f*0.25} ${c} ${c})`}/>
  <circle cx={c} cy={c} r={R*0.98} fill="none" stroke="rgba(59,130,246,.35)" strokeWidth={1} opacity={prog(f,startF,startF+18)}/>
  <g style={{filter:`drop-shadow(0 0 7px ${color})`}}>
  {branches.map((b,i)=>{const p=easeOut(prog(f,b.t0,b.t0+fpl));if(p<=0)return null;
   return <path key={i} d={`M ${b.x0} ${b.y0} Q ${b.cx} ${b.cy} ${b.x1} ${b.y1}`} fill="none" stroke={color}
    strokeWidth={Math.max(1,b.w)} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1-p} opacity={0.92}/>;})}
  <circle cx={branches[0].x0} cy={branches[0].y0} r={11*back(prog(f,startF-4,startF+3))*(1+Math.sin(t*3.2)*0.12)} fill="#E879F9" stroke={color} strokeWidth={2}/>
  {branches.filter(b=>b.leaf).map((b,i)=>{const s=back(prog(f,b.t0+fpl,b.t0+fpl+4));if(s<=0)return null;
   const tw=0.8+0.2*Math.sin(f*0.2+i);
   return <circle key={'t'+i} cx={b.x1} cy={b.y1} r={(3.5+(i%3))*s*tw} fill={tip}/>;})}
  {f>lastT+4&&branches.map((b,i)=>{const ph=f-(lastT+4),period=26,k=Math.floor(ph/period);const out:React.ReactNode[]=[];
   for(let j=Math.max(0,k-1);j<=k;j++){const local=(ph-j*period)/5-b.d;if(local<0||local>1)continue;
    const x=(1-local)*(1-local)*b.x0+2*(1-local)*local*b.cx+local*local*b.x1;
    const y=(1-local)*(1-local)*b.y0+2*(1-local)*local*b.cy+local*local*b.y1;
    out.push(<circle key={i+'-'+j} cx={x} cy={y} r={3} fill={pulse}/>);}
   return out;})}
  </g></svg>);};

// beat-pulse-rings: expanding rings from a core (yawn contagion wave)
export const PulseRings:React.FC<{size:number;start:number;color?:string;beats?:number[]}>
=({size,start,color='#F59E0B',beats=[]})=>{
 const f=useCurrentFrame();const t=f/60;
 const rings=[0,1,2,3].map(i=>{const k=((t-start)*0.55+i/4)%1;return k;});
 const beatK=beats.reduce((m,b)=>Math.max(m,Math.exp(-Math.abs(t-b)*4)),0);
 return(<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{overflow:'visible'}}>
  {rings.map((k,i)=><circle key={i} cx={size/2} cy={size/2} r={size*0.08+k*size*0.42} fill="none"
   stroke={color} strokeWidth={3.5*(1-k)+0.6} opacity={(1-k)*0.75}/>)}
  <circle cx={size/2} cy={size/2} r={size*0.085*(1+beatK*0.55+Math.sin(t*3)*0.06)} fill={color}
   style={{filter:`drop-shadow(0 0 26px ${color})`}}/>
  <ellipse cx={size/2} cy={size/2} rx={size*0.045} ry={size*0.07*(1+beatK*0.8)} fill="#0B0E14" opacity={0.85}/>
 </svg>);};

// eyes-blink preset: eyes look side to side and blink
export const Eyes:React.FC<{size:number;start:number}>=({size,start})=>{
 const f=useCurrentFrame();const t=f/60;
 const look=Math.sin(clamp01((t-start)/1.6)*Math.PI*3)*size*0.07+Math.sin(t*0.8)*size*0.02;
 const blink=Math.pow(Math.max(0,Math.sin(t*1.9+1)),24);
 const eye=(cx:number)=>(<g key={cx}>
  <ellipse cx={cx} cy={size/2} rx={size*0.20} ry={size*0.24*(1-blink*0.92)} fill="#F5F7FB"/>
  <circle cx={cx+look} cy={size/2} r={size*0.095} fill="#0B0E14"/>
  <circle cx={cx+look+size*0.03} cy={size/2-size*0.035} r={size*0.03} fill="#7DD3FC"/></g>);
 return(<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{overflow:'visible',filter:'drop-shadow(0 0 22px rgba(125,211,252,.45))'}}>
  {eye(size*0.28)}{eye(size*0.72)}</svg>);};

// bubbles preset: iridescent bubbles rising, popping when deadAt
export const Bubbles:React.FC<{size:number;start:number;deadAt?:number}>=({size,start,deadAt=99})=>{
 const f=useCurrentFrame();const t=f/60;
 const bs=useMemo(()=>{const r=rng(99);return Array.from({length:16},()=>({x:0.12+r()*0.76,r:0.05+r()*0.15,sp:0.10+r()*0.16,ph:r()}));},[]);
 const dead=prog(f,deadAt*60,deadAt*60+18);
 return(<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{overflow:'visible'}}>
  {bs.map((b,i)=>{const k=((t-start)*b.sp+b.ph)%1;const y=size*(1.05-k*1.15);
   const x=b.x*size+Math.sin(t*2+i*2.4)*14;const rr=b.r*size*(0.7+k*0.5);
   return(<g key={i} opacity={(1-dead)*Math.sin(Math.min(1,k*3)*Math.PI/2)}>
    <circle cx={x} cy={y} r={rr} fill="rgba(125,211,252,.13)" stroke={i%3?'#7DD3FC':'#E879F9'} strokeWidth={2}/>
    <circle cx={x-rr*0.35} cy={y-rr*0.35} r={rr*0.22} fill="rgba(255,255,255,.75)"/></g>);})}
  {dead>0&&<g opacity={dead} stroke="#EF4444" strokeWidth={16} strokeLinecap="round"
    style={{filter:'drop-shadow(0 0 24px #EF4444)'}}>
   <line x1={size*0.28} y1={size*0.28} x2={size*0.28+size*0.44*dead} y2={size*0.28+size*0.44*dead}/>
   <line x1={size*0.72} y1={size*0.28} x2={size*0.72-size*0.44*dead} y2={size*0.28+size*0.44*dead}/></g>}
 </svg>);};

// snowfall / frost preset: 6-arm crystal, shivering, frost particles
export const Frost:React.FC<{size:number;start:number}>=({size,start})=>{
 const f=useCurrentFrame();const t=f/60;const c=size/2;
 const growK=easeOut(prog(f,start*60,start*60+36));
 const shiver=Math.sin(t*46)*3;
 const arm=(a:number)=>{const pts:React.ReactNode[]=[];
  for(let s=0;s<3;s++){const d=size*0.13*(s+1)*growK;
   const bx=c+Math.cos(a)*d,by=c+Math.sin(a)*d;
   [-0.7,0.7].forEach((o,j)=>{const l=size*0.11*(1-s*0.22)*growK;
    pts.push(<line key={s+'-'+j} x1={bx} y1={by} x2={bx+Math.cos(a+o)*l} y2={by+Math.sin(a+o)*l}
     stroke="#BAE6FD" strokeWidth={4-s} strokeLinecap="round"/>);});}
  return(<g key={a}><line x1={c} y1={c} x2={c+Math.cos(a)*size*0.44*growK} y2={c+Math.sin(a)*size*0.44*growK}
   stroke="#E0F2FE" strokeWidth={6} strokeLinecap="round"/>{pts}</g>);};
 return(<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}
  style={{overflow:'visible',transform:`translateX(${shiver}px) rotate(${t*14}deg)`,filter:'drop-shadow(0 0 24px rgba(56,189,248,.8))'}}>
  {[0,1,2,3,4,5].map(i=>arm(i*Math.PI/3))}
  <circle cx={c} cy={c} r={size*0.05} fill="#F0F9FF"/></svg>);};

// heart-draw-fill preset
export const Heart:React.FC<{size:number;at:number}>=({size,at})=>{
 const f=useCurrentFrame();const t=f/60;
 const draw=prog(f,at*60,at*60+30),fill=prog(f,at*60+18,at*60+42);
 const beat=1+Math.pow(Math.max(0,Math.sin(t*4.4)),6)*0.14;
 const d=`M ${size/2} ${size*0.86} C ${size*0.05} ${size*0.55} ${size*0.12} ${size*0.12} ${size*0.34} ${size*0.12} C ${size*0.46} ${size*0.12} ${size/2} ${size*0.24} ${size/2} ${size*0.32} C ${size/2} ${size*0.24} ${size*0.54} ${size*0.12} ${size*0.66} ${size*0.12} C ${size*0.88} ${size*0.12} ${size*0.95} ${size*0.55} ${size/2} ${size*0.86} Z`;
 return(<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}
  style={{overflow:'visible',transform:`scale(${beat})`,filter:'drop-shadow(0 0 20px rgba(239,68,68,.75))'}}>
  <path d={d} fill={`rgba(239,68,68,${fill*0.9})`} stroke="#F87171" strokeWidth={5}
   pathLength={1} strokeDasharray={1} strokeDashoffset={1-draw} strokeLinejoin="round"/></svg>);};

// paw (dog object, mascot-style): pads pop, wag rotation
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

// shockwave spiral (twist)
export const Spiral:React.FC<{size:number;start:number}>=({size,start})=>{
 const f=useCurrentFrame();const t=f/60;const c=size/2;
 const pts=useMemo(()=>{let d='';for(let i=0;i<=140;i++){const a=i/140*Math.PI*7,r=i/140*size*0.46;
  d+=(i?'L':'M')+(c+Math.cos(a)*r).toFixed(1)+' '+(c+Math.sin(a)*r).toFixed(1)+' ';}return d;},[size]);
 const draw=prog(f,start*60,start*60+26);
 return(<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}
  style={{overflow:'visible',transform:`rotate(${(t-start)*160}deg)`,filter:'drop-shadow(0 0 26px rgba(59,130,246,.9))'}}>
  <path d={pts} fill="none" stroke="#3B82F6" strokeWidth={13} strokeLinecap="round"
   pathLength={1} strokeDasharray={1} strokeDashoffset={1-draw}/></svg>);};

// hero wrapper: motion visual + label pill, spring pop, breathing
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
