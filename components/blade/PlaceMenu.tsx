'use client';

/**
 * Where to fight (docs/specs/drive-blade.md, "Where you fight"): every place with its own picture, its
 * name and what a full Force does there. In the look of the main menu's free roam page. The pictures
 * are taken in the places themselves, two fighters before the best view.
 */

import { type KeyboardEvent, useEffect, useRef } from 'react';
import { labelFace, lit } from '@/components/drive/lettering';
import { PLACES, type PlaceId } from '@/lib/art/blade-places';

/** The look of both menus before a fight: this one, and who you fight as (FighterMenu.tsx). */
export const MENU_CSS = `
  .pm { position: absolute; inset: 0; z-index: 1; display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 16px; overflow-y: auto; touch-action: pan-y; background: #0b0504; color: #F5ECDC; font-family: ${labelFace};
    padding: calc(16px + env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)) }
  .pm h1 { margin: 0; min-height: 48px; padding-right: 80px; display: flex; align-items: center }
  .pm ul { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(148px, 1fr) }
  .pm button { position: relative; display: grid; align-content: end; gap: 4px; width: 100%; height: 100%; padding: 12px 16px; border: 0; border-radius: 16px; overflow: hidden; background: #1a0b08; color: inherit; font: inherit; text-align: left; cursor: pointer; touch-action: manipulation }
  .pm button:focus-visible { outline: 2px solid #ffe2b4; outline-offset: -4px }
  .pm img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 600ms ease-out }
  .pm button::after { content: ''; position: absolute; inset: 40% 0 0; background: linear-gradient(rgba(11,5,4,0), rgba(11,5,4,.88) 62%) }
  .pm span { position: relative; z-index: 1 }
  .pm small { position: relative; z-index: 1; font-size: 14px; line-height: 1.3 }
  .pm button:hover img, .pm button:focus-visible img { transform: scale(1.04) }
  @media (orientation: portrait) {
    /* The words stand under the two fighters, not over them. */
    .pm ul { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: minmax(196px, 1fr) }
    .pm button { padding: 8px 12px 12px }
    .pm img { height: 72% }
    .pm button::after { inset: 44% 0 0; background: linear-gradient(rgba(26,11,8,0), #1a0b08 62%) }
  }
  @media (prefers-reduced-motion: reduce) { .pm img { transition: none } }
`;

/** Arrow keys go from picture to picture, along a row and from row to row. */
export function arrows(e: KeyboardEvent<HTMLElement>) {
  const all = [...e.currentTarget.querySelectorAll('button')];
  const top = all[0].getBoundingClientRect().top;
  const columns = all.filter((b) => b.getBoundingClientRect().top === top).length;
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[e.key];
  if (step === undefined) return;
  e.preventDefault();
  const at = all.indexOf(document.activeElement as HTMLButtonElement);
  all[at < 0 ? 0 : at + step]?.focus();
}

export function PlaceMenu({ onPick }: { onPick: (id: PlaceId) => void }) {
  const menu = useRef<HTMLElement>(null);
  // On a computer the arrow keys work at once.
  useEffect(() => menu.current?.focus(), []);
  return (
    <section
      ref={menu}
      aria-label="Where to fight"
      className="pm"
      tabIndex={-1}
      onKeyDown={arrows}
      style={{ outline: 'none' }}
    >
      <style>{MENU_CSS}</style>
      <h1 style={lit('clamp(22px, 6vw, 32px)')}>Choose your arena</h1>
      <ul>
        {PLACES.map((p) => (
          <li key={p.id}>
            <button type="button" aria-label={`${p.name}. ${p.power}`} onClick={() => onPick(p.id)}>
              <img src={p.picture} alt="" />
              <span style={lit('clamp(18px, 1.8vw, 32px)', true)}>
                {p.name.replace(/^The /, '')}
              </span>
              <small>{p.power}</small>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
