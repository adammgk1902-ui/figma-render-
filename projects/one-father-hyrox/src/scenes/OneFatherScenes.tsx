import React,{useMemo} from 'react';import * as THREE from 'three';
import {useCurrentFrame,useVideoConfig,AbsoluteFill,interpolate} from 'remotion';
import {Canvas3D} from '../kit/three';import {Setup,Env,Lights,Floor} from '../kit/Stage';
import {CameraRig,camAt,shot,project,V3} from '../kit/CameraRig';
import {useHumanRig,applyPose,standPose,walkPose,HumanObject} from '../kit/Human';
import {MAT} from '../kit/materials';import {Particles} from '../kit/Particles';
import {ramp} from '../kit/motion';import {Callout} from '../ov/Callout';
const useT=(dur:number)=>{const f=useCurrentFrame();const{fps}=useVideoConfig();return{f,t:f/fps,p:f/Math.max(1,dur-1)}};
const BLUE='#3B82F6',WARM='#F5C76B';
function Tube({a,b,r=0.02,color=BLUE,glow=1.6}:{a:V3,b:V3,r?:number,color?:string,glow?:number}){
 const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),len=d.length();
 const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());
 const mid=A.clone().add(B).multiplyScalar(0.5);
 return <mesh position={mid.toArray() as V3} quaternion={q} material={MAT.emissive(color,glow)}><cylinderGeometry args={[r,r,len,10]}/></mesh>;}
const Node=({p,r=0.05,color=BLUE,glow=2}:{p:V3,r?:number,color?:string,glow?:number})=>
 <mesh position={p} material={MAT.emissive(color,glow)}><sphereGeometry args={[r,20,16]}/></mesh>;
// deterministic family tree: root bottom, branches up, some lines end (dim)
function Tree({origin=[0,0.15,0] as V3,scale=1,color=BLUE,dimFrac=0.35,prog=1,seed=3}:{origin?:V3,scale?:number,color?:string,dimFrac?:number,prog?:number,seed?:number}){
 const segs=useMemo(()=>{const out:{a:V3,b:V3,dim:boolean,d:number}[]=[];let s=seed;
  const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  const grow=(a:V3,ang:number,len:number,d:number)=>{if(d>6||len<0.09)return;
   const b:V3=[a[0]+Math.sin(ang)*len,a[1]+Math.cos(ang)*len*0.92,a[2]+(rnd()-0.5)*0.22];
   const dim=d>1&&rnd()<dimFrac;out.push({a,b,dim,d});
   if(dim&&d>2)return;
   grow(b,ang-0.5-rnd()*0.3,len*0.82,d+1);grow(b,ang+0.5+rnd()*0.3,len*0.82,d+1);
   if(rnd()<0.35)grow(b,ang+(rnd()-0.5)*0.3,len*0.7,d+1);};
  grow([0,0,0],0,0.78,0);return out;},[seed,dimFrac]);
 return <group position={origin} scale={scale}>{segs.map((s,i)=>{
   const vis=ramp(s.d/6,s.d/6+0.18,prog);if(vis<=0)return null;
   const b:V3=[s.a[0]+(s.b[0]-s.a[0])*vis,s.a[1]+(s.b[1]-s.a[1])*vis,s.a[2]+(s.b[2]-s.a[2])*vis];
   return <group key={i}><Tube a={s.a} b={b} r={0.035/(s.d+1)+0.008} color={s.dim?'#39414F':color} glow={s.dim?0.25:1.7}/>
   <Node p={b} r={0.045/(s.d*0.6+1)+0.016} color={s.dim?'#39414F':color} glow={s.dim?0.3:2.2}/></group>;})}</group>;}
const Savanna=({sun=1}:{sun?:number})=>(<group>
 <mesh position={[0,0.02,-0.4]} receiveShadow material={MAT.powderCoat('#2A2118')}><cylinderGeometry args={[2.6,2.8,0.08,64]}/></mesh>
 <mesh position={[-1.7,2.35,-2.6]} material={MAT.emissive(WARM,1.5+sun)}><sphereGeometry args={[0.42,32,24]}/></mesh>
 {[[-2.1,-1.6],[2.2,-1.9]].map(([x,z],i)=>(<group key={i} position={[x,0,z]}>
  <mesh position={[0,0.65,0]} rotation={[0,0,i?0.16:-0.13]} castShadow material={MAT.wood()}><cylinderGeometry args={[0.05,0.09,1.3,12]}/></mesh>
  <mesh position={[0,1.42,0]} scale={[1.25,0.42,1]} castShadow material={MAT.powderCoat('#23301F')}><sphereGeometry args={[0.78,24,16]}/></mesh>
  <mesh position={[0.45,1.3,0.15]} scale={[1.2,0.4,1]} castShadow material={MAT.powderCoat('#1C2A1A')}><sphereGeometry args={[0.5,24,16]}/></mesh></group>))}
 {Array.from({length:42},(_,i)=>{const a=i*2.399,r=0.7+((i*37)%17)/9;return <mesh key={i} position={[Math.cos(a)*r,0.16,Math.sin(a)*r*0.7-0.3]} rotation={[0.25*Math.sin(i),0,0.3*Math.cos(i*1.7)]} material={MAT.powderCoat('#5A4A26')}><coneGeometry args={[0.035,0.32,8]}/></mesh>})}
</group>);
function Base({children,cam,rim=BLUE}:{children:React.ReactNode,cam:any,rim?:string}){
 return <AbsoluteFill><Canvas3D><Setup fog={[6,16]} exposure={1.06}/><Env intensity={0.55}/>
 <Lights rig="dramatic" target={[0,1,0]} keyPos={[3.5,5,3.8]} keyColor="#FFE0B8" rimColor={rim} shadowSize={3.5}/>
 <CameraRig state={cam}/><Floor size={18}/>{children}</Canvas3D></AbsoluteFill>;}
export const S_Hook:React.FC<{dur:number}>=({dur})=>{const{t,p}=useT(dur);
 const rig=useHumanRig({model:'m1',outfit:{skin:'#6E4630',top:'#3A2E22',sleeves:'short',bottom:'#2A2118',bottomLen:'short',shoes:'#22262E',hair:'#100C0A'}});
 if(rig){const pose=standPose(rig,Math.sin(t*1.6));pose.handL=[0.42,1.25,0.28];pose.handR=[-0.42,1.25,0.28];pose.head=-0.06;applyPose(rig,pose);}
 const SHOT=useMemo(()=>shot([{t:0,pos:[3.4,1.7,5.0],look:[0,1.0,0]},{t:0.55,pos:[1.9,1.35,3.9],look:[0,1.05,0]},{t:1,pos:[-2.3,1.55,4.3],look:[0,1.0,0]}],{fov:q=>37-4*q,handheld:0.6,seed:11}),[]);
 const cam=camAt(SHOT,p,t);const conv=ramp(0.08,0.55,p);
 const crowd=useMemo(()=>Array.from({length:26},(_,i)=>{const a=(i/26)*Math.PI*1.5-2.35;return [Math.sin(a)*2.25,0.55+((i*29)%10)/14,Math.cos(a)*1.15-0.9] as V3}),[]);
 return <Base cam={cam} rim={WARM}><Savanna sun={ramp(0.5,0.9,p)}/>
 {rig&&<HumanObject rig={rig}/>}
 {crowd.map((c,i)=>{const end:V3=[c[0]+(0-c[0])*conv,c[1]+(1.25-c[1])*conv,c[2]+(0.1-c[2])*conv];
   return <group key={i}><Node p={c} r={0.055} glow={1.4}/><Tube a={c} b={end} r={0.012} glow={2}/></group>})}
 <Node p={[0,1.25,0.22]} r={0.07+0.02*Math.sin(t*4)} color={WARM} glow={3}/>
 <Particles t={t} count={150} seed={7} box={[[-2.4,0.2,-2],[2.4,2.8,2]]} color="#FFD9A0" opacity={0.4}/>
 </Base>;};
export const S_Tree:React.FC<{dur:number}>=({dur})=>{const{t,p}=useT(dur);
 const rig=useHumanRig({model:'m1_lod',outfit:{skin:'#6E4630',top:'#26324A',sleeves:'long',bottom:'#1E2738',bottomLen:'long',shoes:'#22262E',hair:'#100C0A'}});
 if(rig){const pose=standPose(rig,Math.sin(t*1.4));pose.handR=[-0.55,1.7,0.25];pose.handL=[0.3,0.95,0.2];applyPose(rig,pose);}
 const SHOT=useMemo(()=>shot([{t:0,pos:[0.4,1.0,6.0],look:[0,1.3,0]},{t:0.5,pos:[-3.2,1.8,5.6],look:[0,1.4,0]},{t:1,pos:[3.0,2.3,5.8],look:[0.2,1.5,0]}],{fov:q=>38-3*q,handheld:0.55,seed:13}),[]);
 const cam=camAt(SHOT,p,t);
 // helix of mutation timestamps right side
 const helix=Array.from({length:34},(_,i)=>{const u=i/33,a=u*Math.PI*7;return {p:[1.35+Math.cos(a)*0.24,0.35+u*2.1,Math.sin(a)*0.24] as V3,q:[1.35-Math.cos(a)*0.24,0.35+u*2.1,-Math.sin(a)*0.24] as V3,on:p>0.55+u*0.4}});
 const lab=project(cam,[0,0.35,0]);const o=interpolate(p,[0.42,0.5,0.92,1],[0,1,1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
 return <><Base cam={cam}><Savanna sun={0.4}/>
 <group position={[-1.05,0,0.35]} scale={0.82}>{rig&&<HumanObject rig={rig}/>}</group>
 <Tree origin={[0.15,0.05,-0.3]} scale={1.12} prog={ramp(0.02,0.38,p)} seed={5}/>
 {helix.map((h,i)=>(<group key={i}><Node p={h.p} r={0.032} color={h.on?WARM:BLUE} glow={h.on?3:1.2}/><Node p={h.q} r={0.032} glow={1.2}/>{i%2===0&&<Tube a={h.p} b={h.q} r={0.008} glow={0.9}/>}</group>))}
 <Particles t={t} count={130} seed={3} box={[[-2.4,0.2,-2],[2.4,3,2]]} color="#DDE6FF" opacity={0.38}/>
 </Base>{!lab.behind&&o>0&&<Callout x={lab.x} y={lab.y} dx={-260} dy={300} title="Y-chromosomal Adam" sub="root of surviving father lines" o={o}/>}</>;};
export const S_Eve:React.FC<{dur:number}>=({dur})=>{const{t,p}=useT(dur);
 const rig=useHumanRig({model:'f1',outfit:{skin:'#7A4E34',top:'#4A2E3A',sleeves:'long',bottom:'#2E2438',bottomLen:'long',shoes:'#22262E',hair:'#120D0B'}});
 if(rig){const pose=standPose(rig,Math.sin(t*1.5));pose.handL=[0.5,1.45,0.25];pose.handR=[-0.35,1.0,0.2];applyPose(rig,pose);}
 const SHOT=useMemo(()=>shot([{t:0,pos:[-3.4,1.7,5.6],look:[-0.3,1.2,0]},{t:0.5,pos:[0.2,1.6,6.0],look:[0,1.35,0]},{t:1,pos:[3.4,2.1,5.8],look:[0.2,1.4,0]}],{fov:q=>38-3*q,handheld:0.55,seed:17}),[]);
 const cam=camAt(SHOT,p,t);const pop=ramp(0.55,0.9,p);
 const crowd=useMemo(()=>Array.from({length:90},(_,i)=>{const a=i*2.399,r=0.9+((i*41)%23)/8;return [Math.cos(a)*r,0.35+((i*31)%13)/10,Math.sin(a)*r*0.55-1.1] as V3}),[]);
 const lab=project(cam,[-0.85,0.4,0.2]);const o=interpolate(p,[0.08,0.16,0.9,1],[0,1,1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
 return <><Base cam={cam} rim={WARM}><Savanna sun={0.7}/>
 <group position={[-0.95,0,0.4]}>{rig&&<HumanObject rig={rig}/>}</group>
 <Tree origin={[-0.25,0.12,-0.5]} scale={1.2} color={WARM} prog={ramp(0.02,0.35,p)} seed={9} dimFrac={0.3}/>
 <Tree origin={[1.15,0.12,-0.7]} scale={1.05} color={BLUE} prog={ramp(0.25,0.55,p)} seed={5} dimFrac={0.45}/>
 {/* offset timeline bars: Eve vs Adam different times */}
 <Tube a={[-1.5,2.62,-1.2]} b={[0.1,2.62,-1.2]} r={0.03} color={WARM} glow={2}/>
 <Tube a={[-0.7,2.86,-1.2]} b={[1.5,2.86,-1.2]} r={0.03} color={BLUE} glow={2}/>
 {crowd.slice(0,Math.floor(pop*90)).map((c,i)=><Node key={i} p={c} r={0.04} color={i%3?BLUE:WARM} glow={1.5}/>)}
 <Particles t={t} count={120} seed={6} box={[[-2.4,0.2,-2],[2.4,3,2]]} color="#FFD9A0" opacity={0.35}/>
 </Base>{!lab.behind&&o>0&&<Callout x={lab.x} y={lab.y} dx={240} dy={330} title="Mitochondrial Eve" sub="mother line · different time" o={o}/>}</>;};
export const S_Migration:React.FC<{dur:number}>=({dur})=>{const{t,p}=useT(dur);
 const rig=useHumanRig({model:'m1_lod',outfit:{skin:'#8E6450',top:'#26324A',sleeves:'long',bottom:'#1E2738',bottomLen:'long',shoes:'#22262E',hair:'#14100E'}});
 if(rig){applyPose(rig,walkPose(rig,(t*0.5)%1,t*0.28));}
 const SHOT=useMemo(()=>shot([{t:0,pos:[3.2,2.2,5.8],look:[0,1.3,0]},{t:0.5,pos:[-3.0,1.9,5.6],look:[0,1.35,0]},{t:1,pos:[0.3,1.7,6.0],look:[0,1.4,0]}],{fov:q=>38-3*q,handheld:0.5,seed:19}),[]);
 const cam=camAt(SHOT,p,t);const routes=ramp(0.05,0.45,p);const grid=ramp(0.5,0.8,p);
 const dests:V3[]=[[-1.7,2.15,-0.6],[-0.8,2.55,-0.6],[0.9,2.5,-0.6],[1.8,2.05,-0.6],[1.5,1.15,-0.6],[-1.8,1.2,-0.6]];
 const src:V3=[0,1.55,-0.6];
 return <Base cam={cam}><Savanna sun={0.5}/>
 <mesh position={[0,1.72,-1.15]} castShadow material={MAT.powderCoat('#16283F')}><sphereGeometry args={[0.78,48,36]}/></mesh>
 {[[-0.28,1.95,-0.45],[0.34,2.05,-0.5],[0.12,1.42,-0.42],[-0.5,1.62,-0.55],[0.55,1.68,-0.58]].map((c,i)=>
  <mesh key={i} position={c as V3} material={MAT.powderCoat('#2E4A2E')}><sphereGeometry args={[0.22-i*0.02,24,18]}/></mesh>)}
 <Node p={src} r={0.09} color={WARM} glow={3}/>
 {dests.map((d,i)=>{const mid:V3=[(src[0]+d[0])/2,Math.max(src[1],d[1])+0.55,-0.35];
   const pts=Array.from({length:9},(_,k)=>{const u=k/8*routes;const a=[src[0]*(1-u)*(1-u)+2*mid[0]*u*(1-u)+d[0]*u*u,src[1]*(1-u)*(1-u)+2*mid[1]*u*(1-u)+d[1]*u*u,src[2]*(1-u)*(1-u)+2*mid[2]*u*(1-u)+d[2]*u*u] as V3;return a});
   return <group key={i}>{pts.slice(1).map((q,k)=><Tube key={k} a={pts[k]} b={q} r={0.016} glow={2}/>)}<Node p={d} r={0.06} glow={2.4}/></group>})}
 <group position={[-1.15,0,0.75]} scale={0.85}>{rig&&<HumanObject rig={rig}/>}</group>
 {/* 99.9% physical: 200 dots, 199 blue 1 warm (card gives exact figure) */}
 {grid>0&&Array.from({length:200},(_,i)=>{const x=0.3+(i%20)*0.08,y=0.28+Math.floor(i/20)*0.085;
   if(i/200>grid)return null;return <Node key={i} p={[x,y,0.55]} r={0.026} color={i===137?WARM:BLUE} glow={i===137?3:1.7}/>})}
 <Particles t={t} count={110} seed={8} box={[[-2.4,0.2,-2],[2.4,3,2]]} color="#DDE6FF" opacity={0.35}/>
 </Base>;};
export const S_Cta:React.FC<{dur:number}>=({dur})=>{const{t,p}=useT(dur);
 const rig=useHumanRig({model:'m1',outfit:{skin:'#6E4630',top:'#26324A',sleeves:'long',bottom:'#1E2738',bottomLen:'long',shoes:'#22262E',hair:'#100C0A'}});
 const rig2=useHumanRig({model:'f1_lod',outfit:{skin:'#A97A5C',top:'#4A2E3A',sleeves:'long',bottom:'#2E2438',bottomLen:'long',shoes:'#22262E',hair:'#241812'}});
 if(rig){const pose=standPose(rig,Math.sin(t*1.5));pose.handL=[0.55,1.5,0.25];pose.handR=[-0.3,1.0,0.2];applyPose(rig,pose);}
 if(rig2){const pose=standPose(rig2,Math.cos(t*1.4));pose.handR=[-0.55,1.5,0.25];pose.handL=[0.3,1.0,0.2];applyPose(rig2,pose);}
 const SHOT=useMemo(()=>shot([{t:0,pos:[1.8,1.3,3.8],look:[0,1.15,0]},{t:1,pos:[3.4,2.2,5.6],look:[0,1.45,0]}],{fov:q=>36+3*q,handheld:0.5,seed:23}),[]);
 const cam=camAt(SHOT,p,t);
 return <Base cam={cam} rim={WARM}><Savanna sun={1}/>
 <Tree origin={[0,0.1,-0.85]} scale={1.2} prog={ramp(0.02,0.55,p)} seed={5} dimFrac={0.22}/>
 <group position={[-0.75,0,0.45]}>{rig&&<HumanObject rig={rig}/>}</group>
 <group position={[0.75,0,0.45]}>{rig2&&<HumanObject rig={rig2}/>}</group>
 <Particles t={t} count={180} seed={12} box={[[-2.6,0.2,-2],[2.6,3.2,2]]} color="#FFD9A0" opacity={0.45}/>
 </Base>;};
