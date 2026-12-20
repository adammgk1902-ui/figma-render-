import React, {useEffect, useRef, useState} from 'react';
import {AbsoluteFill, Composition, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';

const Vela: React.FC = () => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('vela iframe'));
  useEffect(() => {
    if (!ready) return;
    const w = ref.current?.contentWindow as any;
    if (w?.renderFrame) w.renderFrame(frame / 30);
  }, [frame, ready]);
  return (
    <AbsoluteFill style={{background: '#050505'}}>
      <iframe
        ref={ref}
        src={staticFile('source.html') + '?t=0'}
        style={{width: '100%', height: '100%', border: 0}}
        onLoad={() => {
          const check = () => {
            const w = ref.current?.contentWindow as any;
            if (w?.renderFrame) { setReady(true); continueRender(handle); }
            else setTimeout(check, 200);
          };
          check();
        }}
      />
    </AbsoluteFill>
  );
};

export const Root: React.FC = () => (
  <Composition id="VelaThreejs" component={Vela} durationInFrames={1200} fps={30} width={1280} height={720} />
);
