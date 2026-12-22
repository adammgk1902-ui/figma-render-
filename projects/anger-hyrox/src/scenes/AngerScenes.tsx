import React,{useMemo} from 'react';import * as THREE from 'three';
import {useCurrentFrame,useVideoConfig,AbsoluteFill,interpolate} from 'remotion';
import {Canvas3D} from '../kit/three';import {Setup,Env,Lights,Floor} from '../kit/Stage';
import {CameraRig,camAt,shot,project,V3} from '../kit/CameraRig';
import {useHumanRig,applyPose,standPose,walkPose,CASUAL} from '../kit/Human';
import {MAT,own} from '../kit/materials';import {Particles} from '../kit/Particles';
import {ramp,keys,smoothS} from '../kit/motion';import {Callout} from '../ov/Callout';
const useT=(dur:number)=>{const f=useCurrentFrame();const{fps}=useVideoConfig();return{f,t:f/fps,p:f/Math.max(1,dur-1),sec:dur/fps}};
const Room=({warm=0}:{warm?:number})=>(<group>
<mesh position={[0,1.5,-3.2]} receiveShadow material={MAT.powderCoat('#151A24')}><boxGeometry args={[7,3.2,0.15]}/></mesh>
<mesh position={[0,2.85,-3.05]} material={MAT.emissive(warm>0.5?'#F5C76B':'#3B82F6',1.4)}><boxGeometry args={[4.6,0.045,0.045]}/></mesh>
{[-1.8,1.8].map(x=><mesh key={x} position={[x,1.05,-2.9]} castShadow material={MAT.wood()}><boxGeometry args={[0.09,2.1,0.35]}/></mesh>)}
<mesh position={[0,0.03,0]} receiveShadow material={MAT.wood([3,3])}><boxGeometry args={[4.4,0.06,3.4]}/></mesh></group>);
const Phone=({pos,rot=0,glow='#F5C76B'}:{pos:V3,rot?:number,glow?:string})=>(<group position={pos} rotation={[0.2,rot,0.1]}>
<mesh castShadow material={MAT.blackSteel()}><boxGeometry args={[0.16,0.32,0.02]}/></mesh>
<mesh position={[0,0,0.012]} material={MAT.emissive(glow,1.8)}><boxGeometry args={[0.135,0.29,0.004]}/></mesh>
{[0.08,0.02,-0.04].map((y,i)=><mesh key={i} position={[-0.02,y,0.016]} material={MAT.plasticGloss('#EAF1FF')}><boxGeometry args={[0.09-i*0.015,0.018,0.003]}/></mesh>)}</group>);
const Bag=({swing}:{swing:number})=>(<group position={[1.05,2.55,-0.7]} rotation={[0,0,swing]}>
<mesh position={[0,-0.25,0]} material={MAT.brushedSteel()}><cylinderGeometry args={[0.015,0.015,0.5,16]}/></mesh>
<mesh position={[0,-0.95,0]} castShadow material={MAT.rubber('#7A2E2A')}><capsuleGeometry args={[0.24,0.75,8,24]}/></mesh>
{[ -0.55,-1.35].map(y=><mesh key={y} position={[0,y,0]} rotation={[Math.PI/2,0,0]} material={MAT.plasticGloss('#E8DCCB')}><torusGeometry args={[0.245,0.018,12,40]}/></mesh>)}
</group>);
function HumanScene({dur,mode}:{dur:number,mode:string}){
 const{t,p}=useT(dur);const rig=useHumanRig({model:'m1',outfit:{skin:'#8E6450',top:'#26324A',sleeves:'long',bottom:'#1E2738',bottomLen:'long',shoes:'#22262E',hair:'#14100E'}});
 const heat=mode==='hook'?ramp(0.15,0.85,p):mode==='scenario'?0.75+0.25*Math.sin(t*2.2):mode==='limits'?1-ramp(0.1,0.8,p):0.15;
 if(rig){let pose:any;
  if(mode==='scenario'){const ph=(t*0.55)%1;pose=walkPose(rig,ph,Math.sin(t*0.45)*0.55);pose.gripL=0.9;pose.gripR=0.9;pose.lean=0.14;pose.head=0.18;}
  else if(mode==='limits'){pose=standPose(rig,Math.sin(t*1.4));pose.handL=[0.18,1.05,0.32];pose.handR=[-0.18,1.05,0.32];pose.gripL=0.15;pose.gripR=0.15;pose.head=0.08;}
  else if(mode==='cta'){pose=walkPose(rig,(t*0.42)%1,t*0.32);pose.gripL=0.2;pose.gripR=0.2;}
  else{pose=standPose(rig,Math.sin(t*3.2));pose.handL=[0.34,1.02,0.22];pose.handR=[-0.34,1.02,0.22];pose.gripL=1;pose.gripR=1;pose.lean=0.1+0.04*Math.sin(t*3.2);pose.head=0.16;}
  applyPose(rig,pose);}
 const SHOT=useMemo(()=>shot(mode==='cta'?[{t:0,pos:[2.6,1.3,4.2],look:[0,0.95,0.4]},{t:1,pos:[3.8,1.7,5.2],look:[0,0.9,1.2]}]:
 mode==='scenario'?[{t:0,pos:[-3.2,1.25,3.6],look:[0,0.95,0]},{t:0.5,pos:[0.4,1.05,4.4],look:[0.2,0.95,0]},{t:1,pos:[3.4,1.35,3.2],look:[0.3,0.95,-0.2]}]:
 [{t:0,pos:[2.9,1.45,4.4],look:[0,0.98,0]},{t:0.55,pos:[1.7,1.2,3.5],look:[0,1.02,0]},{t:1,pos:[-2.2,1.35,3.9],look:[0,0.98,0]}],
 {fov:q=>36-4*q,handheld:0.7,seed:mode.length}),[mode]);
 const cam=camAt(SHOT,p,t);const follow=mode==='cta'?t*0.32:0;
 return <AbsoluteFill><Canvas3D><Setup fog={[6,16]} exposure={1.05}/><Env intensity={0.55}/>
 <Lights rig={heat>0.5?'dramatic':'soft'} target={[0,1,follow]} keyPos={[3.5,5,3.8]} keyColor={heat>0.5?'#FFC98A':'#FFE6C8'} rimColor={heat>0.5?'#F5C76B':'#3B82F6'} shadowSize={3.5}/>
 <CameraRig state={cam}/><Floor size={18} material={MAT.wood([6,6])}/><group position={[0,0,follow]}><Room warm={heat}/></group>
 {rig&&<primitive object={rig.obj}/>}
 {mode==='hook'&&<Phone pos={[0.75,1.25,0.45]} rot={-0.4}/>}
 {mode==='scenario'&&<><Phone pos={[-0.85,1.2,0.5]} rot={0.5}/><Bag swing={0.16*Math.sin(t*2.4)}/></>}
 {mode==='limits'&&<group position={[-1.25,1.75,-1.4]}><mesh material={MAT.emissive('#DCE9FF',1.6)}><sphereGeometry args={[0.28,32,24]}/></mesh><mesh position={[0.16,0.1,-0.12]} material={MAT.powderCoat('#151A24')}><sphereGeometry args={[0.24,32,24]}/></mesh></group>}
 <Particles t={t} count={170} seed={9} box={[[-2,0.2,-2+follow],[2,2.7,2+follow]]} color={heat>0.5?'#FFD9A0':'#DDE6FF'} opacity={0.32+heat*0.25} size={[0.006,0.016]}/>
 </Canvas3D></AbsoluteFill>;}
export const S_Hook:React.FC<{dur:number}>=({dur})=><HumanScene dur={dur} mode="hook"/>;
export const S_Scenario:React.FC<{dur:number}>=({dur})=><HumanScene dur={dur} mode="scenario"/>;
export const S_Limits:React.FC<{dur:number}>=({dur})=><HumanScene dur={dur} mode="limits"/>;
export const S_Cta:React.FC<{dur:number}>=({dur})=><HumanScene dur={dur} mode="cta"/>;
export const S_Brain:React.FC<{dur:number}>=({dur})=>{
 const{t,p}=useT(dur);
 const brainGeo=useMemo(()=>{const g=new THREE.SphereGeometry(0.78,96,72);const pos=g.attributes.position as THREE.BufferAttribute;const v=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);const n=v.clone().normalize();const fold=0.045*Math.sin(n.x*18+Math.sin(n.y*13)*2)*Math.sin(n.z*16+n.y*7);v.multiplyScalar(1+fold);v.x*=1.08;v.y*=0.82;v.z*=1.22;if(Math.abs(v.x)<0.035)v.y-=0.05;pos.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return g;},[]);
 const plane=useMemo(()=>new THREE.Plane(new THREE.Vector3(-1,0,0),9),[]);
 const open=ramp(0.12,0.55,p,'power2.inOut');plane.constant=0.85-0.72*open;
 const brainMat=useMemo(()=>own(MAT.muscle('#B98A7E') as THREE.MeshPhysicalMaterial,{clippingPlanes:[plane],clipShadows:true} as any),[plane]);
 const capMat=useMemo(()=>own(MAT.cap('#E8B7A6'),{clippingPlanes:[plane]} as any),[plane]);
 const cool=ramp(0.35,0.85,p);
 const SHOT=useMemo(()=>shot([{t:0,pos:[4.2,2.6,5.2],look:[0,1.15,0]},{t:0.5,pos:[3.1,2.2,4.0],look:[0.05,1.12,0]},{t:1,pos:[2.4,1.9,3.2],look:[0.1,1.1,0.05]}],{fov:q=>34-3*q,handheld:0.45,seed:5}),[]);
 const cam=camAt(SHOT,p,t);
 const labels=[{at:[0.08,1.02,0.18] as V3,title:'Amygdala',sub:'threat alarm',dx:-300,dy:230,a:0.35},{at:[-0.25,1.55,0.72] as V3,title:'Prefrontal cortex',sub:'the brake · reappraisal',dx:180,dy:-300,a:0.55}];
 return <AbsoluteFill><Canvas3D><Setup fog={[5,14]} exposure={1.08}/><Env intensity={0.65}/>
 <Lights rig="studio" target={[0,1.15,0]} keyPos={[2.8,4,3.4]} rimColor={cool>0.5?'#3B82F6':'#F5C76B'} shadowSize={2.5}/>
 <CameraRig state={cam} near={0.02}/><Floor size={14}/>
 <mesh position={[0,0.32,0]} castShadow material={MAT.powderCoat('#1B2029')}><cylinderGeometry args={[0.55,0.68,0.64,48]}/></mesh>
 <group position={[0,1.18,0]} scale={0.82} rotation={[0,0.25*Math.sin(t*0.35),0]}>
  <mesh geometry={brainGeo} material={brainMat} castShadow receiveShadow/>
  <mesh geometry={brainGeo} material={capMat}/>
  <mesh position={[0.08,-0.14,0.18]} material={MAT.emissive(cool>0.6?'#7FB2FF':'#F5C76B',2.6-1.4*cool)}><sphereGeometry args={[0.14-0.03*cool,32,24]}/></mesh>
  <mesh position={[-0.22,0.34,0.68]} material={MAT.emissive('#3B82F6',1.2+1.8*cool)}><sphereGeometry args={[0.19,32,24]}/></mesh>
  {Array.from({length:26},(_,i)=>{const a=i/26*Math.PI*2;return <mesh key={i} position={[Math.cos(a)*(0.55+0.25*cool),Math.sin(a*2)*0.28,Math.sin(a)*0.72]} material={MAT.emissive(cool>0.5?'#9CC0FF':'#FFD9A0',1.5)}><sphereGeometry args={[0.018,12,10]}/></mesh>})}
 </group>
 <Particles t={t} count={150} seed={4} box={[[-2,0.3,-2],[2,2.6,2]]} color={cool>0.5?'#DDE6FF':'#FFD9A0'} opacity={0.4}/>
 </Canvas3D>{labels.map((l,i)=>{const s=project(cam,l.at);const o=interpolate(p,[l.a,l.a+0.07,0.96,1],[0,1,1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});return !s.behind&&o>0?<Callout key={i} x={s.x} y={s.y} dx={l.dx} dy={l.dy} title={l.title} sub={l.sub} o={o}/>:null})}
 </AbsoluteFill>;};
