import {useEffect,useState} from 'react';
import {delayRender,continueRender} from 'remotion';
import {BRAIN_GLB_B64} from './brainGlb';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

// CC0 anatomical brain GLB (Mint, see FACTS.md). Loaded once, cloned per use.
let base:THREE.Group|null=null;
let loading:Promise<THREE.Group>|null=null;
function load():Promise<THREE.Group>{
 if(base)return Promise.resolve(base);
 if(!loading){
  loading=new Promise((res,rej)=>{
   const bin=atob(BRAIN_GLB_B64);const buf=new ArrayBuffer(bin.length);const view=new Uint8Array(buf);
   for(let i=0;i<bin.length;i++)view[i]=bin.charCodeAt(i);
   new GLTFLoader().parse(buf,'',(g)=>{
    const scene=g.scene;
    const box=new THREE.Box3().setFromObject(scene);
    const size=box.getSize(new THREE.Vector3());
    const center=box.getCenter(new THREE.Vector3());
    const s=3.4/Math.max(size.x,size.y,size.z);
    const wrap=new THREE.Group();
    scene.position.set(-center.x,-center.y,-center.z);
    wrap.add(scene);wrap.scale.setScalar(s);
    const outer=new THREE.Group();outer.add(wrap);
    base=outer;res(outer);
   },rej);
  });
 }
 return loading;
}
export function cloneBrain():THREE.Group|null{
 if(!base)return null;
 const c=base.clone(true);
 c.traverse((o:any)=>{
  if(o.isMesh){
   const m=o.material as THREE.MeshStandardMaterial;
   o.material=new THREE.MeshPhysicalMaterial({
    map:m.map||undefined,normalMap:m.normalMap||undefined,
    roughnessMap:m.roughnessMap||undefined,
    color:new THREE.Color('#e8c9c4'),roughness:0.46,metalness:0,
    clearcoat:0.5,clearcoatRoughness:0.55,sheen:0.6,
    sheenColor:new THREE.Color('#3B82F6'),envMapIntensity:0.7});
  }
 });
 return c;
}
export function useBrainModel():THREE.Group|null{
 const [model,setModel]=useState<THREE.Group|null>(()=>cloneBrain());
 useEffect(()=>{
  if(model)return;
  const handle=delayRender('brain glb');
  let live=true;
  load().then(()=>{if(live)setModel(cloneBrain());continueRender(handle);})
        .catch(()=>continueRender(handle));
  return ()=>{live=false;};
 },[]);
 return model;
}
