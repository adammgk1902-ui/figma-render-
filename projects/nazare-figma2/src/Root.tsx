import React from 'react';
import {Composition, Sequence, Series} from 'remotion';
import {Video} from './Video';
import {NFRAMES} from './timeline';
// NazTest (v3 polish): windows of the full film back to back, for GitHub test renders of the motion fixes
// [start frame, length]: S1 surfer, S2 surfer carve, S2 open-sea stretch, S3 cutaway pop, S5 whole tow-in
export const TEST_WIN: [number, number][] = [[180, 120], [510, 180], [870, 130], [1626, 54], [2574, 721]];
const Win: React.FC<{a: number}> = ({a}) => <Sequence from={-a} layout="none"><Video /></Sequence>;
const Test: React.FC = () => (<Series>{TEST_WIN.map(([a, n], i) => <Series.Sequence key={i} durationInFrames={n}><Win a={a} /></Series.Sequence>)}</Series>);
export const Root: React.FC = () => (<>
  <Composition id="NazareFigma2" component={Video} durationInFrames={NFRAMES} fps={60} width={1080} height={1920} />
  <Composition id="NazTest3" component={() => <Win a={1626} />} durationInFrames={60} fps={60} width={1080} height={1920} />
  <Composition id="NazTest" component={Test} durationInFrames={TEST_WIN.reduce((s, w) => s + w[1], 0)} fps={60} width={1080} height={1920} />
</>);
