import React from 'react';
import {Composition, Sequence, Series} from 'remotion';
import {Video} from './Video';
import {NFRAMES, FPS, SCENES, TRANS} from './timeline';
import {boundaries} from './fx/Transitions';
import {S_HeroObject} from './scenes/S_HeroObject';
import {S_Human} from './scenes/S_Human';
import {S_Cutaway} from './scenes/S_Cutaway';
import {PoseLab} from './scenes/PoseLab';
import {DemoPro, DemoStd} from './demo/Demo';
const W = 1080, H = 1920;
// Test comps: render these (stills or short GitHub runs) before the full film.
//  Test-<Scene>: one scene alone, at its film length. Test-Seams: 1.2 s around every transition, back to back.
const Win: React.FC<{a: number}> = ({a}) => <Sequence from={-a} layout="none"><Video /></Sequence>;
const SEAM = boundaries(SCENES).map((b) => [Math.round((b - 0.6) * FPS), Math.round(1.2 * FPS)] as [number, number]);
const Seams: React.FC = () => <Series>{SEAM.map(([a, n], i) => <Series.Sequence key={i} durationInFrames={n}><Win a={a} /></Series.Sequence>)}</Series>;
const dur = (i: number) => Math.round(SCENES[i].sec * FPS);
export const Root: React.FC = () => (<>
  <Composition id="Main" component={Video} durationInFrames={NFRAMES} fps={FPS} width={W} height={H} />
  <Composition id="Test-HeroObject" component={() => <S_HeroObject dur={dur(0)} />} durationInFrames={dur(0)} fps={FPS} width={W} height={H} />
  <Composition id="Test-Human" component={() => <S_Human dur={dur(1)} />} durationInFrames={dur(1)} fps={FPS} width={W} height={H} />
  <Composition id="Test-Cutaway" component={() => <S_Cutaway dur={dur(2)} />} durationInFrames={dur(2)} fps={FPS} width={W} height={H} />
  <Composition id="Test-Seams" component={Seams} durationInFrames={SEAM.reduce((a, s) => a + s[1], 0)} fps={FPS} width={W} height={H} />
  {/* tier comparison: same shot rendered by Blender/Cycles (Pro) and WebGL (Standard), same overlays */}
  <Composition id="Demo-Pro" component={DemoPro} durationInFrames={150} fps={60} width={W} height={H} />
  <Composition id="Demo-Std" component={DemoStd} durationInFrames={150} fps={60} width={W} height={H} />
  <Composition id="PoseLab" component={PoseLab} durationInFrames={240} fps={FPS} width={W} height={H} />
</>);
// keep TRANS referenced for editors that tree-shake unused imports in studio
void TRANS;
