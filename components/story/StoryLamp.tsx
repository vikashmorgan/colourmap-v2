'use client';

/**
 * The Red Lamp Station (docs/specs/drive-story.md): the old road, the talk held down on your knees, the
 * Pulse and the kick, the climb and the first motorbike, with what lies over the picture.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { AIM_ZONE, Cross, IDLE, PunchButton, useAim } from '@/components/combat/Aim';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton, SoundCorner } from '@/components/keys/SoundButton';
import { padOf } from '@/components/Mothership';
import { painted } from '@/components/space/first-picture';
import { inTurns } from '@/components/space/slices';
import { SpaceSound } from '@/components/space/sound';
import Talk from '@/components/talk/Talk';
import { rideCue } from '@/lib/art/lizard-sound';
import { type LampEvent, type LampStep, PROMPT_WORDS } from '@/lib/art/red-lamp';
import { type Weapon, weaponName } from '@/lib/art/ride-saber';
import { COATS, partsOf } from '@/lib/art/talk';
import { FATE_ASKS, FATES, type Fate, SPEAKERS, type Speaker } from '@/lib/art/toll-talk';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';
import {
  AMBER,
  Bar,
  Bars,
  fireLook,
  Goal,
  pill,
  punchLook,
  round,
  Said,
  Stage,
  ThumbStick,
} from './hud';
import type { LampScene, LampStatus } from './lamp-scene';
import { type Score, WIND } from './score';

/** Everybody speaks in the paint of his own body: the postman in the blue of his. */
const PAINT: Record<Speaker, string> = {
  postman: '#4f6260',
  treads: COATS.treads,
  magpie: COATS.magpie,
  you: COATS.treads,
};

/** What he asks you at the end, a plate at a time: on a phone the answers would lie over a long one. */
const LAST_WORDS = partsOf(FATE_ASKS);

/** What the music does as the mission goes on. */
export function follow(score: Score, e: LampEvent) {
  if (e.type === 'film') {
    if (e.film === 'far' || e.film === 'lit') score.play('wide');
    if (e.film === 'free' || e.film === 'ride') score.play('lights');
    // The kind of nothing somebody has arranged.
    if (e.film === 'look') score.roar(WIND);
  }
  if (e.type === 'over' && e.film === 'far') score.play('walk');
  if (e.type === 'talk') score.roar(0);
  if (e.type === 'rush') score.danger(true);
  if (e.type === 'step') {
    score.danger(false);
    if (e.step !== 'signs' && !score.playing) score.play('walk');
  }
  if (e.type === 'lost') score.danger(false);
}

export default function StoryLamp({
  step,
  fate = null,
  score,
  onStep,
  onFate,
  onEnd,
  onLeave,
}: {
  step: LampStep;
  /** What you did with the postman, once you have. */
  fate?: Fate | null;
  score: Score;
  onStep: (step: LampStep) => void;
  onFate: (fate: Fate) => void;
  onEnd: () => void;
  onLeave: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<LampScene | null>(null);
  const [status, setStatus] = useState<LampStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);
  const [hands, setHands] = useState(IDLE);
  const calls = useRef({ onStep, onFate, onEnd });
  calls.current = { onStep, onFate, onEnd };
  const first = useRef({ step, fate });

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const keys = new Set<string>();
    // Its effects only: the story has its own score.
    const sound = new SpaceSound(undefined, undefined, false);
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
      const s = sceneRef.current;
      if (!e.repeat && s) {
        if (k === 'g') s.swapGun();
        if (k === 'r') s.roll();
        if (k === 'e') s.punch();
        // One key for the one button there is: the Pulse, the kick, or past a film.
        if (k === 'enter' || k === ' ') {
          if (s.now().prompt) s.press();
          else if (k === 'enter') s.skip();
        }
      }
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
    Promise.all([import('./lamp-scene'), import('@/components/ride/world'), meetRobot()])
      .then(async ([{ LampScene }, { rideWorld }]) => {
        await painted();
        const world = await inTurns(
          () => rideWorld({ hours: false }),
          () => gone,
        );
        if (!world) return;
        const scene = new LampScene(canvas, { ...first.current, world, who: 'yellow' });
        sceneRef.current = scene;
        scene.onStory = setStatus;
        scene.onHands = setHands;
        scene.onTale = (e) => {
          follow(score, e);
          if (e.type === 'film' && e.film === 'pulse')
            sound.play({ kind: 'sonic', gain: 0.6, pan: 0, pitch: 0.6 });
          if (e.type === 'film' && e.film === 'kick')
            sound.play({ kind: 'sonic', gain: 0.4, pan: 0, pitch: 1.2 });
          if (e.type === 'over' && e.film === 'kick') score.hit();
          if (e.type === 'lit') sound.play({ kind: 'chime', gain: 0.5, pan: 0, pitch: 0.7 });
          if (e.type === 'fate') calls.current.onFate(e.fate);
          if (e.type === 'step') calls.current.onStep(e.step);
          if (e.type === 'done') calls.current.onEnd();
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

  const aim = useAim(
    (yaw, pitch) => sceneRef.current?.turn(yaw, pitch),
    (fire) => {
      const s = sceneRef.current;
      if (s) s.pad = { ...s.pad, fire };
    },
  );
  const push = (x: number, y: number) => {
    const s = sceneRef.current;
    if (s) s.pad = { ...s.pad, x, y };
  };
  const mouth = useCallback(() => sceneRef.current?.speaks() ?? null, []);
  const next = useCallback(() => sceneRef.current?.next(), []);
  const pick = useCallback((id: string) => {
    const s = sceneRef.current;
    if (!s) return;
    if (s.tale.asks) s.decide(id as Fate);
    else s.answer(id);
  }, []);

  const [word, setWord] = useState(0);
  const film = status?.film ?? null;
  const { talk = null, prompt = null, asks = false, lost = false } = status ?? {};
  const slow = status !== null && !film && !talk && !asks && !lost && status.held;
  const play = status !== null && !film && !talk && !asks && !lost && !slow;
  const says = talk?.says;

  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid="story-canvas"
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      <KeyMap game="story" />
      {!play && <SoundCorner style={{ ...pill, padding: '8px 16px' }} />}
      {failed && !status && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line="The old road" done={status !== null} />}
      {(film || slow) && <Bars />}
      {status?.line && !asks && <Said {...status.line} film={film !== null} />}
      {talk && (
        <Talk
          line={says ? { text: says, who: SPEAKERS[talk.who] } : null}
          coat={PAINT[talk.who]}
          choices={talk.choices}
          mouth={mouth}
          onNext={next}
          onPick={pick}
        />
      )}
      {asks && (
        <Talk
          line={{ text: LAST_WORDS[word], who: SPEAKERS.postman }}
          coat={PAINT.postman}
          choices={word === LAST_WORDS.length - 1 ? FATES : undefined}
          mouth={mouth}
          onNext={() => setWord((n) => Math.min(n + 1, LAST_WORDS.length - 1))}
          onPick={pick}
        />
      )}
      {slow && prompt && (
        <div
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 'calc(9vh + 24px + env(safe-area-inset-bottom))',
            display: 'grid',
            justifyItems: 'center',
            gap: 16,
            pointerEvents: 'none',
          }}
        >
          <p
            style={{
              margin: 0,
              maxWidth: 480,
              textAlign: 'center',
              fontSize: 20,
              lineHeight: 1.5,
              textShadow: '0 1px 2px rgba(20,12,8,0.9), 0 2px 16px rgba(20,12,8,0.9)',
            }}
          >
            {PROMPT_WORDS[prompt].says}
          </p>
          <button
            type="button"
            data-testid="prompt"
            {...tap(() => sceneRef.current?.press())}
            style={{ ...fireLook, background: AMBER, color: '#5C3018' }}
          >
            {PROMPT_WORDS[prompt].press}
          </button>
        </div>
      )}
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
              <SoundButton style={{ ...pill, padding: '8px 16px' }} />
            </div>
          </div>
          {status.goal && <Goal {...status.goal} />}
          {status.foe && (
            <div>
              <Bar label={status.foe.name} value={status.foe.life} />
            </div>
          )}
        </header>
      )}
      {play && <ThumbStick hint={touch} onPush={push} />}
      {play && <div data-testid="aim" {...aim(false)} style={AIM_ZONE} />}
      {play && hands.aims && <Cross on={hands.on} full={hands.full} />}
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
            pointerEvents: 'none',
          }}
        >
          {hands.close && (
            <PunchButton onPunch={() => sceneRef.current?.punch()} look={punchLook} />
          )}
          <button
            type="button"
            aria-label={`Change weapon, now ${weaponName(status.gun as Weapon)}`}
            {...tap(() => sceneRef.current?.swapGun())}
            style={{ ...pill, minWidth: 144 }}
          >
            {weaponName(status.gun as Weapon)}
          </button>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
            <button type="button" {...tap(() => sceneRef.current?.roll())} style={round(72)}>
              {hands.slides ? 'Slide' : 'Roll'}
            </button>
            <button type="button" data-testid="fire" {...aim(true)} style={fireLook}>
              Fire
            </button>
          </div>
        </nav>
      )}
      {film && film !== 'pulse' && film !== 'kick' && (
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
      {lost && (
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
          <p style={{ margin: 0, fontSize: 24, lineHeight: 1.2 }}>The road has seen worse.</p>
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
