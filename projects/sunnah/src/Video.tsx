import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import './fonts';
import {C, T, inS} from './timeline';
import {Background, Vignette, Grain} from './c/Background';
import {MicroLabels} from './c/MicroLabels';
import {Captions} from './c/Captions';
import {Anchor} from './c/Anchor';
import {Hook3D, Table3D, Road3D, Book3D} from './c/Scenes3D';
import {Phone3D} from './c/Phone3D';
import {TinyFX, VerseFX, PatternFX, EatFX, RoadFX, PhoneFX, BurstsFX, MethodFX, OverdoFX, BalanceFX, AwayFX, BookFX, CtaFX} from './c/Scenes2D';

export const Video: React.FC = () => {
  const t = useCurrentFrame() / 60;
  const anchor = inS(t, 'anchorHeart') || inS(t, 'anchorPeople') || inS(t, 'home') || inS(t, 'anchorChar');
  const three = inS(t, 'hook') || inS(t, 'loop') || inS(t, 'eat') || inS(t, 'road') || inS(t, 'book') || inS(t, 'phone');
  const bl = anchor ? 'MODEL · SIMPLIFIED' : inS(t, 'method') ? 'SUGGESTED METHOD · NOT SCRIPTURE' : inS(t, 'bursts') || inS(t, 'overdo') ? 'VALUES ILLUSTRATIVE' :
    three ? '3D ILLUSTRATION' : inS(t, 'tiny') || inS(t, 'pattern') || inS(t, 'balance') || inS(t, 'cta') ? 'ILLUSTRATION' : undefined;
  const br =
    inS(t, 'verse') || inS(t, 'pattern') ? "SOURCE: QUR'AN 33:21 · SAHIH INTL" :
    inS(t, 'anchorHeart') ? 'SOURCE: SAHIH AL-BUKHARI 1' :
    inS(t, 'eat') ? 'SOURCE: SAHIH AL-BUKHARI 5376' :
    inS(t, 'anchorPeople') || inS(t, 'road') ? 'SOURCE: TIRMIDHI 1956 · HASAN' :
    inS(t, 'home') ? 'SOURCE: SAHIH AL-BUKHARI 676' :
    inS(t, 'phone') || inS(t, 'bursts') ? 'SOURCE: SAHIH MUSLIM 783a' :
    inS(t, 'overdo') || inS(t, 'balance') || inS(t, 'away') ? 'SOURCE: SAHIH AL-BUKHARI 5063' :
    inS(t, 'anchorChar') ? (t < T.because - 0.05 ? 'SOURCE: SAHIH AL-BUKHARI 6035' : 'SOURCE: SAHIH MUSLIM 2593') :
    inS(t, 'book') ? "SOURCE: QUR'AN 3:31 · SAHIH INTL" : undefined;
  return (
    <AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
      <Background />
      <Hook3D t={t} />
      <Table3D t={t} />
      <Road3D t={t} />
      <Phone3D t={t} />
      <Book3D t={t} />
      <Anchor t={t} />
      <TinyFX t={t} />
      <VerseFX t={t} />
      <PatternFX t={t} />
      <EatFX t={t} />
      <RoadFX t={t} />
      <PhoneFX t={t} />
      <BurstsFX t={t} />
      <MethodFX t={t} />
      <OverdoFX t={t} />
      <BalanceFX t={t} />
      <AwayFX t={t} />
      <BookFX t={t} />
      <CtaFX t={t} />
      <Vignette />
      <Grain o={0.06} />
      <MicroLabels bottomLeft={bl} bottomRight={br} />
      <Captions />
    </AbsoluteFill>
  );
};
