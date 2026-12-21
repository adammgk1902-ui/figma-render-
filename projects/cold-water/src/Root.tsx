import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Composition, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';

const ColdWater: React.FC = () => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('coldwater iframe load'));
  useLayoutEffect(() => {
    if (!ready) return;
    const w = ref.current?.contentWindow as any;
    if (!w?.renderFrame) return;
    const h = delayRender('coldwater frame ' + frame);
    w.renderFrame(frame / 30);
    requestAnimationFrame(() => requestAnimationFrame(() => continueRender(h)));
  }, [frame, ready]);
  return (
    <AbsoluteFill style={{background: '#050505'}}>
      <iframe
        ref={ref}
        src={staticFile('source.html') + '?t=pin'}
        style={{width: '100%', height: '100%', border: 0}}
        onLoad={() => {
          const check = () => {
            const w = ref.current?.contentWindow as any;
            if (w?.renderFrame) { w.renderFrame(frame / 30); setReady(true); continueRender(handle); }
            else setTimeout(check, 200);
          };
          check();
        }}
      />
    </AbsoluteFill>
  );
};

export const Root: React.FC = () => (
  <Composition id="ColdWaterThreejs" component={ColdWater} durationInFrames={1350} fps={30} width={720} height={1280} />
);
