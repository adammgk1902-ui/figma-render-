import React,{useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {clamp,ramp,rng,lerp,mono} from '../util';
import {B,S} from '../timeline';
import {INTER,MONO,EMOJI} from '../fonts';

const warp=mono([0,0.18,0.42,0.62,0.82,1],[0,0.22,0.48,0.7,0.88,1]);
const ss=(a:number,b:number,x:number)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k);};
function tex(draw:(c:CanvasRenderingContext2D,s:number)=>void,s=256){
 const cv=document.createElement('canvas');cv.width=cv.height=s;const c=cv.getContext('2d')!;draw(c,s);
 const tx=new THREE.CanvasTexture(cv);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;return tx;}
const R=rng(99);
const PARTICLES=Array.from({length:1500},()=>({x:(R()-0.5)*30,y:(R()-0.5)*30,z:(R()-0.5)*30,r:0.03+R()*0.09,ph:R()*6.28,amber:R()>0.72}));
const RBC=Array.from({length:90},()=>({a:R()*6.28,rad:0.4+R()*1.5,z:-14+R()*28,ph:R()*6.28}));
const REC=Array.from({length:48},(_,i)=>({x:-4.4+(i%12)*0.8,y:-2.6+Math.floor(i/12)*0.55,z:-1.5+((i*37)%10)*0.3}));
const ADEN=Array.from({length:70},()=>({x:(R()-0.5)*9,y:1+R()*4,z:(R()-0.5)*4,ph:R()*6.28}));

const Scene:React.FC<{p:number;t:number}>=({p,t})=>{
 const {camera,gl,scene}=useThree();
 const assets=useMemo(()=>{
  const bump=tex((c,s)=>{c.fillStyle='#808080';c.fillRect(0,0,s,s);const r=rng(5);
    for(let i=0;i<2400;i++){const g=90+r()*90;c.fillStyle=`rgb(${g},${g},${g})`;c.beginPath();c.arc(r()*s,r()*s,1+r()*3,0,7);c.fill();}});
  const cortex=tex((c,s)=>{c.fillStyle='#23335c';c.fillRect(0,0,s,s);const r=rng(8);
    for(let i=0;i<70;i++){c.strokeStyle=`rgba(125,211,252,${0.12+r()*0.25})`;c.lineWidth=2+r()*5;c.beginPath();
     let x=r()*s,y=r()*s;c.moveTo(x,y);for(let j=0;j<5;j++){x+=(r()-0.5)*90;y+=(r()-0.5)*90;c.quadraticCurveTo(x+20,y-20,x,y);}c.stroke();}});
  const pm=new THREE.PMREMGenerator(gl);
  scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;
  (scene as any).environmentIntensity=0.26;
  gl.localClippingEnabled=true;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.05;
  return{bump,cortex};
 },[gl,scene]);
 // camera log-space 60 -> 2.2
 const dist=Math.exp(lerp(Math.log(60),Math.log(5.2),ss(0,1,p)));
 const ang=lerp(-0.35,0.25,p);
 camera.position.set(Math.sin(ang)*dist*0.55,lerp(9,-0.4,p),Math.cos(ang)*dist);
 (camera as THREE.PerspectiveCamera).fov=38;(camera as THREE.PerspectiveCamera).near=0.05;(camera as THREE.PerspectiveCamera).far=300;
 camera.lookAt(0,lerp(2.5,-0.8,p),0);camera.updateProjectionMatrix();
 scene.fog=new THREE.Fog(0x0B0E14,dist*0.55,dist*2.6);
 const peel=ss(0.15,0.45,p);const plug=ss(0.55,0.85,p);const warm=ss(0.6,1,p);
 return (<>
  <hemisphereLight args={[0x8fb8ff,0x1a1208,0.7]}/>
  <directionalLight position={[8,14,10]} intensity={2.2} color="#ffe0b3"/>
  <directionalLight position={[-10,4,-8]} intensity={lerp(4.2,0.8,warm)} color="#3B82F6"/>
  <pointLight position={[0,-1,4]} intensity={lerp(0,26,warm)} color="#F59E0B" distance={18}/>
  <ambientLight intensity={0.25}/>
  {/* coffee surface disc (macro start) */}
  <mesh position={[0,7.5,-4]} rotation={[-Math.PI/2.4,0,0]} visible={p<0.4}>
   <circleGeometry args={[16,64]}/>
   <meshPhysicalMaterial color="#5a2d0c" roughness={0.25} clearcoat={0.8} bumpMap={assets.bump} bumpScale={0.4} transparent opacity={1-ss(0.2,0.4,p)}/>
  </mesh>
  {/* stepped layer boxes behind peel */}
  {[0,1,2,3].map(i=>(
   <mesh key={i} position={[-3.6+i*0.5,-2.9-i*0.32,-2.6-i*0.7]} visible={peel>0.05}>
    <boxGeometry args={[8.6,0.34,3.4]}/>
    <meshPhysicalMaterial color={['#2b4a8f','#7a4a6b','#8a5a2b','#3a2b5c'][i]} roughness={0.5} clearcoat={0.4} bumpMap={assets.bump} bumpScale={0.3}
      transparent opacity={ss(0.2+i*0.05,0.5+i*0.05,p)}/>
   </mesh>))}
  {/* membrane */}
  <mesh position={[0,-2.05,-0.6]} rotation={[-0.35,0,0]}>
   <planeGeometry args={[10,3.4,48,16]}/>
   <meshStandardMaterial color="#101f3d" roughness={1} metalness={0} bumpMap={assets.bump} bumpScale={0.5} side={THREE.DoubleSide} emissive="#050f24" emissiveIntensity={0.4}/>
  </mesh>
  {/* receptors: instanced-ish groups */}
  {REC.map((r,i)=>{const on=plug>i/REC.length;const bob=Math.sin(t*2+i)*0.05;
   return (<group key={i} position={[r.x,r.y+bob,r.z]}>
    <mesh rotation={[0,0,0.5]} position={[-0.14,0.28,0]}><capsuleGeometry args={[0.09,0.42,4,10]}/>
     <meshPhysicalMaterial color={on?'#F59E0B':'#38BDF8'} roughness={0.3} clearcoat={0.6} emissive={on?'#7a3c00':'#063a66'} emissiveIntensity={0.9}/></mesh>
    <mesh rotation={[0,0,-0.5]} position={[0.14,0.28,0]}><capsuleGeometry args={[0.09,0.42,4,10]}/>
     <meshPhysicalMaterial color={on?'#F59E0B':'#38BDF8'} roughness={0.3} clearcoat={0.6} emissive={on?'#7a3c00':'#063a66'} emissiveIntensity={0.9}/></mesh>
    {on&&<group position={[0,0.72,0]}>
      <mesh><sphereGeometry args={[0.21,20,16]}/><meshPhysicalMaterial color="#FBBF24" roughness={0.25} clearcoat={0.8} emissive="#8a4d00" emissiveIntensity={1.1}/></mesh>
      <mesh position={[-0.24,0.1,0]}><sphereGeometry args={[0.13,16,12]}/><meshPhysicalMaterial color="#F59E0B" roughness={0.25} clearcoat={0.8}/></mesh>
      <mesh position={[0.24,0.1,0]}><sphereGeometry args={[0.13,16,12]}/><meshPhysicalMaterial color="#F97316" roughness={0.25} clearcoat={0.8}/></mesh>
     </group>}
   </group>);})}
  {/* adenosine bouncing off plugged receptors */}
  {ADEN.map((a,i)=>{const bounce=plug>0.4?Math.abs(Math.sin(t*2.2+a.ph))*1.6*plug:0;
   return (<mesh key={'a'+i} position={[a.x,a.y+bounce+Math.sin(t+a.ph)*0.25,a.z]}>
    <sphereGeometry args={[0.14,14,10]}/>
    <meshPhysicalMaterial color="#38BDF8" roughness={0.3} clearcoat={0.7} emissive="#075985" emissiveIntensity={1}/></mesh>);})}
  {/* blood vessel tube + RBCs */}
  <mesh position={[5.6,1.5,-6]} rotation={[0.4,0,0.9]}>
   <tubeGeometry args={[new THREE.CatmullRomCurve3([new THREE.Vector3(-9,-4,0),new THREE.Vector3(-3,1,1),new THREE.Vector3(3,-1,-1),new THREE.Vector3(9,4,0)]),64,1.15,20,false]}/>
   <meshPhysicalMaterial color="#8a2432" roughness={0.35} clearcoat={0.6} transparent opacity={0.55} side={THREE.DoubleSide} bumpMap={assets.bump} bumpScale={0.3}/>
  </mesh>
  {RBC.map((r,i)=>{const z=((r.z+t*2.2)%28)-14;
   return (<mesh key={'r'+i} position={[5.6+Math.cos(r.a)*r.rad*0.7,1.5+Math.sin(r.a)*r.rad*0.7+(z+14)*0.16,z]} rotation={[t+r.ph,r.ph,0]} scale={[1,1,0.42]}>
    <sphereGeometry args={[0.34,18,14]}/>
    <meshPhysicalMaterial color="#c0202c" roughness={0.4} clearcoat={0.5}/></mesh>);})}
  {/* nerve pulses */}
  {Array.from({length:26},(_,i)=>{const k=((t*0.35+i/26)%1);
   return (<mesh key={'n'+i} position={[lerp(-5,5,k),-1.2+Math.sin(k*9)*0.5,-0.2]}>
    <sphereGeometry args={[0.07+0.1*warm,10,8]}/>
    <meshBasicMaterial color={warm>0.5?'#FBBF24':'#7DD3FC'} transparent opacity={0.35+0.65*warm}/></mesh>);})}
  {/* particle field ~1500 */}
  <points>
   <bufferGeometry>
    <bufferAttribute attach="attributes-position" args={[new Float32Array(PARTICLES.flatMap(q=>[q.x,q.y+Math.sin(t+q.ph)*0.4,q.z])),3]}/>
   </bufferGeometry>
   <pointsMaterial size={0.09} color="#7DD3FC" transparent opacity={0.5} sizeAttenuation/>
  </points>
  <points>
   <bufferGeometry>
    <bufferAttribute attach="attributes-position" args={[new Float32Array(PARTICLES.filter(q=>q.amber).flatMap(q=>[q.x*0.6,q.y*0.5+warm*2,q.z*0.6])),3]}/>
   </bufferGeometry>
   <pointsMaterial size={0.13} color="#F59E0B" transparent opacity={0.25+0.65*warm} sizeAttenuation blending={THREE.AdditiveBlending}/>
  </points>
 </>);
};

export const DeepDive:React.FC=()=>{
 const f=useCurrentFrame();const t=f/60;
 const a=S.dive[0],b=S.back[0];
 if(t<a||t>=b)return null;
 const p=warp(clamp((t-a)/(b-a)));
 const labels:[number,string,string,number,number][]=[
  [0.06,'☕ Coffee in the cup','macro — zooming in',120,600],[0.34,'🩸 Bloodstream','red blood cells · caffeine in transit',90,740],
  [0.58,'🧠 Brain tissue','😴 blue dots = adenosine',480,600],[0.82,'🧩 A1 / A2A receptor','amber caffeine plugs it · on neuron membrane',180,1120]];
 return (<div style={{position:'absolute',inset:0}}>
  <ThreeCanvas width={1080} height={1920} gl={{antialias:true,preserveDrawingBuffer:true}}>
   <Scene p={p} t={t}/>
  </ThreeCanvas>
  {p<0.3&&<div style={{position:'absolute',left:540,top:960,transform:`translate(-50%,-50%) scale(${1+p*4})`,fontFamily:EMOJI,fontSize:620,lineHeight:1,opacity:1-p/0.3,filter:'drop-shadow(0 0 60px rgba(59,130,246,.8))'}}>🧠</div>}
  {p>=0.18&&p<0.42&&<div style={{position:'absolute',right:80,top:560,transform:`translateY(${Math.sin(t*2)*10}px)`,fontFamily:EMOJI,fontSize:230,lineHeight:1,filter:'drop-shadow(0 0 34px rgba(239,68,68,.9))'}}>🩸</div>}
  {p>=0.42&&p<0.78&&<div style={{position:'absolute',right:80,top:560,transform:`translateY(${Math.sin(t*2)*10}px)`,fontFamily:EMOJI,fontSize:230,lineHeight:1,opacity:0.95,filter:'drop-shadow(0 0 34px rgba(59,130,246,.9))'}}>😴</div>}
  {p>0.78&&<div style={{position:'absolute',right:80,top:560,transform:`translateY(${Math.sin(t*2)*10}px) scale(${0.7+0.3*ss(0.78,0.92,p)})`,fontFamily:EMOJI,fontSize:230,lineHeight:1,filter:'drop-shadow(0 0 34px rgba(245,158,11,.9))'}}>🧩</div>}
  {labels.map(([at,title,sub,x,y],i)=>{const on=ramp(t,a+(b-a)*at,a+(b-a)*at+0.35)*(1-ramp(t,a+(b-a)*(at+0.24),a+(b-a)*(at+0.3)));
   if(on<=0.01)return null;
   return (<div key={i} style={{position:'absolute',left:x,top:y,opacity:on,fontFamily:INTER,color:'#F5F7FB',
     background:'rgba(13,18,28,.88)',border:'1.5px solid #263048',borderRadius:16,padding:'16px 22px'}}>
    <div style={{fontSize:42,fontWeight:800}}>{title}</div>
    <div style={{fontFamily:MONO,fontSize:24,color:'#AEB6C8',letterSpacing:1.5}}>{sub} · depth {(p*100).toFixed(0)}%</div>
    <div style={{height:5,width:180,background:'#263048',marginTop:10,borderRadius:3}}>
     <div style={{height:'100%',width:`${p*100}%`,background:'#3B82F6',borderRadius:3}}/></div></div>);})}
  <div style={{position:'absolute',left:70,top:470,fontFamily:INTER,background:'rgba(13,18,28,.9)',border:'1.5px solid #263048',borderRadius:18,padding:'18px 24px',color:'#F5F7FB',fontSize:30,fontWeight:700,lineHeight:1.55}}>
   <div><span style={{fontFamily:EMOJI}}>⚡</span> caffeine</div>
   <div><span style={{fontFamily:EMOJI}}>😴</span> adenosine</div>
   <div><span style={{fontFamily:EMOJI}}>🧩</span> receptor</div>
   <div><span style={{fontFamily:EMOJI}}>🩸</span> red blood cell</div>
  </div>
  <div style={{position:'absolute',left:70,bottom:210,fontFamily:MONO,fontSize:21,letterSpacing:2.5,color:'#8B93A7'}}>
   MAGNIFIED ILLUSTRATION · NOT TO SCALE</div>
 </div>);
};
export {B};
