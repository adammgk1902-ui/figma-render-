// Canvas + model loading helpers.
import React, {useLayoutEffect, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {staticFile, delayRender, continueRender, useVideoConfig} from 'remotion';

// full-frame 3D canvas. preserveDrawingBuffer is required for frame capture; antialias on (swangle supports MSAA).
export const Canvas3D: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => {
  const {width, height} = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} style={style} gl={{antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'}} shadows camera={{fov: 35, near: 0.05, far: 200, position: [0, 1.5, 6]}}>
      {children}
    </ThreeCanvas>
  );
};

// GLB/glTF from public/ (CC0 or CC-BY with credit in public/models/LICENSES.md). Blocks the frame until parsed.
const CACHE: Record<string, Promise<any>> = {};
export const loadGLB = (file: string) => (CACHE[file] ??= new Promise((res, rej) => new GLTFLoader().load(staticFile(file), res, undefined, rej)));
export const useGLB = (file: string) => {
  const [g, setG] = useState<any>(null);
  const [h] = useState(() => delayRender('glb ' + file, {timeoutInMilliseconds: 90000}));
  useLayoutEffect(() => { loadGLB(file).then((x) => { setG(x); continueRender(h); }).catch((e) => { console.error('GLB failed', file, e); continueRender(h); }); }, [file, h]);
  return g;
};
