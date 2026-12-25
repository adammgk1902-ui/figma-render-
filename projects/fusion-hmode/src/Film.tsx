import React, {useMemo, useRef} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame, interpolate, spring} from 'remotion';
import {Sparkles, ContactShadows, PerspectiveCamera} from '@react-three/drei';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import captions from './captions.json';

// GSAP choreography seeked by frame (deterministic, chunk-safe)
const S = {heat:0, calm:0, dive:0, shear:0, tear:0, barrier:0, flip:0, bars:0, cam:0};
const tl = gsap.timeline({paused:true});
tl.to(S,{heat:1,duration:19,ease:'power1.inOut'},1)
  .to(S,{calm:1,duration:2.2,ease:'power3.inOut'},21.3)
  .to(S,{dive:1,duration:2.4,ease:'power3.inOut'},33.4)
  .to(S,{shear:1,duration:3,ease:'power2.inOut'},35)
  .to(S,{tear:1,duration:2,ease:'power3.out'},39.8)
  .to(S,{barrier:1,duration:2,ease:'back.out(1.4)'},44)
  .to(S,{dive:0,duration:2,ease:'power3.inOut'},47)
  .to(S,{flip:1,duration:2.4,ease:'power2.inOut'},48.1)
  .to(S,{bars:1,duration:3,ease:'power3.out'},53.4)
  .to(S,{cam:1,duration:64,ease:'none'},0);

const Env:React.FC=()=>{const {gl,scene}=useThree();
  React.useLayoutEffect(()=>{const pm=new THREE.PMREMGenerator(gl);
    scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;
    gl.toneMapping=THREE.ACESFilmicToneMapping;(gl as any).toneMappingExposure=1.15;},[gl,scene]);
  return null;};

// plasma particles on torus, turbulence jitter -> calm streams; edge leak
const N=650;
const Particles:React.FC<{t:number}>=({t})=>{
  const ref=useRef<THREE.InstancedMesh>(null);
  const seeds=useMemo(()=>{let s=12345;const r=()=> (s=(s*16807)%2147483647)/2147483647;
    return Array.from({length:N},()=>({u:r()*Math.PI*2,v:r()*Math.PI*2,rad:0.55+r()*0.75,sp:0.5+r(),ph:r()*9,edge:r()}));},[]);
  const dummy=useMemo(()=>new THREE.Object3D(),[]);
  React.useLayoutEffect(()=>{
    if(!ref.current)return;
    const turb=1-S.calm*0.85;
    seeds.forEach((p,i)=>{
      const u=p.u+t*0.35*p.sp*(0.6+S.calm*0.7);
      const v=p.v+t*(0.4+S.shear*1.6)*p.sp;
      const leak=(p.edge>0.82&&S.calm<0.5)?((t*0.25+p.ph)%1)*1.6*(1-S.calm):0;
      const rr=3.1, tube=p.rad+leak+Math.sin(t*3+p.ph)*0.14*turb;
      dummy.position.set(Math.cos(u)*(rr+Math.cos(v)*tube),
        Math.sin(u)*(rr+Math.cos(v)*tube)+Math.sin(t*4+p.ph)*0.12*turb,
        Math.sin(v)*tube);
      const sc=0.028+0.032*p.edge*(0.7+S.heat*0.6);
      dummy.scale.setScalar(sc); dummy.updateMatrix();
      ref.current!.setMatrixAt(i,dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh ref={ref} args={[undefined as any,undefined as any,N]}>
    <sphereGeometry args={[1,10,10]}/>
    <meshPhysicalMaterial color="#FB923C" emissive="#EA580C" emissiveIntensity={1.4}
      roughness={0.2} clearcoat={1}/>
  </instancedMesh>;
};

// eddies: glowing rings at edge, torn apart by shear
const Eddies:React.FC<{t:number}>=({t})=>{
  const items=useMemo(()=>Array.from({length:14},(_,i)=>({a:i/14*Math.PI*2,ph:i*1.7})),[]);
  return <group>{items.map((e,i)=>{
    const stretch=1+S.tear*2.2, shrink=1-S.tear*0.75;
    const x=Math.cos(e.a)*(4.35+S.tear*0.7), y=Math.sin(e.a)*(4.35+S.tear*0.7);
    return <mesh key={i} position={[x,y,Math.sin(t*2+e.ph)*0.35*(1-S.tear)]}
      rotation={[t*1.5+e.ph,e.a,t]} scale={[stretch*shrink,shrink,shrink]}>
      <torusGeometry args={[0.42,0.07,12,40]}/>
      <meshPhysicalMaterial color="#38BDF8" emissive="#0284C7"
        emissiveIntensity={1.6*(1-S.tear*0.7)} roughness={0.15} clearcoat={1}
        transparent opacity={0.95-S.tear*0.55}/>
    </mesh>;})}</group>;
};

const Scene:React.FC<{t:number}>=({t})=>{
  tl.seek(Math.min(t,64));
  const dive=S.dive;
  const camPos:[number,number,number]=[
    THREE.MathUtils.lerp(Math.sin(t*0.07)*3.0,6.5,dive),
    THREE.MathUtils.lerp(8.5-Math.min(t,20)*0.06,2.0,dive),
    THREE.MathUtils.lerp(21,13.5,dive)];
  const flipDir=S.flip<0.5?1:-1;
  return <>
    <color attach="background" args={['#070D18']}/>
    <fog attach="fog" args={['#070D18',18,38]}/>
    <PerspectiveCamera makeDefault position={camPos} fov={40}
      onUpdate={(c:THREE.PerspectiveCamera)=>c.lookAt(0,-0.2,0)}/>
    <Env/>
    <ambientLight intensity={0.25}/>
    <directionalLight position={[6,9,7]} intensity={2.4} castShadow/>
    <pointLight position={[0,0,0]} intensity={60+S.heat*90} color="#F97316"/>
    <pointLight position={[-8,3,5]} intensity={30} color="#38BDF8"/>
    <group rotation={[0.95,0,0.05]} position={[0,-0.3,0]}>
      {/* plasma torus: physical glass-fire */}
      <mesh>
        <torusGeometry args={[3.1,1.05,48,140]}/>
        <meshPhysicalMaterial color="#7C2D12" emissive="#C2410C"
          emissiveIntensity={0.55+S.heat*0.9} roughness={0.18} clearcoat={1}
          transmission={0.25} thickness={2} ior={1.3} transparent opacity={0.92}/>
      </mesh>
      {/* barrier shell forms at edge */}
      <mesh scale={1+S.barrier*0.02}>
        <torusGeometry args={[3.1,1.28,32,120]}/>
        <meshPhysicalMaterial color="#FBBF24" emissive="#D97706"
          emissiveIntensity={1.2} roughness={0.1} clearcoat={1}
          transparent opacity={S.barrier*0.34}/>
      </mesh>
      {/* magnet coils */}
      {Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2;
        const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),
          new THREE.Vector3(-Math.sin(a),Math.cos(a),0));
        return <mesh key={i} position={[Math.cos(a)*3.1,Math.sin(a)*3.1,0]}
          quaternion={q} castShadow>
          <torusGeometry args={[1.5,0.11,16,64]}/>
          <meshPhysicalMaterial color="#94A3B8" metalness={0.95} roughness={0.22}
            clearcoat={0.6} emissive="#1E3A8A" emissiveIntensity={0.25+S.flip*0.5}/>
        </mesh>;})}
      <Particles t={t}/>
      <Eddies t={t}/>
      {/* field direction arrows */}
      {Array.from({length:8},(_,i)=>{const a=i/8*Math.PI*2+flipDir*t*0.15;
        return <mesh key={'a'+i} position={[Math.cos(a)*5.4,Math.sin(a)*5.4,0]}
          rotation={[0,-a+(flipDir>0?0:Math.PI),Math.PI/2]}>
          <coneGeometry args={[0.16,0.55,20]}/>
          <meshPhysicalMaterial color="#38BDF8" emissive="#0369A1" emissiveIntensity={1.4}
            roughness={0.2} clearcoat={1}/>
        </mesh>;})}
    </group>
    <Sparkles count={110} scale={[15,12,7]} position={[0,0,-2]} size={2.2}
      speed={0.35} color="#FDBA74" opacity={0.5}/>
    <ContactShadows position={[0,-5.2,0]} opacity={0.55} scale={18} blur={2.6} far={8} color="#020617"/>
  </>;
};

const Cap:React.FC<{t:number}>=({t})=>{
  const cue=(captions as any[]).find(c=>t>=c.start&&t<c.end);
  if(!cue)return null;
  return <div style={{position:'absolute',top:150,left:40,right:40,textAlign:'center',
    fontFamily:'Inter,system-ui,sans-serif',fontSize:56,fontWeight:800,color:'#F8FAFC',
    lineHeight:1.35,textShadow:'0 4px 24px rgba(0,0,0,.8)'}}>
    {cue.words.map((w:any,i:number)=>(
      <span key={i} style={w.hl&&t>=w.s?{border:'2.5px solid #4A72B0',padding:'1px 12px',
        margin:'0 4px',position:'relative',background:'rgba(59,130,246,.14)'}:{margin:'0 4px'}}>
        {w.t}</span>))}
  </div>;
};
const Card:React.FC<{t:number;a:number;b:number;title:string;big:string;sub:string;color?:string}>=
({t,a,b,title,big,sub,color='#FBBF24'})=>{
  const f=useCurrentFrame();
  const k=spring({frame:f-Math.round(a*60),fps:60,config:{damping:16,stiffness:140}});
  const out=interpolate(t,[b-0.35,b],[1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
  if(t<a||t>b)return null;
  return <div style={{position:'absolute',left:90,right:90,bottom:170,opacity:k*out,
    transform:`translateY(${(1-k)*80}px)`,background:'rgba(8,15,28,.88)',
    border:'1px solid rgba(147,197,253,.45)',borderRadius:28,padding:'36px 44px',
    fontFamily:'Inter,system-ui,sans-serif',color:'#E2E8F0'}}>
    <div style={{fontSize:29,letterSpacing:4,color,fontWeight:800}}>{title}</div>
    <div style={{fontSize:52,fontWeight:800,marginTop:12,lineHeight:1.2}}>{big}</div>
    <div style={{fontSize:36,color:'#94A3B8',marginTop:10,lineHeight:1.3}}>{sub}</div>
  </div>;};
const Label:React.FC<{t:number;a:number;b:number;x:number;y:number;text:string;sub:string}>=
({t,a,b,x,y,text,sub})=>{
  if(t<a||t>b)return null;
  const o=interpolate(t,[a,a+0.4,b-0.3,b],[0,1,1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
  return <div style={{position:'absolute',left:x,top:y,opacity:o,fontFamily:'Inter,system-ui,sans-serif'}}>
    <div style={{width:14,height:14,borderRadius:7,background:'#FBBF24'}}/>
    <div style={{marginLeft:24,marginTop:-34,border:'2px solid #4A72B0',padding:'8px 16px',
      background:'rgba(8,15,28,.85)',color:'#F8FAFC',fontSize:38,fontWeight:800,whiteSpace:'nowrap'}}>{text}</div>
    <div style={{marginLeft:24,fontSize:25,letterSpacing:3,color:'#94A3B8',marginTop:6}}>{sub}</div>
  </div>;};

export const Film:React.FC=()=>{
  const f=useCurrentFrame(); const t=f/60; tl.seek(Math.min(t,64));
  const gauge=Math.round(8+S.heat*40);
  return <div style={{position:'absolute',inset:0,background:'#070D18',overflow:'hidden'}}>
    <ThreeCanvas width={1080} height={1920}><Scene t={t}/></ThreeCanvas>
    {/* heating gauge */}
    {t>1&&t<33&&<div style={{position:'absolute',left:56,top:470,width:180,background:'rgba(8,15,28,.82)',borderRadius:24,padding:'22px 10px',
      fontFamily:'Inter,system-ui,sans-serif',textAlign:'center'}}>
      <div style={{height:420,width:34,margin:'0 auto',background:'rgba(148,163,184,.25)',
        borderRadius:17,position:'relative',overflow:'hidden'}}>
        <div style={{position:'absolute',bottom:0,left:0,right:0,height:`${S.heat*100}%`,
          background:'linear-gradient(#FBBF24,#EA580C)'}}/>
        <div style={{position:'absolute',bottom:'72%',left:0,right:0,height:5,background:'#F8FAFC'}}/>
      </div>
      <div style={{color:'#F8FAFC',fontSize:40,fontWeight:800,marginTop:14}}>{gauge} MW</div>
      <div style={{color:'#94A3B8',fontSize:24,letterSpacing:3}}>HEATING</div>
      <div style={{color:'#FBBF24',fontSize:20,letterSpacing:1,marginTop:4}}>— THRESHOLD</div>
    </div>}
    <Label t={t} a={12.6} b={19.5} x={330} y={700} text="Plasma donut" sub="HOTTER THAN SUN'S CORE"/>
    <Label t={t} a={15.4} b={19.5} x={560} y={1240} text="Magnet coils" sub="HOLD IT WITHOUT TOUCHING"/>
    <Label t={t} a={17.2} b={21} x={110} y={1180} text="Edge turbulence" sub="HEAT LEAKS OUT"/>
    <Label t={t} a={37.2} b={42} x={110} y={820} text="Sheared layers" sub="NEIGHBOURS, DIFFERENT SPEEDS"/>
    <Label t={t} a={44.8} b={47} x={430} y={760} text="Edge barrier" sub="HEAT STOPS ESCAPING"/>
    {t<7.3&&<div style={{position:'absolute',left:90,right:90,bottom:260,textAlign:'center',
      fontFamily:'Inter,system-ui,sans-serif',color:'#F8FAFC',fontSize:64,fontWeight:850,lineHeight:1.2}}>
      The chaos<br/><span style={{border:'2.5px solid #4A72B0',padding:'2px 16px'}}>calms itself</span></div>}
    <Card t={t} a={7.4} b={11.2} title="DECEMBER 2026 · EPFL" big="44-year mystery, explained"
      sub="Why fusion plasma suddenly calms itself"/>
    <Card t={t} a={24.6} b={29.6} title="H-MODE · FOUND 1982" big="Confinement ×2"
      sub="Edge goes quiet past the heating threshold"/>
    <Card t={t} a={39.7} b={44} title="THE MECHANISM" big="Turbulence tears itself apart"
      sub="Sheared flows rip the eddies that leak heat" color="#38BDF8"/>
    {/* ITER bars */}
    {t>53&&t<59.4&&<div style={{position:'absolute',left:90,right:90,bottom:170,
      background:'rgba(8,15,28,.9)',border:'1px solid rgba(147,197,253,.45)',borderRadius:28,
      padding:'38px 44px',fontFamily:'Inter,system-ui,sans-serif',color:'#E2E8F0'}}>
      <div style={{fontSize:29,letterSpacing:4,color:'#FBBF24',fontWeight:800}}>ITER PREDICTION</div>
      {[['Needed minimum',43,'#F97316'],['Heating planned',73,'#38BDF8']].map(([n,v,c]:any)=>(
        <div key={n} style={{marginTop:26}}>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:36,fontWeight:750}}>
            <span>{n}</span><span>{Math.round(v*S.bars)} MW</span></div>
          <div style={{height:34,background:'rgba(148,163,184,.22)',borderRadius:17,marginTop:10}}>
            <div style={{height:'100%',width:`${v/80*100*S.bars}%`,background:c,borderRadius:17}}/>
          </div></div>))}
      <div style={{fontSize:31,color:'#94A3B8',marginTop:22}}>Theory prediction — ITER not running yet</div>
    </div>}
    {t>59.3&&<div style={{position:'absolute',left:90,right:90,bottom:220,textAlign:'center',
      fontFamily:'Inter,system-ui,sans-serif',color:'#F8FAFC'}}>
      <div style={{fontSize:54,fontWeight:850,lineHeight:1.25}}>Send this to someone<br/>waiting for fusion</div>
      <div style={{display:'inline-block',marginTop:34,background:'#3B82F6',borderRadius:999,
        padding:'20px 54px',fontSize:40,fontWeight:800,
        transform:`scale(${1+Math.sin(t*5)*0.04})`}}>Share ↗</div>
    </div>}
    <div style={{position:'absolute',bottom:64,left:70,color:'#64748B',fontSize:26,letterSpacing:4,
      fontFamily:'Inter,system-ui,sans-serif'}}>SOURCES: EPFL · PHYS. REV. LETT. 2026</div>
    <div style={{position:'absolute',bottom:64,right:70,color:'#64748B',fontSize:26,letterSpacing:4,
      fontFamily:'Inter,system-ui,sans-serif'}}>NOT TO SCALE</div>
    <Cap t={t}/>
  </div>;
};
