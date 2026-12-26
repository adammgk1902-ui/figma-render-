import React,{useMemo,useRef,useLayoutEffect,useState,useEffect} from 'react';
import {AbsoluteFill,useCurrentFrame,spring,interpolate,Easing,staticFile,delayRender,continueRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import caps from './captions.json';
// v2 (Adam 2026-12-26): FIGMA RULES FIRST. Anchor cross-section returns every scene,
// each sentence its own object, objects CENTRED and REACTIVE on their word
// (pop / tilt / highlight / counter) — never flowing, spinning or tumbling around
// the screen. 3D is simpler, inside the figma method; one dive at the physics beat.
const FPS=60,clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a:number,b:number,k:number)=>a+(b-a)*k;
const ease=Easing.bezier(.45,0,.2,1);
const ramp=(t:number,a:number,b:number)=>interpolate(t,[a,b],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:ease});
const win=(t:number,a:number,b:number)=>Math.min(ramp(t,a-.25,a+.25),1-ramp(t,b-.25,b+.25));
// reaction envelope: 0->1->0 over dur, starting on the spoken word
const react=(t:number,at:number,dur=.7)=>Math.sin(Math.PI*clamp((t-at)/dur));
const C={bg:'#0B0E14',blue:'#3B82F6',cyan:'#38BDF8',ice:'#7DD3FC',amber:'#F59E0B',orange:'#F97316',red:'#EF4444',green:'#22C55E',grey:'#8B93A7',white:'#F5F7FB'};
const FONT='Inter,Helvetica,Arial,sans-serif',MONO='"JetBrains Mono",Menlo,monospace';
const useT=()=>useCurrentFrame()/FPS;
type W={t:string;s:number;e:number;hl:boolean};const CUES=caps as unknown as {start:number;end:number;words:W[]}[];
const H=({x,y}:{x:string;y:string})=><div style={{position:'absolute',width:11,height:11,background:'#fff',border:`2px solid ${C.blue}`,left:x,top:y,transform:'translate(-50%,-50%)',boxSizing:'border-box'}}/>;
const Captions=()=>{const f=useCurrentFrame(),t=f/FPS,cue=CUES.find(c=>t>=c.start-.05&&t<c.end);if(!cue)return null;
 const ik=spring({frame:f-Math.round((cue.start-.05)*FPS),fps:FPS,config:{damping:16,stiffness:220,mass:.6}});
 const ok=interpolate(t,[cue.end-.08,cue.end],[1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
 return <AbsoluteFill style={{pointerEvents:'none'}}><div style={{position:'absolute',left:50,right:50,top:215,height:205,display:'flex',alignItems:'center',justifyContent:'center'}}>
 <div style={{display:'flex',flexWrap:'wrap',justifyContent:'center',columnGap:18,rowGap:14,opacity:ok*ik,transform:`translateY(${(1-ik)*18}px) scale(${.94+.06*ik})`}}>
 {cue.words.map((w,i)=>{const sp=t>=w.s-.04,hk=w.hl?spring({frame:f-Math.round(w.s*FPS),fps:FPS,config:{damping:14,stiffness:260,mass:.5}}):0;
 return <span key={i} style={{position:'relative',fontFamily:FONT,fontWeight:700,fontSize:66,lineHeight:1.1,letterSpacing:-1,color:'#FFF',opacity:sp?1:.42,textShadow:'0 4px 24px rgba(0,0,0,.65)',padding:w.hl?'2px 10px':0,whiteSpace:'nowrap'}}>
 {w.hl&&sp&&<div style={{position:'absolute',inset:0,background:'rgba(59,130,246,.28)',border:`2.5px solid ${C.blue}`,transformOrigin:'left center',transform:`scaleX(${hk})`,opacity:Math.min(1,hk*1.4)}}>{hk>.85&&<><H x="0%" y="0%"/><H x="100%" y="0%"/><H x="0%" y="100%"/><H x="100%" y="100%"/></>}</div>}
 <span style={{position:'relative'}}>{w.t}</span></span>})}</div></div></AbsoluteFill>};
const Pill=({x,y,k,title,sub,color=C.cyan}:{x:number;y:number;k:number;title:string;sub?:string;color?:string})=>k<=.01?null:
 <div style={{position:'absolute',left:x,top:y,opacity:clamp(k),fontFamily:FONT,transform:`translate(-50%,-50%) scale(${.9+.1*clamp(k)})`,textAlign:'center',background:'rgba(13,18,28,.92)',border:`1.5px solid ${color}`,borderRadius:16,padding:'10px 22px',zIndex:5}}>
 <div style={{color:'#FFF',fontWeight:800,fontSize:38,whiteSpace:'nowrap'}}>{title}</div>{sub&&<div style={{color:C.grey,fontFamily:MONO,fontSize:19,letterSpacing:2.5}}>{sub}</div>}</div>;
const Card=({at,kicker,children,y=1430}:{at:number;kicker:string;children:React.ReactNode;y?:number})=>{const f=useCurrentFrame();
 const k=spring({frame:f-Math.round(at*FPS),fps:FPS,config:{damping:15,stiffness:170,mass:.7}});
 return <div style={{position:'absolute',left:110,right:110,top:y,fontFamily:FONT,background:'rgba(12,16,26,.92)',border:'1.5px solid #263048',borderRadius:22,padding:'26px 34px',opacity:clamp(k),transform:`translateY(${(1-k)*40}px) scale(${.94+.06*k})`,zIndex:5}}>
 <div style={{fontFamily:MONO,fontSize:19,letterSpacing:2.5,color:C.blue,marginBottom:10}}>■ {kicker}</div>{children}</div>};
const Big=({children,color='#FFF',size=56}:{children:React.ReactNode;color?:string;size?:number})=>
 <div style={{fontWeight:800,fontSize:size,color,letterSpacing:-1,lineHeight:1.12}}>{children}</div>;
const FIG:[number,string][]=[[0,'250 FT?'],[5,'THE ANSWER'],[9.4,'DEEP OCEAN'],[17.5,'THE PHYSICS'],[21,'SHOALING'],[31,'IN THEORY'],[34.6,'IN REALITY'],[39.9,'WIPEOUT'],[42.6,'MORE WAVES'],[46.5,'SURVIVE'],[50.6,'SHARE']];
const Micro=()=>{const t=useT();let cur=FIG[0];for(const x of FIG)if(t>=x[0])cur=x;
 const st:React.CSSProperties={position:'absolute',fontFamily:MONO,fontSize:21,letterSpacing:2.5,color:'#7C849A',textTransform:'uppercase',zIndex:6};
 return <AbsoluteFill style={{pointerEvents:'none'}}>
 <div style={{...st,left:56,top:132}}><span style={{color:C.blue}}>■</span>&nbsp;{cur[1]}</div>
 <div style={{...st,right:56,top:132}}>TSUNAMI SURF?</div>
 <div style={{...st,left:56,bottom:150}}>{t<46?'NOAA · USGS · ILLUSTRATION':'RUN UPHILL · STAY HIGH'}</div>
 <div style={{...st,right:56,bottom:150}}>NOT TO SCALE</div></AbsoluteFill>};
// ---- ANCHOR: ocean cross-section, returns every scene, reframed not redrawn ----
// waveH = wave height px (reacts to words), zoom = camera reframe, surge = inland arrow
const Anchor=()=>{const t=useT();
 const dive=ramp(t,17.5,19.5)*(1-ramp(t,20.6,21.2));
 // wave height story: huge hook -> tiny bump deep -> piles/steepens -> surge -> train
 let wh=430;
 if(t>5)wh=lerp(430,60,ramp(t,5.2,9.4));
 if(t>21)wh=lerp(60,300,ramp(t,24.6,26.9));            // piles up / surges
 if(t>31)wh=lerp(300,240,ramp(t,31,34.6));
 if(t>42.6)wh=lerp(240,170,ramp(t,42.6,46.5));
 if(t>46.5)wh=lerp(170,90,ramp(t,46.5,50.6));
 const zoom=1+dive*1.15, fx=lerp(540,430,dive), fy=lerp(1180,1010,dive);
 const surge=ramp(t,26.47,27.3)*(1-ramp(t,30.6,31.2));
 const hill=ramp(t,46.6,47.8);
 const train=win(t,42.6,46.6);
 const surfY=1080-wh;
 return <svg width={1080} height={1920} style={{position:'absolute',inset:0}}>
 <defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stopColor="#0E5A8A"/><stop offset="1" stopColor="#07263F"/></linearGradient>
  <linearGradient id="sand" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stopColor="#17213A"/><stop offset="1" stopColor="#2A3A2E"/></linearGradient></defs>
 <g transform={`translate(540 1120) scale(${zoom}) translate(${-fx} ${-fy})`}>
  {/* sea body */}
  <path d={`M60 1080 Q240 ${surfY+40} 400 ${surfY} Q520 ${surfY-30} 640 ${surfY+90} Q760 1080 760 1080 L1020 1080 L1020 1560 L60 1560 Z`}
   fill="url(#sea)" opacity={.92}/>
  {/* foam crest, pulses on surge word only */}
  <path d={`M400 ${surfY} Q520 ${surfY-30} 640 ${surfY+90}`} fill="none" stroke="#E8F7FF"
   strokeWidth={10+14*Math.max(react(t,26.47,1),react(t,27.75,1),react(t,29.19,1))} strokeLinecap="round" opacity={.95}/>
  {/* seabed slope: deep left -> shore right */}
  <path d="M60 1560 L60 1490 Q520 1420 1020 1080 L1020 1560 Z" fill="url(#sand)"/>
  <path d="M60 1490 Q520 1420 1020 1080" fill="none" stroke="#4C7BD9" strokeWidth={4}/>
  {/* depth arrow, highlights on 'depth' */}
  <g opacity={.35+.65*Math.max(win(t,9.4,21.2),react(t,20.11,1.2))}>
   <line x1={170} y1={1100} x2={170} y2={1460} stroke={C.amber} strokeWidth={5}/>
   <path d="M170 1490 L152 1452 L188 1452 Z" fill={C.amber}/>
   <text x={196} y={1300} fill={C.amber} fontFamily={MONO} fontSize={26} letterSpacing={2}>DEPTH</text></g>
  <text x={880} y={1030} fill={C.grey} fontFamily={MONO} fontSize={24} letterSpacing={2}>SHORE</text>
  {/* surge arrow inland, appears on 'surges' */}
  {surge>.01&&<g opacity={surge} transform={`translate(${lerp(560,700,surge)} 980)`}>
   <line x1={-150} y1={0} x2={90} y2={0} stroke={C.cyan} strokeWidth={16} strokeLinecap="round"/>
   <path d="M150 0 L80 -42 L80 42 Z" fill={C.cyan}/></g>}
  {/* wave train: 3 bands light up in sequence on more/follow/hours */}
  {train>.01&&[0,1,2].map(i=>{const on=react(t,[42.85,43.47,43.97][i],1.4);
   return <path key={i} d={`M${140+i*60} ${1000+i*90} Q430 ${880+i*90} 760 ${1000+i*90}`} fill="none"
    stroke={on>.15?C.amber:C.cyan} strokeWidth={8+10*on} opacity={train*(.45+.55*Math.max(on,.25))} strokeLinecap="round"/>})}
  {/* survive: hill + house, drawn simple, arrow climbs on 'climb high' */}
  {hill>.01&&<g opacity={hill}>
   <path d="M560 1560 Q820 1180 1020 1050 L1020 1560 Z" fill="#1C2B22"/>
   <g transform="translate(880 1010)"><rect x={-70} y={-60} width={140} height={105} rx={8} fill="#E8E2D4"/>
    <path d="M-88 -58 L0 -128 L88 -58 Z" fill="#B8543F"/><rect x={-24} y={-12} width={48} height={57} fill="#5A4632"/>
    <rect x={34} y={-38} width={30} height={30} fill={C.amber}/></g>
   <g opacity={ramp(t,48.57,49.2)} transform="translate(700 1240) rotate(-38)">
    <line x1={-130} y1={0} x2={80} y2={0} stroke={C.green} strokeWidth={18} strokeLinecap="round"/>
    <path d="M150 0 L72 -46 L72 46 Z" fill={C.green}/></g></g>}
 </g></svg>};
// ---- 3D objects: centred, static base, react on their word only ----
const cache:Record<string,THREE.Object3D>={};
const Model=({file,size,pos=[0,0,0],rot=[0,0,0]}:{file:string;size:number;pos?:number[];rot?:number[]})=>{
 const [obj,setObj]=useState<THREE.Object3D|null>(cache[file]||null);
 useEffect(()=>{if(cache[file]){setObj(cache[file]);return}const h=delayRender('glb '+file);
  new GLTFLoader().load(staticFile('models/'+file),g=>{const o=g.scene;const b=new THREE.Box3().setFromObject(o);
   const s=new THREE.Vector3();b.getSize(s);const c=new THREE.Vector3();b.getCenter(c);
   const k=size/Math.max(s.x,s.y,s.z);o.scale.setScalar(k);o.position.set(-c.x*k,-c.y*k,-c.z*k);
   o.traverse(m=>{const mm=m as THREE.Mesh;if(mm.isMesh){mm.castShadow=true;mm.receiveShadow=true}});
   const wrap=new THREE.Group();wrap.add(o);cache[file]=wrap;setObj(wrap);continueRender(h);},
   undefined,()=>continueRender(h));},[file,size]);
 const cl=useMemo(()=>obj?obj.clone(true):null,[obj]);
 if(!cl)return null;
 return <group position={pos as any} rotation={rot as any}><primitive object={cl}/></group>};
// selection ring under hero, flashes on the object's word (figma selection)
const Ring=({t,at,color=C.blue,y=-2.05}:{t:number;at:number;color?:string;y?:number})=>{
 const k=react(t,at,1.1);if(k<=.02)return null;
 return <mesh position={[0,y,0]} rotation={[-Math.PI/2,0,0]}>
  <ringGeometry args={[2.05,2.22,64]}/><meshBasicMaterial color={color} transparent opacity={.85*k} side={THREE.DoubleSide}/></mesh>};
const Rig=({t}:{t:number})=>{const {camera,gl,scene}=useThree();
 useLayoutEffect(()=>{const pm=new THREE.PMREMGenerator(gl);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
  (scene as any).environmentIntensity=.3;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.05;},[]);
 useLayoutEffect(()=>{ // static camera; ONE dive push at physics beat, then match back
  const dive=ramp(t,17.5,19.5)*(1-ramp(t,20.6,21.2));
  camera.position.set(0,lerp(.3,-.1,dive),lerp(11.5,7.6,dive));camera.lookAt(0,.1,0);},[t]);
 return null};
const Scene3D=()=>{const t=useT();
 const pop=(at:number,amt=.14)=>1+amt*react(t,at,.8);
 return <ThreeCanvas width={1080} height={1920} gl={{antialias:true,preserveDrawingBuffer:true,alpha:true}} camera={{fov:40,position:[0,.3,11.5]}}>
 <fog attach="fog" args={['#0B0E14',16,32]}/><Rig t={t}/>
 <ambientLight intensity={.35}/><spotLight position={[6,8,7]} angle={.6} penumbra={.8} intensity={240} color="#FFE3C2" castShadow/>
 <pointLight position={[-6,2,6]} intensity={55} color="#3B82F6"/>
 {/* hook: board centred on anchor wave, pops on '250' */}
 {win(t,0,5.2)>0&&<group scale={win(t,0,5.2)*pop(1.65)}><Ring t={t} at={1.65} color={C.amber}/>
  <Model file="surfboard.glb" size={3.7} pos={[0,-.9,1.2]} rot={[-1.15,0,.45]}/></group>}
 {/* answer: board still, red X draws on 'no' */}
 {win(t,5.2,9.4)>0&&<group scale={win(t,5.2,9.4)}>
  <Model file="surfboard.glb" size={3.9} pos={[0,-.6,0]} rot={[.15,-.35,.75]}/>
  {ramp(t,5.65,6.3)>0&&<group scale={ramp(t,5.65,6.3)}>
   <mesh position={[0,-.6,1.1]} rotation={[0,0,.78]}><boxGeometry args={[.16,3.5,.08]}/><meshBasicMaterial color={C.red}/></mesh>
   <mesh position={[0,-.6,1.1]} rotation={[0,0,-.78]}><boxGeometry args={[.16,3.5,.08]}/><meshBasicMaterial color={C.red}/></mesh></group>}</group>}
 {/* deep ocean: jet CENTRED, fully in frame, angled to hide branding; reacts on racing/800 */}
 {win(t,9.4,17.2)>0&&<group scale={win(t,9.4,17.2)*pop(15.63,.1)}><Ring t={t} at={14.71} color={C.cyan}/>
  <Model file="jet.glb" size={4.3} pos={[0,.55,0]} rot={[.05,1.62,.04]}/></group>}
 {/* DIVE: into the wave face — depth column dots light in sequence, board waits below */}
 {win(t,17.2,21.2)>0&&<group scale={win(t,17.2,21.2)}>
  {Array.from({length:9}).map((_,i)=>{const on=react(t,18.57+i*.22,1);
   return <mesh key={i} position={[-.7,1.15-i*.34,1.4]} scale={1+.9*on}>
    <sphereGeometry args={[.055,14,14]}/><meshBasicMaterial color={on>.2?C.amber:C.cyan}/></mesh>})}
  <Model file="surfboard.glb" size={2.2} pos={[.55,-1.05,1]} rot={[-1.15,0,.45]}/></group>}
 {/* shoaling: car CENTRED, settles on 'slows', ring on 'car speed' */}
 {win(t,21.2,26.2)>0&&<group scale={win(t,21.2,26.2)}><Ring t={t} at={22.87} color={C.amber}/>
  <group position={[0,-.28*react(t,22.23,1),0]}>
  <Model file="sports-car.glb" size={4.4} pos={[0,-.85,1.2]} rot={[0,-.5,0]}/></group></group>}
 {/* surge: same car, tilted once by the surge word, then still */}
 {win(t,26.2,31)>0&&<group scale={win(t,26.2,31)}>
  <group rotation={[0,0,.22*ramp(t,26.47,27.6)+.05*react(t,28.45,.9)]}>
  <Model file="sports-car.glb" size={4.1} pos={[0,-.95,1.2]} rot={[0,-.5,0]}/></group></group>}
 {/* theory: board angles across face ON 'angled', holds the line */}
 {win(t,31,34.7)>0&&<group scale={win(t,31,34.7)*pop(33.57,.08)}><Ring t={t} at={31.97} color={C.green}/>
  <Model file="surfboard.glb" size={3.9} pos={[0,-.85,1.3]} rot={[-1.12,0,lerp(.25,-.6,ramp(t,31.97,32.9))]}/></group>}
 {/* reality: car centred, one shake on 'churning', debris labels pop per word */}
 {win(t,34.7,39.9)>0&&<group scale={win(t,34.7,39.9)}>
  <group position={[.09*Math.sin(t*40)*react(t,36.23,.8),0,0]} rotation={[0,0,.3]}>
  <Model file="sports-car.glb" size={4.1} pos={[0,-.85,1]} rot={[0,-.5,0]}/></group>
  <Model file="surfboard.glb" size={2.7} pos={[2.15,.55,1.8]} rot={[-.9,0,-.7]}/></group>}
 {/* wipeout: board flips ONCE on the word, then rests */}
 {win(t,39.9,42.7)>0&&<group scale={win(t,39.9,42.7)}><Ring t={t} at={40.19} color={C.red}/>
  <Model file="surfboard.glb" size={3.8} pos={[0,-1.15,1.4]}
   rot={[lerp(-1.15,1.9,ramp(t,40.19,41.3)),0,lerp(.45,-.5,ramp(t,40.19,41.3))]}/></group>}
 {/* more waves: board stays centred under the train bands */}
 {win(t,42.7,46.6)>0&&<group scale={win(t,42.7,46.6)*pop(45.77,.1)}><Ring t={t} at={45.77} color={C.amber}/>
  <Model file="surfboard.glb" size={3.7} pos={[0,-1.45,1.4]} rot={[-1.15,0,.45]}/></group>}
 {/* survive: board abandoned small left, house/hill in anchor */}
 {win(t,46.6,50.7)>0&&<group scale={win(t,46.6,50.7)}>
  <Model file="surfboard.glb" size={2.9} pos={[-1.95,-1.95,1.4]} rot={[-1.45,0,.35]}/></group>}
 {/* share: phone SHORT beat, back turned (no logo), then board returns for loop */}
 {win(t,50.7,52.5)>0&&<group scale={win(t,50.7,52.5)*pop(50.73,.1)}><Ring t={t} at={50.73}/>
  <Model file="smartphone.glb" size={3.6} pos={[0,-.75,0]} rot={[.1,2.85,0]}/></group>}
 {win(t,52.5,60)>0&&<group scale={win(t,52.5,60)*(1+.12*react(t,54.89,.8)+.07*react(t,56.6,1.1)+.07*react(t,58.4,1.1))}><Ring t={t} at={54.89} color={C.green}/><Ring t={t} at={56.6} color={C.green}/><Ring t={t} at={58.4} color={C.green}/>
  <Model file="surfboard.glb" size={3.8} pos={[0,-1,1.3]} rot={[-1.15,0,.45]}/></group>}
 </ThreeCanvas>};
const Overlays=()=>{const t=useT();
 const speed=t<14.11?0:Math.round(lerp(0,800,ramp(t,14.11,16.07)));
 const carSpeed=Math.round(lerp(800,36,ramp(t,21.2,23.37)));
 return <AbsoluteFill style={{pointerEvents:'none'}}>
 <Pill x={540} y={560} k={win(t,.4,5)} title="250 FT ≈ 76 M" sub="HYPOTHETICAL EXTREME" color={C.amber}/>
 <Pill x={540} y={560} k={win(t,5.4,9.2)} title="NO." sub="NEVER SURF A TSUNAMI — NOAA" color={C.red}/>
 {t>12.6&&t<17.2&&<Card at={12.71} kicker="DEEP OCEAN"><Big>under 3 ft high</Big>
  <div style={{color:C.cyan,fontSize:44,fontWeight:800,marginTop:6}}>{speed}+ km/h <span style={{color:C.grey,fontSize:30,fontWeight:600}}>jet speed</span></div></Card>}
 {t>17.6&&t<21.2&&<Card at={17.7} kicker="THE PHYSICS"><Big>c = √(g × depth)</Big>
  <div style={{color:C.grey,fontSize:32,marginTop:8}}>4,000 m deep → ~713 km/h · 10 m → ~36 km/h</div></Card>}
 {t>21.2&&t<26&&<Card at={21.4} kicker="NEAR SHORE"><Big color={C.amber}>{carSpeed} km/h</Big>
  <div style={{color:C.grey,fontSize:32,marginTop:6}}>front slows to car speed — water behind piles up</div></Card>}
 <Pill x={540} y={560} k={win(t,27.5,30.8)} title="A SURGE, NOT A BREAKER" sub="VIOLENT TIDE INLAND" color={C.cyan}/>
 <Pill x={540} y={560} k={win(t,31.4,34.5)} title="IN THEORY…" sub="ANGLED BOARD, CLEAN FACE" color={C.green}/>
 <Pill x={540} y={560} k={win(t,35.2,39.7)} title="WHITEWATER + DEBRIS" sub="CARS · TIMBER · WRECKAGE" color={C.red}/>
 <Pill x={540} y={560} k={win(t,40.4,42.5)} title="ONE WIPEOUT" sub="CURRENT DRAGS YOU THROUGH IT" color={C.red}/>
 <Pill x={540} y={560} k={win(t,43.2,46.4)} title="WAVES FOR HOURS" sub="FIRST MAY NOT BE LARGEST" color={C.amber}/>
 <Pill x={540} y={560} k={win(t,47,50.5)} title="RUN INLAND. CLIMB HIGH." sub="AND STAY THERE" color={C.green}/>
 <Pill x={540} y={560} k={win(t,50.8,52.4)} title="SEND THIS" sub="TO SOMEONE WHO'D GRAB A BOARD" color={C.blue}/>
 <Pill x={540} y={560} k={win(t,52.6,60)} title="OUTRUN IT UPHILL" sub="COULD YOU SURF IT? NO." color={C.green}/>
 </AbsoluteFill>};
export const Film=()=>{return <AbsoluteFill style={{background:C.bg,overflow:'hidden'}}>
 <AbsoluteFill style={{background:'radial-gradient(ellipse 85% 55% at 50% 55%, rgba(59,130,246,.13) 0%, rgba(11,14,20,0) 65%)'}}/>
 <Anchor/><Scene3D/><Overlays/><Micro/><Captions/>
 <AbsoluteFill style={{background:'radial-gradient(ellipse 90% 80% at 50% 50%, transparent 55%, rgba(0,0,0,.5) 100%)',pointerEvents:'none'}}/>
 </AbsoluteFill>};
