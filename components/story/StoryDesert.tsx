'use client';

/** The desert of the story's opening (docs/specs/drive-story.md): the crash, the walk, the lizard men. */

import { useEffect, useRef, useState } from 'react';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { padOf } from '@/components/Mothership';
import { loadSpaceDesign } from '@/components/SpaceFlight';
import { SpaceSound } from '@/components/space/sound';
import { loadDesign, shipParts } from '@/lib/art/drive-design';
import { rideCue } from '@/lib/art/lizard-sound';
import { type Weapon, weaponName } from '@/lib/art/ride-saber';
import { STORY_SHIP_COLOUR } from '@/lib/art/space-paint';
import { type Answer, type DesertEvent, type Step, TALK } from '@/lib/art/story';
import { WEATHERS } from '@/lib/art/weather';
import { tap } from '@/lib/hooks/tap';
import { useHold } from '@/lib/hooks/use-hold';
import { meetRobot } from '@/lib/my-robot';
import { AMBER, Bar, fireLook, pill, Said, Stage, ThumbStick } from './hud';
import type { Score } from './score';
import type { StoryScene, StoryStatus } from './story-scene';

/** What the music does as the story goes on. */
export function follow(score: Score, e: DesertEvent) {
  if (e.type === 'film') {
    if (e.film === 'wake') score.play('waking');
    if (e.film === 'vista') score.play('wide');
    if (e.film === 'camp' || e.film === 'arrive') score.play('lights');
    if (e.film !== 'crash') score.roar(0);
    if (e.film === 'talk') score.danger(false);
  }
  if (e.type === 'rush') score.danger(true);
  if (e.type === 'step') {
    if (e.step === 'sand' || e.step === 'ambush' || e.step === 'camp') score.danger(false);
    // Picked up in the middle: the walk's music is simply there.
    if (e.step !== 'crash' && e.step !== 'walk' && !score.playing) score.play('walk');
  }
  if (e.type === 'lost') score.danger(false);
}

export default function StoryDesert({
  step,
  score,
  onStep,
  onAnswer,
  onEnd,
  onLeave,
}: {
  step: Step;
  score: Score;
  onStep: (step: Step) => void;
  onAnswer: (who: Answer) => void;
  onEnd: () => void;
  onLeave: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<StoryScene | null>(null);
  const [status, setStatus] = useState<StoryStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);
  const calls = useRef({ onStep, onAnswer, onEnd });
  calls.current = { onStep, onAnswer, onEnd };
  const first = useRef(step);

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const keys = new Set<string>();
    // Its effects only: the desert has its own score.
    const sound = new SpaceSound(undefined, undefined, undefined, false);
    const wake = () => {
      sound.start();
      score.start();
    };
    const steer = () => {
      const s = sceneRef.current;
      if (s) s.pad = { ...padOf(keys), fire: keys.has(' ') };
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!e.repeat && k === 'g') sceneRef.current?.swapGun();
      if (!e.repeat && k === 'enter') sceneRef.current?.skip();
      keys.add(k);
      steer();
    };
    const up = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
      steer();
    };
    const still = () => {
      keys.clear();
      steer();
    };
    const fit = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    // three.js is loaded only here, in the browser.
    // The robot you built may be newer in your account than on this device.
    Promise.all([import('./story-scene'), meetRobot()])
      .then(([{ StoryScene }]) => {
        if (gone) return;
        const scene = new StoryScene(canvas, {
          step: first.current,
          who: 'yellow',
          ship: { ...loadSpaceDesign(), colour: STORY_SHIP_COLOUR },
          parts: shipParts(
            loadDesign(
              window.localStorage,
              WEATHERS.map((w) => w.id),
            ),
          ),
        });
        sceneRef.current = scene;
        scene.onStory = setStatus;
        scene.onRoar = (k) => score.roar(k);
        scene.onHit = () => score.hit();
        scene.onAnswer = (who) => calls.current.onAnswer(who);
        scene.onTale = (e) => {
          follow(score, e);
          if (e.type !== 'step') return;
          if (e.step === 'tower') calls.current.onEnd();
          calls.current.onStep(e.step);
        };
        scene.onEvents = (events, ear) => {
          for (const e of events) {
            const cue = rideCue(e, ear);
            if (cue) sound.play(cue);
          }
        };
        return scene.ready.then(() => {
          if (gone) return;
          follow(score, { type: 'step', step: scene.tale.step });
          if (scene.tale.film) follow(score, { type: 'film', film: scene.tale.film.id });
          setStatus(scene.now());
        });
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    const wakes = ['pointerdown', 'keydown'] as const;
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', still);
    for (const w of wakes) window.addEventListener(w, wake);
    return () => {
      gone = true;
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      for (const w of wakes) window.removeEventListener(w, wake);
      sound.dispose();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [score]);

  const fire = useHold((on) => {
    const s = sceneRef.current;
    if (s) s.pad = { ...s.pad, fire: on };
  });
  const push = (x: number, y: number) => {
    const s = sceneRef.current;
    if (s) s.pad = { ...s.pad, x, y };
  };
  const film = status?.film ?? null;
  const play = status !== null && !film && !status.lost;

  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid="story-canvas"
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      <KeyMap game="story" />
      {!status && (
        <p
          role={failed ? 'alert' : 'status'}
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          {failed ? 'This needs WebGL, which this browser has turned off.' : 'Falling'}
        </p>
      )}
      {film && <Bars />}
      {status?.line && <Said {...status.line} film={film !== null} />}
      {play && (
        <header
          style={{
            position: 'absolute',
            top: 'calc(16px + env(safe-area-inset-top))',
            left: 16,
            right: 16,
            display: 'flex',
            justifyContent: 'space-between',
            gap: 16,
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'grid', justifyItems: 'start', gap: 12 }}>
            <Bar label="Life" value={status.life / 100} />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" {...tap(onLeave)} style={{ ...pill, padding: '8px 16px' }}>
                Leave
              </button>
              <KeysButton style={{ ...pill, padding: '8px 16px' }} />
            </div>
          </div>
          {status.goal && <Goal {...status.goal} />}
        </header>
      )}
      {play && <ThumbStick hint={touch} onPush={push} />}
      {play && <KeyLine game="story" />}
      {play && (
        <nav
          aria-label="Controls"
          onClickCapture={() => {
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
          }}
          style={{
            position: 'absolute',
            right: 16,
            bottom: 'calc(40px + env(safe-area-inset-bottom))',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 16,
          }}
        >
          <button
            type="button"
            aria-label={`Change weapon, now ${weaponName(status.gun as Weapon)}`}
            {...tap(() => sceneRef.current?.swapGun())}
            style={{ ...pill, minWidth: 144 }}
          >
            {weaponName(status.gun as Weapon)}
          </button>
          <button type="button" data-testid="fire" {...fire} style={fireLook}>
            Fire
          </button>
        </nav>
      )}
      {film && film !== 'talk' && (
        <button
          type="button"
          {...tap(() => sceneRef.current?.skip())}
          style={{
            ...pill,
            position: 'absolute',
            right: 16,
            bottom: 'calc(24px + env(safe-area-inset-bottom))',
          }}
        >
          Skip
        </button>
      )}
      {status?.asks && (
        <fieldset
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 'calc(24px + env(safe-area-inset-bottom))',
            margin: '0 auto',
            maxWidth: 400,
            display: 'grid',
            gap: 12,
            border: 'none',
            padding: 0,
          }}
        >
          <legend className="sr-only">Your answer</legend>
          {TALK.answers.map((a) => (
            <button
              key={a.id}
              type="button"
              {...tap(() => sceneRef.current?.say(a.id as Answer))}
              style={{ ...pill, border: '1px solid rgba(242,172,58,0.7)' }}
            >
              {a.text}
            </button>
          ))}
        </fieldset>
      )}
      {status?.lost && (
        <div
          role="alert"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeContent: 'center',
            justifyItems: 'center',
            gap: 24,
            padding: 24,
            textAlign: 'center',
            background: 'rgba(28,14,8,0.6)',
          }}
        >
          <p style={{ margin: 0, fontSize: 24, lineHeight: 1.2 }}>The sand has all the time.</p>
          <button
            type="button"
            {...tap(() => sceneRef.current?.retry())}
            style={{ ...pill, background: AMBER, color: '#5C3018' }}
          >
            Get up
          </button>
        </div>
      )}
    </Stage>
  );
}

/** The two dark bands of a film. */
function Bars() {
  const band = { position: 'absolute', left: 0, right: 0, height: '7vh', background: '#140c08' };
  return (
    <>
      <div aria-hidden style={{ ...band, position: 'absolute', top: 0 }} />
      <div aria-hidden style={{ ...band, position: 'absolute', bottom: 0 }} />
    </>
  );
}

/** Where to go: its name, how far, and an arrow that turns with you. */
function Goal({ name, far, side }: NonNullable<StoryStatus['goal']>) {
  return (
    <div
      data-testid="goal"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        fontSize: 16,
        textAlign: 'right',
        textShadow: '0 1px 8px rgba(20,12,8,0.9)',
      }}
    >
      <span>
        {name}
        <span style={{ display: 'block', fontSize: 14 }}>{far} m</span>
      </span>
      <svg
        aria-hidden
        width={32}
        height={32}
        viewBox="-16 -16 32 32"
        style={{ transform: `rotate(${side}rad)`, flexShrink: 0 }}
      >
        <path d="M0 -13 L9 10 L0 5 L-9 10 Z" fill={AMBER} />
      </svg>
    </div>
  );
}
