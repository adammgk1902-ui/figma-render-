import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import {COLORS, FPS, Word, clamp01} from '../lib';

type Chunk = {words: Word[]; start: number; end: number};

/** Group words into 1-4 word chunks, breaking on punctuation. */
const chunkWords = (words: Word[]): Chunk[] => {
  const chunks: Chunk[] = [];
  let cur: Word[] = [];
  for (const w of words) {
    cur.push(w);
    const endsClause = /[.,:;!?]$/.test(w.text);
    if (cur.length >= 4 || endsClause) {
      chunks.push({words: cur, start: cur[0].start, end: w.end});
      cur = [];
    }
  }
  if (cur.length) chunks.push({words: cur, start: cur[0].start, end: cur[cur.length - 1].end});
  return chunks;
};

const Handle: React.FC<{style: React.CSSProperties}> = ({style}) => (
  <div
    style={{
      position: 'absolute',
      width: 9,
      height: 9,
      backgroundColor: COLORS.select,
      ...style,
    }}
  />
);

/**
 * Top-zone word-locked captions. Active word sits in a design-tool
 * selection box (#4A72B0 stroke + four square corner handles) that
 * snaps word to word on exact timestamps.
 */
export const Captions: React.FC<{words: Word[]}> = ({words}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const chunks = useMemo(() => chunkWords(words), [words]);

  // current chunk: last chunk that has started (holds through gaps)
  let chunk = chunks[0];
  for (const c of chunks) {
    if (t >= c.start - 0.04) chunk = c;
    else break;
  }
  if (!chunk || t < chunks[0].start - 0.04) return null;

  const activeIdx = chunk.words.findIndex((w) => t >= w.start && t < w.end);
  // in a gap inside the chunk, keep the most recent word boxed
  let boxedIdx = activeIdx;
  if (boxedIdx === -1) {
    boxedIdx = 0;
    chunk.words.forEach((w, i) => {
      if (t >= w.start) boxedIdx = i;
    });
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 87,
        left: 0,
        width: 1080,
        display: 'flex',
        justifyContent: 'center',
        zIndex: 30,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          columnGap: 21,
          rowGap: 15,
          maxWidth: 960,
          fontFamily: 'Inter, sans-serif',
          fontSize: 70,
          lineHeight: 1.15,
          letterSpacing: -0.5,
        }}
      >
        {chunk.words.map((w, i) => {
          const isActive = i === boxedIdx;
          const spoken = t >= w.end;
          // 50ms snap-in scale on the selection box
          const snap = isActive ? 1 + 0.07 * (1 - clamp01((t - w.start) / 0.05)) : 1;
          return (
            <span
              key={i}
              style={{
                position: 'relative',
                padding: '2px 14px',
                fontWeight: isActive ? 800 : 600,
                color: isActive ? COLORS.text : spoken ? '#8b929e' : '#c9ced6',
                border: isActive ? `3px solid ${COLORS.select}` : '3px solid transparent',
                transform: `scale(${snap})`,
              }}
            >
              {w.text.replace(/[.,:;]$/, '')}
              {isActive && (
                <>
                  <Handle style={{top: -6, left: -6}} />
                  <Handle style={{top: -6, right: -6}} />
                  <Handle style={{bottom: -6, left: -6}} />
                  <Handle style={{bottom: -6, right: -6}} />
                </>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
};
