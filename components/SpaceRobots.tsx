'use client';

/**
 * The main menu of the game (docs/specs/drive-main-menu.md): the red halo over Mars, and two
 * choices, the story and free roam. Free roam opens the places, one picture each.
 */

import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { labelFace, lit } from '@/components/drive/lettering';
import WaitLink from '@/components/WaitLink';
import { FIGHTS_HREF } from '@/lib/art/fights';
import { ROAM_RIDES, ROAM_SPOTS, type RoamRide, roamHref } from '@/lib/art/free-roam';
import {
  doorFrom,
  GAME,
  MENU_HREF,
  PLACES,
  type Place,
  RACES,
  ROAM_HREF,
  STORY_HREF,
} from '@/lib/art/space-robots';
import { STEP_NAMES } from '@/lib/art/story';
import { loadStory, meetStory, type StorySave } from '@/lib/story-save';

/*
 * The picture always covers the screen, and the frame round it has the picture's own shape, so the
 * name can stand in the planet and the glow on the ring at any size of screen.
 */
const CSS = `
  .sr { position: fixed; inset: 0; z-index: 1300; container-type: size; overflow: hidden; background: #0b0504; color: #F5ECDC; font-family: ${labelFace} }
  .sr a { color: inherit; text-decoration: none; touch-action: manipulation }
  .sr a:focus-visible { outline: 2px solid #ffe2b4; outline-offset: 4px }
  .sr-frame { position: absolute; --h: max(100cqh, 56.25cqw); height: var(--h); width: calc(var(--h) * 16 / 9); right: 0; top: calc((100cqh - var(--h)) * .25); --x: 69.7%; --y: 41.7%; --r: calc(var(--h) * .378) }
  .sr-frame img { display: block; width: 100%; height: 100% }
  .sr-glow { position: absolute; left: var(--x); top: var(--y); width: calc(var(--r) * 2.8); height: calc(var(--r) * 2.8); transform: translate(-50%, -50%);
    background: radial-gradient(closest-side, rgba(255,50,64,0) 54%, rgba(255,60,70,.36) 69%, rgba(255,50,64,.32) 74%, rgba(255,44,60,0) 100%);
    mask-image: linear-gradient(#000 68%, transparent 79%); mix-blend-mode: screen; animation: sr-breathe 8s ease-in-out infinite }
  .sr-name { position: absolute; left: var(--x); top: calc(var(--y) - var(--r) * .12); transform: translate(-50%, -50%); margin: 0; text-align: center }
  .sr-choices { position: absolute; display: grid; gap: 16px; left: max(24px, 4cqw, env(safe-area-inset-left)); top: 50%; transform: translateY(-50%); width: clamp(240px, 26cqw, 320px) }
  .sr-choice { display: grid; justify-items: center; gap: 4px; padding: 16px 24px; border-radius: 999px; text-align: center; font-size: 24px; line-height: 1.2; border: 1px solid rgba(255,226,180,.5); background: rgba(20,8,6,.72); transition: background 200ms ease-out, border-color 200ms ease-out }
  .sr-choice:hover { border-color: #ffe2b4 }
  .sr-choice small { font-size: 14px }
  .sr .sr-main { background: #f2ac3a; border-color: #f2ac3a; color: #5C3018 }
  .sr .sr-main:hover { background: #ffc35c }
  .sr-quiet { justify-self: center; padding: 12px 16px; font-size: 14px; text-shadow: 0 1px 6px #000 }
  .sr-quiet:hover { text-decoration: underline }
  @keyframes sr-breathe { 0%, 100% { opacity: .25 } 50% { opacity: 1 } }
  @media (orientation: portrait) {
    .sr-frame { --h: max(100cqh, 216.41cqw); width: calc(var(--h) * 1170 / 2532); right: auto; left: 50%; transform: translateX(-50%); top: 0; --x: 50%; --y: 33.5%; --r: calc(var(--h) * .2093) }
    .sr-choices { left: 50%; top: auto; bottom: calc(24px + env(safe-area-inset-bottom)); transform: translateX(-50%); width: min(360px, 100cqw - 48px) }
  }
  @media (orientation: landscape) and (max-height: 440px) { .sr-choice { padding: 12px 24px; font-size: 20px } .sr-choices { gap: 12px } }
  @media (prefers-reduced-motion: reduce) { .sr-glow { animation: none; opacity: .6 } }

  .sr-roam { position: absolute; inset: 0; display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 16px; padding: calc(16px + env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); overflow-y: auto; touch-action: pan-y }
  .sr-top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px }
  .sr-top h1 { margin: 0 auto 0 0 }
  .sr-pill { padding: 12px 16px; border: 1px solid rgba(255,226,180,.4); border-radius: 999px; font-size: 14px; background: rgba(20,8,6,.6) }
  .sr button.sr-pill, .sr button.sr-place { font-family: inherit; color: inherit; cursor: pointer; touch-action: manipulation }
  .sr button.sr-place { width: 100%; border: 0; background: none; text-align: left }
  .sr button:focus-visible { outline: 2px solid #ffe2b4; outline-offset: 4px }
  .sr-line { font-size: 14px }
  @media (max-width: 640px), (max-height: 480px) { .sr-line { display: none } }
  .sr-chosen { display: flex; align-items: center; gap: 8px; font-size: 14px }
  .sr-chosen img { width: 56px; height: 40px; object-fit: cover; border-radius: 8px }
  .sr-pill:hover { border-color: #ffe2b4 }
  .sr-places { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(116px, 1fr) }
  .sr-two { grid-template-columns: repeat(2, minmax(0, 1fr)) }
  .sr-place { position: relative; display: grid; align-content: end; gap: 4px; height: 100%; padding: 12px 16px; border-radius: 16px; overflow: hidden }
  .sr .sr-place:focus-visible { outline-offset: -4px }
  .sr-place img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 600ms ease-out }
  .sr-place::after { content: ''; position: absolute; inset: 30% 0 0; background: linear-gradient(rgba(11,5,4,0), rgba(11,5,4,.9)) }
  .sr-place span { position: relative; z-index: 1 }
  .sr-place:hover img, .sr-place:focus-visible img { transform: scale(1.04) }
  @media (orientation: landscape) and (max-height: 440px) { .sr-places { grid-auto-rows: minmax(104px, 1fr) } }
  @media (orientation: portrait) { .sr-places { grid-template-columns: repeat(2, minmax(0, 1fr)) } .sr-places li:last-child:nth-child(odd) { grid-column: 1 / -1 } .sr-places.sr-two { grid-template-columns: 1fr } .sr-top h1 { flex-basis: 100% } }
  @media (prefers-reduced-motion: reduce) { .sr-place img { transition: none } }
`;

/** Arrow keys go from door to door; Enter opens the one you are on, as on any link. */
function arrows(e: KeyboardEvent<HTMLElement>) {
  const doors = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-door]')];
  if (!doors.length) return;
  const row = doors[0].getBoundingClientRect().top;
  const columns = doors.filter((d) => d.getBoundingClientRect().top === row).length;
  const inRows = e.currentTarget.dataset.rows !== undefined;
  const at = doors.indexOf(document.activeElement as HTMLElement);
  const to = doorFrom(at, e.key, doors.length, inRows ? columns : 1);
  if (to === null) return;
  e.preventDefault();
  doors[to].focus();
}

export default function SpaceRobots() {
  const [save, setSave] = useState<StorySave | null>(null);
  const page = useRef<HTMLElement>(null);

  useEffect(() => {
    let gone = false;
    // On a computer the arrow keys work at once.
    page.current?.focus();
    setSave(loadStory());
    void meetStory().then((met) => {
      if (!gone) setSave(met.save);
    });
    return () => {
      gone = true;
    };
  }, []);

  return (
    <main ref={page} className="sr" tabIndex={-1} onKeyDown={arrows} style={{ outline: 'none' }}>
      <style>{CSS}</style>
      <div className="sr-frame">
        <picture>
          <source media="(orientation: portrait)" srcSet="/space-robots/red-halo-tall.webp" />
          <img src="/space-robots/red-halo-wide.webp" alt="" fetchPriority="high" />
        </picture>
        <div aria-hidden className="sr-glow" />
        <h1 className="sr-name" style={lit('calc(var(--r) * .32)', true)}>
          Space <br />
          Robots
        </h1>
      </div>
      <nav aria-label={GAME} className="sr-choices">
        <WaitLink href={STORY_HREF} line="The story" data-door className="sr-choice sr-main">
          {save ? 'Continue the story ' : 'Story mode'}
          {save && <small>{STEP_NAMES[save.step]}</small>}
        </WaitLink>
        <WaitLink href={ROAM_HREF} line="Free roam" data-door className="sr-choice">
          Free roam
        </WaitLink>
        <WaitLink href="/story" line="The story" data-door className="sr-quiet">
          {save ? 'Start over or sign in' : 'Sign in'}
        </WaitLink>
      </nav>
    </main>
  );
}

type Step = 'ride' | 'spot' | 'places' | 'races';
const TITLES: Record<Step, string> = {
  ride: 'Choose your ride',
  spot: 'Choose where you start',
  places: 'Other places',
  races: 'Race on Mars',
};

/** Free roam: what you ride, then where on Mars you start (docs/specs/drive-free-roam.md). */
export function Roam() {
  const page = useRef<HTMLElement>(null);
  const [step, setStep] = useState<Step>('ride');
  const [on, setOn] = useState<RoamRide>('bike');
  const ride = ROAM_RIDES.find((r) => r.id === on) as (typeof ROAM_RIDES)[number];
  // Back from choosing what to race on, you are at the races again.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('show') === 'races') setStep('races');
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each step starts at its top, ready for the arrow keys
  useEffect(() => page.current?.focus(), [step]);
  return (
    <main
      ref={page}
      className="sr"
      tabIndex={-1}
      data-rows=""
      onKeyDown={arrows}
      style={{ outline: 'none' }}
    >
      <style>{CSS}</style>
      <div className="sr-roam">
        <header className="sr-top">
          <h1 style={lit(32)}>{TITLES[step]}</h1>
          {step === 'ride' ? (
            <>
              <WaitLink href="/robot-builder" line="Your robot" className="sr-pill">
                Your robot
              </WaitLink>
              <button type="button" className="sr-pill" onClick={() => setStep('races')}>
                Races
              </button>
              <button type="button" className="sr-pill" onClick={() => setStep('places')}>
                Other places
              </button>
              <WaitLink href={FIGHTS_HREF} line="Fights" className="sr-pill">
                Fights
              </WaitLink>
              <WaitLink href={MENU_HREF} line="Main menu" className="sr-pill">
                Main menu
              </WaitLink>
            </>
          ) : (
            <>
              {step === 'spot' && (
                <span className="sr-chosen">
                  <img src={ride.picture} alt="" />
                  {ride.name}
                </span>
              )}
              <button type="button" className="sr-pill" onClick={() => setStep('ride')}>
                {step === 'spot' ? 'Change ride' : 'Back'}
              </button>
            </>
          )}
        </header>
        <ul className={step === 'races' ? 'sr-places sr-two' : 'sr-places'} key={step}>
          {step === 'ride' &&
            ROAM_RIDES.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  data-door
                  className="sr-place"
                  aria-label={`${r.name}: ${r.line}`}
                  onClick={() => {
                    setOn(r.id);
                    setStep('spot');
                  }}
                >
                  <Face {...r} />
                </button>
              </li>
            ))}
          {step === 'spot' &&
            ROAM_SPOTS.map((s) => (
              <li key={s.id}>
                <Door place={{ ...s, href: roamHref(on, s.id) }} />
              </li>
            ))}
          {step === 'places' &&
            PLACES.map((p) => (
              <li key={p.href}>
                <Door place={p} />
              </li>
            ))}
          {step === 'races' &&
            RACES.map((p) => (
              <li key={p.href}>
                <Door place={p} />
              </li>
            ))}
        </ul>
      </div>
    </main>
  );
}

function Face({ picture, name, line }: Pick<Place, 'picture' | 'name' | 'line'>) {
  return (
    <>
      <img src={picture} alt="" />
      <span style={lit('clamp(20px, 1.8vw, 32px)', true)}>{name}</span>
      <span className="sr-line">{line}</span>
    </>
  );
}

function Door({ place }: { place: Place }) {
  return (
    // Each place is a whole 3D game: it loads when you go for its door, not while you look.
    <WaitLink
      href={place.href}
      line={place.name}
      data-door
      className="sr-place"
      aria-label={`${place.name}: ${place.line}`}
    >
      <Face {...place} />
    </WaitLink>
  );
}
