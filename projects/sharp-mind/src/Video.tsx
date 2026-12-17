import React, {useEffect, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, useCurrentFrame} from 'remotion';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import {Background} from './components/Background';
import {Captions} from './components/Captions';
import {Presenter} from './components/Presenter';
import {IsoStage} from './components/IsoStage';
import {Transitions} from './components/Transitions';
import {UiCards} from './components/UiCards';
import {Bursts} from './components/Bursts';
import {FPS, Word} from './lib';
import wordData from './data/word_timestamps.json';

export const WORDS = wordData as Word[];

const FONT_SPECS = [
  '500 70px Inter', '600 70px Inter', '700 70px Inter', '800 70px Inter',
  '500 30px "JetBrains Mono"', '700 30px "JetBrains Mono"',
];

const useFonts = () => {
  const [handle] = useState(() => delayRender('loading fonts'));
  useEffect(() => {
    Promise.all(FONT_SPECS.map((spec) => document.fonts.load(spec)))
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, [handle]);
};

export const Video: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const t = frame / FPS;
  return (
    <AbsoluteFill style={{backgroundColor: '#0F0F0F'}}>
      <Background />
      <IsoStage t={t} />
      <UiCards />
      <Bursts />
      <Transitions />
      <Captions words={WORDS} />
      <Presenter words={WORDS} />
      {/* Render muted; voice + bed + SFX muxed locally. */}
    </AbsoluteFill>
  );
};
