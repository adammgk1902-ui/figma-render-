import React from 'react';
import {useCurrentFrame} from 'remotion';
import {FPS, RANKS, SCENES, counterAt, pop, prog} from '../lib';

/** React + Tailwind + SVG UI cards: rank name / GPa counter, hook + CTA. */
export const UiCards: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;

  // Hook card: steel baseline
  if (t < SCENES.dyneema.start) {
    const s = pop(t, SCENES.hook.steel - 0.35, 0.4);
    const ranked = pop(t, SCENES.hook.ranked, 0.4);
    return (
      <>
        {s > 0 && (
          <div className="absolute left-1/2 z-[15] flex items-center gap-5 rounded-3xl border border-white/15 bg-[#14171C]/90 px-9 py-5 shadow-2xl"
            style={{top: 392, transform: `translateX(-50%) scale(${s})`}}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="9" width="18" height="7" rx="1.5" fill="#9AA3AE" />
              <path d="M7 9l3 7M13 9l3 7" stroke="#475569" strokeWidth="1.6" />
            </svg>
            <div>
              <div className="font-[Inter] text-[30px] font-semibold tracking-[0.18em] text-[#9CA3AF]">STEEL</div>
              <div className="font-['JetBrains_Mono'] text-[54px] font-bold leading-none text-white">
                {counterAt(t, SCENES.hook.steel, 2)} GPa
              </div>
            </div>
          </div>
        )}
        {ranked > 0 && (
          <div className="absolute left-1/2 z-[15] rounded-full border border-[#FACC15]/50 bg-[#1A1608]/90 px-8 py-3"
            style={{top: 1245, transform: `translateX(-50%) scale(${ranked})`}}>
            <span className="font-[Inter] text-[34px] font-bold tracking-wide text-[#FDE68A]">
              RANKED BY PULLING STRENGTH
            </span>
          </div>
        )}
      </>
    );
  }

  // CTA follow card
  if (t >= SCENES.cta.start) {
    const s = pop(t, SCENES.cta.follow, 0.45);
    const title = pop(t, SCENES.cta.carbon + 0.2, 0.45);
    return (
      <>
        {title > 0 && (
          <div className="absolute left-1/2 z-[15] rounded-3xl border border-white/15 bg-[#14171C]/90 px-10 py-5 text-center shadow-2xl"
            style={{top: 392, transform: `translateX(-50%) scale(${title})`}}>
            <div className="font-[Inter] text-[46px] font-extrabold tracking-wide text-white">
              CARBON WINS <span className="text-[#E3B341]">#1 · #2 · #3</span>
            </div>
          </div>
        )}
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

  // Rank card
  const rank = RANKS.find((r) => t >= r.scene.start && t < r.scene.end);
  if (!rank) return null;
  const s = pop(t, rank.scene.start + 0.25, 0.45);
  const barP = prog(t, rank.gpaAt - 0.55, rank.gpaAt);
  const gpaText =
    rank.gpa !== null
      ? `${counterAt(t, rank.gpaAt, rank.gpa)}${rank.n === 1 && t >= rank.gpaAt ? '+' : ''} GPa`
      : t >= rank.gpaAt
        ? rank.gpaLabel
        : '… GPa';
  return (
    <div className="absolute left-1/2 z-[15] w-[880px] rounded-3xl border border-white/15 bg-[#14171C]/92 px-10 py-6 shadow-2xl"
      style={{top: 380, transform: `translateX(-50%) scale(${s})`, opacity: Math.min(1, s + 0.2)}}>
      <div className="flex items-center justify-between">
        <div>
          <div className="font-[Inter] text-[28px] font-semibold tracking-[0.22em]" style={{color: rank.color}}>
            #{rank.n} · {rank.sub.toUpperCase()}
          </div>
          <div className="font-[Inter] text-[52px] font-extrabold leading-tight tracking-tight text-white">
            {rank.name}
          </div>
        </div>
        <div className="text-right">
          <div className="font-['JetBrains_Mono'] text-[58px] font-bold leading-none" style={{color: rank.color}}>
            {gpaText}
          </div>
          <div className="mt-1 font-[Inter] text-[24px] font-medium text-[#9CA3AF]">pulling strength</div>
        </div>
      </div>
      <div className="mt-5 h-[14px] overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full"
          style={{
            width: `${Math.max(3, barP * 100)}%`,
            background: `linear-gradient(90deg, ${rank.color}88, ${rank.color})`,
            boxShadow: `0 0 18px ${rank.color}`,
          }} />
      </div>
    </div>
  );
};
