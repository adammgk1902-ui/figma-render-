import React, {useEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {animate, stagger} from 'animejs';
import {FPS, HABITS, SCENES, pop, prog} from '../lib';

/** Anime.js staggered keyword chips — frame-driven seek, deterministic. */
const AnimeChips: React.FC<{chips: string[]; color: string; t0: number; top?: number}> = ({chips, color, t0, top = 1140}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const rootRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<ReturnType<typeof animate> | null>(null);
  const key = chips.join('|');

  useEffect(() => {
    if (!rootRef.current) return;
    const targets = rootRef.current.querySelectorAll('.anime-chip');
    animRef.current = animate(targets, {
      opacity: [0, 1],
      translateY: [46, 0],
      scale: [0.7, 1],
      delay: stagger(130),
      duration: 520,
      ease: 'outBack(1.7)',
      autoplay: false,
    });
    animRef.current.seek(Math.max(0, (t - t0) * 1000));
    return () => { animRef.current?.pause(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    animRef.current?.seek(Math.max(0, (t - t0) * 1000));
  }, [t, t0]);

  if (t < t0 - 0.05) return null;
  return (
    <div ref={rootRef} style={{
      position: 'absolute', top, left: 0, width: 1080, zIndex: 16,
      display: 'flex', justifyContent: 'center', gap: 18, pointerEvents: 'none',
      flexWrap: 'wrap', padding: '0 40px', boxSizing: 'border-box',
    }}>
      {chips.map((c) => (
        <div key={c} className="anime-chip" style={{
          opacity: 0, padding: '14px 30px', borderRadius: 999,
          border: `2px solid ${color}88`, backgroundColor: 'rgba(16,18,24,0.92)',
          color: '#FFFFFF', fontFamily: 'Inter, sans-serif', fontSize: 36, fontWeight: 700,
          letterSpacing: 0.4, boxShadow: `0 12px 34px rgba(0,0,0,0.5), 0 0 22px ${color}44`,
          whiteSpace: 'nowrap',
        }}>{c}</div>
      ))}
    </div>
  );
};

export const UiCards: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;

  if (t < SCENES.sleep.start) {
    const s = pop(t, 0.15, 0.45);
    return (
      <>
        <div className="absolute left-1/2 z-[15] rounded-3xl border border-white/15 bg-[#14171C]/92 px-10 py-6 text-center shadow-2xl"
          style={{top: 380, transform: `translateX(-50%) scale(${s})`}}>
          <div className="font-[Inter] text-[30px] font-semibold tracking-[0.24em] text-[#A5B4FC]">YOUR BRAIN IS</div>
          <div className="font-[Inter] text-[64px] font-extrabold leading-tight text-white">
            NOT BROKEN<span className="text-[#818CF8]">.</span>
          </div>
          <div className="font-[Inter] text-[30px] font-medium text-[#9CA3AF]">sharpness meter · 12%</div>
        </div>
        <AnimeChips chips={['UNDERTRAINED', 'UNDERSLEPT', 'OVERSTIMULATED']} color="#818CF8" t0={SCENES.hook.a} />
      </>
    );
  }

  if (t >= SCENES.cta.start) {
    const s = pop(t, SCENES.cta.b, 0.45);
    const title = pop(t, SCENES.cta.a, 0.45);
    return (
      <>
        {title > 0 && (
          <div className="absolute left-1/2 z-[15] rounded-3xl border border-white/15 bg-[#14171C]/92 px-10 py-6 text-center shadow-2xl"
            style={{top: 380, transform: `translateX(-50%) scale(${title})`}}>
            <div className="font-[Inter] text-[54px] font-extrabold tracking-wide text-white">
              STACK THEM<span className="text-[#FACC15]">.</span>
            </div>
            <div className="font-[Inter] text-[32px] font-medium text-[#9CA3AF]">
              combined habits · sharpness <span className="font-['JetBrains_Mono'] font-bold text-[#FACC15]">100%</span>
            </div>
          </div>
        )}
        <AnimeChips chips={['SLEEP', 'MOVE', 'LEARN', 'FOCUS', 'EAT + PEOPLE']} color="#FACC15" t0={SCENES.cta.a + 0.3} top={1060} />
        {s > 0 && (
          <div className="absolute left-1/2 z-[15] flex items-center gap-4 rounded-full bg-[#22C55E] px-12 py-5 shadow-[0_18px_50px_rgba(34,197,94,0.45)]"
            style={{top: 1245, transform: `translateX(-50%) scale(${s})`}}>
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none">
              <path d="M12 5v14M5 12h14" stroke="#052E16" strokeWidth="3.2" strokeLinecap="round" />
            </svg>
            <span className="font-[Inter] text-[44px] font-extrabold tracking-wide text-[#052E16]">FOLLOW</span>
          </div>
        )}
      </>
    );
  }

  const habit = HABITS.find((h) => t >= h.scene.start && t < h.scene.end);
  if (!habit) return null;
  const s = pop(t, habit.scene.start + 0.25, 0.45);
  const meterP = prog(t, habit.scene.end - 1.6, habit.scene.end);
  const sharp = Math.round(habit.sharpFrom + (habit.sharpTo - habit.sharpFrom) * meterP);
  const metric = habit.metric(t);
  return (
    <>
      <div className="absolute left-1/2 z-[15] w-[880px] rounded-3xl border border-white/15 bg-[#14171C]/92 px-10 py-6 shadow-2xl"
        style={{top: 380, transform: `translateX(-50%) scale(${s})`, opacity: Math.min(1, s + 0.2)}}>
        <div className="flex items-center justify-between">
          <div>
            <div className="font-[Inter] text-[28px] font-semibold tracking-[0.22em]" style={{color: habit.color}}>
              {habit.n} / 5 · {habit.sub.toUpperCase()}
            </div>
            <div className="font-[Inter] text-[56px] font-extrabold leading-tight tracking-tight text-white">
              {habit.name}
            </div>
          </div>
          <div className="text-right">
            <div className="font-['JetBrains_Mono'] text-[56px] font-bold leading-none" style={{color: habit.color}}>
              {metric.value}
            </div>
            <div className="mt-1 font-[Inter] text-[24px] font-medium text-[#9CA3AF]">{metric.label}</div>
          </div>
        </div>
        <div className="mt-5 flex items-center gap-4">
          <span className="font-[Inter] text-[24px] font-semibold tracking-[0.18em] text-[#9CA3AF]">SHARPNESS</span>
          <div className="h-[14px] flex-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full" style={{
              width: `${sharp}%`,
              background: `linear-gradient(90deg, ${habit.color}88, ${habit.color})`,
              boxShadow: `0 0 18px ${habit.color}`,
            }} />
          </div>
          <span className="font-['JetBrains_Mono'] text-[30px] font-bold" style={{color: habit.color}}>{sharp}%</span>
        </div>
      </div>
      <AnimeChips chips={habit.chips} color={habit.color} t0={habit.chipsAt} />
    </>
  );
};
