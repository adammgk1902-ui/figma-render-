import React from 'react';
import {Img, useCurrentFrame} from 'remotion';
import {POSES} from '../assets/presenter-poses';
import {FPS, Word, clamp01} from '../lib';

// Small presenter: 0.55x sharp-mind size (v8 presenter was too big).
const WIDTH = 396;
const HEIGHT = 314;

type Mood = {bob: number; freq: number; lean: number; sink: number};
const MOODS: Record<string, Mood> = {
  neutral: {bob: 4.5, freq: 2.4, lean: 0, sink: 0},
  wonder: {bob: 6, freq: 2.6, lean: -2, sink: -4},
  calm: {bob: 2.4, freq: 1.4, lean: 1, sink: 3},
  respect: {bob: 2.7, freq: 1.6, lean: 0, sink: 4},
  pointUp: {bob: 6, freq: 2.8, lean: -2, sink: -6},
  pointSide: {bob: 5.25, freq: 2.6, lean: 3, sink: -3},
  thinking: {bob: 3, freq: 1.8, lean: -3, sink: 1.5},
  thumbsUp: {bob: 6.75, freq: 3.0, lean: -2, sink: -4},
  counting: {bob: 5.25, freq: 2.8, lean: 2, sink: 0},
  wave: {bob: 7.5, freq: 3.2, lean: -2, sink: -4},
  excited: {bob: 7.5, freq: 3.2, lean: 0, sink: -3},
};

// Amazed/excited beat map (seconds -> pose), reacting to each reveal.
const BEATS: Array<{t: number; pose: string}> = [
  {t: 0.12, pose: 'thinking'},
  {t: 1.09, pose: 'wonder'},
  {t: 4.79, pose: 'pointUp'},
  {t: 8.25, pose: 'counting'},
  {t: 10.37, pose: 'pointUp'},
  {t: 15.45, pose: 'excited'},
  {t: 17.82, pose: 'pointSide'},
  {t: 24.80, pose: 'excited'},
  {t: 28.28, pose: 'thinking'},
  {t: 34.96, pose: 'calm'},
  {t: 36.24, pose: 'calm'},
  {t: 39.86, pose: 'wonder'},
  {t: 43.40, pose: 'thinking'},
  {t: 45.75, pose: 'presenting'},
  {t: 50.24, pose: 'counting'},
  {t: 54.02, pose: 'excited'},
  {t: 58.17, pose: 'thumbsUp'},
];

const IMPULSES = [1.09, 6.59, 10.93, 15.45, 18.84, 24.80, 29.56, 37.30, 43.40, 47.67, 54.02, 58.17];

export const Presenter: React.FC<{words: Word[]}> = ({words}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const poseOf = (name: string) => POSES[name] ?? POSES.neutral;
  const moodOf = (name: string) => MOODS[name] ?? MOODS.neutral;

  let idx = 0;
  for (let i = 0; i < BEATS.length; i++) if (t >= BEATS[i].t) idx = i;
  const beat = BEATS[idx];
  const prev = idx > 0 ? BEATS[idx - 1] : null;
  const sinceBeat = t - beat.t;
  const fade = prev && sinceBeat < 0.08 ? clamp01(sinceBeat / 0.08) : 1;
  const mood = moodOf(beat.pose);
  const prevMood = prev ? moodOf(prev.pose) : mood;
  const mix = (a: number, b: number) => a + (b - a) * fade;

  const enterP = clamp01((t - 0.12) / 0.55);
  const enter = enterP + Math.sin(enterP * Math.PI) * 0.04 * (1 - enterP);
  const slideY = (1 - enter) * (HEIGHT + 90);

  const bob = Math.sin(t * mix(prevMood.freq, mood.freq)) * mix(prevMood.bob, mood.bob);
  const breathe = 1 + Math.sin(t * 1.7) * 0.006;
  let tilt = Math.sin(t * 0.9) * 1.1 + mix(prevMood.lean, mood.lean);
  let lift = mix(prevMood.sink, mood.sink);
  const swayX = Math.sin(t * 1.15) * 4.5;
  const popScale = 1 + 0.035 * Math.sin(clamp01(sinceBeat / 0.45) * Math.PI);

  for (const it of IMPULSES) {
    const p = clamp01((t - it) / 0.5);
    if (p > 0 && p < 1) {
      const impulse = Math.sin(p * Math.PI);
      tilt += -4.5 * impulse;
      lift += -19 * impulse;
    }
  }
  if (beat.pose === 'wave') tilt += Math.sin((t - beat.t) * 7.5) * 3;

  const curWord = words.find((w) => t >= w.start && t < w.end);
  let talkBob = 0;
  let talkTilt = 0;
  if (curWord) {
    const env = clamp01((t - curWord.start) / 0.05) * clamp01((curWord.end - t) / 0.05);
    const syll = Math.sin((t - curWord.start) * Math.PI * 2 * 3.4);
    talkBob = env * (1.35 + 1.35 * syll);
    talkTilt = env * 0.35 * Math.sin((t - curWord.start) * Math.PI * 2 * 1.7);
  }
  const pose = poseOf(beat.pose);
  const blinkPhase = (t + 1.2) % 3.4;
  const blink =
    blinkPhase < 0.13 && !['calm', 'wonder', 'excited'].includes(beat.pose)
      ? Math.sin((blinkPhase / 0.13) * Math.PI)
      : 0;

  const bodyY = slideY + bob + lift + talkBob;
  const height = Math.max(-21, Math.min(24, -(bob + lift)));
  const shadowScale = 1 - height * 0.012;
  const shadowOpacity = (0.62 - height * 0.016) * clamp01(enter);

  return (
    <div style={{position: 'absolute', left: 540 - WIDTH / 2, bottom: -15, width: WIDTH, height: HEIGHT, zIndex: 20}}>
      <div style={{
        position: 'absolute', left: WIDTH / 2 - 157, bottom: -5, width: 314, height: 53,
        borderRadius: '50%',
        background: 'radial-gradient(ellipse at center, rgba(227,179,65,0.12) 0%, rgba(227,179,65,0) 70%)',
        opacity: clamp01(enter),
      }} />
      <div style={{
        position: 'absolute', left: WIDTH / 2 - 124, bottom: 7, width: 248, height: 33,
        borderRadius: '50%',
        background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.45) 45%, rgba(0,0,0,0) 72%)',
        transform: `translateX(${swayX * 0.55}px) scale(${shadowScale}, 1)`,
        opacity: shadowOpacity,
      }} />
      <div style={{
        position: 'absolute', inset: 0,
        transform: `translate(${swayX}px, ${bodyY}px) rotate(${tilt + talkTilt}deg) scale(${breathe * popScale})`,
        transformOrigin: '50% 100%',
      }}>
        {prev && prev.pose !== beat.pose && (
          <Img src={poseOf(prev.pose).src}
            style={{position: 'absolute', inset: 0, width: WIDTH, height: HEIGHT, opacity: 1 - fade}} />
        )}
        <Img src={poseOf(beat.pose).src}
          style={{position: 'absolute', inset: 0, width: WIDTH, height: HEIGHT, opacity: fade}} />
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <defs>
            <filter id="blinkSoft" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.4" />
            </filter>
          </defs>
          {blink > 0.05 && pose.eyes
            ? pose.eyes.map(([ex, ey], i) => (
                <ellipse key={i} cx={ex * WIDTH} cy={ey * HEIGHT} rx={9} ry={7 * blink + 1}
                  fill="#e9d3ac" opacity={0.88} filter="url(#blinkSoft)" />
              ))
            : null}
        </svg>
      </div>
    </div>
  );
};
