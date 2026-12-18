import React, {useEffect, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, useCurrentFrame} from 'remotion';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import {Captions} from './components/Captions';
import {Presenter} from './components/Presenter';
import {Heroes} from './components/Heroes';
import {Labels} from './components/Labels';
import {Bursts} from './components/Bursts';
import {FPS, Word, clamp01} from './lib';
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
  // ~1s end hold, fade to black in last 0.25s
  const fade = 1 - clamp01((t - (60.14 - 0.25)) / 0.25);
  return (
    <AbsoluteFill style={{backgroundColor: '#000000', overflow: 'hidden'}}>
      <div style={{position: 'absolute', width: 1080, height: 1920, opacity: fade,
                   transform: 'scale(0.6666667)', transformOrigin: 'top left'}}>
        <Heroes />
        <Labels />
        <Bursts />
        <Captions words={WORDS} />
        <Presenter words={WORDS} />
      </div>
      {/* Render muted; voice + bed + SFX muxed locally. Pure black void. */}
    </AbsoluteFill>
  );
};
