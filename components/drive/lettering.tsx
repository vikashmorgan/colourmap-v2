/*
 * Space Race's lettering (docs/specs/drive-design-language.md, "Type"): the Sky Maps title, a heavy
 * warm-cream script that glows like a lamp and slowly breathes (asked 2026-12-24: "use the typo of
 * sky maps with the light effect"). Names and titles use it; Righteous, its companion in Sky Maps,
 * takes the small labels. The fonts load in app/layout.tsx.
 */

import type { CSSProperties } from 'react';

export const GAME_NAME = 'Space Race';

/** The warm light the letters are made of. */
export const GLOW = '#ffe2b4';

const face = 'var(--font-glow), Georgia, serif';
export const labelFace = 'var(--font-groovy), Georgia, serif';

/** A title in lit letters. `far` adds a dark edge, for letters standing over the live game. */
export function lit(fontSize: CSSProperties['fontSize'], far = false): CSSProperties {
  return {
    fontFamily: face,
    fontWeight: 400,
    fontSize,
    lineHeight: 1.15,
    letterSpacing: '0.01em',
    color: GLOW,
    textShadow: `0 0 10px rgba(255,214,160,0.55), 0 0 32px rgba(255,176,96,0.38)${
      far ? ', 0 2px 14px rgba(0,0,0,0.7)' : ''
    }`,
  };
}

/** The same letters with the lamp turned down: a choice that is not the current one. */
export function unlit(fontSize: CSSProperties['fontSize']): CSSProperties {
  return { ...lit(fontSize), color: 'rgba(255,226,180,0.6)', textShadow: 'none' };
}

/** The game's name with the Sky Maps star before it, both breathing slowly. */
export function GameName({ fontSize }: { fontSize: CSSProperties['fontSize'] }) {
  return (
    <div
      className="game-name"
      style={{
        ...lit(fontSize, true),
        display: 'flex',
        alignItems: 'center',
        gap: '0.22em',
        whiteSpace: 'nowrap',
      }}
    >
      <style>{`
        @keyframes gn-glow { 50% { text-shadow: 0 0 16px rgba(255,214,160,.75), 0 0 52px rgba(255,176,96,.5), 0 2px 14px rgba(0,0,0,.7) } }
        @keyframes gn-star { 50% { transform: scale(.88); opacity: .85 } }
        .game-name { animation: gn-glow 7s ease-in-out infinite }
        .game-name svg { animation: gn-star 6s ease-in-out infinite; filter: drop-shadow(0 0 6px #ffd27a) drop-shadow(0 0 16px rgba(255,160,70,.8)) }
        @media (prefers-reduced-motion: reduce) { .game-name, .game-name svg { animation: none } }
      `}</style>
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        style={{ width: '0.5em', height: '0.5em', flex: 'none', fill: '#fff1cc' }}
      >
        <path d="M12 1C12.9 8.6 15.4 11.1 23 12 15.4 12.9 12.9 15.4 12 23 11.1 15.4 8.6 12.9 1 12 8.6 11.1 11.1 8.6 12 1z" />
      </svg>
      {GAME_NAME}
    </div>
  );
}
