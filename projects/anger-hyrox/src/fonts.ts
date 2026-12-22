import {staticFile,continueRender,delayRender} from 'remotion';
export const INTER='InterLocal, Noto Sans, sans-serif';export const MONO='MonoLocal, monospace';export const EMOJI=INTER;
if(typeof document!=='undefined'){const h=delayRender('fonts');
 const css=`@font-face{font-family:InterLocal;src:url(${staticFile('fonts/NotoSans-Regular.ttf')});font-weight:400 600}@font-face{font-family:InterLocal;src:url(${staticFile('fonts/NotoSans-Bold.ttf')});font-weight:700 900}@font-face{font-family:MonoLocal;src:url(${staticFile('fonts/DejaVuSansMono.ttf')})}`;
 const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);
 Promise.all([document.fonts.load('700 66px InterLocal'),document.fonts.load('400 30px MonoLocal')]).then(()=>continueRender(h)).catch(()=>continueRender(h));}
