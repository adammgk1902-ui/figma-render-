// The film = scenes stitched with motivated transitions + the overlay stack (grade, micro-labels, cards, captions).
// Overlay order matters: Grade under the text so captions stay crisp; captions always on top.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import './fonts';
import {Stitch, boundaries} from './fx/Transitions';
import {SCENES, TRANS} from './timeline';
import {Grade} from './ov/Grade';
import {MicroLabels} from './ov/MicroLabels';
import {Cards} from './ov/Cards';
import {Captions, Cue} from './ov/Captions';
import caps from './captions.json';
const B = boundaries(SCENES);
export const Video: React.FC = () => (
  <AbsoluteFill style={{background: '#0B0E14'}}>
    <Stitch scenes={SCENES} trans={TRANS} />
    <Grade />
    <MicroLabels topic="VIDEO SYSTEM · DEMO" items={[
      {from: 0, fig: 'FIG.01', name: 'HERO OBJECT', note: 'Illustration', readout: 'm = 20 mm'},
      {from: B[0], fig: 'FIG.02', name: 'BACK SQUAT', note: 'Illustration · CC0 body', readout: '2 × 20 kg + bar'},
      {from: B[1], fig: 'FIG.03', name: 'CUTAWAY', note: 'Not to scale', readout: 'SECTION A–A'},
    ]} />
    <Cards cards={[{a: B[0] + 3.6, b: B[0] + 6.2, kicker: 'DEMO CARD', rows: [['100 kg', 'bar + plates (illustrative)'], ['~90°', 'knee angle at parallel']], src: 'Source: put the URL from FACTS.md here', y: 1330}]} />
    <Captions cues={caps as Cue[]} />
  </AbsoluteFill>
);
