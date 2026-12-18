import React, {useEffect, useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
// @ts-ignore - mojs has no bundled types
import mojs from '@mojs/core';
import {FPS, COLORS} from '../lib';

/** Mo.js bursts on habit reveals (frame-driven setProgress, deterministic).
 *  Burst only — no decorative ring. */
const REVEALS = [
  {t: 1.09, color: COLORS.muscle},
  {t: 10.93, color: COLORS.muscle},
  {t: 18.84, color: COLORS.heart},
  {t: 29.56, color: COLORS.protein},
  {t: 37.30, color: COLORS.brain},
  {t: 47.67, color: COLORS.food},
  {t: 54.02, color: '#FFFFFF'},
];
const DUR = 0.9;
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
      parent, left: '540px', top: '880px',
      radius: {26: 300}, count: 18,
      children: {
        shape: 'circle', radius: {22: 0},
        fill: [active.color, '#FFFFFF', active.color],
        duration: DUR * 1000, easing: 'cubic.out',
      },
      duration: DUR * 1000, isShowStart: true,
    });
    const tl = new mojs.Timeline();
    tl.add(burst);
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
