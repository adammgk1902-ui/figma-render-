import React from 'react';
import {useEffect,useState} from 'react';
import {AbsoluteFill, useCurrentFrame, delayRender, continueRender} from 'remotion';
import gsap from 'gsap';
import {EARTH,CRYSTAL,HOURGLASS,STONE,AMIRI_FONT,INTER_FONT} from './assets';
// Embedded fonts (base64) — no network dependency local or on GitHub render.
let fontsReady=false;
const useFonts=()=>{
  const [handle]=useState(()=>fontsReady?null:delayRender('fonts'));
  useEffect(()=>{
    if(fontsReady||handle===null)return;
    const load=async()=>{
      try{
        const a=new FontFace('Amiri',`url(${AMIRI_FONT})`,{weight:'700'});
        const i=new FontFace('Inter',`url(${INTER_FONT})`,{weight:'700 900'});
        await Promise.all([a.load(),i.load()]);
        document.fonts.add(a);document.fonts.add(i);
      }catch(e){/* fallback fonts */}
      fontsReady=true;continueRender(handle);
    };
    load();
  },[handle]);
};

// V6 — Adam reference style, eyes-loop fixes: PURE black void, grainy particle 3D
// typography hero, PHOTOGRAPHIC objects in large rounded cards, frame fill 50%+,
// blocky orange mascot ~10% height, figma captions top, snappy every-word motion.
const E={out:gsap.parseEase('power3.out'),inOut:gsap.parseEase('power2.inOut'),expo:gsap.parseEase('expo.out'),back:gsap.parseEase('back.out(1.7)'),sine:gsap.parseEase('sine.inOut')};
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

// Grainy fur/sand particle 3D type: deep extrusion + noise-pattern fill + heavy
// turbulence displacement + hundreds of shedding grains around glyphs.
const GrainText:React.FC<{text:string;x:number;y:number;size:number;t:number;seed:number;ar?:boolean;dissolve?:number;assemble?:number;grey?:boolean}>=({text,x,y,size,t,seed,ar,dissolve=0,assemble=1,grey})=>{
  const layers=Array.from({length:14},(_,i)=>14-i);
  const parts=[];
  const wEst=size*(ar?text.length*0.52:text.length*0.66);
  for(let i=0;i<110;i++){
    const r1=rng(seed+i*3),r2=rng(seed+i*3+1),r3=rng(seed+i*3+2);
    const px=x+(r1-0.5)*wEst*1.12, py=y-size*0.78+r2*size*0.95;
    const drift=dissolve*(80+r3*420), ang=r3*6.28;
    const shed=((t*0.14+r3)%1)*46;
    parts.push(<circle key={i} cx={px+Math.cos(ang)*drift+Math.sin(t*2.4+i)*5} cy={py+Math.sin(ang)*drift-dissolve*140+shed} r={0.9+r3*2.4} fill={r3>0.6?'#FFFFFF':'#B9BEC9'} opacity={(0.18+r2*0.45)*assemble*dissolve}/>);
  }
  const scale=(0.82+0.18*assemble)*(1+Math.sin(t*1.7)*0.004);
  const font=ar?'Amiri':'Inter', weight=ar?700:900;
  return <g opacity={assemble*(1-dissolve*0.3)} transform={`translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`}>
    {layers.map(d=><text key={d} x={x+d*0.9} y={y+d*1.35} textAnchor="middle" fontFamily={font} fontWeight={weight} fontSize={size} fill={d>9?'#23262E':'#3A3F4A'} filter="url(#grain)">{text}</text>)}
    <text x={x} y={y} textAnchor="middle" fontFamily={font} fontWeight={weight} fontSize={size} fill={grey?'url(#grainGrey)':'url(#grainWhite)'} filter="url(#grain)">{text}</text>
    <text x={x} y={y-size*0.03} textAnchor="middle" fontFamily={font} fontWeight={weight} fontSize={size} fill="#FFFFFF" opacity={0.22} filter="url(#grain2)">{text}</text>
    {parts}
  </g>;
};

// Photographic hero object in a large rounded card (frame fill 50%+)
let clipId=0;
const PhotoCard:React.FC<{src:string;x:number;y:number;w:number;h:number;enter:number;local:number;exit:number;zoom?:number;panY?:number;filter?:string;rot?:number}>=({src,x,y,w,h,enter,local,exit,zoom=0.16,panY=0,filter,rot=0})=>{
  const id=`pc${clipId++}`;
  const scale=lerp(1.62,1.62+zoom,local);
  const iw=w*scale, ih=h*scale*1.5/1.5; // image is 2:3
  const imgH=iw*1.5;
  return <g opacity={enter*(1-exit*0.85)} transform={`translate(${x} ${y+(1-enter)*180+exit*-120}) rotate(${rot+Math.sin(local*3)*0.6}) scale(${0.92+0.08*enter})`}>
    <clipPath id={id}><rect x={-w/2} y={-h/2} width={w} height={h} rx={48}/></clipPath>
    <rect x={-w/2-4} y={-h/2-4} width={w+8} height={h+8} rx={52} fill="none" stroke="#FFFFFF" strokeWidth={26}/>
    <g clipPath={`url(#${id})`}>
      <image href={src} x={-iw/2} y={-imgH/2+panY*local} width={iw} height={imgH} preserveAspectRatio="xMidYMid slice" style={filter?{filter}:undefined}/>
      <rect x={-w/2} y={-h/2} width={w} height={h} fill="url(#cardShade)"/>
    </g>
  </g>;
};

// Blocky orange mascot, ~10% frame height, reacts physically
const Mascot:React.FC<{x:number;y:number;s?:number;t:number;pose?:string;flip?:boolean}>=({x,y,s=0.82,t,pose='idle',flip})=>{
  const bob=Math.abs(Math.sin(t*5.2))*26, bow=pose==='bow'?17:0, lean=pose==='push'?15:pose==='point'?-7:0;
  const happy=pose==='happy'||pose==='bow';
  const blink=(t%3.4)>3.28;
  return <g transform={`translate(${x} ${y-bob}) scale(${(flip?-1:1)*s} ${s}) rotate(${lean})`}>
    <ellipse cx={0} cy={96} rx={96} ry={14} fill="#000" opacity={0.7}/>
    {[-60,-20,20,60].map((lx,i)=><rect key={i} x={lx-14} y={54+((i%2)?Math.sin(t*8+i)*5:0)} width={28} height={40} rx={9} fill={ORANGE_D}/>)}
    <g transform={`rotate(${bow} 0 44)`}>
      <rect x={-108} y={-66} width={216} height={130} rx={20} fill="url(#mascotGrad)"/>
      <rect x={-108} y={-66} width={216} height={40} rx={20} fill="#FFF" opacity={0.15}/>
      {happy
        ? <><path d="M-64 -10 Q-45 -34 -26 -10" stroke="#3A1E16" strokeWidth={10} fill="none" strokeLinecap="round"/><path d="M26 -10 Q45 -34 64 -10" stroke="#3A1E16" strokeWidth={10} fill="none" strokeLinecap="round"/></>
        : <><rect x={-58} y={blink?-4:-28} width={18} height={blink?6:36} rx={9} fill="#3A1E16"/><rect x={40} y={blink?-4:-28} width={18} height={blink?6:36} rx={9} fill="#3A1E16"/></>}
      {pose==='point'&&<rect x={96} y={-8} width={68} height={25} rx={12} fill={ORANGE} transform="rotate(-26 96 -8)"/>}
      {pose==='push'&&<rect x={92} y={8} width={62} height={25} rx={12} fill={ORANGE}/>}
      {pose==='happy'&&<><rect x={-160} y={-52} width={58} height={24} rx={12} fill={ORANGE} transform="rotate(38 -160 -52)"/><rect x={102} y={-52} width={58} height={24} rx={12} fill={ORANGE} transform="rotate(-38 102 -52)"/></>}
    </g>
  </g>;
};

const Caption:React.FC<{t:number}>=({t})=>{
  const p=PHRASES.find(p=>t>=p.s&&t<p.e)||PHRASES[PHRASES.length-1];
  const k=seg(p.s,p.s+0.3,t,E.out);
  const words=p.ar.split(' ');
  const active=Math.min(words.length-1,Math.floor(clamp((t-p.s)/(p.e-p.s))*words.length));
  return <g opacity={k} transform={`translate(0 ${(1-k)*-20})`}>
    <g transform="translate(540 118)">
      {(()=>{let cx=0;const widths=words.map(w=>w.length*37+54);const total=widths.reduce((a,b)=>a+b,0);const cs=Math.min(1,960/total);
        return <g transform={`scale(${cs})`}>{words.map((w,i)=>{const wx=total/2-cx-widths[i]/2;cx+=widths[i];
          return <g key={i}>
            {i===active&&<g><rect x={wx-widths[i]/2+4} y={-54} width={widths[i]-8} height={80} fill="none" stroke={BLUE} strokeWidth={3}/>
              {[[-1,-1],[1,-1],[-1,1],[1,1]].map(([hx,hy],j)=><rect key={j} x={wx+(hx*(widths[i]/2-4))-7} y={-14+hy*40-7} width={14} height={14} fill="#000" stroke={BLUE} strokeWidth={3}/>)}</g>}
            <text x={wx} y={10} textAnchor="middle" fontFamily="Amiri" fontWeight={700} fontSize={50} fill={i===active?'#FFFFFF':'#7C828F'}>{w}</text>
          </g>;})}</g>;})()}
    </g>
    <foreignObject x={110} y={158} width={860} height={104}>
      <div style={{fontFamily:'Inter',fontWeight:700,fontSize:35,lineHeight:1.25,color:'#B9BEC9',textAlign:'center'}}>{p.en}</div>
    </foreignObject>
  </g>;
};

// White grain vortex transition — snappy, fills frame, morphs scenes
const Vortex:React.FC<{t:number}>=({t})=>{
  const bounds=PHRASES.slice(1).map(p=>p.s);
  const b=bounds.find(b=>Math.abs(t-b)<0.34);
  if(b===undefined)return null;
  const k=1-Math.abs(t-b)/0.34, e=E.sine(k);
  const blobs=[];
  for(let i=0;i<60;i++){
    const a=i*2.4+t*9, r=60+((i*67)%560)*e;
    blobs.push(<ellipse key={i} cx={540+Math.cos(a)*r} cy={980+Math.sin(a)*r*1.3} rx={80+rng(i)*170} ry={36+rng(i+9)*80} fill={i%3?'#EDEEF2':'#8A8F9A'} opacity={0.2*e} transform={`rotate(${a*57} ${540+Math.cos(a)*r} ${980+Math.sin(a)*r*1.3})`}/>);
  }
  return <g filter="url(#soft)">{blobs}</g>;
};

const Label:React.FC<{text:string;y:number;k:number}>=({text,y,k})=>(
  <text x={540} y={y} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={40} letterSpacing={9} fill="#9AA0AE" opacity={k}>{text}</text>
);

export const Video:React.FC=()=>{
  clipId=0; useFonts();
  const frame=useCurrentFrame(); const t=frame/60;
  const idx0=PHRASES.findIndex(p=>t>=p.s&&t<p.e);
  const idx=idx0<0?PHRASES.length-1:idx0;
  const p=PHRASES[idx];
  const local=clamp((t-p.s)/(p.e-p.s));
  const enter=seg(p.s,p.s+0.27,t,E.back);
  const exit=seg(p.e-0.34,p.e,t,E.inOut);
  // every word moves something: pulse on each word boundary
  const words=p.ar.split(' ').length;
  const punch=Math.max(0,1-Math.abs((local*words)%1-0.08)*5); const wordPulse=1+punch*0.11;

  const scene=()=>{
    switch(idx){
      case 0:return <g transform={`translate(540 1000) scale(${wordPulse}) translate(-540 -1000)`}>
        <PhotoCard src={HOURGLASS} x={540} y={1170} w={880} h={1080} enter={enter} local={local} exit={exit} zoom={0.22}/>
        <GrainText text="57:16" x={540} y={640} size={360} t={t} seed={11} assemble={enter} dissolve={exit}/>
        <Mascot x={lerp(760,920,local)} y={1580} t={t} pose="push" flip/>
      </g>;
      case 1:return <g transform={`translate(540 1000) scale(${wordPulse}) translate(-540 -1000)`}>
        <PhotoCard src={CRYSTAL} x={540} y={1200} w={880} h={1040} enter={enter} local={local} exit={exit} zoom={0.2} panY={-60}/>
        <GrainText text="تَخْشَعَ" x={540} y={680} size={330} t={t} seed={23} ar assemble={enter} dissolve={exit}/>
        <Label text="HUMBLY SUBMISSIVE" y={790} k={enter}/>
        <Mascot x={lerp(150,300,local)} y={1600} t={t} pose="bow"/>
      </g>;
      case 2:{const fall=E.expo(clamp(local*1.6));
        return <g transform={`translate(540 1000) scale(${wordPulse}) translate(-540 -1000)`}>
        <PhotoCard src={CRYSTAL} x={540} y={lerp(760,1120,fall)} w={920} h={1180} enter={enter} local={local} exit={exit} zoom={0.3}/>
        <GrainText text="الْحَقّ" x={540} y={1740} size={240} t={t} seed={31} ar assemble={seg(0.3,0.65,local,E.out)} dissolve={exit}/>
        <Mascot x={lerp(790,930,local)} y={1560} t={t} pose="point" flip/>
      </g>;}
      case 3:return <g transform={`translate(540 1000) scale(${wordPulse}) translate(-540 -1000)`}>
        <PhotoCard src={STONE} x={540} y={1210} w={900} h={1020} enter={enter} local={local} exit={exit} zoom={0.14} filter="sepia(0.35) brightness(0.92)"/>
        {[1,2,3,4,5,6,7,8].map(i=>{const k=seg(i*0.07,i*0.07+0.3,local,E.back);
          return <g key={i} opacity={k} transform={`translate(${118+i*106} ${1660-(1-k)*90})`}>
            <rect x={-46} y={-64} width={92} height={128} rx={14} fill={i===8?'#232936':'#14171F'} stroke="#333A4A" strokeWidth={3}/>
            <text x={0} y={16} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={48} fill="#FFF">{i}</text>
          </g>;})}
        <GrainText text="مِن قَبْلُ" x={540} y={660} size={250} t={t} seed={41} ar assemble={enter} dissolve={exit}/>
        <Label text="THOSE GIVEN IT BEFORE" y={760} k={enter}/>
        <Mascot x={lerp(150,930,local)} y={1500} t={t} pose="idle"/>
      </g>;
      case 4:{const grey=seg(0.15,0.9,local);
        return <g transform={`translate(540 1000) scale(${wordPulse}) translate(-540 -1000)`}>
        <PhotoCard src={STONE} x={540} y={1190} w={940} h={1120} enter={enter} local={local} exit={exit} zoom={0.34} filter={`grayscale(${grey}) brightness(${1-grey*0.18}) contrast(${1+grey*0.15})`}/>
        <GrainText text="فَقَسَتْ" x={540} y={650} size={290} t={t} seed={53} ar assemble={enter} dissolve={exit} grey/>
        <Label text="HEARTS HARDENED" y={750} k={enter}/>
        <Mascot x={lerp(140,320,local)} y={1600} t={t} pose="push"/>
      </g>;}
      case 5:{const count=Math.floor(lerp(0,1000,E.out(local)));
        const tiles=[];
        for(let r=0;r<4;r++)for(let c=0;c<5;c++){const i=r*5+c;
          const k=seg(i*0.012,i*0.012+0.18,local,E.back);
          const away=seg(0.45,0.95,local);
          tiles.push(<g key={i} opacity={k} transform={`translate(${190+c*175} ${1030+r*185+Math.sin(t*3+i)*9}) scale(${k*(1+Math.sin(t*2.4+i*1.3)*0.03)})`}>
            <clipPath id={`tile${i}`}><rect x={-78} y={-82} width={156} height={164} rx={18}/></clipPath>
            <g clipPath={`url(#tile${i})`}>
              <image href={i%2?STONE:EARTH} x={-110} y={-140} width={220} height={330} preserveAspectRatio="xMidYMid slice" style={{filter:`grayscale(${away}) brightness(${1-away*0.45})`}}/>
            </g>
            <rect x={-78} y={-82} width={156} height={164} rx={18} fill="none" stroke="#FFFFFF" strokeWidth={26}/>
          </g>);}
        return <g transform={`translate(540 1000) scale(${wordPulse}) translate(-540 -1000)`}>
        <GrainText text="وَكَثِيرٌ" x={540} y={600} size={300} t={t} seed={61} ar assemble={enter} dissolve={exit}/>
        <text x={540} y={730} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={84} fill="#FFF" opacity={enter}>{count.toLocaleString()}<tspan fontSize={36} fill="#9AA0AE">  MANY OF THEM</tspan></text>
        {tiles}
        <Mascot x={540} y={1760} s={0.62} t={t} pose="idle"/>
      </g>;}
      case 6:{const revive=seg(0.15,0.95,local);
        const rain=[];
        for(let i=0;i<80;i++){const r1=rng(70+i*3),r2=rng(71+i*3);
          rain.push(<line key={i} x1={190+r1*700} y1={760+((r2+t*0.6)%1)*820} x2={182+r1*700} y2={806+((r2+t*0.6)%1)*820} stroke="#AEE3FF" strokeWidth={3.6} opacity={0.6}/>);}
        return <g transform={`translate(540 1000) scale(${wordPulse}) translate(-540 -1000)`}>
        <PhotoCard src={EARTH} x={540} y={1200} w={940} h={1140} enter={enter} local={local} exit={exit} zoom={0.24} filter={`saturate(${0.35+revive*1.15}) brightness(${0.72+revive*0.38})`}/>
        {rain}
        <GrainText text="يُحْيِي الْأَرْضَ" x={540} y={640} size={235} t={t} seed={71} ar assemble={enter} dissolve={exit}/>
        <Label text="LIFE AFTER LIFELESSNESS" y={745} k={enter}/>
        <Mascot x={lerp(780,920,local)} y={1600} t={t} pose="happy"/>
      </g>;}
      case 7:return <g transform={`translate(540 1000) scale(${wordPulse}) translate(-540 -1000)`}>
        <PhotoCard src={CRYSTAL} x={540} y={1210} w={900} h={1060} enter={enter} local={local} exit={exit} zoom={0.18} panY={50}/>
        {[0,1,2].map(i=>{const k=seg(0.15+i*0.22,0.45+i*0.22,local,E.back);
          return <g key={i} opacity={k} transform={`translate(${270+i*270} ${1640+Math.sin(t*3+i)*8}) scale(${k})`}>
            <rect x={-92} y={-72} width={184} height={144} rx={22} fill="#14171F" stroke="#FFFFFF" strokeWidth={5}/>
            <text x={0} y={26} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={72} fill="#F5C76B">{i+1}</text>
          </g>;})}
        <GrainText text="الْآيَاتِ" x={540} y={660} size={310} t={t} seed={83} ar assemble={enter} dissolve={exit}/>
        <Label text="SIGNS MADE CLEAR" y={765} k={enter}/>
        <Mascot x={lerp(150,310,local)} y={1580} t={t} pose="point"/>
      </g>;
      default:{const morph=seg(0.32,0.7,local);
        return <g transform={`translate(540 1000) scale(${wordPulse}) translate(-540 -1000)`}>
        <PhotoCard src={HOURGLASS} x={540} y={1330} w={720} h={860} enter={seg(0.45,0.8,local,E.back)} local={local} exit={0} zoom={0.12}/>
        <g opacity={1-morph}><GrainText text="?" x={540} y={980} size={700} t={t} seed={93} assemble={enter}/></g>
        <g opacity={morph}><GrainText text="57:17" x={540} y={760} size={340} t={t} seed={95} assemble={morph}/></g>
        <GrainText text="تَعْقِلُونَ" x={540} y={1010} size={250} t={t} seed={97} ar assemble={seg(0.5,0.85,local,E.out)}/>
        <Mascot x={880} y={1620} t={t} pose="happy"/>
      </g>;}
    }
  };

  // deterministic noise-dot patterns for grain type fill
  const dots=(seed:number,base:string)=>Array.from({length:520},(_,i)=>{
    const r1=rng(seed+i*3),r2=rng(seed+i*3+1),r3=rng(seed+i*3+2);
    return <circle key={i} cx={r1*120} cy={r2*120} r={0.7+r3*2.2} fill={r3>0.55?'#FFFFFF':base} opacity={0.35+r3*0.65}/>;
  });

  return <AbsoluteFill style={{background:'#000000'}}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <defs>
        <pattern id="grainWhite" width={120} height={120} patternUnits="userSpaceOnUse">
          <rect width={120} height={120} fill="#C9CDD6"/>{dots(7,'#565B66')}
        </pattern>
        <pattern id="grainGrey" width={120} height={120} patternUnits="userSpaceOnUse">
          <rect width={120} height={120} fill="#8A8F9A"/>{dots(19,'#343943')}
        </pattern>
        <linearGradient id="mascotGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#F08A6B"/><stop offset="100%" stopColor="#D96245"/></linearGradient>
        <linearGradient id="cardShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#000" stopOpacity="0.18"/><stop offset="35%" stopColor="#000" stopOpacity="0"/><stop offset="100%" stopColor="#000" stopOpacity="0.42"/></linearGradient>
        <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FFE9B0"/><stop offset="100%" stopColor="#D99A2B"/></linearGradient>
        <filter id="grain" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="13"/></filter>
        <filter id="grain2" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="3" seed="13" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="22"/></filter>
        <filter id="soft"><feGaussianBlur stdDeviation="24"/></filter>
      </defs>
      <rect width={1080} height={1920} fill="#000000"/>
      {scene()}
      <Vortex t={t}/>
      <Caption t={t}/>
      <text x={540} y={1856} textAnchor="middle" fontFamily="Inter" fontWeight={700} fontSize={29} letterSpacing={6} fill="#565B66">AL-HADID 57:16–17</text>
    </svg>
  </AbsoluteFill>;
};
