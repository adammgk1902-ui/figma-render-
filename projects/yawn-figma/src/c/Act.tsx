import React from 'react';
import {useCurrentFrame, spring} from 'remotion';
import {INTER, EMOJI} from '../fonts';

// ---------- Emoji acting system (Adam 2026-12-21: emojis react to script) ----------
// Every emoji hero is an ACTOR: breathing idle (never frozen), word-synced
// reactions, expression swaps, particles, and interaction with other actors.
export type ReactKind = 'yawn'|'look'|'pulse'|'flip'|'wag'|'shiver'|'droop'|'zap'|'bounce'|'spin'|'shake'|'wobble';
export type Reaction = {at:number; kind:ReactKind; dur?:number};
const clamp01 = (v:number)=>Math.min(1,Math.max(0,v));
// smooth 0->1->0 envelope over [at, at+dur]
const bump = (t:number,at:number,dur:number)=>{const k=(t-at)/dur;return k<0||k>1?0:Math.sin(k*Math.PI);};
// decaying oscillation after at
const decay = (t:number,at:number,freq=14,tau=0.35)=>t<at?0:Math.exp(-(t-at)/tau)*Math.sin((t-at)*freq*Math.PI*2);

export type ActState = {tx:number;ty:number;sx:number;sy:number;rot:number;glowK:number;puff:number;frost:number;zzz:number;spark:number;heart:number};
export const actState = (t:number, seed:number, reactions:Reaction[]=[]):ActState => {
  // breathing idle: scale/rotate/bob sines, phase from seed — never frozen
  const s:ActState = {
    tx: Math.sin(t*1.1+seed*2.1)*6,
    ty: Math.sin(t*1.6+seed*1.7)*11,
    sx: 1+Math.sin(t*2.0+seed)*0.028,
    sy: 1+Math.sin(t*2.0+seed+0.6)*0.034,
    rot: Math.sin(t*0.9+seed*1.3)*2.4,
    glowK: 0.5+0.5*Math.sin(t*2.0+seed),
    puff:0, frost:0, zzz:0, spark:0, heart:0,
  };
  for (const r of reactions) {
    const dur = r.dur ?? 1.1, b = bump(t,r.at,dur), k = clamp01((t-r.at)/dur);
    switch(r.kind){
      case 'yawn': // stretch tall, tilt back, puff out at peak
        s.sy += b*0.20; s.sx -= b*0.07; s.rot -= b*9; s.ty -= b*16;
        s.puff = Math.max(s.puff, bump(t,r.at+dur*0.45,dur*0.9)); break;
      case 'look': // glance side to side (stepped sines)
        s.tx += Math.sin(k*Math.PI*3)*46*b; s.rot += Math.sin(k*Math.PI*3)*5*b; break;
      case 'pulse': s.sx += b*0.13; s.sy += b*0.13; s.glowK = Math.min(1.6,s.glowK+b*1.1); break;
      case 'flip': { const c = Math.cos(k*Math.PI*2); s.sx *= (t>=r.at&&t<=r.at+dur)?Math.max(0.08,Math.abs(c))*(c<0?-1:1):1;
        s.spark = Math.max(s.spark,b); break; }
      case 'wag': s.rot += decay(t,r.at,7,0.9)*10; s.ty -= Math.abs(decay(t,r.at,3.5,0.9))*26;
        s.heart = Math.max(s.heart,bump(t,r.at+0.1,1.2)); break;
      case 'shiver': s.tx += (t>=r.at&&t<=r.at+dur)?Math.sin(t*70+seed)*5*b:0;
        s.rot += (t>=r.at&&t<=r.at+dur)?Math.sin(t*58)*2.5*b:0;
        s.frost = Math.max(s.frost,b); break;
      case 'droop': s.rot += b*13; s.ty += b*30; s.sy -= b*0.06;
        s.zzz = Math.max(s.zzz,bump(t,r.at+0.2,dur)); break;
      case 'zap': s.tx += decay(t,r.at,16,0.3)*14; s.sx += Math.abs(decay(t,r.at,8,0.3))*0.12;
        s.sy += Math.abs(decay(t,r.at,8,0.3))*0.12; s.spark = Math.max(s.spark,bump(t,r.at,0.7)); break;
      case 'bounce': s.ty -= Math.abs(Math.sin(k*Math.PI*2))*44*b; s.sy -= Math.sin(k*Math.PI*4)*0.05*b; break;
      case 'spin': if(t>=r.at&&t<=r.at+dur) s.rot += k*360; s.spark = Math.max(s.spark,b); break;
      case 'shake': s.tx += decay(t,r.at,11,0.45)*16; s.rot += decay(t,r.at,11,0.45)*6; break;
      case 'wobble': s.rot += decay(t,r.at,4,0.8)*9; s.sx += decay(t,r.at,4,0.8)*0.06; break;
    }
  }
  return s;
};
export const actTransform = (a:ActState)=>
  `translate(${a.tx.toFixed(1)}px,${a.ty.toFixed(1)}px) rotate(${a.rot.toFixed(2)}deg) scale(${a.sx.toFixed(3)},${a.sy.toFixed(3)})`;

// particles emitted by reactions (deterministic per seed)
const Particles:React.FC<{a:ActState;size:number;seed:number;t:number}> = ({a,size,seed,t})=>{
  const out:React.ReactNode[] = [];
  const emit=(kind:string,e:string,n:number,spread:number,rise:number)=>{
    const k=(a as any)[kind] as number; if(k<=0.02) return;
    for(let i=0;i<n;i++){const ph=seed+i*2.399;const cyc=((t*0.55+ph)%1);
      const x=Math.cos(ph)*spread*(0.4+cyc), y=-size*0.32-cyc*rise+Math.sin(ph*3)*20;
      out.push(<div key={kind+i} style={{position:'absolute',left:'50%',top:size/2,fontFamily:EMOJI,
        fontSize:size*0.26,opacity:k*(1-cyc*0.6),pointerEvents:'none',
        transform:`translate(calc(-50% + ${x.toFixed(0)}px),${y.toFixed(0)}px) scale(${(0.6+cyc*0.9).toFixed(2)})`}}>{e}</div>);}
  };
  emit('puff','💨',5,size*0.55,size*0.55);
  emit('frost','❄️',7,size*0.7,size*0.35);
  emit('zzz','💤',4,size*0.4,size*0.8);
  emit('spark','✨',6,size*0.75,size*0.4);
  emit('heart','❤️',4,size*0.6,size*0.6);
  return <>{out}</>;
};

export type Swap = {at:number; e:string};
export const Actor:React.FC<{e:string;x:number;y:number;size:number;at:number;label?:string;glow?:string;
  seed?:number;reactions?:Reaction[];swaps?:Swap[];moveX?:[number,number,number,number];noRing?:boolean}>
  = ({e,x,y,size,at,label,glow='#3B82F6',seed=1,reactions=[],swaps=[],moveX,noRing})=>{
  const f=useCurrentFrame(); const t=f/60;
  const popK=spring({frame:f-Math.round(at*60),fps:60,config:{damping:11,stiffness:190,mass:0.7}});
  const a=actState(t,seed,reactions);
  let cur=e; for(const s of swaps) if(t>=s.at) cur=s.e;
  // swap pop: quick squash at each swap moment
  let swapK=1; for(const s of swaps) swapK+=decay(t,s.at,6,0.28)*0.16;
  let mx=0; if(moveX){const[t0,t1,x0,x1]=moveX;const k=clamp01((t-t0)/(t1-t0));mx=x0+(x1-x0)*(k*k*(3-2*k));}
  return (<div style={{position:'absolute',left:x+mx,top:y,width:size+160,marginLeft:-(size+160)/2,
    textAlign:'center',opacity:Math.min(1,popK*1.6)}}>
    {!noRing && <div style={{position:'absolute',left:'50%',top:size/2,width:size*1.25,height:size*1.25,
      transform:`translate(-50%,-50%) scale(${(1+a.glowK*0.045).toFixed(3)})`,borderRadius:'50%',
      border:`2px solid ${glow}${a.glowK>0.9?'AA':'55'}`,
      boxShadow:`0 0 ${Math.round(60+a.glowK*70)}px ${glow}66, inset 0 0 70px ${glow}33`}}/>}
    <div style={{position:'relative',transform:`scale(${(popK*swapK).toFixed(3)})`}}>
      <div style={{fontFamily:EMOJI,fontSize:size,lineHeight:1.15,transform:actTransform(a),
        transformOrigin:'50% 62%',filter:`drop-shadow(0 18px 34px rgba(0,0,0,0.55))`}}>{cur}</div>
      <Particles a={a} size={size} seed={seed} t={t}/>
    </div>
    {label && <div style={{display:'inline-block',marginTop:14,padding:'10px 22px',borderRadius:999,
      background:'rgba(12,16,26,.92)',border:'1.5px solid #3B82F6',fontFamily:INTER,fontWeight:700,
      fontSize:30,color:'#F5F7FB',transform:`translateY(${(a.ty*0.25).toFixed(1)}px)`}}>{label}</div>}
  </div>);
};

// inline card emoji that also acts (idle + reactions), sized in em
export const Inline:React.FC<{e:string;seed?:number;reactions?:Reaction[];swaps?:Swap[]}>
  = ({e,seed=5,reactions=[],swaps=[]})=>{
  const f=useCurrentFrame(); const t=f/60; const a=actState(t,seed,reactions);
  let cur=e; for(const s of swaps) if(t>=s.at) cur=s.e;
  return <span style={{fontFamily:EMOJI,display:'inline-block',transform:actTransform(a),
    transformOrigin:'50% 62%'}}>{cur}</span>;
};

// contagion chain: copies pop in sequence, each yawning after the previous
export const YawnChain:React.FC<{x:number;y:number;size:number;start:number;gap?:number;count?:number}>
  = ({x,y,size,start,gap=0.55,count=3})=>{
  const offs=[-1,0,1,2].slice(0,count);
  return <>{offs.map((o,i)=>(
    <Actor key={i} e="🥱" x={x+o*(size+56)} y={y+Math.abs(o)*26} size={size} at={start+i*gap}
      seed={11+i*3} noRing reactions={[{at:start+i*gap+0.25,kind:'yawn',dur:1.15},
      {at:start+i*gap+1.7,kind:'droop',dur:1.3}]} swaps={[{at:start+i*gap+1.75,e:'😴'}]}/>
  ))}</>;
};
