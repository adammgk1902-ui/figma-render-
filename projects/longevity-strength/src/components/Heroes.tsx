import React from 'react';
import {Video, Sequence, useCurrentFrame} from 'remotion';
import {MUSCLE, HEART, PROTEIN, BRAIN, FOOD} from '../assets/heroes';
import {FPS, clamp01, EASE_OUT} from '../lib';

/** One hero segment: muted Video tag (data-URI; OffthreadVideo cannot fetch data URIs), cover in 1080x1920
 *  design space, slight scale push, 0.3s crossfade at both ends.
 *  Clip is 9s with exit at 8.15s, so segments longer than ~8s are split
 *  into a main play + a mid-action replay (no exit/black mid-segment). */
type Seg = {src: string; from: number; to: number; clipFrom: number; filter?: string};
const SEGS: Seg[] = [
  // muscle 0-17.7 (hook+grip+habit1), restart clip at 10.2
  {src: MUSCLE, from: 0, to: 8.0, clipFrom: 0},
  {src: MUSCLE, from: 8.0, to: 10.2, clipFrom: 2.0},
  {src: MUSCLE, from: 10.2, to: 17.7, clipFrom: 0},
  // heart 17.7-28.1
  {src: HEART, from: 17.7, to: 25.7, clipFrom: 0},
  {src: HEART, from: 25.7, to: 28.1, clipFrom: 3.0},
  // protein 28.1-36.1, slight desat to tame candy colors
  {src: PROTEIN, from: 28.1, to: 36.1, clipFrom: 0, filter: 'saturate(0.72) brightness(0.96)'},
  // brain 36.1-45.6
  {src: BRAIN, from: 36.1, to: 44.1, clipFrom: 0},
  {src: BRAIN, from: 44.1, to: 45.6, clipFrom: 4.0},
  // food 45.6-53.9 (clip exit shrink leads into CTA)
  {src: FOOD, from: 45.6, to: 53.9, clipFrom: 0},
];

const SegView: React.FC<{seg: Seg}> = ({seg}) => {
  const frame = useCurrentFrame();
  const t = seg.from + frame / FPS;
  const dur = seg.to - seg.from;
  const fadeIn = seg.from === 0 ? 1 : clamp01((t - seg.from) / 0.3);
  const fadeOut = clamp01((seg.to + 0.3 - t) / 0.3);
  const opacity = Math.min(fadeIn, fadeOut);
  const p = clamp01(frame / FPS / dur);
  const scale = 1.0 + 0.035 * EASE_OUT(p);
  return (
    <div style={{position: 'absolute', inset: 0, opacity, overflow: 'hidden'}}>
      <div style={{
        position: 'absolute', inset: 0,
        transform: `scale(${scale}) translateY(${-52 - 14 * p}px)`,
        filter: seg.filter,
      }}>
        <Video
          src={seg.src}
          muted
          startFrom={Math.round(seg.clipFrom * FPS)}
          style={{width: 1080, height: 1920, objectFit: 'cover'}}
        />
      </div>
    </div>
  );
};

/** CTA 53.9-60.14: five mini heroes in a row, staggered pop, each pulses
 *  on its spoken word (muscle 55.59 / heart 56.57 / brain 57.43). */
const MINI = [
  {src: MUSCLE, pulse: 55.59, label: 'STRENGTH'},
  {src: HEART, pulse: 56.57, label: 'STEPS'},
  {src: PROTEIN, pulse: -1, label: 'PROTEIN', filter: 'saturate(0.72)'},
  {src: BRAIN, pulse: 57.43, label: 'SLEEP'},
  {src: FOOD, pulse: -1, label: 'FIBER'},
];
const CtaRow: React.FC = () => {
  const frame = useCurrentFrame();
  const t = 53.9 + frame / FPS;
  return (
    <div style={{
      position: 'absolute', top: 560, left: 0, width: 1080,
      display: 'flex', justifyContent: 'center', gap: 16, zIndex: 5,
    }}>
      {MINI.map((m, i) => {
        const popP = clamp01((t - 53.9 - i * 0.09) / 0.45);
        const e = EASE_OUT(popP) + Math.sin(popP * Math.PI) * 0.1 * (1 - popP);
        let pulse = 1;
        if (m.pulse > 0) {
          const pp = clamp01((t - m.pulse) / 0.55);
          if (pp > 0 && pp < 1) pulse = 1 + 0.09 * Math.sin(pp * Math.PI);
        }
        return (
          <div key={m.label} style={{
            width: 196, opacity: Math.min(1, popP * 1.8),
            transform: `translateY(${(1 - e) * 90}px) scale(${e * pulse})`,
          }}>
            <div style={{
              width: 196, height: 349, borderRadius: 22, overflow: 'hidden',
              border: '2px solid rgba(255,255,255,0.16)', backgroundColor: '#000',
              filter: (m as any).filter,
            }}>
              <Video src={m.src} muted startFrom={Math.round(1.6 * FPS)}
                style={{width: 196, height: 349, objectFit: 'cover'}} />
            </div>
            <div style={{
              marginTop: 12, textAlign: 'center', fontFamily: 'Inter, sans-serif',
              fontSize: 25, fontWeight: 800, letterSpacing: 1.6, color: '#E5E7EB',
            }}>{m.label}</div>
          </div>
        );
      })}
    </div>
  );
};

export const Heroes: React.FC = () => (
  <>
    {SEGS.map((seg, i) => (
      <Sequence key={i}
        from={Math.round(seg.from * FPS)}
        durationInFrames={Math.round((seg.to + 0.3 - seg.from) * FPS)}>
        <SegView seg={seg} />
      </Sequence>
    ))}
    <Sequence from={Math.round(53.9 * FPS)}
      durationInFrames={Math.round((60.14 - 53.9) * FPS)}>
      <CtaRow />
    </Sequence>
  </>
);
