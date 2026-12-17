import React from 'react';
import {Img, useCurrentFrame} from 'remotion';
import {POSES} from '../assets/presenter-poses';
import {FPS, Word, clamp01} from '../lib';

// 1080x1920 scale (x1.5 of the proven 720x1280 presenter).
const WIDTH = 720;
const HEIGHT = 570;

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
  {t: 0.12, pose: 'thinking'},   // "Steel breaks at about 2 gigapascals."
  {t: 3.26, pose: 'excited'},    // "These five materials laugh at steel."
  {t: 6.16, pose: 'counting'},   // "Ranked by pulling strength."
  {t: 8.02, pose: 'pointUp'},   // "Number 5: Dyneema"
  {t: 12.98, pose: 'wonder'},    // "6 gigapascals"
  {t: 14.6, pose: 'thumbsUp'},   // "it stops bullets and moors ships"
  {t: 16.86, pose: 'counting'},  // "Number 4: boron nitride nanotubes"
  {t: 20.16, pose: 'pointSide'}, // "White tubes as strong as carbon"
  {t: 23.08, pose: 'excited'},   // "shrug off heat"
  {t: 24.98, pose: 'counting'},  // "Number 3: carbon nanotubes"
  {t: 27.82, pose: 'thinking'},  // "A rolled sheet of carbon"
  {t: 31.38, pose: 'wonder'},    // "120 gigapascals"
  {t: 33.5, pose: 'pointUp'},    // "Number 2: graphene"
  {t: 37.46, pose: 'excited'},   // "honeycomb"
  {t: 38.46, pose: 'wonder'},    // "130 gigapascals"
  {t: 40.62, pose: 'thumbsUp'},  // "strongest material ever measured"
  {t: 42.8, pose: 'pointUp'},    // "Number 1: carbyne"
  {t: 47.64, pose: 'excited'},   // "270 gigapascals"
  {t: 49.9, pose: 'wonder'},     // "twice graphene"
  {t: 53.86, pose: 'thinking'},  // "only make tiny pieces"
  {t: 56.1, pose: 'thumbsUp'},   // "Carbon wins every rank"
  {t: 58.48, pose: 'wave'},      // "Follow for the next ranking"
];

const IMPULSES = [1.38, 4.44, 8.46, 12.98, 14.92, 17.26, 23.08, 25.3, 31.38, 33.88, 38.46, 40.62, 43.16, 47.64, 49.9, 58.48];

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
    <div style={{position: 'absolute', left: 540 - WIDTH / 2, bottom: -27, width: WIDTH, height: HEIGHT, zIndex: 20}}>
      <div style={{
        position: 'absolute', left: WIDTH / 2 - 285, bottom: -9, width: 570, height: 96,
        borderRadius: '50%',
        background: 'radial-gradient(ellipse at center, rgba(227,179,65,0.12) 0%, rgba(227,179,65,0) 70%)',
        opacity: clamp01(enter),
      }} />
      <div style={{
        position: 'absolute', left: WIDTH / 2 - 225, bottom: 12, width: 450, height: 60,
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
                <ellipse key={i} cx={ex * WIDTH} cy={ey * HEIGHT} rx={16} ry={13 * blink + 1.5}
                  fill="#e9d3ac" opacity={0.88} filter="url(#blinkSoft)" />
              ))
            : null}
        </svg>
      </div>
    </div>
  );
};
