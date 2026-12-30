'use client';

/**
 * What you see while a place is made (docs/specs/drive-waiting.md): the halo of the main menu as
 * an atom of neon, turning in 3D. Only turns and fades are animated, which the browser does by itself
 * even while the page is busy building, so it never stands still.
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { labelFace } from '@/components/drive/lettering';

/** How long it takes to thin away once the place is there (ms). */
const FADE = 500;

/** The three ways round: how each path is tipped, how long a turn takes, where it starts (s). */
const PATHS = [
  { tip: 'rotateZ(0deg) rotateX(74deg)', lap: 2.6, from: 0 },
  { tip: 'rotateZ(60deg) rotateX(74deg)', lap: 3.4, from: -1.1 },
  { tip: 'rotateZ(-60deg) rotateX(74deg)', lap: 4.2, from: -2.3 },
];

/* Until the place is there, what belongs to playing it stays away; the way back does not. */
const CSS = `
  .aw { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 32px; overflow: hidden; background: #0b0504; color: #F5ECDC; font-family: ${labelFace}; transition: opacity ${FADE}ms ease-out }
  .aw-screen { position: fixed; z-index: 1400 }
  .aw-gone { opacity: 0; pointer-events: none }
  .aw-atom { --s: clamp(168px, 30vmin, 264px); position: relative; width: var(--s); height: var(--s); perspective: calc(var(--s) * 3.2) }
  .aw-atom * { position: absolute; box-sizing: border-box; border-radius: 50% }
  .aw-air { inset: -45%; background: radial-gradient(closest-side, rgba(255,120,32,.3), rgba(255,120,32,.1) 55%, rgba(255,120,32,0)); animation: aw-breathe 3.2s ease-in-out infinite }
  .aw-halo, .aw-turn, .aw-path, .aw-lap { inset: 0; transform-style: preserve-3d }
  .aw-turn { animation: aw-turn 11s linear infinite }
  .aw-halo { animation: aw-sway 5.5s ease-in-out infinite alternate }
  .aw-halo b { inset: 0; border: 4px solid #ffe0bc; box-shadow: 0 0 6px 1px #ff9a3c, 0 0 22px 3px rgba(255,122,30,.75), inset 0 0 6px 1px #ff9a3c, inset 0 0 22px 3px rgba(255,122,30,.55) }
  .aw-halo b + b { box-shadow: none; transform: translateZ(2px) }
  .aw-halo b + b + b { transform: translateZ(-2px) }
  .aw-path b { inset: 7%; border: 2px solid #ffae62; opacity: .85; box-shadow: 0 0 14px 2px rgba(255,122,30,.6), inset 0 0 14px 2px rgba(255,122,30,.45) }
  .aw-path b + b { box-shadow: none; transform: translateZ(1px) }
  .aw-path b + b + b { transform: translateZ(-1px) }
  .aw-lap { inset: 7%; animation: aw-lap linear infinite }
  .aw-lap i { left: 50%; top: 0; width: 48px; height: 48px; margin: -23px -24px; background: radial-gradient(closest-side, #fff6ee 22%, #ffb066 30%, rgba(255,120,32,.55) 40%, rgba(255,120,32,0)) }
  .aw-lap i + i { transform: rotateX(90deg) }
  .aw-lap i + i + i { transform: rotateY(90deg) }
  .aw-heart { inset: 40%; background: radial-gradient(circle at 38% 34%, #fff6ee, #ffb469 34%, #f07a1c 72%, #8a3d0c); box-shadow: 0 0 18px 4px #ff8a2c, 0 0 56px 16px rgba(255,122,30,.55) }
  .aw:not(.aw-screen, .aw-gone) ~ :not(header, aside) { visibility: hidden }
  .aw p { margin: 0; padding: 0 24px; font-size: 20px; line-height: 1.5; text-align: center }
  @keyframes aw-turn { from { transform: rotateX(-14deg) rotateY(0) } to { transform: rotateX(-14deg) rotateY(360deg) } }
  @keyframes aw-sway { from { transform: rotateX(-10deg) rotateY(-42deg) } to { transform: rotateX(10deg) rotateY(42deg) } }
  @keyframes aw-lap { from { transform: rotateZ(0) } to { transform: rotateZ(360deg) } }
  @keyframes aw-breathe { 0%, 100% { opacity: .5 } 50% { opacity: 1 } }
  @media (prefers-reduced-motion: reduce) { .aw-halo { animation: none; transform: rotateY(-24deg) } .aw-turn { animation: none; transform: rotateX(-14deg) rotateY(-24deg) } .aw-lap { animation: none; transform: rotateZ(40deg) } .aw { transition: none } }
`;

/** A tube of neon: three rings close together, so there is something to see from the side too. */
const Ring = () => (
  <>
    <b />
    <b />
    <b />
  </>
);

export default function AtomWait({
  line,
  done = false,
  screen = false,
}: {
  /** What is being waited for, in a few words. */
  line: string;
  /** The place is there: the atom thins away over it. */
  done?: boolean;
  /** Over the whole screen, whatever it stands in. */
  screen?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  // One that has nothing to wait for from the start is never seen.
  const [gone, setGone] = useState(done);

  // Every atom of the page turns by the page's one clock: the one in the menu and the one in the
  // place it opens are the same atom, with no jump between them.
  useLayoutEffect(() => {
    for (const a of box.current?.getAnimations?.({ subtree: true }) ?? [])
      if (!('transitionProperty' in a)) a.startTime = 0;
  }, []);

  useEffect(() => {
    if (!done) {
      setGone(false);
      return;
    }
    const id = setTimeout(() => setGone(true), FADE);
    return () => clearTimeout(id);
  }, [done]);

  if (done && gone) return null;
  return (
    <div
      ref={box}
      data-testid="atom"
      className={`aw${screen ? ' aw-screen' : ''}${done ? ' aw-gone' : ''}`}
    >
      <style>{CSS}</style>
      <div aria-hidden className="aw-atom">
        <span className="aw-air" />
        <span className="aw-halo">
          <Ring />
        </span>
        <span className="aw-turn">
          {PATHS.map(({ tip, lap, from }) => (
            <span key={tip} className="aw-path" style={{ transform: tip }}>
              <Ring />
              <span
                className="aw-lap"
                style={{ animationDuration: `${lap}s`, animationDelay: `${from}s` }}
              >
                <i />
                <i />
                <i />
              </span>
            </span>
          ))}
        </span>
        <span className="aw-heart" />
      </div>
      {!done && <p role="status">{line}</p>}
    </div>
  );
}
