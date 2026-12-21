import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import './fonts';
import {C, T, inS} from './timeline';
import {Background, Vignette, Grain} from './c/Background';
import {MicroLabels} from './c/MicroLabels';
import {Captions} from './c/Captions';
import {Anchor} from './scenes/Anchor';
import {Earth3D, Books3D, Scale3D, Bridge3D} from './scenes/Scenes3D';
import {Cards, PassFX, SaveFX, CtaFX} from './scenes/Overlays';

export const Video: React.FC = () => {
  const t = useCurrentFrame() / 60;
  const anchor = ['intro', 'a1', 'a2', 'a3', 'a4', 'a5', 'today'].some((k) => inS(t, k as any));
  const bl = anchor ? 'MODEL · SIMPLIFIED' : inS(t, 'cta') ? undefined : 'ILLUSTRATION · SYMBOLIC';
  const br =
    inS(t, 'trumpet') ? "SOURCE: QUR'AN 39:68 · SAHIH INTL" :
    inS(t, 'rise') ? (t < T.resurrection - 0.1 ? "SOURCE: QUR'AN 39:68 · SAHIH INTL" : "SOURCE: QUR'AN 18:47 · SAHIH INTL") :
    inS(t, 'books') ? (t < T.left - 0.1 ? "SOURCE: QUR'AN 69:19 · SAHIH INTL" : "SOURCE: QUR'AN 69:25 · SAHIH INTL") :
    inS(t, 'scale') ? "SOURCE: QUR'AN 21:47 · SAHIH INTL" :
    inS(t, 'bridge') ? 'SOURCE: SAHIH AL-BUKHARI 806' :
    inS(t, 'pass') || inS(t, 'save') ? 'SOURCE: SAHIH MUSLIM 195' :
    inS(t, 'dhikr') ? 'SOURCE: SAHIH AL-BUKHARI 6406' :
    anchor ? 'ORDER: ISLAMQA 220511' : undefined;
  return (
    <AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
      <Background />
      <Earth3D t={t} />
      <Books3D t={t} />
      <Scale3D t={t} />
      <Bridge3D t={t} />
      <Anchor t={t} />
      <Cards t={t} />
      <PassFX t={t} />
      <SaveFX t={t} />
      <CtaFX t={t} />
      <Vignette />
      <Grain o={0.06} />
      <MicroLabels bottomLeft={bl} bottomRight={br} />
      <Captions />
    </AbsoluteFill>
  );
};
