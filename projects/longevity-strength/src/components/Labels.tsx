import React from 'react';
import {useCurrentFrame} from 'remotion';
import {eases} from 'animejs';
import {FPS, COLORS, clamp01} from '../lib';

/** Labels + leader lines pinging on the exact spoken term.
 *  Anime.js eases (outBack) frame-driven, deterministic. No cards/tiles/ring. */
type Label = {t: number; until: number; text: string; sub?: string; color: string; big?: boolean};
const LABELS: Label[] = [
  {t: 1.09, until: 4.65, text: 'MUSCLE = LONGEVITY ORGAN', color: COLORS.muscle},
  {t: 6.59, until: 8.15, text: 'GRIP > BLOOD PRESSURE', sub: 'predicted death better', color: COLORS.muscle},
  {t: 8.25, until: 10.2, text: '5 DAILY HABITS', sub: 'protect it', color: '#FFFFFF'},
  {t: 10.93, until: 15.3, text: '1 · STRENGTH 2–3×/WEEK', color: COLORS.muscle},
  {t: 15.45, until: 17.7, text: '−15% MORTALITY', sub: 'linked · any resistance training', color: COLORS.muscle, big: true},
  {t: 18.84, until: 24.65, text: '2 · 7–9K STEPS + ZONE-2', color: COLORS.heart},
  {t: 24.80, until: 28.1, text: '−47% MORTALITY', sub: 'linked · 7,000 vs 2,000 steps', color: COLORS.heart, big: true},
  {t: 29.56, until: 34.8, text: '3 · PROTEIN 1.6g/kg', sub: 'per kilo of body weight daily', color: COLORS.protein},
  {t: 34.96, until: 36.1, text: 'PLATEAU', sub: 'gains beyond 1.6 mostly flatten', color: COLORS.protein, big: true},
  {t: 37.30, until: 39.7, text: '4 · SLEEP 7–9H', color: COLORS.brain},
  {t: 39.86, until: 43.25, text: 'BRAIN REPAIR', sub: 'deep sleep clears waste, locks memory', color: COLORS.brain},
  {t: 43.40, until: 45.6, text: '+12% MORTALITY', sub: 'linked · under 6 hours', color: COLORS.brain, big: true},
  {t: 47.67, until: 53.9, text: '5 · MEDITERRANEAN', sub: '25–29g fiber daily', color: COLORS.food},
  {t: 54.02, until: 58.05, text: 'STACK THEM DAILY', sub: 'strong muscle · strong heart · sharp brain', color: '#FFFFFF', big: true},
];
const CHIPS = [
  {t: 50.24, text: 'VEGETABLES'}, {t: 51.00, text: 'BEANS'}, {t: 51.64, text: 'WHOLE GRAINS'},
  {t: 52.50, text: 'OLIVE OIL'}, {t: 53.20, text: 'FISH'},
];

const ease = () => ((eases as any).outBack ? (eases as any).outBack(1.9) : (p: number) => p);

export const Labels: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const outBack = ease();
  const label = LABELS.find((l) => t >= l.t && t < l.until);
  const showChips = t >= CHIPS[0].t && t < 53.9;
  const followP = clamp01((t - 58.17) / 0.4);
  return (
    <>
      {label && (() => {
        const p = clamp01((t - label.t) / 0.34);
        const e = outBack(p);
        const fade = clamp01((label.until - t) / 0.25);
        const isCta = label.t >= 54;
        const top = isCta ? 330 : 1328;
        return (
          <div style={{position: 'absolute', inset: 0, zIndex: 16, pointerEvents: 'none', opacity: fade}}>
            {!isCta && (
              <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
                <line x1={540} y1={top - 6} x2={540} y2={top - 190 * clamp01(p * 1.4)}
                  stroke={label.color} strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" opacity={0.85} />
                <circle cx={540} cy={top - 196 * clamp01(p * 1.4)} r={7 + 5 * (1 - p)}
                  fill="none" stroke={label.color} strokeWidth={3} opacity={0.9} />
              </svg>
            )}
            <div style={{
              position: 'absolute', top, left: 0, width: 1080,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
              transform: `translateY(${(1 - e) * 44}px) scale(${0.72 + 0.28 * e})`,
              opacity: Math.min(1, p * 2),
            }}>
              <div style={{
                padding: label.big ? '18px 44px' : '15px 38px', borderRadius: 999,
                border: `2.5px solid ${label.color}`,
                backgroundColor: 'rgba(8,10,14,0.88)',
                color: '#FFFFFF', fontFamily: 'Inter, sans-serif',
                fontSize: label.big ? 62 : 47, fontWeight: 800, letterSpacing: 0.6,
                whiteSpace: 'nowrap', boxShadow: `0 14px 40px rgba(0,0,0,0.55), 0 0 26px ${label.color}55`,
              }}>{label.text}</div>
              {label.sub && (
                <div style={{
                  fontFamily: 'Inter, sans-serif', fontSize: 31, fontWeight: 600,
                  color: '#C9CED6', letterSpacing: 0.4, textShadow: '0 2px 14px rgba(0,0,0,0.9)',
                }}>{label.sub}</div>
              )}
            </div>
          </div>
        );
      })()}
      {showChips && (
        <div style={{
          position: 'absolute', top: 1510, left: 0, width: 1080, zIndex: 16,
          display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap',
          padding: '0 60px', boxSizing: 'border-box', pointerEvents: 'none',
        }}>
          {CHIPS.map((c) => {
            const p = clamp01((t - c.t) / 0.4);
            if (p <= 0) return null;
            const e = outBack(p);
            return (
              <div key={c.text} style={{
                opacity: Math.min(1, p * 1.8),
                transform: `translateY(${(1 - e) * 40}px) scale(${0.7 + 0.3 * e})`,
                padding: '12px 28px', borderRadius: 999,
                border: `2px solid ${COLORS.food}99`, backgroundColor: 'rgba(10,16,12,0.92)',
                color: '#FFFFFF', fontFamily: 'Inter, sans-serif', fontSize: 34, fontWeight: 700,
                letterSpacing: 0.4, whiteSpace: 'nowrap',
              }}>{c.text}</div>
            );
          })}
        </div>
      )}
      {followP > 0 && (
        <div style={{
          position: 'absolute', top: 1060, left: 0, width: 1080, zIndex: 16,
          display: 'flex', justifyContent: 'center', pointerEvents: 'none',
        }}>
          <div style={{
            opacity: Math.min(1, followP * 1.8),
            transform: `translateY(${(1 - outBack(followP)) * 54}px) scale(${0.75 + 0.25 * outBack(followP)})`,
            display: 'flex', alignItems: 'center', gap: 18,
            padding: '22px 52px', borderRadius: 999, backgroundColor: '#22C55E',
            boxShadow: '0 18px 50px rgba(34,197,94,0.45)',
          }}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none">
              <path d="M12 5v14M5 12h14" stroke="#052E16" strokeWidth="3.2" strokeLinecap="round" />
            </svg>
            <span style={{
              fontFamily: 'Inter, sans-serif', fontSize: 46, fontWeight: 800,
              letterSpacing: 1, color: '#052E16', whiteSpace: 'nowrap',
            }}>FOLLOW FOR THE NEXT SYSTEM</span>
          </div>
        </div>
      )}
    </>
  );
};
