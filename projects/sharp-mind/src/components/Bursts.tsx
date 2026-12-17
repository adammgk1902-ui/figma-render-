import React, {useEffect, useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
// @ts-ignore - mojs has no bundled types
import mojs from '@mojs/core';
import {FPS, HABITS, SCENES} from '../lib';

/**
 * Mo.js burst + ring on each habit reveal — frame-driven setProgress,
 * deterministic. Only the active reveal is mounted.
 */
const REVEALS: Array<{t: number; color: string; x: number; y: number}> = [
  {t: SCENES.hook.b, color: '#818CF8', x: 540, y: 830},
  ...HABITS.map((h) => ({t: h.scene.start + 0.35, color: h.color, x: 470, y: 800})),
  {t: SCENES.cta.a + 0.2, color: '#FACC15', x: 540, y: 800},
];
const DUR = 0.95;

export const Bursts: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const rootRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<any>(null);
  const activeIdx = REVEALS.findIndex((r) => t >= r.t && t <= r.t + DUR);
  const active = activeIdx >= 0 ? REVEALS[activeIdx] : null;

  useLayoutEffect(() => {
    if (!rootRef.current || !active) return;
    const parent = rootRef.current;
    const burst = new mojs.Burst({
      parent,
      left: `${active.x}px`, top: `${active.y}px`,
      radius: {30: 310},
      count: 20,
      children: {
        shape: 'circle',
        radius: {24: 0},
        fill: [active.color, '#FFFFFF', active.color],
        duration: DUR * 1000,
        easing: 'cubic.out',
      },
      duration: DUR * 1000,
      isShowStart: true,
    });
    const ring = new mojs.Shape({
      parent,
      left: `${active.x}px`, top: `${active.y}px`,
      shape: 'circle',
      fill: 'none',
      stroke: active.color,
      strokeWidth: {10: 0},
      radius: {40: 300},
      opacity: {0.95: 0},
      duration: DUR * 1000,
      easing: 'cubic.out',
      isShowStart: true,
    });
    const tl = new mojs.Timeline();
    tl.add(burst, ring);
    tlRef.current = tl;
    tl.setProgress(Math.max(0, Math.min(1, (t - active.t) / DUR)));
    return () => {
      try { tl.stop(); } catch { /* noop */ }
      tlRef.current = null;
      parent.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx]);

  useEffect(() => {
    if (tlRef.current && active) {
      tlRef.current.setProgress(Math.max(0, Math.min(1, (t - active.t) / DUR)));
    }
  }, [t, active]);

  return (
    <div ref={rootRef} style={{
      position: 'absolute', inset: 0, zIndex: 17, pointerEvents: 'none', overflow: 'hidden',
    }} />
  );
};
