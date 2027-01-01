import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import gsap from 'gsap';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadAmiri} from '@remotion/google-fonts/Amiri';
loadInter('normal',{weights:['700','800']}); loadAmiri('normal',{weights:['700']});

// V4 — script.txt fed into huashu-art-motion workflow.
// Style: 51_persian_miniature layered city. One world, environment transforms.
// NO heart/book/plant/clock/card heroes. Objects = tool grammar vocabulary:
// layered terraces, domes/minarets, star-tile pattern, water channel, canopies.
const E={out:gsap.parseEase('power3.out'),inOut:gsap.parseEase('power2.inOut'),expo:gsap.parseEase('expo.out'),sine:gsap.parseEase('sine.inOut')};
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x));
const seg=(a:number,b:number,x:number,e=E.inOut)=>e(clamp((x-a)/(b-a)));
const lerp=(a:number,b:number,k:number)=>a+(b-a)*k;
const rng=(s:number)=>{const x=Math.sin(s*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const mixA=(c1:number[],c2:number[],k:number)=>c1.map((v,i)=>lerp(v,c2[i],k));
const mix=(c1:number[],c2:number[],k:number)=>`rgb(${mixA(c1,c2,k).map(v=>Math.round(v)).join(',')})`;

const PHRASES=[
 {s:0.24,e:3.24,ar:'أَلَمْ يَأْنِ لِلَّذِينَ آمَنُوا',en:'Has the time not come for those who have believed'},
 {s:3.24,e:7.32,ar:'أَن تَخْشَعَ قُلُوبُهُمْ لِذِكْرِ اللَّهِ',en:'that their hearts should become humbly submissive at the remembrance of Allah'},
 {s:7.32,e:10.64,ar:'وَمَا نَزَلَ مِنَ الْحَقِّ',en:'and what has come down of the truth?'},
 {s:10.64,e:16.0,ar:'وَلَا يَكُونُوا كَالَّذِينَ أُوتُوا الْكِتَابَ مِن قَبْلُ',en:'And let them not be like those who were given the Scripture before'},
 {s:16.0,e:20.82,ar:'فَطَالَ عَلَيْهِمُ الْأَمَدُ فَقَسَتْ قُلُوبُهُمْ',en:'a long period passed over them, so their hearts hardened'},
 {s:20.82,e:26.06,ar:'وَكَثِيرٌ مِّنْهُمْ فَاسِقُونَ',en:'and many of them are defiantly disobedient'},
 {s:26.06,e:31.96,ar:'اعْلَمُوا أَنَّ اللَّهَ يُحْيِي الْأَرْضَ بَعْدَ مَوْتِهَا',en:'Know that Allah gives life to the earth after its lifelessness'},
 {s:31.96,e:37.1,ar:'قَدْ بَيَّنَّا لَكُمُ الْآيَاتِ',en:'We have made clear to you the signs'},
 {s:37.1,e:42.33,ar:'لَعَلَّكُمْ تَعْقِلُونَ',en:'perhaps you will understand'},
];

// ---- generated city: seeded terraced architecture, 4 depth rows ----
type B={x:number;y:number;w:number;h:number;row:number;dome:number;minaret:number;seed:number};
const BUILDINGS:B[]=[];
for(let row=0;row<4;row++){
  const baseY=980+row*240, n=9-row;
  for(let i=0;i<n;i++){
    const seed=row*37+i*11+3;
    BUILDINGS.push({x:-160+i*(1400/Math.max(n-1,1))+(rng(seed)-0.5)*90,y:baseY+(rng(seed+1)-0.5)*70,
      w:150+rng(seed+2)*170-row*8,h:170+rng(seed+3)*240+row*50,row,
      dome:rng(seed+4)>0.45?1:0,minaret:rng(seed+5)>0.72?1:0,seed});
  }
}
const CRACKS=['M-100 1500 L300 1580 L520 1520 L900 1620 L1250 1560','M200 1750 L480 1680 L760 1760 L1100 1700','M60 1900 L420 1830 L700 1910 L1180 1840','M520 1520 L560 1720 L500 1900','M900 1620 L860 1800 L940 1960'];

export const Video:React.FC=()=>{
  const frame=useCurrentFrame(); const t=frame/60;
  // ---- environment state from script phrases ----
  const dawn=seg(0.6,7.0,t);                       // night -> dawn (phrases 1-2)
  const lightRain=seg(7.3,9.6,t)*(1-seg(10.2,11.2,t));
  const ancient=seg(10.6,13,t);                    // pan to ruins / centuries
  const harden=seg(16.0,20.6,t);                   // colour drains, cracks
  const revive=seg(26.4,31.6,t);                   // rain, river, green
  const signs=seg(32.0,36.4,t);
  const grey=clamp(harden-revive*1.15);            // stone state
  const warm=clamp(dawn*(1-grey*0.85)+revive*0.7);
  const litFrac=clamp(0.02+dawn*0.75-grey*0.72+revive*0.8); // windows lit
  const rain=seg(26.2,27.4,t)*(1-seg(31.4,32.6,t));
  const river=clamp(seg(8.6,10.4,t)*0.55+revive*0.75);
  const green=revive;
  // camera: one continuous journey (shotcraft: varied, with return)
  const camX=lerp(0,-260,seg(10.6,15.5,t))+lerp(0,260,seg(24,30,t));
  const camY=lerp(60,-40,seg(3,7,t))+lerp(0,120,seg(16,21,t))+lerp(0,-140,seg(32,37,t))+lerp(0,60,seg(37,41,t));
  const camS=1.12+0.16*seg(0,7,t)-0.30*seg(16,25,t)+0.14*seg(26,31,t)-0.10*seg(37,42,t);
  const skyTop=mix(mixA([10,26,40],[38,84,96],warm),[52,56,62],grey);
  const skyBot=mix(mixA([24,48,58],[233,190,120],warm),[96,98,102],grey);
  const phrase=PHRASES.find(p=>t>=p.s&&t<p.e)||PHRASES[PHRASES.length-1];
  const pIn=seg(phrase.s,phrase.s+0.45,t,E.out);
  const sunX=lerp(150,930,clamp(t/42)), sunY=620-Math.sin(clamp(t/42)*Math.PI)*380+grey*160-revive*120;
  const shadowSweep=ancient*(1-harden)*((t*0.55)%1);

  const building=(b:B)=>{
    const depth=0.55+b.row*0.16;
    const base=mix(mixA([16,44,56],[122,96,64],warm*depth),[88,90,96],grey);
    const roof=mix(mixA([12,34,44],[92,70,46],warm*depth),[66,68,74],grey);
    const wins=[];
    const cols=Math.max(2,Math.floor(b.w/52)), rows=Math.max(3,Math.floor(b.h/86));
    for(let cx=0;cx<cols;cx++)for(let cy=0;cy<rows;cy++){
      const s=b.seed*13+cx*7+cy*29, lit=rng(s)<litFrac;
      wins.push(<rect key={s} x={b.x-b.w/2+18+cx*(b.w-36)/Math.max(cols-1,1)-9} y={b.y-b.h+34+cy*(b.h-70)/Math.max(rows-1,1)} width={18} height={26} rx={8}
        fill={lit?'#FFD98A':'#0A1E28'} opacity={lit?0.95:0.8}/>);
    }
    const broken=ancient>0&&b.row<2&&rng(b.seed+9)>0.55;
    return <g key={b.seed}>
      <rect x={b.x-b.w/2} y={b.y-b.h} width={b.w} height={b.h} fill={base} stroke="#241A10" strokeWidth={3}/>
      {/* star-tile band following surface (persian miniature motif) */}
      <rect x={b.x-b.w/2} y={b.y-b.h} width={b.w} height={26} fill={mix([27,79,90],[201,162,39],warm*0.6)} opacity={0.85-grey*0.4}/>
      {Array.from({length:Math.floor(b.w/34)}).map((_,i)=><path key={i} d={`M${b.x-b.w/2+17+i*34} ${b.y-b.h+4} l7 9 l-7 9 l-7 -9 Z`} fill="#E9D9B4" opacity={0.75-grey*0.45}/>)}
      {b.dome===1&&<path d={`M${b.x-b.w*0.42} ${b.y-b.h} Q${b.x} ${b.y-b.h-b.w*0.85} ${b.x+b.w*0.42} ${b.y-b.h} Z`} fill={roof} stroke="#241A10" strokeWidth={3}/>}
      {b.dome===1&&<circle cx={b.x} cy={b.y-b.h-b.w*0.44} r={7} fill="#C9A227" opacity={0.4+warm*0.6}/>}
      {b.minaret===1&&<g><rect x={b.x+b.w/2-16} y={b.y-b.h-230} width={30} height={250} fill={base} stroke="#241A10" strokeWidth={3}/>
        <path d={`M${b.x+b.w/2-24} ${b.y-b.h-230} L${b.x+b.w/2-1} ${b.y-b.h-320} L${b.x+b.w/2+22} ${b.y-b.h-230} Z`} fill={roof} stroke="#241A10" strokeWidth={3}/></g>}
      {broken&&<path d={`M${b.x-b.w/2} ${b.y-b.h+40} L${b.x} ${b.y-b.h+110} L${b.x+b.w/2} ${b.y-b.h+30} L${b.x+b.w/2} ${b.y-b.h} L${b.x-b.w/2} ${b.y-b.h} Z`} fill={skyBot} opacity={0.55*ancient}/>}
      {wins}
      {/* canopy: dotted-leaf mass grows with revive */}
      {green>0.02&&rng(b.seed+6)>0.4&&<g opacity={green}>
        {Array.from({length:16}).map((_,i)=><circle key={i} cx={b.x-b.w/2+rng(b.seed+i*3)*b.w} cy={b.y-14-rng(b.seed+i*5)*46*green} r={(13+rng(i+b.seed)*20)*green} fill={i%2?'#1E7A4C':'#2E9E63'} opacity={0.9}/>)}
      </g>}
    </g>;
  };

  return <AbsoluteFill style={{background:'#0E2A38',overflow:'hidden'}}>
   <svg width={1080} height={1920} viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={skyTop}/><stop offset="100%" stopColor={skyBot}/></linearGradient>
      <radialGradient id="sunG"><stop offset="0%" stopColor="#FFE9B0" stopOpacity="0.95"/><stop offset="100%" stopColor="#FFE9B0" stopOpacity="0"/></radialGradient>
      <filter id="soft"><feGaussianBlur stdDeviation="18"/></filter>
    </defs>
    <rect width={1080} height={1920} fill="url(#sky)"/>
    {/* girih star-tile sky pattern, assembles at signs */}
    <g opacity={0.10+signs*0.5} stroke="#E9D9B4" fill="none" strokeWidth={2}>
      {Array.from({length:36}).map((_,i)=>{
        const gx=(i%6)*190+40, gy=Math.floor(i/6)*150+60, r=26+signs*22, rot=t*2+i*10;
        return <path key={i} transform={`translate(${gx} ${gy}) rotate(${rot})`} d={`M0 ${-r} L${r*0.3} ${-r*0.3} L${r} 0 L${r*0.3} ${r*0.3} L0 ${r} L${-r*0.3} ${r*0.3} L${-r} 0 L${-r*0.3} ${-r*0.3} Z`} opacity={0.35+0.65*clamp(signs*2-rng(i))}/>;
      })}
    </g>
    {/* stars fade as dawn comes */}
    {Array.from({length:70}).map((_,i)=><circle key={i} cx={rng(i*3)*1080} cy={rng(i*7)*700} r={1.6+rng(i)*2.2} fill="#FFF6DE" opacity={(1-warm)*0.8*(0.5+0.5*Math.sin(t*2+i))}/>)}
    <circle cx={sunX} cy={sunY} r={340} fill="url(#sunG)" opacity={0.25+warm*0.65}/>
    <circle cx={sunX} cy={sunY} r={54} fill="#FFE9B0" opacity={0.25+warm*0.75}/>
    {/* light rain of truth */}
    {lightRain>0&&Array.from({length:46}).map((_,i)=>{
      const x=rng(i*11)*1080, y=((rng(i*13)*1920+t*520)%2100)-120;
      return <line key={i} x1={x} y1={y} x2={x-14} y2={y+120} stroke="#FFE9B0" strokeWidth={4} strokeLinecap="round" opacity={lightRain*0.75}/>;
    })}
    {/* ===== the one world: layered city, camera journey ===== */}
    <g transform={`translate(${540+camX} ${980+camY}) scale(${camS}) translate(-540 -980)`}>
      {/* distant hills */}
      <path d="M-300 820 Q200 620 620 780 T1400 760 L1400 2100 L-300 2100 Z" fill={mix(mixA([14,40,50],[86,88,66],warm),[70,72,78],grey)}/>
      {BUILDINGS.filter(b=>b.row===0).map(building)}
      {BUILDINGS.filter(b=>b.row===1).map(building)}
      {/* ancient quarter shadow sweep: centuries */}
      {shadowSweep>0&&<rect x={-300+shadowSweep*1700} y={300} width={340} height={1700} fill="#000" opacity={0.20*ancient} transform="skewX(-14)"/>}
      {BUILDINGS.filter(b=>b.row===2).map(building)}
      {/* ground plane with cracks */}
      <path d="M-300 1560 L1400 1500 L1400 2150 L-300 2150 Z" fill={mix(mixA([20,52,56],[128,104,70],warm),[92,92,96],grey)}/>
      <g opacity={green*0.85}>{Array.from({length:60}).map((_,i)=><ellipse key={i} cx={-200+rng(i*17)*1500} cy={1560+rng(i*19)*520} rx={70+rng(i)*130} ry={22+rng(i*3)*30} fill={i%2?'#1E7A4C':'#2E9E63'} opacity={clamp(green*2-rng(i*23))}/>)}</g>
      <g fill="none" stroke="#14181C" strokeWidth={6} strokeLinecap="round" opacity={grey*0.9}>
        {CRACKS.map((d,i)=><path key={i} d={d} strokeDasharray={1600} strokeDashoffset={1600*(1-clamp(grey*1.5-i*0.14))}/>)}
      </g>
      {/* gold water channel: the living thread through the city */}
      <path d="M-260 1980 C220 1760 300 1620 560 1560 C820 1500 900 1380 1360 1300" fill="none" stroke="#0E2A38" strokeWidth={64} strokeLinecap="round" opacity={0.55}/>
      <path d="M-260 1980 C220 1760 300 1620 560 1560 C820 1500 900 1380 1360 1300" fill="none" stroke="#C9A227" strokeWidth={40} strokeLinecap="round"
        strokeDasharray={1900} strokeDashoffset={1900*(1-river)} opacity={0.35+river*0.65}/>
      <path d="M-260 1980 C220 1760 300 1620 560 1560 C820 1500 900 1380 1360 1300" fill="none" stroke="#FFE9B0" strokeWidth={9} strokeLinecap="round"
        strokeDasharray="26 44" strokeDashoffset={-t*180} opacity={river}/>
      {BUILDINGS.filter(b=>b.row===3).map(building)}
      {/* rain of revival */}
      {rain>0&&Array.from({length:90}).map((_,i)=>{
        const x=-200+rng(i*29)*1500, y=((rng(i*31)*1900+t*900)%2000)-60;
        return <line key={i} x1={x} y1={y} x2={x-10} y2={y+74} stroke="#CFEFE2" strokeWidth={3.4} strokeLinecap="round" opacity={rain*0.7}/>;
      })}
      {/* signs: light paths sky -> city */}
      {signs>0&&Array.from({length:7}).map((_,i)=><line key={i} x1={120+i*140} y1={180} x2={180+i*120} y2={1180}
        stroke="#FFE9B0" strokeWidth={3} strokeDasharray="10 16" strokeDashoffset={-t*90} opacity={signs*0.8}/>)}
      {/* mist */}
      <ellipse cx={540} cy={1420} rx={760} ry={120} fill="#E9D9B4" opacity={0.13*(1-warm)+0.05} filter="url(#soft)"/>
    </g>
    {/* gold border frame (miniature painting edge) */}
    <rect x={26} y={26} width={1028} height={1868} fill="none" stroke="#C9A227" strokeWidth={4} opacity={0.75}/>
    <rect x={42} y={42} width={996} height={1836} fill="none" stroke="#C9A227" strokeWidth={1.6} opacity={0.5}/>
   </svg>
   {/* captions: figma selection box Arabic + English */}
   <div style={{position:'absolute',top:86,left:0,right:0,display:'flex',flexDirection:'column',alignItems:'center',opacity:pIn,transform:`translateY(${(1-pIn)*18}px)`}}>
     <div style={{position:'relative',border:'3px solid #3B82F6',background:'rgba(6,18,28,0.72)',padding:'20px 34px 14px',maxWidth:940}}>
       {[[0,0],[1,0],[0,1],[1,1]].map(([a,b],i)=><div key={i} style={{position:'absolute',width:16,height:16,background:'#fff',border:'3px solid #3B82F6',left:a?'calc(100% - 10px)':-10,top:b?'calc(100% - 10px)':-10}}/>)}
       <div dir="rtl" style={{fontFamily:'Amiri,serif',fontWeight:700,fontSize:phrase.ar.length>34?52:64,lineHeight:1.5,color:'#FFF6DE',textAlign:'center'}}>{phrase.ar}</div>
     </div>
     <div style={{marginTop:22,padding:'10px 26px',background:'rgba(6,18,28,0.66)',maxWidth:900}}>
       <div style={{fontFamily:'Inter,sans-serif',fontWeight:700,fontSize:36,lineHeight:1.35,color:'#F3EAD2',textAlign:'center'}}>{phrase.en}</div>
     </div>
     <div style={{marginTop:14,fontFamily:'Inter,sans-serif',fontWeight:800,fontSize:24,letterSpacing:4,color:'#C9A227'}}>AL-HADID 57:16–17</div>
   </div>
  </AbsoluteFill>;
};
