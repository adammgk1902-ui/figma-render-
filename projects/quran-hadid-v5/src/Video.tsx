import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import gsap from 'gsap';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadAmiri} from '@remotion/google-fonts/Amiri';
loadInter('normal',{weights:['700','800','900'],subsets:['latin']}); loadAmiri('normal',{weights:['700'],subsets:['arabic']});

// V5 — reference style (Adam 2027-01-01): black void, grainy fur-particle 3D typography,
// hyper-detailed hero objects in rounded cards, small orange boxy mascot reacting,
// figma blue selection captions top, particle/vortex morph transitions, every phrase moves.
// NO heart/book/plant hero sequence. No Allah/prophet depiction, no faces.
const E={out:gsap.parseEase('power3.out'),inOut:gsap.parseEase('power2.inOut'),expo:gsap.parseEase('expo.out'),back:gsap.parseEase('back.out(1.5)'),sine:gsap.parseEase('sine.inOut')};
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x));
const seg=(a:number,b:number,x:number,e=E.inOut)=>e(clamp((x-a)/(b-a)));
const lerp=(a:number,b:number,k:number)=>a+(b-a)*k;
const rng=(s:number)=>{const x=Math.sin(s*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const ORANGE='#E8765A',ORANGE_D='#C85A40',BLUE='#2E7CF6';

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

// grainy fur-particle 3D type: extruded layers + turbulence displacement + shedding particles
const GrainText:React.FC<{text:string;x:number;y:number;size:number;t:number;seed:number;ar?:boolean;dissolve?:number;assemble?:number;color?:string}>=({text,x,y,size,t,seed,ar,dissolve=0,assemble=1,color})=>{
  const layers=[18,14,10,7,4];
  const parts=[];
  for(let i=0;i<90;i++){
    const r1=rng(seed+i*3),r2=rng(seed+i*3+1),r3=rng(seed+i*3+2);
    const px=x+(r1-0.5)*size*text.length*0.62, py=y+(r2-0.62)*size*1.05;
    const drift=dissolve*(60+r3*260), ang=r3*6.28;
    const wob=Math.sin(t*2.2+i)*4;
    parts.push(<circle key={i} cx={px+Math.cos(ang)*drift+wob} cy={py+Math.sin(ang)*drift-dissolve*90} r={1.4+r3*3.4} fill="#EDEEF2" opacity={(0.25+r2*0.65)*assemble*(1-dissolve*0.55)}/>);
  }
  const scale=0.86+0.14*assemble;
  return <g opacity={assemble*(1-dissolve*0.25)} transform={`translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`}>
    {layers.map((d,i)=><text key={i} x={x+d*0.55} y={y+d} textAnchor="middle" fontFamily={ar?'Amiri':'Inter'} fontWeight={ar?700:900} fontSize={size} fill={i===layers.length-1?'#565B66':'#343943'} filter="url(#grain)">{text}</text>)}
    <text x={x} y={y} textAnchor="middle" fontFamily={ar?'Amiri':'Inter'} fontWeight={ar?700:900} fontSize={size} fill={color||'url(#typeGrad)'} filter="url(#grain)">{text}</text>
    <text x={x} y={y} textAnchor="middle" fontFamily={ar?'Amiri':'Inter'} fontWeight={ar?700:900} fontSize={size} fill="#FFFFFF" opacity={0.16} filter="url(#grain2)">{text}</text>
    {parts}
  </g>;
};

// small orange boxy mascot, reacts: bow / push / point / happy / watch
const Mascot:React.FC<{x:number;y:number;s?:number;t:number;pose?:string;flip?:boolean}>=({x,y,s=1,t,pose='idle',flip})=>{
  const bob=Math.sin(t*3.1)*5, bow=pose==='bow'?15:0, lean=pose==='push'?14:pose==='point'?-6:0;
  const happy=pose==='happy'||pose==='bow';
  const blink=(t%3.4)>3.28;
  return <g transform={`translate(${x} ${y+bob}) scale(${(flip?-1:1)*s} ${s}) rotate(${lean})`}>
    <ellipse cx={0} cy={88} rx={92} ry={14} fill="#000" opacity={0.55}/>
    {[-58,-20,20,58].map((lx,i)=><rect key={i} x={lx-13} y={52+((i%2)?Math.sin(t*6+i)*4:0)} width={26} height={38} rx={11} fill={ORANGE_D}/>)}
    <g transform={`rotate(${bow} 0 40)`}>
      <rect x={-105} y={-62} width={210} height={126} rx={34} fill="url(#mascotGrad)"/>
      <rect x={-105} y={-62} width={210} height={44} rx={22} fill="#FFF" opacity={0.14}/>
      {happy
        ? <><path d="M-62 -8 Q-44 -30 -26 -8" stroke="#3A1E16" strokeWidth={9} fill="none" strokeLinecap="round"/><path d="M26 -8 Q44 -30 62 -8" stroke="#3A1E16" strokeWidth={9} fill="none" strokeLinecap="round"/></>
        : <><rect x={-56} y={blink?-4:-26} width={17} height={blink?6:34} rx={8} fill="#3A1E16"/><rect x={39} y={blink?-4:-26} width={17} height={blink?6:34} rx={8} fill="#3A1E16"/></>}
      {pose==='point'&&<rect x={92} y={-6} width={64} height={24} rx={12} fill={ORANGE} transform="rotate(-24 92 -6)"/>}
      {pose==='push'&&<rect x={88} y={8} width={58} height={24} rx={12} fill={ORANGE}/>}
    </g>
  </g>;
};

const Caption:React.FC<{t:number}>=({t})=>{
  const p=PHRASES.find(p=>t>=p.s&&t<p.e)||PHRASES[PHRASES.length-1];
  const k=seg(p.s,p.s+0.4,t,E.out);
  const words=p.ar.split(' ');
  const active=Math.min(words.length-1,Math.floor(clamp((t-p.s)/(p.e-p.s))*words.length));
  return <g opacity={k} transform={`translate(0 ${(1-k)*-24})`}>
    <g transform="translate(540 150)">
      {(()=>{let cx=0;const widths=words.map(w=>w.length*40+58);const total=widths.reduce((a,b)=>a+b,0);const cs=Math.min(1,980/total);
        return <g transform={`scale(${cs})`}>{words.map((w,i)=>{const wx=total/2-cx-widths[i]/2;cx+=widths[i];
          return <g key={i}>
            {i===active&&<g><rect x={wx-widths[i]/2+4} y={-58} width={widths[i]-8} height={84} fill="none" stroke={BLUE} strokeWidth={3}/>
              {[[-1,-1],[1,-1],[-1,1],[1,1]].map(([hx,hy],j)=><rect key={j} x={wx+(hx*(widths[i]/2-4))-7} y={-16+hy*42-7} width={14} height={14} fill="#0A0A0A" stroke={BLUE} strokeWidth={3}/>)}</g>}
            <text x={wx} y={12} textAnchor="middle" fontFamily="Amiri" fontWeight={700} fontSize={46} fill={i===active?'#FFFFFF':'#8A8F9A'}>{w}</text>
          </g>;})}</g>;})()}
    </g>
    <foreignObject x={90} y={196} width={900} height={110}>
      <div style={{fontFamily:'Inter',fontWeight:700,fontSize:33,lineHeight:1.25,color:'#C9CDD6',textAlign:'center'}}>{p.en}</div>
    </foreignObject>
  </g>;
};

// white fur vortex transition between phrases
const Vortex:React.FC<{t:number}>=({t})=>{
  const bounds=PHRASES.slice(1).map(p=>p.s);
  const b=bounds.find(b=>Math.abs(t-b)<0.42);
  if(b===undefined)return null;
  const k=1-Math.abs(t-b)/0.42, e=E.sine(k);
  const blobs=[];
  for(let i=0;i<46;i++){
    const a=i*2.4+t*7, r=90+((i*67)%520)*e;
    blobs.push(<ellipse key={i} cx={540+Math.cos(a)*r} cy={980+Math.sin(a)*r*1.25} rx={70+rng(i)*150} ry={34+rng(i+9)*70} fill={i%3?'#E8E9EE':'#9AA0AE'} opacity={0.16*e} transform={`rotate(${a*57} ${540+Math.cos(a)*r} ${980+Math.sin(a)*r*1.25})`}/>);
  }
  return <g filter="url(#soft)">{blobs}</g>;
};

const Particles:React.FC<{t:number;n?:number;seed?:number;rise?:boolean;color?:string}>=({t,n=70,seed=5,rise,color='#D8DAE2'})=>{
  const ps=[];
  for(let i=0;i<n;i++){
    const r1=rng(seed+i*3),r2=rng(seed+i*3+1),r3=rng(seed+i*3+2);
    const speed=0.02+r3*0.05;
    const yy=rise?1920-(((r2+t*speed)%1)*1920):((r2+t*speed)%1)*1920;
    ps.push(<circle key={i} cx={r1*1080+Math.sin(t+i)*16} cy={yy} r={1+r3*3} fill={color} opacity={0.12+r3*0.4}/>);
  }
  return <g>{ps}</g>;
};

export const Video:React.FC=()=>{
  const frame=useCurrentFrame(); const t=frame/60;
  const idx=Math.max(0,PHRASES.findIndex(p=>t>=p.s&&t<p.e));
  const p=PHRASES[idx<0?PHRASES.length-1:idx];
  const local=clamp((t-p.s)/(p.e-p.s));
  const enter=seg(p.s,p.s+0.55,t,E.back);
  const exit=seg(p.e-0.45,p.e,t,E.inOut);
  const push=1+local*0.05;

  const scene=()=>{
    switch(idx){
      case 0:{ // time: grainy 57:16 + hourglass in card, mascot pushes, sand falls
        const sand=local;
        return <g transform={`translate(540 1020) scale(${push}) translate(-540 -1020)`}>
          <GrainText text="57:16" x={540} y={760} size={330} t={t} seed={11} assemble={enter} dissolve={exit}/>
          <g opacity={enter} transform={`translate(540 ${1180+(1-enter)*120})`}>
            <rect x={-190} y={-300} width={380} height={600} rx={44} fill="#111318" stroke="#2A2E38" strokeWidth={3}/>
            <path d="M-120 -240 L120 -240 L26 -20 L120 240 L-120 240 L-26 -20 Z" fill="url(#glassGrad)" opacity={0.9}/>
            <path d={`M${-110+70*sand} ${-228+120*sand} L${110-70*sand} ${-228+120*sand} L0 -24 Z`} fill="#E8B34B"/>
            <path d={`M${-96*sand} 228 L${96*sand} 228 L0 ${228-150*sand} Z`} fill="#E8B34B"/>
            <line x1={0} y1={-20} x2={0} y2={228-150*sand} stroke="#F5C76B" strokeWidth={5} strokeDasharray="2 10"/>
            <rect x={-150} y={-268} width={300} height={30} rx={14} fill="#3A3F4C"/><rect x={-150} y={238} width={300} height={30} rx={14} fill="#3A3F4C"/>
          </g>
          <Mascot x={860} y={1420} s={0.95} t={t} pose="push" flip/>
        </g>;}
      case 1:{ // humbly: grainy Arabic key word, light particles descend, mascot bows
        return <g>
          <polygon points="430,330 650,330 900,1500 180,1500" fill="url(#beamGrad)" opacity={0.5*enter}/>
          <Particles t={t} n={90} seed={21} color="#F5C76B"/>
          <GrainText text="تَخْشَعَ" x={540} y={920} size={300} t={t} seed={23} ar assemble={enter} dissolve={exit}/>
          <text x={540} y={1080} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={44} letterSpacing={10} fill="#9AA0AE" opacity={enter}>HUMBLY SUBMISSIVE</text>
          <Mascot x={540} y={1400} s={1.25} t={t} pose="bow"/>
        </g>;}
      case 2:{ // truth descends: crystal shard falls into rounded card, light burst
        const fall=E.expo(clamp(local*1.5));
        const cy=lerp(360,1010,fall);
        return <g>
          <rect x={240} y={520} width={600} height={920} rx={52} fill="#0E1016" stroke="#2A2E38" strokeWidth={3} opacity={enter}/>
          <polygon points="240,1440 840,1440 840,1180 620,1060 420,1160 240,1080" fill="#1B2030"/>
          <polygon points="240,1440 840,1440 840,1300 560,1200 240,1280" fill="#252C42"/>
          <circle cx={540} cy={1040} r={60+fall*190} fill="url(#burstGrad)" opacity={fall*0.8}/>
          <g transform={`translate(540 ${cy}) rotate(${Math.sin(t*2)*4})`} opacity={enter}>
            <polygon points="0,-230 92,-40 52,230 0,300 -52,230 -92,-40" fill="url(#crystalGrad)"/>
            <polygon points="0,-230 92,-40 0,60 -92,-40" fill="#FFF" opacity={0.35}/>
            <line x1={0} y1={-230} x2={0} y2={300} stroke="#FFF" strokeWidth={3} opacity={0.6}/>
          </g>
          <GrainText text="الْحَقّ" x={540} y={1620} size={190} t={t} seed={31} ar assemble={seg(0.35,0.8,local,E.out)} dissolve={exit}/>
          <Mascot x={190} y={1500} s={0.9} t={t} pose="point"/>
        </g>;}
      case 3:{ // those before: numbered archive cards cascade, ancient tablet, mascot walks past
        const cards=[0,1,2,3,4,5];
        return <g>
          {cards.map(i=>{
            const k=seg(i*0.1,i*0.1+0.4,local,E.back);
            const x=150+i*158, h=560+i*66;
            return <g key={i} opacity={k} transform={`translate(${x} ${1280-h/2+(1-k)*160})`}>
              <rect x={-68} y={-h/2} width={136} height={h} rx={20} fill={i===5?'#232936':'#151922'} stroke="#333A4A" strokeWidth={3}/>
              <text x={0} y={-h/2+62} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={52} fill="#FFF">{i+1}</text>
              {Array.from({length:7}).map((_,j)=><rect key={j} x={-42} y={-h/2+110+j*58} width={84-rng(i*9+j)*30} height={13} rx={6} fill="#4A5266"/>)}
            </g>;})}
          <GrainText text="مِن قَبْلُ" x={540} y={615} size={215} t={t} seed={41} ar assemble={enter} dissolve={exit}/>
          <text x={540} y={712} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={40} letterSpacing={8} fill="#9AA0AE" opacity={enter}>THOSE GIVEN IT BEFORE</text>
          <Mascot x={lerp(140,940,local)} y={1560} s={0.95} t={t} pose="idle"/>
        </g>;}
      case 4:{ // hardened: stone monoliths crack, dust, grainy word, mascot pushes stone
        const crack=seg(0.25,0.9,local);
        return <g>
          {[-320,0,320].map((dx,i)=>{
            const h=760-i*90, k=seg(i*0.12,i*0.12+0.45,local,E.out);
            return <g key={i} opacity={k} transform={`translate(${540+dx} ${1330+(1-k)*200})`}>
              <polygon points={`-130,0 -104,${-h} 96,${-h-40} 132,0`} fill="url(#stoneGrad)"/>
              <polygon points={`-104,${-h} 96,${-h-40} 60,${-h+90} -70,${-h+70}`} fill="#FFF" opacity={0.1}/>
              <path d={`M0 ${-h+30} L${-38*crack} ${-h*0.62} L${30*crack} ${-h*0.4} L${-22*crack} ${-h*0.14}`} stroke="#0A0A0A" strokeWidth={7} fill="none" opacity={crack}/>
              <path d={`M${-38*crack} ${-h*0.62} L${-92*crack} ${-h*0.5}`} stroke="#0A0A0A" strokeWidth={5} opacity={crack}/>
            </g>;})}
          <Particles t={t} n={60} seed={51} color="#8A8F9A"/>
          <GrainText text="فَقَسَتْ" x={540} y={600} size={250} t={t} seed={53} ar assemble={enter} dissolve={exit} color="#B9BEC9"/>
          <Mascot x={170} y={1470} s={0.95} t={t} pose="push"/>
        </g>;}
      case 5:{ // many: crowd silhouettes turn away, counter ticks, grainy word
        const count=Math.floor(lerp(0,1000,E.out(local)));
        const heads=[];
        for(let r=0;r<5;r++)for(let c=0;c<8;c++){
          const i=r*8+c, k=seg(i*0.016,i*0.016+0.3,local,E.back);
          const x=130+c*118+(r%2)*50, y=900+r*128, away=seg(0.45,0.95,local);
          heads.push(<g key={i} opacity={k*0.95} transform={`translate(${x} ${y+(1-k)*70}) scale(${0.72+r*0.09})`}>
            <circle cx={0} cy={-34} r={34} fill={away>0.5?'#23262E':'#3D434F'}/>
            <path d="M-52 62 Q-52 -2 0 -2 Q52 -2 52 62 Z" fill={away>0.5?'#191C23':'#2E333F'}/>
            {away<0.5&&<><circle cx={-12} cy={-38} r={4.5} fill="#0A0A0A"/><circle cx={12} cy={-38} r={4.5} fill="#0A0A0A"/></>}
          </g>);
        }
        return <g>
          <GrainText text="وَكَثِيرٌ" x={540} y={600} size={260} t={t} seed={61} ar assemble={enter} dissolve={exit}/>
          <text x={540} y={720} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={64} fill="#FFF" opacity={enter}>{count.toLocaleString()}<tspan fontSize={34} fill="#9AA0AE">  MANY OF THEM</tspan></text>
          {heads}
          <Mascot x={540} y={1620} s={0.9} t={t} pose="idle"/>
        </g>;}
      case 6:{ // earth revived: cracked earth sphere, rain, green veins spread, mascot watches
        const revive=seg(0.2,0.95,local);
        const rain=[];
        for(let i=0;i<70;i++){const r1=rng(70+i*3),r2=rng(71+i*3);
          rain.push(<line key={i} x1={180+r1*720} y1={430+((r2+t*0.55)%1)*760} x2={172+r1*720} y2={470+((r2+t*0.55)%1)*760} stroke="#7FD4FF" strokeWidth={3.4} opacity={0.55*(1-revive*0.4)}/>);}
        return <g>
          {rain}
          <circle cx={540} cy={1080} r={400} fill="url(#earthGrad)"/>
          <clipPath id="earthClip"><circle cx={540} cy={1080} r={400}/></clipPath>
          <g clipPath="url(#earthClip)">
            <path d="M180 900 Q420 780 620 920 T940 900 L940 1500 L140 1500 Z" fill="#4A3A2A" opacity={1-revive*0.75}/>
            <path d="M140 1180 Q460 1040 760 1180 T960 1140 L960 1500 L140 1500 Z" fill="#2E7D4F" opacity={revive}/>
            <path d="M220 820 Q520 700 860 830" stroke="#10131A" strokeWidth={9} fill="none" opacity={0.8-revive*0.6}/>
            <path d="M300 1320 L470 1160 L620 1280 L790 1100" stroke="#10131A" strokeWidth={8} fill="none" opacity={0.8-revive*0.65}/>
            <path d="M300 1320 L470 1160 L620 1280 L790 1100" stroke="#5EEAD4" strokeWidth={4} fill="none" opacity={revive} strokeDasharray="14 10"/>
            {Array.from({length:26}).map((_,i)=>{const a=rng(80+i)*6.28,rr=120+rng(90+i)*260;
              return <circle key={i} cx={540+Math.cos(a)*rr} cy={1080+Math.sin(a)*rr*0.92} r={5+rng(i)*13} fill="#7EE787" opacity={revive*(0.35+rng(i+3)*0.6)}/>;})}
            <ellipse cx={400} cy={880} rx={210} ry={120} fill="#FFF" opacity={0.13}/>
          </g>
          <circle cx={540} cy={1080} r={400} fill="none" stroke="#3A4256" strokeWidth={3}/>
          <GrainText text="يُحْيِي الْأَرْضَ" x={540} y={625} size={205} t={t} seed={71} ar assemble={enter} dissolve={exit}/>
          <Mascot x={880} y={1540} s={0.95} t={t} pose="happy"/>
        </g>;}
      case 7:{ // signs clear: girih stars assemble + constellation, grainy word
        const stars=[];
        for(let i=0;i<7;i++){
          const k=seg(i*0.11,i*0.11+0.45,local,E.back);
          const x=170+(i%4)*245, y=820+Math.floor(i/4)*330;
          stars.push(<g key={i} opacity={k} transform={`translate(${x} ${y}) rotate(${t*14+i*30}) scale(${k})`}>
            <polygon points="0,-96 24,-24 96,0 24,24 0,96 -24,24 -96,0 -24,-24" fill="url(#goldGrad)"/>
            <circle r={17} fill="#FFF3D6"/>
          </g>);
        }
        return <g>
          <Particles t={t} n={90} seed={81} rise/>
          {stars}
          <GrainText text="الْآيَاتِ" x={540} y={620} size={270} t={t} seed={83} ar assemble={enter} dissolve={exit}/>
          <text x={540} y={730} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={42} letterSpacing={9} fill="#9AA0AE" opacity={enter}>SIGNS MADE CLEAR</text>
          <Mascot x={540} y={1580} s={1} t={t} pose="point"/>
        </g>;}
      default:{ // understand: grainy ? morphs to 57:17, mascot happy, particles assemble arch
        const morph=seg(0.35,0.75,local);
        return <g>
          <Particles t={t} n={80} seed={91} rise color="#F5C76B"/>
          <g opacity={1-morph}><GrainText text="?" x={540} y={1020} size={620} t={t} seed={93} assemble={enter}/></g>
          <g opacity={morph}><GrainText text="57:17" x={540} y={950} size={320} t={t} seed={95} assemble={morph} dissolve={exit*0.4}/></g>
          <GrainText text="تَعْقِلُونَ" x={540} y={1240} size={230} t={t} seed={97} ar assemble={seg(0.5,0.9,local,E.out)}/>
          <text x={540} y={1360} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={42} letterSpacing={9} fill="#9AA0AE" opacity={morph}>PERHAPS YOU WILL UNDERSTAND</text>
          <Mascot x={540} y={1580} s={1.15} t={t} pose="happy"/>
        </g>;}
    }
  };

  return <AbsoluteFill style={{background:'#0A0A0B'}}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <defs>
        <linearGradient id="typeGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FFFFFF"/><stop offset="55%" stopColor="#C9CDD6"/><stop offset="100%" stopColor="#7C828F"/></linearGradient>
        <linearGradient id="mascotGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#F08A6B"/><stop offset="100%" stopColor="#D96245"/></linearGradient>
        <linearGradient id="glassGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#BFE3FF" stopOpacity="0.35"/><stop offset="100%" stopColor="#5B7FA6" stopOpacity="0.12"/></linearGradient>
        <linearGradient id="beamGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#F5C76B" stopOpacity="0.55"/><stop offset="100%" stopColor="#F5C76B" stopOpacity="0"/></linearGradient>
        <radialGradient id="burstGrad"><stop offset="0%" stopColor="#FFF3D6" stopOpacity="0.9"/><stop offset="100%" stopColor="#F5C76B" stopOpacity="0"/></radialGradient>
        <linearGradient id="crystalGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#EAF6FF"/><stop offset="55%" stopColor="#8FC7E8"/><stop offset="100%" stopColor="#3E6E96"/></linearGradient>
        <linearGradient id="stoneGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#6B707C"/><stop offset="100%" stopColor="#33373F"/></linearGradient>
        <radialGradient id="earthGrad" cx="0.38" cy="0.32" r="0.95"><stop offset="0%" stopColor="#5A4632"/><stop offset="70%" stopColor="#33291E"/><stop offset="100%" stopColor="#171310"/></radialGradient>
        <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FFE9B0"/><stop offset="100%" stopColor="#D99A2B"/></linearGradient>
        <filter id="grain" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9"/></filter>
        <filter id="grain2" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="13" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="16"/></filter>
        <filter id="soft"><feGaussianBlur stdDeviation="26"/></filter>
      </defs>
      <rect width={1080} height={1920} fill="#0A0A0B"/>
      <Particles t={t} n={36} seed={3}/>
      <g transform="translate(540 1060) scale(1.14) translate(-540 -1060)">{scene()}</g>
      <Vortex t={t}/>
      <Caption t={t}/>
      <text x={540} y={1848} textAnchor="middle" fontFamily="Inter" fontWeight={700} fontSize={30} letterSpacing={6} fill="#565B66">AL-HADID 57:16–17</text>
    </svg>
  </AbsoluteFill>;
};
