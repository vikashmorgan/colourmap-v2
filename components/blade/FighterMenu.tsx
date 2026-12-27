'use client';

/**
 * Who you fight as (docs/specs/drive-blade.md, "Who you fight as"): a picture each, in the same look as
 * the places after it. Yours comes first, drawn from the robot you built.
 */

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { lit } from '@/components/drive/lettering';
import { FIGHTERS, type FighterId } from '@/lib/art/blade-fighters';
import { DEFAULT_BUILD } from '@/lib/art/robot-build';
import { loadRobot } from '@/lib/my-robot';
import { arrows, MENU_CSS } from './PlaceMenu';

const CSS = `
  .pm.fm { grid-template-rows: auto minmax(min-content, 1fr) auto }
  /* Close on the head and the chest: they are what tells one robot from another. */
  .pm.fm img { object-position: 50% 24%; transform-origin: 54% 42%; transform: scale(1.45); filter: brightness(1.3) }
  .pm.fm button:hover img, .pm.fm button:focus-visible img { transform: scale(1.52) }
  .fm button[aria-pressed='true']::before { content: ''; position: absolute; inset: 0; z-index: 2; border-radius: 16px; box-shadow: inset 0 0 0 2px rgba(255,226,180,.7); pointer-events: none }
  .fm a { justify-self: center; padding: 12px 24px; border: 1px solid rgba(255,226,180,.4); border-radius: 999px; font-size: 16px; color: inherit; text-decoration: none; background: rgba(20,8,6,.6) }
  .fm a:hover { border-color: #ffe2b4 }
  .fm a:focus-visible { outline: 2px solid #ffe2b4; outline-offset: 4px }
`;

/** `last`: the one you fought as before; it is the one marked. */
export function FighterMenu({
  last,
  onPick,
}: {
  last: FighterId;
  onPick: (id: FighterId) => void;
}) {
  const menu = useRef<HTMLElement>(null);
  const [mine, setMine] = useState('/blade/fighters/mine.webp');

  useEffect(() => {
    menu.current?.focus();
    // Nothing built yet: the yellow robot's picture is already there.
    if (JSON.stringify(loadRobot()) === JSON.stringify(DEFAULT_BUILD)) return;
    let gone = false;
    import('@/components/blade/portrait')
      .then(({ portraitOf }) => {
        const phone = window.matchMedia?.('(pointer: coarse)').matches ?? false;
        if (!gone) setMine(portraitOf('mine', !phone));
      })
      .catch((err) => console.error('Your robot could not be drawn', err));
    return () => {
      gone = true;
    };
  }, []);

  return (
    <section
      ref={menu}
      aria-label="Who fights"
      className="pm fm"
      tabIndex={-1}
      onKeyDown={arrows}
      style={{ outline: 'none' }}
    >
      <style>{MENU_CSS + CSS}</style>
      <h1 style={lit('clamp(22px, 6vw, 32px)')}>Choose your robot</h1>
      <ul>
        {FIGHTERS.map(({ id, name, about }) => (
          <li key={id}>
            <button
              type="button"
              aria-label={`${name}. ${about}`}
              aria-pressed={id === last}
              onClick={() => onPick(id)}
            >
              <img src={id === 'mine' ? mine : `/blade/fighters/${id}.webp`} alt="" />
              <span style={lit('clamp(18px, 1.8vw, 32px)', true)}>
                {name.replace(/^The (.)/, (_, first) => first.toUpperCase())}
              </span>
              <small>{about}</small>
            </button>
          </li>
        ))}
      </ul>
      <Link href="/robot-builder" prefetch={false}>
        Build another robot
      </Link>
    </section>
  );
}
