import React,{useMemo,useRef,useLayoutEffect,useState,useEffect} from 'react';
import {AbsoluteFill,useCurrentFrame,spring,interpolate,Easing,staticFile,delayRender,continueRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Sparkles} from '@react-three/drei';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import caps from './captions.json';
const FPS=60,clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a:number,b:number,k:number)=>a+(b-a)*k;
const ease=Easing.bezier(.45,0,.2,1);
const ramp=(t:number,a:number,b:number)=>interpolate(t,[a,b],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:ease});
const win=(t:number,a:number,b:number)=>Math.min(ramp(t,a-.25,a+.25),1-ramp(t,b-.25,b+.25));
const C={bg:'#0B0E14',blue:'#3B82F6',cyan:'#38BDF8',ice:'#7DD3FC',amber:'#F59E0B',orange:'#F97316',red:'#EF4444',green:'#22C55E',grey:'#8B93A7',white:'#F5F7FB'};
const FONT='Inter,Helvetica,Arial,sans-serif',MONO='"JetBrains Mono",Menlo,monospace';
const useT=()=>useCurrentFrame()/FPS;
// captions (figma box)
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
// labels/cards/micro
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
// ---- 3D: car-level PBR staging ----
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
const Wave=({t,h=5,w=11,foam=1}:{t:number;h?:number;w?:number;foam?:number})=>{
 const geo=useMemo(()=>{const g=new THREE.PlaneGeometry(w,h,90,50);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);const v=(y+h/2)/h;
   p.setZ(i,Math.sin(x*1.1+v*3)*.35*v+Math.pow(v,2.2)*1.6);}g.computeVertexNormals();return g},[h,w]);
 const pts=useMemo(()=>{const n=520,a=new Float32Array(n*3);let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<n;i++){a[i*3]=(r()-.5)*w;a[i*3+1]=h/2-Math.pow(r(),2)*1.4;a[i*3+2]=1.4+r()*1.2}return a},[h,w]);
 return <group position={[0,0,-1.2]} rotation={[0,0,Math.sin(t*.5)*.02]}>
  <mesh geometry={geo}><meshPhysicalMaterial color="#0A4A73" roughness={.12} metalness={0} clearcoat={1} clearcoatRoughness={.15} transparent opacity={.94} side={THREE.DoubleSide} emissive="#063A5C" emissiveIntensity={.5}/></mesh>
  <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[pts,3]}/></bufferGeometry>
  <pointsMaterial color="#E8F7FF" size={.038*foam} transparent opacity={.9} sizeAttenuation/></points></group>};
const Floor=()=><mesh rotation={[-Math.PI/2,0,0]} position={[0,-2.6,0]} receiveShadow>
 <meshStandardMaterial color="#10131C" roughness={.18} metalness={.65}/></mesh>;
const Rig=({t}:{t:number})=>{const {camera,gl,scene}=useThree();
 useLayoutEffect(()=>{const pm=new THREE.PMREMGenerator(gl);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
  (scene as any).environmentIntensity=.35;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.08;},[]);
 useLayoutEffect(()=>{const dive=ramp(t,17.5,21),push=1+Math.sin(Math.min(t,60)*.12)*.04;
  camera.position.set(Math.sin(t*.18)*.7,lerp(.4,-.2,dive),lerp(11.5,8.2,dive)*push);camera.lookAt(0,.1,0);},[t]);
 return null};
const Scene3D=()=>{const t=useT();const spin=t*.35;
 return <ThreeCanvas width={1080} height={1920} gl={{antialias:true,preserveDrawingBuffer:true}} camera={{fov:40,position:[0,.4,11.5]}}>
 <color attach="background" args={['#0B0E14']}/><fog attach="fog" args={['#0B0E14',14,30]}/><Rig t={t}/>
 <ambientLight intensity={.25}/><spotLight position={[6,8,7]} angle={.6} penumbra={.8} intensity={260} color="#FFE3C2" castShadow/>
 <spotLight position={[-7,3,-6]} angle={.7} penumbra={1} intensity={200} color="#F97316"/>
 <pointLight position={[-6,2,6]} intensity={60} color="#3B82F6"/><Floor/>
 <Sparkles count={160} scale={[12,9,6]} size={2.2} speed={.35} color="#7DD3FC" opacity={.55}/>
 {/* hook: board vs 250ft wall */}
 {win(t,0,5.2)>0&&<group scale={win(t,0,5.2)}><Wave t={t} h={6.4} w={9}/><Model file="surfboard.glb" size={4.6} pos={[0,-1.7,1.6]} rot={[-1.2,0,.5+Math.sin(t*2)*.06]}/></group>}
 {/* answer: board snapped down / red */}
 {win(t,5.2,9.4)>0&&<group scale={win(t,5.2,9.4)}><Model file="surfboard.glb" size={5.4} pos={[0,.2,0]} rot={[.2,spin,.9]}/>
  <mesh position={[0,.2,1.2]} rotation={[0,0,.78]}><boxGeometry args={[.28,6.4,.1]}/><meshBasicMaterial color={C.red}/></mesh>
  <mesh position={[0,.2,1.2]} rotation={[0,0,-.78]}><boxGeometry args={[.28,6.4,.1]}/><meshBasicMaterial color={C.red}/></mesh></group>}
 {/* deep ocean jet */}
 {win(t,9.4,17.2)>0&&<group scale={win(t,9.4,17.2)}><Wave t={t} h={1.1} w={12} foam={.6}/>
  <Model file="jet.glb" size={6} pos={[lerp(-2,2,ramp(t,10,16.8)),1.9,0]} rot={[0,-.5,.12]}/></group>}
 {/* dive: into wave face, depth column particles */}
 {win(t,17.5,21.2)>0&&<group scale={win(t,17.5,21.2)}><Wave t={t} h={6.5}/>
  {Array.from({length:26}).map((_,i)=><mesh key={i} position={[Math.sin(i*2.4)*3.4,2.6-i*.21,1.3+((t*1.4+i*.37)%1)]}><sphereGeometry args={[.09,12,12]}/><meshBasicMaterial color={i%3?C.cyan:C.amber}/></mesh>)}</group>}
 {/* shoaling car speed */}
 {win(t,21.2,26)>0&&<group scale={win(t,21.2,26)}><Wave t={t} h={3.6}/><Model file="sports-car.glb" size={5.6} pos={[lerp(-1.3,1.3,ramp(t,21.4,25.6)),-1.55,1.8]} rot={[0,-.45,0]}/></group>}
 {/* surge wall */}
 {win(t,26,31)>0&&<group scale={win(t,26,31)}><Wave t={t} h={6.8} foam={1.6}/><Model file="sports-car.glb" size={3} pos={[-1.5,-1.9,1.6]} rot={[.4,.6,.5]}/></group>}
 {/* theory angled board */}
 {win(t,31,34.7)>0&&<group scale={win(t,31,34.7)}><Wave t={t} h={5.6}/><Model file="surfboard.glb" size={5} pos={[lerp(-2.4,2.4,ramp(t,31.2,34.4)),-.4,1.7]} rot={[-1.15,0,-.65]}/></group>}
 {/* reality debris car tumbling */}
 {win(t,34.7,39.9)>0&&<group scale={win(t,34.7,39.9)}><Wave t={t} h={6.4} foam={2}/>
  <Model file="sports-car.glb" size={4.1} pos={[Math.sin(t*1.7)*1.2,-.6+Math.sin(t*2.6)*.6,1.1]} rot={[t*1.3,t*.9,t*.7]}/>
  <Model file="surfboard.glb" size={3.6} pos={[2.6,1.2,2.2]} rot={[t*2,0,t*1.4]}/></group>}
 {/* wipeout board spin under */}
 {win(t,39.9,42.7)>0&&<group scale={win(t,39.9,42.7)}><Wave t={t} h={5} foam={1.8}/>
  <Model file="surfboard.glb" size={4.8} pos={[0,-1.4,2]} rot={[t*3.2,t*2,t*2.4]}/></group>}
 {/* more waves train */}
 {win(t,42.7,46.6)>0&&<group scale={win(t,42.7,46.6)}>{[0,1,2].map(i=><group key={i} position={[0,-i*.4,-i*1.8]} scale={1-i*.16}><Wave t={t+i} h={4.6-i*.7} foam={1.2}/></group>)}</group>}
 {/* survive: board abandoned, arrow uphill (cone+shaft) */}
 {win(t,46.6,50.7)>0&&<group scale={win(t,46.6,50.7)}>
  <mesh position={[0,-1.9,0]} rotation={[0,0,.32]}><boxGeometry args={[11,.5,4]}/><meshStandardMaterial color="#1C2B22" roughness={.7}/></mesh>
  <Model file="surfboard.glb" size={3.8} pos={[-2.7,-2.1,1.6]} rot={[-1.5,0,.4]}/>
  <group position={[.7,.4,1]} scale={.8} rotation={[0,0,-.9]}><mesh><cylinderGeometry args={[.16,.16,3.4,16]}/><meshBasicMaterial color={C.green}/></mesh>
  <mesh position={[0,2.1,0]}><coneGeometry args={[.55,1.1,20]}/><meshBasicMaterial color={C.green}/></mesh></group></group>}
 {/* share phone */}
 {win(t,50.7,60)>0&&<group scale={win(t,50.7,60)}><Model file="smartphone.glb" size={4.2} pos={[0,-.8,0]} rot={[0,Math.sin(t*.8)*.45,0]}/>
  <Model file="surfboard.glb" size={3.2} pos={[-2.9,-1.9,1.4]} rot={[-1.2,0,.5]}/></group>}
 </ThreeCanvas>};
const Overlays=()=>{const t=useT();return <AbsoluteFill style={{pointerEvents:'none'}}>
 <Pill x={540} y={560} k={win(t,.4,5)} title="250 FT ≈ 76 M" sub="HYPOTHETICAL EXTREME" color={C.amber}/>
 <Pill x={540} y={560} k={win(t,5.4,9.2)} title="NO." sub="NEVER SURF A TSUNAMI — NOAA" color={C.red}/>
 <Pill x={540} y={560} k={win(t,12.8,17.3)} title="800+ KM/H" sub="JET SPEED · UNDER 3 FT HIGH" color={C.cyan}/>
 {t>17.6&&t<21&&<Card at={17.7} kicker="THE PHYSICS"><Big>c = √(g × depth)</Big>
  <div style={{color:C.grey,fontSize:32,marginTop:8}}>4,000 m deep → ~713 km/h · 10 m → ~36 km/h</div></Card>}
 <Pill x={540} y={560} k={win(t,22.5,25.8)} title="CAR SPEED" sub="20–30 MPH AT SHORE" color={C.amber}/>
 <Pill x={540} y={560} k={win(t,27.5,30.8)} title="A SURGE, NOT A BREAKER" sub="VIOLENT TIDE INLAND" color={C.cyan}/>
 <Pill x={540} y={560} k={win(t,31.4,34.5)} title="IN THEORY…" sub="ANGLED BOARD, CLEAN FACE" color={C.green}/>
 <Pill x={540} y={560} k={win(t,35.2,39.7)} title="WHITEWATER + DEBRIS" sub="CARS · TIMBER · WRECKAGE" color={C.red}/>
 <Pill x={540} y={560} k={win(t,40.4,42.5)} title="ONE WIPEOUT" sub="CURRENT DRAGS YOU THROUGH IT" color={C.red}/>
 <Pill x={540} y={560} k={win(t,43.2,46.4)} title="WAVES FOR HOURS" sub="FIRST MAY NOT BE LARGEST" color={C.amber}/>
 <Pill x={540} y={560} k={win(t,47,50.5)} title="RUN INLAND. CLIMB HIGH." sub="AND STAY THERE" color={C.green}/>
 <Pill x={540} y={560} k={win(t,51,55.4)} title="SEND THIS" sub="TO SOMEONE WHO'D GRAB A BOARD" color={C.blue}/>
 <Pill x={540} y={560} k={win(t,55.4,60)} title="OUTRUN IT UPHILL" sub="COULD YOU SURF IT? NO." color={C.green}/>
 </AbsoluteFill>};
export const Film=()=>{const t=useT();return <AbsoluteFill style={{background:C.bg,overflow:'hidden'}}>
 <AbsoluteFill style={{background:'radial-gradient(ellipse 85% 55% at 50% 55%, rgba(249,115,22,.14) 0%, rgba(11,14,20,0) 65%)'}}/>
 <Scene3D/><Overlays/><Micro/><Captions/>
 <AbsoluteFill style={{background:'radial-gradient(ellipse 90% 80% at 50% 50%, transparent 55%, rgba(0,0,0,.55) 100%)',pointerEvents:'none'}}/>
 </AbsoluteFill>};
