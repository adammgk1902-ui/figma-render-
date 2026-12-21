import React,{useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {B,S} from '../timeline';
import {clamp,ramp,rng,track,lerp} from '../util';
import {INTER,MONO} from '../fonts';
import {useBrainModel} from './brainModel';

const R=rng(42);
// adenosine dots on an ellipsoid shell around the brain
const DOTS=Array.from({length:240},()=>{
 const th=R()*Math.PI*2,ph=Math.acos(2*R()-1),rad=1.02+R()*0.35;
 return {x:1.75*rad*Math.sin(ph)*Math.cos(th),y:1.55*rad*Math.cos(ph),z:1.35*rad*Math.sin(ph)*Math.sin(th),ph:R()*6.28,d:R()};
});
const CAF=Array.from({length:90},()=>{
 const th=R()*Math.PI*2,ph=Math.acos(2*R()-1);
 return {x:1.7*Math.sin(ph)*Math.cos(th),y:1.5*Math.cos(ph),z:1.3*Math.sin(ph)*Math.sin(th),d:R()};
});
// receptors along lower-front arc of the brain surface
const REC=Array.from({length:7},(_,i)=>{
 const a=lerp(-0.95,0.95,i/6);
 return {x:Math.sin(a)*1.5,y:-1.42+Math.cos(a)*0.3,z:0.9-Math.abs(Math.sin(a))*0.3,tilt:a*0.7};
});

const Scene:React.FC<{t:number}>=({t})=>{
 const {camera,gl,scene}=useThree();
 const model=useBrainModel();
 useMemo(()=>{
  const pm=new THREE.PMREMGenerator(gl);
  scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;
  (scene as any).environmentIntensity=0.26;
  gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.08;
 },[gl,scene]);
 const build=ramp(t,B.adenosine,B.brake);
 const plug=ramp(t,B.plugs,B.a2a+0.4)*(1-ramp(t,B.crash,B.crash+0.9));
 const alert=ramp(t,B.neurons,B.alert+0.5);
 const crash=ramp(t,B.crash,B.crash+0.8);
 const glow=alert*(1-crash*0.7);
 const scale=track(t,[[0,0.84],[S.build[0],0.84],[S.build[0]+0.6,0.68],[S.cup[0],0.68],[S.cup[0]+0.6,0.54],[S.dive[0]-0.5,0.54],[S.dive[0]+0.3,2.3],[S.back[0]-0.3,2.3],[S.back[0]+0.4,0.5],[S.cta[0],0.5],[S.cta[0]+0.5,0.8],[30,0.84]]);
 const gx=track(t,[[0,0],[S.cup[0],0],[S.cup[0]+0.6,0.78],[S.dive[0]-0.5,0.78],[S.dive[0]+0.3,0],[S.back[0]-0.3,0],[S.back[0]+0.4,0.55],[S.cta[0],0.55],[S.cta[0]+0.5,0],[30,0]]);
 const gy=track(t,[[0,0.38],[S.build[0],0.38],[S.build[0]+0.6,-0.12],[S.cup[0],-0.12],[S.cup[0]+0.6,-0.95],[S.dive[0]-0.5,-0.95],[S.dive[0]+0.3,0],[S.back[0]+0.4,0.62],[S.cta[0],0.62],[S.cta[0]+0.5,0.42],[30,0.42]]);
 camera.position.set(0,0.4,8.6);
 (camera as THREE.PerspectiveCamera).fov=38;
 (camera as THREE.PerspectiveCamera).near=0.05;(camera as THREE.PerspectiveCamera).far=120;
 camera.lookAt(0,0,0);camera.updateProjectionMatrix();
 scene.fog=new THREE.Fog(0x0B0E14,11,26);
 const rotY=1.32+Math.sin(t*0.32)*0.34+glow*0.15;
 const bob=Math.sin(t*1.1)*0.05;
 const aden=DOTS.filter(d=>build>d.d);
 return (<>
  <hemisphereLight args={[0x8fb8ff,0x1a1208,0.65]}/>
  <directionalLight position={[6,9,8]} intensity={2.4} color="#ffe3c4"/>
  <directionalLight position={[-9,3,-7]} intensity={lerp(4.4,1.2,glow)} color="#3B82F6"/>
  <directionalLight position={[8,-4,-6]} intensity={1.6} color="#38BDF8"/>
  <pointLight position={[0,0.4,5]} intensity={glow*30} color="#F59E0B" distance={16}/>
  <ambientLight intensity={0.22}/>
  <group position={[gx,gy+bob,0]} scale={scale}>
   {/* amber alert halo */}
   <mesh position={[0,0,-1.6]}>
    <circleGeometry args={[2.45,48]}/>
    <meshBasicMaterial color="#F59E0B" transparent opacity={0.08*glow} blending={THREE.AdditiveBlending} depthWrite={false}/>
   </mesh>
   {/* scan rings */}
   {[0,1,2].map(i=>(
    <mesh key={i} rotation={[Math.PI/2.25+i*0.5,t*0.22*(i%2?1:-1)+i,0]}>
     <torusGeometry args={[2.05+i*0.18,0.01,8,140]}/>
     <meshBasicMaterial color={glow>0.4?'#FBBF24':'#38BDF8'} transparent opacity={0.18}/>
    </mesh>))}
   <group rotation={[0.06,rotY,0]}>
    {model&&<primitive object={model}/>}
   </group>
   {/* adenosine shell dots */}
   <points>
    <bufferGeometry>
     <bufferAttribute attach="attributes-position"
      args={[new Float32Array(aden.flatMap(d=>[d.x,d.y+Math.sin(t*1.6+d.ph)*0.05,d.z])),3]}/>
    </bufferGeometry>
    <pointsMaterial size={0.075} color="#38BDF8" transparent opacity={0.9} sizeAttenuation/>
   </points>
   {/* caffeine sparks converging */}
   <points>
    <bufferGeometry>
     <bufferAttribute attach="attributes-position"
      args={[new Float32Array(CAF.flatMap(d=>{
        const k=ramp(t,B.caffeine+d.d*1.6,B.caffeine+1.2+d.d*1.6);
        return [lerp(gx>0.5?-3.4:0,d.x,k),lerp(-2.6,d.y,k),lerp(1.5,d.z,k)];
      })),3]}/>
    </bufferGeometry>
    <pointsMaterial size={0.085} color="#F59E0B" transparent
     opacity={0.95*ramp(t,B.caffeine,B.caffeine+0.5)} sizeAttenuation blending={THREE.AdditiveBlending}/>
   </points>
   {/* receptors on surface, plugged amber */}
   {REC.map((r,i)=>{const on=plug>i/REC.length;
    return (<group key={i} position={[r.x,r.y,r.z]} rotation={[0.35,0,r.tilt]} scale={0.62}>
     <mesh rotation={[0,0,0.5]} position={[-0.09,0.17,0]}><capsuleGeometry args={[0.055,0.26,4,10]}/>
      <meshPhysicalMaterial color={on?'#F59E0B':'#38BDF8'} roughness={0.3} clearcoat={0.6}
       emissive={on?'#7a3c00':'#063a66'} emissiveIntensity={1}/></mesh>
     <mesh rotation={[0,0,-0.5]} position={[0.09,0.17,0]}><capsuleGeometry args={[0.055,0.26,4,10]}/>
      <meshPhysicalMaterial color={on?'#F59E0B':'#38BDF8'} roughness={0.3} clearcoat={0.6}
       emissive={on?'#7a3c00':'#063a66'} emissiveIntensity={1}/></mesh>
     {on
      ?<group position={[0,0.46,0]}>
        <mesh><sphereGeometry args={[0.14,18,14]}/>
         <meshPhysicalMaterial color="#FBBF24" roughness={0.25} clearcoat={0.8} emissive="#8a4d00" emissiveIntensity={1.2}/></mesh>
        <mesh position={[-0.16,0.07,0]}><sphereGeometry args={[0.085,14,10]}/>
         <meshPhysicalMaterial color="#F59E0B" roughness={0.25} clearcoat={0.8}/></mesh>
        <mesh position={[0.16,0.07,0]}><sphereGeometry args={[0.085,14,10]}/>
         <meshPhysicalMaterial color="#F97316" roughness={0.25} clearcoat={0.8}/></mesh>
       </group>
      :<mesh position={[0,0.5+Math.sin(t*2+i)*0.04,0]}><sphereGeometry args={[0.1,14,10]}/>
        <meshPhysicalMaterial color="#38BDF8" roughness={0.3} clearcoat={0.7} emissive="#075985"
         emissiveIntensity={0.4+build}/></mesh>}
    </group>);})}
  </group>
 </>);
};

export const Brain:React.FC=()=>{
 const f=useCurrentFrame();const t=f/60;
 if(t>S.dive[0]+0.25&&t<S.back[0]-0.25)return null;
 const build=ramp(t,B.adenosine,B.brake);
 const plug=ramp(t,B.plugs,B.a2a+0.4)*(1-ramp(t,B.crash,B.crash+0.9));
 const pillY=track(t,[[0,478],[S.build[0],478],[S.build[0]+0.6,712],[S.cup[0],712],[S.cup[0]+0.6,1055],[S.dive[0],1055],[S.back[0]+0.4,600],[S.cta[0],600],[S.cta[0]+0.5,492],[30,492]]);
 const pillX=track(t,[[0,540],[S.cup[0],540],[S.cup[0]+0.6,800],[S.dive[0],800],[S.back[0]+0.4,540],[30,540]]);
 const showLegend=t<S.cup[0]||t>=S.cta[0];
 const legendY=t>=S.cta[0]?1180:1225;
 return (<div style={{position:'absolute',inset:0}}>
  <ThreeCanvas width={1080} height={1920} gl={{antialias:true,preserveDrawingBuffer:true,alpha:true}}>
   <Scene t={t}/>
  </ThreeCanvas>
  {/* BRAIN label pill */}
  <div style={{position:'absolute',left:pillX,top:pillY,transform:'translate(-50%,-50%)',
   fontFamily:INTER,fontWeight:800,fontSize:38,letterSpacing:5,color:'#F5F7FB',
   background:'rgba(13,18,28,.92)',border:'2.5px solid #3B82F6',borderRadius:999,padding:'12px 34px',opacity:(t>=S.back[0]&&t<S.cta[0])?0:1}}>
   🧠 BRAIN</div>
  {showLegend&&<div style={{position:'absolute',left:540,top:legendY,transform:'translate(-50%,-50%)',
   display:'flex',gap:34,fontFamily:INTER,fontWeight:700,fontSize:31,color:'#F5F7FB',
   background:'rgba(13,18,28,.88)',border:'1.5px solid #263048',borderRadius:999,padding:'14px 36px'}}>
   <span><span style={{color:'#38BDF8'}}>●</span> adenosine</span>
   <span><span style={{color:'#F59E0B'}}>●</span> caffeine</span>
   <span><span style={{color:'#7DD3FC'}}>Y</span> receptor</span>
  </div>}
  <div style={{position:'absolute',left:540,bottom:118,transform:'translateX(-50%)',whiteSpace:'nowrap',
   fontFamily:MONO,fontSize:25,letterSpacing:3.5,color:'#8B93A7'}}>
   {plug>0.5?'RECEPTORS PLUGGED':build>0.3?'SLEEP PRESSURE RISING':'ADENOSINE SYSTEM'}</div>
 </div>);
};
export {clamp};
