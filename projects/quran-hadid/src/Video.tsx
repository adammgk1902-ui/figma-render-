
import React from 'react';
import {AbsoluteFill, useCurrentFrame, spring} from 'remotion';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadAmiri} from '@remotion/google-fonts/Amiri';
import gsap from 'gsap';
loadInter('normal', {weights: ['500', '700', '800']});
loadAmiri('normal', {weights: ['400', '700']});

// GSAP 3.13 (all plugins free): professional eases drive every motion, frame-pure via parseEase.
const E = {
  out: gsap.parseEase('power3.out'), inOut: gsap.parseEase('power2.inOut'),
  expo: gsap.parseEase('expo.out'), back: gsap.parseEase('back.out(1.4)'),
  sine: gsap.parseEase('sine.inOut'), circ: gsap.parseEase('circ.out'),
};
const BLUE='#3B82F6',CYAN='#38BDF8',GOLD='#F5C76B',AMBER='#E8A33D',GREEN='#34D399',GREY='#8B93A7';
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x));
const seg=(a:number,b:number,x:number,e=E.inOut)=>e(clamp((x-a)/(b-a)));
const rng=(s:number)=>{const x=Math.sin(s*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const lerp=(a:number,b:number,k:number)=>a+(b-a)*k;

type Phrase={s:number;e:number;ar:string;en:string;label:string};
const PHRASES:Phrase[]=[
 {s:0.24,e:3.24,ar:'أَلَمْ يَأْنِ لِلَّذِينَ آمَنُوا',en:'Has the time not come for those who have believed',label:'THE TIME HAS COME'},
 {s:3.24,e:7.32,ar:'أَن تَخْشَعَ قُلُوبُهُمْ لِذِكْرِ اللَّهِ',en:'that their hearts should become humbly submissive at the remembrance of Allah',label:'HEARTS SOFTEN'},
 {s:7.32,e:10.64,ar:'وَمَا نَزَلَ مِنَ الْحَقِّ',en:'and what has come down of the truth?',label:'THE TRUTH DESCENDS'},
 {s:10.64,e:16.0,ar:'وَلَا يَكُونُوا كَالَّذِينَ أُوتُوا الْكِتَابَ مِن قَبْلُ',en:'And let them not be like those who were given the Scripture before',label:'THOSE BEFORE'},
 {s:16.0,e:20.82,ar:'فَطَالَ عَلَيْهِمُ الْأَمَدُ فَقَسَتْ قُلُوبُهُمْ',en:'a long period passed over them, so their hearts hardened',label:'HEARTS HARDENED'},
 {s:20.82,e:26.06,ar:'وَكَثِيرٌ مِّنْهُمْ فَاسِقُونَ',en:'and many of them are defiantly disobedient',label:'MANY OF THEM'},
 {s:26.06,e:31.96,ar:'اعْلَمُوا أَنَّ اللَّهَ يُحْيِي الْأَرْضَ بَعْدَ مَوْتِهَا',en:'Know that Allah gives life to the earth after its lifelessness',label:'EARTH REVIVED'},
 {s:31.96,e:37.1,ar:'قَدْ بَيَّنَّا لَكُمُ الْآيَاتِ',en:'We have made clear to you the signs',label:'SIGNS MADE CLEAR'},
 {s:37.1,e:42.33,ar:'لَعَلَّكُمْ تَعْقِلُونَ',en:'perhaps you will understand',label:'PERHAPS YOU WILL UNDERSTAND'},
];

// ---------- detailed illustrated heart: layered muscle, vessels, inner light, crack network ----------
const CRACKS=[
 'M-18 -168 L8 -104 L-34 -48 L14 22 L-8 96 L6 158',
 'M8 -104 L78 -82 L62 -18 L112 16','M-34 -48 L-112 -30 L-88 34',
 'M14 22 L84 58 L70 118','M-8 96 L-72 122','M78 -82 L118 -128',
 'M-112 -30 L-150 -74','M62 -18 L128 -34',
];
const Heart:React.FC<{x:number;y:number;s:number;stone?:number;glow?:number;crack?:number;pulse?:number;heal?:number;dim?:number}>=
({x,y,s,stone=0,glow=0,crack=0,pulse=0,heal=0,dim=0})=>{
 const r=Math.round(lerp(176,96,stone)),g=Math.round(lerp(52,102,stone)),b=Math.round(lerp(72,112,stone));
 const r2=Math.round(lerp(232,140,stone)),g2=Math.round(lerp(96,146,stone)),b2=Math.round(lerp(104,156,stone));
 const id=`h${Math.round(x)}-${Math.round(y)}-${Math.round(s*100)}`;
 return <g transform={`translate(${x} ${y}) scale(${s*(1+pulse)})`} opacity={1-dim*0.35}>
  <defs>
   <radialGradient id={id} cx="38%" cy="30%" r="85%">
    <stop offset="0%" stopColor={`rgb(${r2},${g2},${b2})`}/>
    <stop offset="55%" stopColor={`rgb(${r},${g},${b})`}/>
    <stop offset="100%" stopColor={stone>0.5?'#3E454F':'#5E1220'}/>
   </radialGradient>
   <filter id={id+'b'} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="26"/></filter>
  </defs>
  {glow>0&&<ellipse cx={0} cy={-10} rx={215} ry={205} fill={GOLD} opacity={0.20*glow} filter={`url(#${id}b)`}/>}
  {/* aorta + vessels behind */}
  <g fill="none" strokeLinecap="round" opacity={1-stone*0.75}>
   <path d="M-58 -150 C-70 -215 -18 -248 26 -232 C66 -218 74 -178 58 -146" stroke="#8E2438" strokeWidth={34}/>
   <path d="M-58 -150 C-70 -215 -18 -248 26 -232" stroke="#C04A5E" strokeWidth={13} opacity={0.8}/>
   <path d="M96 -128 C140 -168 178 -160 205 -196" stroke="#7A2E4A" strokeWidth={20}/>
   <path d="M-104 -118 C-152 -146 -186 -128 -214 -162" stroke="#5E2A4E" strokeWidth={18}/>
  </g>
  {/* body */}
  <path d="M0 168 C-178 52 -208 -52 -150 -138 C-104 -206 -18 -196 0 -128 C18 -196 104 -206 150 -138 C208 -52 178 52 0 168 Z"
    fill={`url(#${id})`} stroke={stone>0.5?'rgba(200,210,225,.28)':'rgba(255,190,190,.35)'} strokeWidth={2.5}/>
  {/* muscle shading + chamber hint */}
  <path d="M0 168 C-120 84 -150 -6 -128 -96 C-92 -18 -40 66 0 168Z" fill="#000" opacity={0.20}/>
  <path d="M0 -128 C30 -70 34 40 0 168 C-34 40 -30 -70 0 -128Z" fill="#fff" opacity={0.07+glow*0.10}/>
  <path d="M-138 -118 C-104 -168 -44 -172 -16 -128" fill="none" stroke="#fff" strokeWidth={15} strokeLinecap="round" opacity={0.28*(1-stone)}/>
  {/* branching vessels on surface */}
  <g fill="none" stroke={stone>0.5?'#59626E':'#7E1B30'} strokeWidth={5} strokeLinecap="round" opacity={0.75-stone*0.3}>
   <path d="M-8 -120 C-52 -70 -96 -58 -132 -84"/><path d="M-52 -70 C-66 -28 -58 18 -84 58"/>
   <path d="M10 -118 C54 -76 98 -70 130 -96"/><path d="M54 -76 C70 -30 62 26 88 70"/>
   <path d="M0 -60 C-6 6 4 74 -2 132"/>
  </g>
  <g fill="none" stroke="#E88A96" strokeWidth={2} strokeLinecap="round" opacity={0.5*(1-stone)}>
   <path d="M-8 -120 C-52 -70 -96 -58 -132 -84"/><path d="M10 -118 C54 -76 98 -70 130 -96"/>
  </g>
  {/* stone texture speckle */}
  {stone>0&&Array.from({length:46}).map((_,i)=><circle key={i} cx={-150+rng(i*3+x)*300} cy={-160+rng(i*7+y)*310} r={2+rng(i)*5} fill={i%2?'#2E343D':'#9AA4B2'} opacity={stone*0.35}/>)}
  {/* crack network: dark fracture + gold light bleeding through / kintsugi heal */}
  {crack>0&&<g fill="none" strokeLinecap="round">
   {CRACKS.map((d,i)=><path key={'g'+i} d={d} stroke={GOLD} strokeWidth={7} opacity={crack*(0.25+heal*0.75)} strokeDasharray={620} strokeDashoffset={620*(1-clamp(crack*1.6-i*0.09))}/>)}
   {CRACKS.map((d,i)=><path key={'d'+i} d={d} stroke="#1C2027" strokeWidth={3.4} opacity={crack*(1-heal*0.55)} strokeDasharray={620} strokeDashoffset={620*(1-clamp(crack*1.6-i*0.09))}/>)}
  </g>}
 </g>;
};

// ---------- parchment book with calligraphy strokes + gold illumination ----------
const Book:React.FC<{x:number;y:number;s:number;age?:number;write?:number}>=({x,y,s,age=0,write=1})=>{
 const lines=[-92,-48,-4,40,84];
 return <g transform={`translate(${x} ${y}) scale(${s})`}>
  <ellipse cx={0} cy={196} rx={330} ry={36} fill="#000" opacity={0.5}/>
  <path d="M0 -150 C-110 -196 -236 -186 -300 -146 L-300 168 C-236 128 -110 118 0 168Z" fill={age?'#6E5A34':'#E9D9B4'} stroke="#2A2118" strokeWidth={4}/>
  <path d="M0 -150 C110 -196 236 -186 300 -146 L300 168 C236 128 110 118 0 168Z" fill={age?'#7D683C':'#F4E7C6'} stroke="#2A2118" strokeWidth={4}/>
  <path d="M0 -150 L0 168" stroke="#2A2118" strokeWidth={6}/>
  <path d="M-282 -128 C-200 -160 -96 -158 -18 -128 L-18 146 C-96 116 -200 114 -282 146Z" fill="none" stroke={GOLD} strokeWidth={2.5} opacity={0.65-age*0.3}/>
  <path d="M282 -128 C200 -160 96 -158 18 -128 L18 146 C96 116 200 114 282 146Z" fill="none" stroke={GOLD} strokeWidth={2.5} opacity={0.65-age*0.3}/>
  {lines.map((yy,i)=><g key={i} fill="none" strokeLinecap="round">
    <path d={`M-252 ${yy} C-190 ${yy-22} -120 ${yy-14} -44 ${yy-26}`} stroke={age?'#463A22':'#6B5836'} strokeWidth={8}
      strokeDasharray={240} strokeDashoffset={240*(1-clamp(write*5-i*0.7))} opacity={0.9}/>
    <path d={`M44 ${yy-26} C120 ${yy-14} 190 ${yy-22} 252 ${yy}`} stroke={age?'#463A22':'#6B5836'} strokeWidth={8}
      strokeDasharray={240} strokeDashoffset={240*(1-clamp(write*5-i*0.7-0.35))} opacity={0.9}/>
  </g>)}
  {/* age stains + torn edge */}
  {age>0&&<g opacity={age*0.55}><ellipse cx={-180} cy={60} rx={90} ry={56} fill="#4A3A1E"/><ellipse cx={200} cy={-60} rx={76} ry={48} fill="#4A3A1E"/><ellipse cx={90} cy={120} rx={110} ry={40} fill="#3A2E18"/></g>}
 </g>;
};

// ---------- sprout with veined leaves + roots ----------
const Sprout:React.FC<{x:number;y:number;grow:number;s?:number;roots?:boolean}>=({x,y,grow,s=1,roots=false})=>{
 const g=clamp(grow); if(g<=0.01) return null;
 const leaf=(dir:number,h:number,len:number,k:number)=>(
  <g transform={`translate(0 ${-h*g}) scale(${dir*k} ${k})`}>
   <path d={`M0 0 C${len*0.45} ${-len*0.30} ${len*0.95} ${-len*0.34} ${len} ${-len*0.78} C${len*0.55} ${-len*0.86} ${len*0.12} ${-len*0.52} 0 0Z`} fill="#1E7A4C"/>
   <path d={`M0 0 C${len*0.45} ${-len*0.30} ${len*0.95} ${-len*0.34} ${len} ${-len*0.78} C${len*0.60} ${-len*0.55} ${len*0.25} ${-len*0.30} 0 0Z`} fill="#35B873" opacity={0.85}/>
   <path d={`M4 -4 C${len*0.4} ${-len*0.34} ${len*0.75} ${-len*0.55} ${len*0.97} ${-len*0.76}`} fill="none" stroke="#B9F2D2" strokeWidth={3.5} opacity={0.8}/>
   {[0.3,0.55,0.8].map((f,i)=><path key={i} d={`M${len*f} ${-len*(0.18+f*0.55)} l${len*0.16} ${-len*0.10}`} stroke="#B9F2D2" strokeWidth={2.2} opacity={0.55}/>)}
  </g>);
 return <g transform={`translate(${x} ${y}) scale(${s})`}>
  {roots&&<g fill="none" stroke="#C9A876" strokeWidth={5} strokeLinecap="round" opacity={0.9}>
   <path d={`M0 4 C-6 ${70*g} -34 ${118*g} -78 ${158*g}`} strokeDasharray={220} strokeDashoffset={220*(1-g)}/>
   <path d={`M0 4 C4 ${84*g} 2 ${140*g} -8 ${196*g}`} strokeDasharray={220} strokeDashoffset={220*(1-g)}/>
   <path d={`M0 4 C10 ${66*g} 40 ${112*g} 84 ${146*g}`} strokeDasharray={220} strokeDashoffset={220*(1-g)}/>
   <path d={`M-34 ${118*g} C-58 ${132*g} -84 ${134*g} -112 ${150*g}`} strokeWidth={3.5} strokeDasharray={120} strokeDashoffset={120*(1-g)}/>
   <path d={`M40 ${112*g} C64 ${126*g} 92 ${126*g} 118 ${142*g}`} strokeWidth={3.5} strokeDasharray={120} strokeDashoffset={120*(1-g)}/>
  </g>}
  <path d={`M0 0 C-8 ${-80*g} 8 ${-160*g} 0 ${-238*g}`} fill="none" stroke="#2E9E63" strokeWidth={13} strokeLinecap="round"/>
  <path d={`M-3 0 C-10 ${-80*g} 4 ${-160*g} -3 ${-232*g}`} fill="none" stroke="#7FE3AC" strokeWidth={4} strokeLinecap="round" opacity={0.8}/>
  {leaf(-1,150,150,seg(0.35,0.9,g,E.back))}
  {leaf(1,196,168,seg(0.5,1,g,E.back))}
  <circle cx={0} cy={-244*g} r={13*seg(0.7,1,g)} fill={GOLD}/>
 </g>;
};

// ---------- atmosphere: arches parallax, dust physics, light rays ----------
const Atmosphere:React.FC<{t:number;warm?:number;cam:number}>=({t,warm=0,cam})=>(
 <g>
  <g opacity={0.16} transform={`translate(${-cam*18} 0)`}>
   {[-160,180,520,860].map((x,i)=><path key={i} d={`M${x} 1920 L${x} 980 Q${x+170} 760 ${x+340} 980 L${x+340} 1920 L${x+282} 1920 L${x+282} 1020 Q${x+170} 860 ${x+58} 1020 L${x+58} 1920Z`} fill="#16233C"/>)}
  </g>
  {Array.from({length:5}).map((_,i)=><polygon key={i} points={`${120+i*220},520 ${210+i*220},520 ${420+i*180},1620 ${180+i*180},1620`} fill={warm>0.5?GOLD:CYAN} opacity={0.028+warm*0.02} transform={`rotate(${Math.sin(t*0.24+i)*1.6} 540 1080)`}/>)}
  {Array.from({length:90}).map((_,i)=>{
    const sp=14+rng(i)*38, x=(rng(i*3)*1180-50+Math.sin(t*0.5+i)*26), y=1920-((rng(i*7)*1920+t*sp)%2020);
    return <circle key={i} cx={x} cy={y} r={1.4+rng(i*11)*3.2} fill={i%4? '#A9C2EA':GOLD} opacity={0.16+rng(i*13)*0.4}/>;
  })}
 </g>
);

export const Video:React.FC=()=>{
 const f=useCurrentFrame(), t=f/60;
 let idx=PHRASES.findIndex(p=>t>=p.s&&t<p.e); if(idx<0) idx=PHRASES.length-1;
 const ph=PHRASES[idx], local=clamp((t-ph.s)/(ph.e-ph.s));
 const pop=spring({frame:f-Math.round(ph.s*60),fps:60,config:{damping:17,stiffness:150,mass:0.75}});
 const pulse=Math.sin(t*3.4)*0.016+Math.sin(t*6.8)*0.006;
 const cam=seg(0,1,local,E.sine); // slow push-in every phrase
 const fadeIn=seg(0,0.07,local), fadeOut=1-seg(0.965,1,local);

 const scene=()=>{
  switch(idx){
   case 0:{ // time: astrolabe rings, orbiting light, heart wakes at centre
    const k=seg(0.05,0.9,local,E.expo);
    return <g>
     {[392,322,252].map((r,i)=><g key={r}>
       <circle cx={540} cy={1080} r={r} fill="none" stroke="#1E2A44" strokeWidth={i?3:10}/>
       <circle cx={540} cy={1080} r={r} fill="none" stroke={i?CYAN:BLUE} strokeWidth={i?3:10} strokeLinecap="round" opacity={0.9-i*0.22}
         strokeDasharray={`${k*2*Math.PI*r*(i?0.72:1)} ${2*Math.PI*r}`} transform={`rotate(${-90+t*(i?-14:9)} 540 1080)`}/>
     </g>)}
     {Array.from({length:60}).map((_,i)=>{const a=i*Math.PI/30, big=i%5===0;
       return <line key={i} x1={540+Math.cos(a)*(big?348:362)} y1={1080+Math.sin(a)*(big?348:362)} x2={540+Math.cos(a)*378} y2={1080+Math.sin(a)*378} stroke={big?GOLD:GREY} strokeWidth={big?6:3} opacity={0.35+0.65*clamp(k*60-i)}/>;})}
     {Array.from({length:26}).map((_,i)=>{const a=-Math.PI/2+k*Math.PI*2-i*0.055;
       return <circle key={i} cx={540+Math.cos(a)*392} cy={1080+Math.sin(a)*392} r={11-i*0.36} fill={GOLD} opacity={(1-i/26)*0.95}/>;})}
     <Heart x={540} y={1100} s={0.86} glow={k} pulse={pulse*k} crack={0.25*(1-k)} heal={k}/>
    </g>;}
   case 1:{ // khushu': light descends as calligraphy-like trails, heart bows & softens
    const k=seg(0.04,0.85,local,E.expo);
    return <g>
     {Array.from({length:34}).map((_,i)=>{
       const x=210+rng(i*3)*660, ph2=(rng(i*7)+t*(0.10+rng(i)*0.12))%1, y=560+ph2*560;
       return <g key={i} opacity={k*(1-ph2*0.55)}>
         <path d={`M${x} ${y-72} C${x+10} ${y-40} ${x-10} ${y-20} ${x} ${y}`} fill="none" stroke={GOLD} strokeWidth={3.2} strokeLinecap="round" opacity={0.65}/>
         <circle cx={x} cy={y} r={4.6} fill={GOLD}/></g>;})}
     <ellipse cx={540} cy={1470} rx={360} ry={48} fill="#000" opacity={0.55}/>
     <ellipse cx={540} cy={1462} rx={250+Math.sin(t*3.4)*16} ry={30} fill={GOLD} opacity={0.10+0.12*k}/>
     <g transform={`translate(0 ${k*34}) rotate(${k*2.4} 540 1120)`}>
       <Heart x={540} y={1120} s={1.52} glow={0.35+k*0.85} pulse={pulse*(1.7-k*0.8)} crack={0.3*(1-k)} heal={k}/>
     </g>
     <path d="M238 812 Q540 688 842 812" fill="none" stroke={CYAN} strokeWidth={4} strokeDasharray="2 18" strokeLinecap="round" opacity={k*0.85}/>
     <path d="M300 856 Q540 756 780 856" fill="none" stroke={GOLD} strokeWidth={3} strokeDasharray="2 22" strokeLinecap="round" opacity={k*0.6}/>
    </g>;}
   case 2:{ // truth descends: beam, pages write themselves in light
    const k=seg(0.04,0.8,local,E.expo);
    return <g>
     <polygon points="486,540 594,540 760,1130 320,1130" fill={GOLD} opacity={0.13*k}/>
     <polygon points="516,540 564,540 650,1130 430,1130" fill="#FFE9B8" opacity={0.16*k}/>
     {Array.from({length:40}).map((_,i)=>{const p=(rng(i*5)+t*0.16)%1;
       return <circle key={i} cx={540+(rng(i*3)-0.5)*(120+p*330)} cy={560+p*560} r={2.6+rng(i)*3.6} fill={GOLD} opacity={k*(1-p*0.5)}/>;})}
     <g transform={`translate(0 ${(1-k)*46})`}><Book x={540} y={1245} s={1.22} write={k}/></g>
     <circle cx={540} cy={1115} r={70+Math.sin(t*4)*12} fill={GOLD} opacity={0.20*k}/>
     <path d="M300 1030 Q540 940 780 1030" fill="none" stroke={GOLD} strokeWidth={4} strokeDasharray="3 16" strokeLinecap="round" opacity={k}/>
    </g>;}
   case 3:{ // those before: parchment scroll unrolls into deep past, ink fades
    const k=seg(0.04,0.88,local,E.inOut);
    return <g>
     <g transform={`translate(${-k*70} 0) scale(${1-k*0.06})`} style={{transformOrigin:'540px 1000px'}}>
       <Book x={540} y={990} s={1.24} age={0.35+k*0.65} write={1-k*0.35}/>
     </g>
     {/* unrolling parchment timeline */}
     <path d={`M120 1408 L${120+840*k} 1408 L${120+840*k} 1508 L120 1508Z`} fill="#8A6F3E" opacity={0.92}/>
     <path d={`M120 1408 L${120+840*k} 1408 L${120+840*k} 1432 L120 1432Z`} fill="#A98A52"/>
     <ellipse cx={120+840*k} cy={1458} rx={26} ry={52} fill="#C7A869"/>
     <ellipse cx={120+840*k} cy={1458} rx={12} ry={34} fill="#7A6234"/>
     {Array.from({length:11}).map((_,i)=><g key={i} opacity={clamp(k*11-i)}>
       <line x1={168+i*76} y1={1426} x2={168+i*76} y2={1492} stroke="#3E3018" strokeWidth={6} strokeLinecap="round"/>
       <circle cx={168+i*76} cy={1418} r={7} fill={i<3?GOLD:'#5C4A28'}/></g>)}
     <text x={124} y={1576} fill={GREY} fontFamily="Inter" fontSize={29} fontWeight={700} letterSpacing={4}>BEFORE</text>
     <text x={956} y={1576} fill={GREY} fontFamily="Inter" fontSize={29} fontWeight={700} letterSpacing={4} textAnchor="end">GENERATIONS PASS</text>
     {Array.from({length:30}).map((_,i)=><circle key={i} cx={160+rng(i*3)*760} cy={1330-((rng(i*7)*260+t*26)%260)} r={2.4+rng(i)*3} fill="#C7A869" opacity={0.5*k}/>)}
    </g>;}
   case 4:{ // hardening: colour drains, crack network spreads, dust falls, pulse dies
    const k=seg(0.04,0.68,local,E.inOut), crack=seg(0.30,0.92,local,E.expo);
    return <g>
     <path d={`M110 724 L${110+860*k} 724`} stroke="#31405E" strokeWidth={12} strokeLinecap="round"/>
     <path d={`M110 724 L${110+860*k} 724`} stroke={AMBER} strokeWidth={5} strokeLinecap="round" opacity={0.9}/>
     {Array.from({length:15}).map((_,i)=><line key={i} x1={132+i*58} y1={694} x2={132+i*58} y2={754} stroke={i/14<k?GOLD:'#263048'} strokeWidth={7} strokeLinecap="round"/>)}
     <text x={540} y={656} fill={GREY} fontFamily="Inter" fontSize={31} fontWeight={700} letterSpacing={5} textAnchor="middle">A LONG PERIOD PASSES</text>
     <ellipse cx={540} cy={1486} rx={340} ry={44} fill="#000" opacity={0.6}/>
     <Heart x={540} y={1145} s={1.56} stone={k} crack={crack} glow={0.55*(1-k)} pulse={pulse*(1-k)}/>
     {Array.from({length:44}).map((_,i)=>{const p=(rng(i*9)+t*(0.06+rng(i)*0.1))%1;
       return <circle key={i} cx={250+rng(i*3)*580+Math.sin(t+i)*14} cy={820+p*640} r={2+rng(i*5)*4} fill="#9AA4B2" opacity={k*0.55*(1-p)}/>;})}
     {/* heartbeat line flattening */}
     <path d={`M180 1596 ${Array.from({length:24}).map((_,i)=>`L${180+i*30} ${1596+Math.sin(i*1.7)*(1-k)*34*(i%6===3?1.9:0.5)}`).join(' ')}`}
       fill="none" stroke={k>0.8?GREY:'#E85D6B'} strokeWidth={5} strokeLinejoin="round" opacity={0.9}/>
    </g>;}
   case 5:{ // many: depth field of hearts, dimming wave sweeps, few still glow
    const k=seg(0.04,0.85,local,E.expo);
    const hearts=Array.from({length:35}).map((_,i)=>{
      const col=i%7,row=Math.floor(i/7), depth=0.72+row*0.13;
      return {x:168+col*124+(row%2)*20,y:742+row*172,s:0.255*depth,dim:i%5!==3,seed:i};
    });
    return <g>
     {hearts.map((h,i)=>{const on=clamp(k*35-i), dimK=h.dim?seg(0.12,0.62,local):0;
       return <g key={i} opacity={on} transform={`translate(0 ${Math.sin(t*1.6+i)*5})`}>
         <Heart x={h.x} y={h.y} s={h.s} stone={dimK} crack={dimK*0.85} glow={h.dim?0.12*(1-dimK):0.65} pulse={h.dim?0:pulse}/></g>;})}
     <rect x={308} y={1552} width={464} height={92} rx={22} fill="rgba(10,14,24,.94)" stroke={BLUE} strokeWidth={2.5}/>
     <text x={540} y={1612} fill="#F5F7FB" fontFamily="Inter" fontSize={42} fontWeight={800} textAnchor="middle">MANY OF THEM</text>
    </g>;}
   case 6:{ // earth revived: match-rhyme cracks -> rain physics -> roots -> timelapse growth
    const rain=seg(0.16,0.42,local,E.out), grow=seg(0.44,0.97,local,E.expo), wet=seg(0.3,0.62,local);
    const plates=[[-40,0],[150,-14],[360,4],[570,-10],[780,2],[960,-8]];
    return <g>
     <circle cx={838} cy={688} r={86} fill={GOLD} opacity={0.16+grow*0.5}/>
     <circle cx={838} cy={688} r={128} fill="none" stroke={GOLD} strokeWidth={3} strokeDasharray="3 18" opacity={grow*0.8} transform={`rotate(${t*10} 838 688)`}/>
     {Array.from({length:12}).map((_,i)=>{const a=i*Math.PI/6;
       return <line key={i} x1={838+Math.cos(a)*104} y1={688+Math.sin(a)*104} x2={838+Math.cos(a)*(132+grow*36)} y2={688+Math.sin(a)*(132+grow*36)} stroke={GOLD} strokeWidth={6} strokeLinecap="round" opacity={grow*0.85}/>;})}
     {/* rain streaks + splash rings */}
     {Array.from({length:72}).map((_,i)=>{const x=90+rng(i*3)*900,p=(rng(i*7)+t*(0.85+rng(i)*0.5))%1,y=600+p*620;
       return <line key={i} x1={x} y1={y} x2={x-16} y2={y+58} stroke={CYAN} strokeWidth={4.5} strokeLinecap="round" opacity={0.72*rain*(1-p*0.35)}/>;})}
     {Array.from({length:26}).map((_,i)=>{const p=(rng(i*11)+t*1.4)%1;
       return <ellipse key={i} cx={130+rng(i*3)*820} cy={1246+rng(i*5)*26} rx={8+p*30} ry={3+p*9} fill="none" stroke={CYAN} strokeWidth={3} opacity={rain*(1-p)*0.8}/>;})}
     {/* soil strata cross-section */}
     <path d="M60 1252 L1020 1252 L1020 1680 L60 1680Z" fill={wet>0.5?'#2C2016':'#453A2E'}/>
     <path d="M60 1370 Q340 1338 620 1366 Q860 1344 1020 1372 L1020 1680 L60 1680Z" fill="#241A10" opacity={0.85}/>
     <path d="M60 1510 Q380 1478 700 1506 Q900 1490 1020 1514 L1020 1680 L60 1680Z" fill="#171008" opacity={0.9}/>
     {Array.from({length:70}).map((_,i)=><circle key={i} cx={90+rng(i*3)*900} cy={1280+rng(i*7)*370} r={2+rng(i)*5} fill={i%3?'#5C4A34':'#8A7350'} opacity={0.5}/>)}
     {/* cracked plates that soften as water soaks */}
     {plates.map(([x,y],i)=><path key={i} d={`M${x} ${1256+y} L${x+150} ${1242+y} L${x+196} ${1284+y} L${x+90} ${1312+y} L${x-24} ${1292+y}Z`}
       fill={wet>0.5?'#3A2C1C':'#5C4E3C'} stroke="#191008" strokeWidth={4} opacity={1-grow*0.45}/>)}
     <g fill="none" stroke="#120C06" strokeWidth={7} strokeLinecap="round" opacity={1-grow*0.8}>
      <path d="M230 1262 L316 1352 L268 1452 L330 1540"/><path d="M316 1352 L420 1388"/>
      <path d="M566 1258 L632 1364 L576 1470 L640 1560"/><path d="M632 1364 L736 1396"/>
      <path d="M812 1264 L764 1372 L842 1466"/><path d="M764 1372 L664 1408"/>
     </g>
     <path d="M60 1252 Q300 1218 540 1246 Q780 1218 1020 1252 L1020 1292 Q780 1262 540 1288 Q300 1262 60 1292Z" fill={grow>0.25?'#1E5B38':'#4E4234'}/>
     <Sprout x={300} y={1266} grow={grow} s={0.92} roots/>
     <Sprout x={540} y={1278} grow={grow} s={1.28} roots/>
     <Sprout x={782} y={1266} grow={grow} s={0.88} roots/>
     {Array.from({length:22}).map((_,i)=>{const p=(rng(i*13)+t*0.22)%1;
       return <circle key={i} cx={180+rng(i*3)*720} cy={1230-p*300} r={3+rng(i)*4} fill={GREEN} opacity={grow*(1-p)*0.85}/>;})}
    </g>;}
   case 7:{ // signs: constellation draws heart-earth-book into one clear pattern
    const k=seg(0.05,0.92,local,E.expo);
    const nodes=[{x:270,y:848,L:'HEART'},{x:810,y:848,L:'EARTH'},{x:540,y:1218,L:'BOOK'}];
    return <g>
     {[[0,1],[1,2],[2,0]].map(([a,b],i)=><line key={i} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y}
       stroke={GOLD} strokeWidth={4} strokeDasharray="4 16" strokeLinecap="round" opacity={seg(0.3+i*0.16,0.75+i*0.1,local)}/>)}
     {Array.from({length:36}).map((_,i)=>{const a=rng(i*3)*Math.PI*2,r=190+rng(i*7)*330;
       return <circle key={i} cx={540+Math.cos(a)*r} cy={1010+Math.sin(a)*r*0.82} r={2.4+rng(i)*3.4} fill={GOLD} opacity={k*(0.35+rng(i*11)*0.6)}/>;})}
     {nodes.map((n,i)=>{const on=seg(0.08+i*0.22,0.42+i*0.22,local,E.back);
       return <g key={n.L} opacity={clamp(on*1.4)} transform={`translate(0 ${(1-on)*70})`}>
        <circle cx={n.x} cy={n.y} r={168} fill="rgba(10,16,30,.88)" stroke={BLUE} strokeWidth={3}/>
        <circle cx={n.x} cy={n.y} r={188} fill="none" stroke={GOLD} strokeWidth={2.5} strokeDasharray="3 20" opacity={on*0.8} transform={`rotate(${t*12} ${n.x} ${n.y})`}/>
        {i===0&&<Heart x={n.x} y={n.y+16} s={0.72} glow={on} pulse={pulse} crack={0.35*(1-on)} heal={on}/>}
        {i===1&&<Sprout x={n.x} y={n.y+118} grow={on} s={0.78}/>}
        {i===2&&<Book x={n.x} y={n.y+6} s={0.46} write={on}/>}
        <text x={n.x} y={n.y+238} fill="#F5F7FB" fontFamily="Inter" fontSize={36} fontWeight={800} letterSpacing={4} textAnchor="middle">{n.L}</text>
       </g>;})}
    </g>;}
   default:{ // understand: kintsugi heart + rooted sprout, roots intertwine, gold seal
    const k=seg(0.04,0.75,local,E.expo);
    return <g>
     <circle cx={540} cy={1085} r={392} fill="none" stroke={BLUE} strokeWidth={3.5} strokeDasharray="3 22" opacity={0.75} transform={`rotate(${t*7} 540 1085)`}/>
     <circle cx={540} cy={1085} r={338} fill="none" stroke={GOLD} strokeWidth={2.5} strokeDasharray="2 30" opacity={0.6} transform={`rotate(${-t*5} 540 1085)`}/>
     {Array.from({length:40}).map((_,i)=>{const a=i/40*Math.PI*2+t*0.12;
       return <circle key={i} cx={540+Math.cos(a)*366} cy={1085+Math.sin(a)*366} r={3.4} fill={i%3?CYAN:GOLD} opacity={0.35+k*0.6}/>;})}
     <Heart x={408} y={1065} s={1.18} glow={k} pulse={pulse} crack={0.85} heal={k}/>
     <Sprout x={726} y={1268} grow={k} s={1.22} roots/>
     <path d="M470 1236 C560 1306 640 1318 712 1284" fill="none" stroke={GOLD} strokeWidth={5} strokeDasharray="4 14" strokeLinecap="round" opacity={k}/>
     <rect x={228} y={1506} width={624} height={112} rx={26} fill="rgba(10,14,24,.95)" stroke={BLUE} strokeWidth={2.5} opacity={k}/>
     <text x={540} y={1578} fill="#F5F7FB" fontFamily="Inter" fontSize={46} fontWeight={800} textAnchor="middle">AL-HADID 57 : 16–17</text>
    </g>;}
  }
 };

 return (
  <AbsoluteFill style={{background:'#070B13',fontFamily:'Inter, sans-serif',overflow:'hidden'}}>
   <div style={{position:'absolute',inset:0,background:'radial-gradient(980px 760px at 50% 56%, rgba(43,92,180,.20), transparent 66%), radial-gradient(760px 520px at 50% 16%, rgba(245,199,107,.11), transparent 62%), linear-gradient(180deg,#0A1120 0%,#070B13 55%,#05080F 100%)'}}/>
   <svg width={1080} height={1920} style={{position:'absolute',inset:0}}>
     <Atmosphere t={t} warm={idx===1||idx===6||idx===8?1:0} cam={cam}/>
   </svg>
   <div style={{position:'absolute',top:92,left:70,right:70,display:'flex',justifyContent:'space-between',color:GREY,fontSize:24,letterSpacing:3,fontWeight:700}}>
    <span><span style={{color:BLUE}}>■</span> SURAH AL-HADID</span><span>57 : 16–17</span>
   </div>
   <div style={{position:'absolute',top:158,left:56,right:56,textAlign:'center',transform:`translateY(${(1-pop)*24}px)`,opacity:clamp(pop*1.4)}}>
    <div style={{display:'inline-block',position:'relative',border:`3px solid ${BLUE}`,background:'rgba(59,130,246,.15)',borderRadius:14,padding:'16px 34px 22px',maxWidth:968,boxShadow:'0 18px 60px rgba(0,0,0,.45)'}}>
     {[[0,0],[1,0],[0,1],[1,1]].map(([a,b],i)=><div key={i} style={{position:'absolute',[a?'right':'left']:-8,[b?'bottom':'top']:-8,width:15,height:15,background:'#fff',border:`3px solid ${BLUE}`}}/>)}
     <div dir="rtl" style={{fontFamily:'Amiri, serif',fontSize:ph.ar.length>42?54:66,lineHeight:1.55,color:'#F7F9FD',fontWeight:700,textShadow:'0 2px 18px rgba(0,0,0,.5)'}}>{ph.ar}</div>
    </div>
    <div style={{marginTop:24,color:'#EAF0FA',fontSize:40,lineHeight:1.32,fontWeight:700,padding:'0 34px',textShadow:'0 2px 14px rgba(0,0,0,.6)'}}>{ph.en}</div>
    <div style={{marginTop:14,color:CYAN,fontSize:23,letterSpacing:4,fontWeight:800}}>{ph.label}</div>
   </div>
   <svg width={1080} height={1920} style={{position:'absolute',inset:0,opacity:clamp(fadeIn*1.6)*clamp(fadeOut*3+0.25),
     transform:`translateY(${(1-pop)*36+64-cam*26}px) scale(${1.10+cam*0.055})`,transformOrigin:'540px 1100px'}}>
     {scene()}
   </svg>
   {/* film grain */}
   <svg width={1080} height={1920} style={{position:'absolute',inset:0,opacity:0.05,mixBlendMode:'overlay'}}>
     <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={Math.floor(t*24)%97}/></filter>
     <rect width={1080} height={1920} filter="url(#grain)"/>
   </svg>
   <div style={{position:'absolute',bottom:74,left:70,right:70,display:'flex',justifyContent:'space-between',color:'#5F6B82',fontSize:21,letterSpacing:2,fontWeight:600}}>
    <span>ILLUSTRATION</span><span>EN: SAHIH INTERNATIONAL</span>
   </div>
   <div style={{position:'absolute',inset:0,boxShadow:'inset 0 0 300px rgba(0,0,0,.82)',pointerEvents:'none'}}/>
  </AbsoluteFill>
 );
};
