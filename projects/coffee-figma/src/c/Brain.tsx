import React from 'react';
import {useCurrentFrame} from 'remotion';
import {B,S} from '../timeline';
import {clamp,ramp,rng,track,lerp} from '../util';

const R=rng(42);
const DOTS=Array.from({length:110},()=>({x:110+R()*480,y:120+R()*430,r:2+R()*4,ph:R()*6.28,d:R()}));
const GYRI=[
'M150,300 C220,220 300,330 380,250 C450,180 540,260 570,200',
'M130,430 C230,360 300,470 410,390 C490,335 550,410 590,360',
'M210,170 C260,260 200,340 270,430 C320,495 280,560 340,610',
'M430,140 C470,240 410,320 480,420 C530,490 500,560 550,600',
'M170,540 C280,490 380,570 520,510'];
// receptor positions on membrane arc
const REC=Array.from({length:9},(_,i)=>({x:150+i*50,y:655+Math.sin(i*0.9)*10}));
export const Brain:React.FC=()=>{
 const f=useCurrentFrame();const t=f/60;
 const scale=track(t,[[0,1.28],[S.build[0],1.3],[S.cup[0],0.78],[S.dive[0]-0.4,0.62],[S.dive[0]+0.3,2.6],[S.back[0]-0.3,2.6],[S.back[0]+0.3,0.72],[S.cta[0],0.72],[29,1.15],[30,1.2]]);
 const fx=track(t,[[0,350],[S.cup[0],350],[S.dive[0],350],[S.back[0],350],[30,350]]);
 const fy=track(t,[[0,400],[S.cup[0],420],[S.dive[0]-0.4,420],[S.dive[0]+0.3,640],[S.back[0]-0.3,640],[S.back[0]+0.3,420],[30,400]]);
 const inv=1/scale;
 const build=ramp(t,B.adenosine,B.brake);
 const plug=ramp(t,B.plugs,B.a2a+0.4);
 const alert=ramp(t,B.neurons,B.alert+0.5);
 const crash=ramp(t,B.crash,B.crash+0.8);
 const glow=alert*(1-crash*0.7);
 const op=t>S.dive[0]+0.25&&t<S.back[0]-0.25?0:1;
 return (<div style={{position:'absolute',inset:0,opacity:op}}>
  <svg width={1080} height={1920} viewBox="0 0 1080 1920">
   <defs>
    <linearGradient id="bfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1B2745"/><stop offset="1" stopColor="#0E1424"/></linearGradient>
    <radialGradient id="bglow"><stop offset="0" stopColor="#F59E0B" stopOpacity={0.55*glow}/><stop offset="1" stopColor="#F59E0B" stopOpacity="0"/></radialGradient>
    <filter id="blur6"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="blur3"><feGaussianBlur stdDeviation="3"/></filter>
    <clipPath id="bclip"><path d="M150,545 C95,505 78,430 108,375 C72,315 92,235 155,205 C160,135 235,92 305,112 C345,62 435,58 485,105 C560,92 628,150 622,225 C672,265 668,350 622,392 C650,455 605,525 535,540 L455,552 C400,568 300,568 235,558 C200,555 170,552 150,545 Z"/></clipPath>
   </defs>
   <g transform={`translate(540,1020) scale(${scale}) translate(${-fx},${-fy})`}>
    <circle cx="350" cy="390" r="430" fill="url(#bglow)"/>
    {/* union-stroke rim silhouette */}
    <path d="M150,545 C95,505 78,430 108,375 C72,315 92,235 155,205 C160,135 235,92 305,112 C345,62 435,58 485,105 C560,92 628,150 622,225 C672,265 668,350 622,392 C650,455 605,525 535,540 L455,552 C400,568 300,568 235,558 C200,555 170,552 150,545 Z" fill="none" stroke="#4C7BD9" strokeWidth={76*inv+8} opacity="0.28" filter="url(#blur6)"/>
    <path d="M150,545 C95,505 78,430 108,375 C72,315 92,235 155,205 C160,135 235,92 305,112 C345,62 435,58 485,105 C560,92 628,150 622,225 C672,265 668,350 622,392 C650,455 605,525 535,540 L455,552 C400,568 300,568 235,558 C200,555 170,552 150,545 Z" fill="url(#bfill)" stroke="#4C7BD9" strokeWidth={3.5*inv}/>
    <g clipPath="url(#bclip)">
     {Array.from({length:18},(_,i)=><line key={'v'+i} x1={90+i*30} y1="80" x2={90+i*30} y2="650" stroke="#3B82F6" strokeWidth={1*inv} opacity="0.12"/>)}
     {Array.from({length:19},(_,i)=><line key={'h'+i} x1="80" y1={90+i*30} x2="630" y2={90+i*30} stroke="#3B82F6" strokeWidth={1*inv} opacity="0.12"/>)}
     <rect x="80" y={90+((t*55)%560)} width="550" height="46" fill="#38BDF8" opacity="0.07"/>
     {GYRI.map((d,i)=>(<g key={i}>
       <path d={d} fill="none" stroke="#38BDF8" strokeWidth={7*inv} opacity={0.18+0.4*glow} filter="url(#blur3)" strokeLinecap="round"/>
       <path d={d} fill="none" stroke={glow>0.4?'#FBBF24':'#7DD3FC'} strokeWidth={2.4*inv} opacity="0.85" strokeLinecap="round" strokeDasharray="10 14" strokeDashoffset={-t*(30+120*glow)}/>
     </g>))}
     {/* adenosine dots accumulate */}
     {DOTS.map((d,i)=>{const on=build>d.d;const bob=Math.sin(t*1.6+d.ph)*6;
       return <circle key={i} cx={d.x} cy={d.y+bob} r={d.r} fill="#38BDF8" opacity={on?0.75:0.06}/>;})}
     {/* caffeine sparks after cup */}
     {DOTS.slice(0,40).map((d,i)=>{const k=ramp(t,B.caffeine+i*0.03,B.caffeine+0.8+i*0.03);
       return <circle key={'c'+i} cx={lerp(350,d.x,k)} cy={lerp(700,d.y,k)} r={3.2} fill="#F59E0B" opacity={k*0.9}/>;})}
    </g>
    {/* cerebellum (striped) + brainstem = instant brain read */}
    <path d="M470,552 C520,530 600,545 612,585 C622,622 580,650 520,648 C470,646 440,625 448,592 C452,572 458,560 470,552 Z" fill="#16223E" stroke="#4C7BD9" strokeWidth={3.5*inv}/>
    {[0,1,2,3].map(i=><path key={'cb'+i} d={`M${462+i*8},${575+i*16} C520,${558+i*16} 575,${565+i*16} 605,${588+i*14}`} fill="none" stroke="#38BDF8" strokeWidth={2.2*inv} opacity="0.7"/>)}
    <path d="M415,552 L455,552 L448,665 C446,685 420,685 418,665 Z" fill="#16223E" stroke="#4C7BD9" strokeWidth={3.5*inv}/>
    {/* BRAIN label pill */}
    <g transform={`translate(350,${150})`}>
      <rect x={-105*inv} y={-34*inv} width={210*inv} height={58*inv} rx={29*inv} fill="rgba(13,18,28,.92)" stroke="#3B82F6" strokeWidth={2.5*inv}/>
      <text textAnchor="middle" dy={12*inv} fontFamily="Inter" fontWeight={800} fontSize={34*inv} letterSpacing={4*inv} fill="#F5F7FB">🧠 BRAIN</text>
    </g>
    {/* membrane + receptors */}
    <path d="M110,665 C260,630 440,630 590,665" fill="none" stroke="#263048" strokeWidth={10*inv} strokeLinecap="round"/>
    <path d="M110,665 C260,630 440,630 590,665" fill="none" stroke="#38BDF8" strokeWidth={2*inv} opacity="0.6" strokeDasharray="6 10" strokeDashoffset={-t*40}/>
    {REC.map((r,i)=>{const plugged=plug>i/REC.length;
      return (<g key={i} transform={`translate(${r.x},${r.y})`}>
       <path d={`M0,0 L${-13*inv},${-34*inv} M0,0 L${13*inv},${-34*inv} M0,0 L0,${26*inv}`} stroke={plugged?'#F59E0B':'#7DD3FC'} strokeWidth={5*inv} strokeLinecap="round" fill="none"/>
       {plugged
        ? <g transform={`translate(0,${-40*inv})`}><circle r={13*inv} fill="#F59E0B"/><circle cx={-13*inv} cy={6*inv} r={8*inv} fill="#FBBF24"/><circle cx={13*inv} cy={6*inv} r={8*inv} fill="#F97316"/></g>
        : <circle cy={-44*inv+Math.sin(t*2+i)*4*inv} r={9*inv} fill="#38BDF8" opacity={0.35+0.65*build}/>}
      </g>);})}
    <g transform={`translate(150,205)`} fontFamily="Inter" fontWeight={700}>
      <circle r={11*inv} fill="#38BDF8"/><text x={20*inv} dy={9*inv} fontSize={26*inv} fill="#BAE6FD">adenosine</text>
      <circle cx={0} cy={42*inv} r={11*inv} fill="#F59E0B"/><text x={20*inv} y={42*inv} dy={9*inv} fontSize={26*inv} fill="#FDE68A">caffeine</text>
    </g>
    <text x="350" y="760" textAnchor="middle" fontFamily="JetBrains Mono" fontSize={27*inv} letterSpacing={3*inv} fill="#8B93A7">
      {plug>0.5?'RECEPTORS PLUGGED':build>0.3?'SLEEP PRESSURE RISING':'ADENOSINE SYSTEM'}</text>
   </g>
  </svg>
 </div>);
};
export {clamp};
