import {interpolate, Easing} from 'remotion';
export const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const ease=Easing.bezier(0.45,0,0.2,1);
export const ramp=(t:number,a:number,b:number,e=ease)=>interpolate(t,[a,b],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:e});
export const win=(t:number,a:number,b:number,fi=0.35,fo=0.35)=>Math.min(ramp(t,a-fi*0.5,a+fi*0.5),1-ramp(t,b-fo*0.5,b+fo*0.5));
export const rng=(seed:number)=>()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
export const lerp=(a:number,b:number,k:number)=>a+(b-a)*k;
export type KF=[number,number];
export const track=(t:number,kfs:KF[])=>{if(t<=kfs[0][0])return kfs[0][1];
 for(let i=0;i<kfs.length-1;i++){const[t0,v0]=kfs[i],[t1,v1]=kfs[i+1];
  if(t<=t1)return lerp(v0,v1,ease(clamp((t-t0)/(t1-t0))));}return kfs[kfs.length-1][1];};
// monotone cubic (Fritsch-Carlson)
export const mono=(xs:number[],ys:number[])=>{const n=xs.length,d:number[]=[],m=new Array(n).fill(0);
 for(let i=0;i<n-1;i++)d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));
 m[0]=d[0];m[n-1]=d[n-2];
 for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:(2*d[i-1]*d[i])/(d[i-1]+d[i]);
 return(x:number)=>{if(x<=xs[0])return ys[0];if(x>=xs[n-1])return ys[n-1];
  let i=0;while(x>xs[i+1])i++;const h=xs[i+1]-xs[i],u=(x-xs[i])/h,u2=u*u,u3=u2*u;
  return(2*u3-3*u2+1)*ys[i]+(u3-2*u2+u)*h*m[i]+(-2*u3+3*u2)*ys[i+1]+(u3-u2)*h*m[i+1];};};
