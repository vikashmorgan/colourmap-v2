'use client';

/**
 * Choose your ride: one picture each, over the game that waits behind it (docs/specs/drive-bike.md,
 * "Choose your ride"). Asked 2026-12-27: "at the start of the Mars rally, you choose your ride."
 */

import { useEffect, useRef } from 'react';

export interface RideCard<Id extends string> {
  id: Id;
  name: string;
  line: string;
  picture: string;
}

const CSS = `
  .rides { position: absolute; inset: 0; z-index: 6; overflow-y: auto; touch-action: pan-y; padding: calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom)); background: rgba(11,9,7,.95); color: #F5ECDC }
  .rides-in { display: grid; gap: 16px; width: min(1200px, 100%); min-height: 100%; margin: 0 auto; align-content: center }
  .rides-top { display: flex; align-items: center; justify-content: space-between; gap: 16px }
  .rides-top h2 { margin: 0; font-size: 24px; font-weight: 400; line-height: 1.2 }
  .rides-back { flex: none; border: 1px solid rgba(245,236,220,.35); border-radius: 999px; padding: 12px 24px; background: rgba(28,20,14,.55); color: #F5ECDC; font-family: inherit; font-size: 14px; cursor: pointer }
  .rides-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px }
  .rides-four { grid-template-columns: repeat(2, minmax(0, 1fr)) }
  @media (min-width: 1000px), (max-height: 520px) { .rides-four { grid-template-columns: repeat(4, minmax(0, 1fr)) } }
  @media (min-width: 1000px) { .rides-many { grid-template-columns: repeat(4, minmax(0, 1fr)) } }
  .ride { position: relative; display: grid; align-content: end; gap: 4px; aspect-ratio: 10 / 7; width: 100%; padding: 12px 16px; overflow: hidden; border: 1px solid rgba(245,236,220,.35); border-radius: 16px; background: #1c140e; color: #F5ECDC; font-family: inherit; text-align: left; cursor: pointer; touch-action: pan-y }
  .ride:hover, .ride[aria-pressed='true'] { border-color: #f2ac3a }
  .ride:focus-visible, .rides-back:focus-visible { outline: 2px solid #ffe2b4; outline-offset: 2px }
  .ride img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover }
  .ride::after { content: ''; position: absolute; inset: 30% 0 0; background: linear-gradient(rgba(11,5,4,0), rgba(11,5,4,.92)) }
  .ride span { position: relative; z-index: 1; font-size: 14px; line-height: 1.35 }
  .ride .ride-name { font-size: 20px; line-height: 1.2 }
  @media (orientation: portrait) and (max-width: 640px) { .rides-row { grid-template-columns: 1fr } .ride { aspect-ratio: 16 / 8 } .rides-in { align-content: start } }
`;

export default function RideChoice<Id extends string>({
  title,
  rides,
  on,
  back = 'Back',
  onPick,
  onBack,
}: {
  title: string;
  rides: RideCard<Id>[];
  /** The one you had, which is lit and first under your thumb. */
  on?: Id;
  back?: string;
  onPick: (id: Id) => void;
  onBack: () => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const leave = useRef(onBack);
  leave.current = onBack;
  useEffect(() => {
    const all = () => [...(row.current?.querySelectorAll('button') ?? [])];
    (row.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? all()[0])?.focus();
    // While you choose, no key reaches the game behind.
    const key = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      const list = all();
      const at = list.indexOf(document.activeElement as HTMLButtonElement);
      if (e.code === 'Escape') leave.current();
      else if (['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS'].includes(e.code))
        list[Math.min(list.length - 1, at + 1)]?.focus();
      else if (['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'].includes(e.code))
        list[Math.max(0, at - 1)]?.focus();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);
  return (
    <section className="rides" aria-label={title} data-testid="ride-choice">
      <style>{CSS}</style>
      <div className="rides-in">
        <div className="rides-top">
          <h2>{title}</h2>
          <button type="button" className="rides-back" onClick={onBack}>
            {back}
          </button>
        </div>
        <div
          ref={row}
          className={
            rides.length > 6
              ? 'rides-row rides-many'
              : rides.length === 4
                ? 'rides-row rides-four'
                : 'rides-row'
          }
        >
          {rides.map((r) => (
            <button
              key={r.id}
              type="button"
              className="ride"
              aria-pressed={r.id === on}
              onClick={() => onPick(r.id)}
            >
              <img src={r.picture} alt="" />
              <span className="ride-name">{r.name}</span>
              <span>{r.line}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
