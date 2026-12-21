import React,{useMemo} from 'react';
import {AbsoluteFill,useCurrentFrame,interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree,useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {rng} from '../util';
const ss=(a:number,b:number,x:number)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k);};
const Scene:React.FC<{p:number}>=({p})=>{
 const {camera,gl}=useThree();
 const data=useMemo(()=>{const R=rng(42);const pts:THREE.Vector3[]=[];
  for(let i=0;i<140;i++){const a=R()*6.28,b=Math.acos(2*R()-1),r=2.2+R()*2.6;
   pts.push(new THREE.Vector3(r*Math.sin(b)*Math.cos(a),r*Math.cos(b)*0.75,r*Math.sin(b)*Math.sin(a)));}
  const lines:number[]=[];pts.forEach((a,i)=>{pts.forEach((b,j)=>{if(j>i&&a.distanceTo(b)<1.7)lines.push(a.x,a.y,a.z,b.x,b.y,b.z);});});
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
  return{pts,lg};},[]);
 const dist=Math.exp(interpolate(p,[0,1],[Math.log(16),Math.log(5.2)]));
 const ang=interpolate(p,[0,1],[-0.7,0.9]);
 camera.position.set(Math.sin(ang)*dist,interpolate(p,[0,1],[3.5,0.4]),Math.cos(ang)*dist);
 camera.lookAt(0,0,0);(camera as THREE.PerspectiveCamera).fov=38;camera.updateProjectionMatrix();
 gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.05;
 const pulse=ss(0.15,0.85,p);
 return(<>
  <fog attach="fog" args={['#0B0E14',dist*0.7,dist*2.2]}/>
  <ambientLight intensity={0.35}/><directionalLight position={[5,8,6]} intensity={2.2} color="#dbeafe"/>
  <pointLight position={[-6,2,-4]} intensity={60} color="#3B82F6"/>
  <pointLight position={[0,0,0]} intensity={20*pulse} color="#F59E0B"/>
  <lineSegments geometry={data.lg}><lineBasicMaterial color="#3B82F6" transparent opacity={0.35+0.4*pulse}/></lineSegments>
  {data.pts.map((v,i)=>{const s=0.05+0.09*ss(0,1,(pulse*140-i)/30);
   return(<mesh key={i} position={v}><sphereGeometry args={[s,12,12]}/>
   <meshPhysicalMaterial color={i%5?'#7DD3FC':'#F59E0B'} emissive={i%5?'#1d4ed8':'#b45309'} emissiveIntensity={0.6+1.6*pulse} roughness={0.25} clearcoat={0.7}/></mesh>);})}
  <mesh scale={1+0.15*Math.sin(p*20)}><sphereGeometry args={[0.34,32,32]}/>
   <meshPhysicalMaterial color="#F59E0B" emissive="#F97316" emissiveIntensity={1.2} roughness={0.2} clearcoat={1}/></mesh>
 </>);};
export const DeepDive:React.FC=()=>{
 const f=useCurrentFrame();const t=f/60;
 const op=interpolate(t,[8.68,9.1,14.2,14.6],[0,1,1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
 if(op<=0)return null;
 const p=Math.min(1,Math.max(0,(t-8.68)/5.92));
 return(<AbsoluteFill style={{opacity:op}}>
  <ThreeCanvas width={1080} height={1920} gl={{antialias:true,preserveDrawingBuffer:true}}>
   <Scene p={p}/></ThreeCanvas>
  <div style={{position:'absolute',right:56,bottom:220,fontFamily:'monospace',fontSize:24,color:'#7DD3FC'}}>
   🪞 mirror network · depth {(p*100).toFixed(0)}%</div>
 </AbsoluteFill>);};
