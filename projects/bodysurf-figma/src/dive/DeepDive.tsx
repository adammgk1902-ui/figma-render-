import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {S, B, C} from '../timeline';
import {INTER, MONO} from '../fonts';
import {clamp, ramp, win} from '../util';

// 3D deep dive 9.4-15.04: camera pushes onto wave face, stiff body planing down
// slope, gravity arrow reveals ([???] caption resolved), spray particles.
const START=S.dive[0], END=S.dive[1];
const ss=(a:number,b:number,x:number)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k);};

const Wave:React.FC<{p:number}>=({p})=>{
 const geo=useMemo(()=>{
  const g=new THREE.PlaneGeometry(26,16,90,60);
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i);
   // sloping face: high back-left, trough front-right + ripple
   const z=2.6*Math.exp(-((x+6)**2)/38)-0.16*x+0.22*Math.sin(x*1.4+y*0.8)+0.12*Math.sin(y*2.6);
   pos.setZ(i,z);}
  g.computeVertexNormals();return g;},[]);
 return(<mesh geometry={geo} rotation={[-Math.PI/2.55,0,0.32]} position={[0,-1.4,-2]}>
  <meshPhysicalMaterial color="#155E9E" roughness={0.18} metalness={0.05} clearcoat={0.9}
   clearcoatRoughness={0.25} emissive="#0A2A4A" emissiveIntensity={0.55}/></mesh>);};

const Body:React.FC<{p:number}>=({p})=>{
 // slides down slope as p grows, stiff plank pose, arm forward
 const x=-3.4+p*5.0, y=2.5-p*2.9, z=0.6-p*0.4;
 return(<group position={[x,y,z]} rotation={[0.12,-0.25,-0.52]} scale={0.72}>
  <mesh rotation={[0,0,Math.PI/2]}><capsuleGeometry args={[0.34,2.5,6,14]}/>
   <meshPhysicalMaterial color="#F59E0B" roughness={0.45} clearcoat={0.5}/></mesh>
  <mesh position={[1.85,0.12,0]}><sphereGeometry args={[0.42,24,18]}/>
   <meshPhysicalMaterial color="#FCD9B8" roughness={0.55}/></mesh>
  <mesh position={[2.35,-0.28,0]} rotation={[0,0,Math.PI/2.25]}><capsuleGeometry args={[0.13,1.15,4,10]}/>
   <meshPhysicalMaterial color="#FCD9B8" roughness={0.55}/></mesh>
  <mesh position={[-2.15,0.28,0.3]} rotation={[0.4,0,Math.PI/2.1]}><capsuleGeometry args={[0.14,1.25,4,10]}/>
   <meshPhysicalMaterial color="#FCD9B8" roughness={0.55}/></mesh>
  <mesh position={[-2.15,0.28,-0.3]} rotation={[-0.4,0,Math.PI/2.1]}><capsuleGeometry args={[0.14,1.25,4,10]}/>
   <meshPhysicalMaterial color="#FCD9B8" roughness={0.55}/></mesh>
 </group>);};

const Spray:React.FC<{p:number;t:number}>=({p,t})=>{
 const geo=useMemo(()=>{
  const n=900,pos=new Float32Array(n*3);let seed=9;
  const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let i=0;i<n;i++){pos[i*3]=-8+rnd()*16;pos[i*3+1]=-2.5+rnd()*6.5;pos[i*3+2]=-3+rnd()*5;}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));return g;},[]);
 return(<points geometry={geo} position={[Math.sin(t*1.7)*0.25,p*0.7,0]}>
  <pointsMaterial color="#BAE6FD" size={0.075} transparent opacity={0.75}/></points>);};

const GravityArrow:React.FC<{k:number}>=({k})=>(
 <group position={[2.6,3.4,0.4]} scale={[0.62,Math.max(0.001,k)*0.62,0.62]}>
  <mesh position={[0,-0.75,0]}><cylinderGeometry args={[0.11,0.11,1.5,12]}/>
   <meshBasicMaterial color="#F59E0B"/></mesh>
  <mesh position={[0,-1.75,0]} rotation={[Math.PI,0,0]}><coneGeometry args={[0.34,0.62,16]}/>
   <meshBasicMaterial color="#F59E0B"/></mesh>
 </group>);

const Cam:React.FC<{p:number}>=({p})=>{
 const {camera}=useThree();
 const d=19-Math.pow(p,0.8)*7.5;
 camera.position.set(-2.5+p*3.4,4.2-p*1.7,d);
 camera.lookAt(-0.6+p*1.7,0.7-p*0.9,0);
 return null;};

const Label:React.FC<{x:number;y:number;at:number;children:React.ReactNode;color?:string}>
=({x,y,at,children,color=C.white})=>{
 const t=useCurrentFrame()/60;const k=ramp(t,at,at+.35);
 return(<div style={{position:'absolute',left:x,top:y,transform:`translate(-50%,-50%) scale(${0.85+0.15*k})`,
  opacity:k,padding:'11px 26px',borderRadius:999,background:'rgba(12,16,26,.92)',
  border:`1.5px solid ${color}`,fontFamily:INTER,fontWeight:700,fontSize:31,letterSpacing:1.2,
  color,whiteSpace:'nowrap'}}>{children}</div>);};

export const DeepDive:React.FC=()=>{
 const f=useCurrentFrame();const t=f/60;
 if(t<START-.3||t>END+.3)return null;
 const p=ss(START,END,t);
 const op=win(t,START,END,.35,.35);
 const grav=ramp(t,B.gravity,B.gravity+.5);
 return(<AbsoluteFill style={{opacity:op}}>
  <ThreeCanvas width={1080} height={1920} gl={{antialias:true,preserveDrawingBuffer:true}}
   camera={{fov:38,near:0.1,far:80,position:[0,3,17]}}>
   <fog attach="fog" args={['#0B0E14',14,34]}/>
   <ambientLight intensity={0.55}/>
   <directionalLight position={[6,10,8]} intensity={2.4} color="#FFF2DF"/>
   <directionalLight position={[-8,4,-6]} intensity={2.2} color="#3B82F6"/>
   <pointLight position={[0,2,6]} intensity={26} color="#38BDF8"/>
   <Cam p={p}/><Wave p={p}/><Body p={p}/><Spray p={p} t={t}/>
   {grav>0&&<GravityArrow k={grav}/>}
  </ThreeCanvas>
  <Label x={540} y={520} at={B.face}>🌊 WAVE FACE</Label>
  <Label x={300} y={1470} at={B.stiff}>🧍 BODY LOCKED STIFF</Label>
  <Label x={790} y={1330} at={B.arm}>✋ ONE ARM FORWARD</Label>
  {grav>0&&<Label x={720} y={640} at={B.gravity} color={C.amber}>⬇ GRAVITY — [???] revealed</Label>}
  <Label x={540} y={1620} at={B.slope} color={C.cyan}>↘ DOWN THE SLOPE</Label>
  <div style={{position:'absolute',left:56,bottom:210,fontFamily:MONO,fontSize:21,letterSpacing:2.5,color:'#7C849A'}}>
   DEPTH {(p*3.2).toFixed(1)} M · FACE SLOPE ~25° ILLUSTRATIVE</div>
 </AbsoluteFill>);};
