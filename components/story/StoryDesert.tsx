'use client';

/** The desert of the story's opening (docs/specs/drive-story.md): the crash, the walk, the lizard men. */

import { useCallback, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { AIM_ZONE, Cross, IDLE, PunchButton, useAim } from '@/components/combat/Aim';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton, SoundCorner } from '@/components/keys/SoundButton';
import { padOf } from '@/components/Mothership';
import { loadSpaceDesign } from '@/components/SpaceFlight';
import { painted } from '@/components/space/first-picture';
import { inTurns } from '@/components/space/slices';
import { SpaceSound } from '@/components/space/sound';
import Talk from '@/components/talk/Talk';
import { loadDesign, shipParts } from '@/lib/art/drive-design';
import { rideCue } from '@/lib/art/lizard-sound';
import { STORY_SHIP_COLOUR } from '@/lib/art/space-paint';
import type { Answer, DesertEvent, Step } from '@/lib/art/story';
import { COATS } from '@/lib/art/talk';
import { WEATHERS } from '@/lib/art/weather';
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
  Task,
  ThumbStick,
} from './hud';
import { useNarrator } from './narrator';
import { type Score, WIND } from './score';
import type { StoryScene, StoryStatus } from './story-scene';

/** What the music does as the story goes on. */
export function follow(score: Score, e: DesertEvent) {
  if (e.type === 'film') {
    if (e.film === 'vista') score.play('wide');
    if (e.film === 'camp' || e.film === 'arrive') score.play('lights');
    // Quiet, and a little wind, until the radio has been.
    if (e.film !== 'crash') score.roar(e.film === 'wake' || e.film === 'radio' ? WIND : 0);
    if (e.film === 'radio') score.radio(true);
    if (e.film === 'talk') score.danger(false);
  }
  if (e.type === 'over' && e.film === 'radio') {
    score.radio(false);
    score.roar(0);
    score.play('waking');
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
  const [hands, setHands] = useState(IDLE);
  const calls = useRef({ onStep, onAnswer, onEnd });
  calls.current = { onStep, onAnswer, onEnd };
  const first = useRef(step);
  const narrator = useNarrator();
  /** You have seen enough of a film: it ends, and so does what is said over it. */
  const skip = useCallback(() => {
    if (sceneRef.current?.tale.film) narrator?.hush();
    sceneRef.current?.skip();
  }, [narrator]);

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const keys = new Set<string>();
    // Its effects only: the desert has its own score.
    const sound = new SpaceSound(undefined, undefined, false);
    const quieter = narrator?.whileSpeaking((on) => sound.duck(on));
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
      if (!e.repeat && k === 'e') sceneRef.current?.punch();
      if (!e.repeat && k === 'r') sceneRef.current?.roll();
      if (!e.repeat && k === 'enter') skip();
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
    Promise.all([import('./story-scene'), import('@/components/ride/world'), meetRobot()])
      .then(async ([{ StoryScene }, { rideWorld }]) => {
        await painted();
        const world = await inTurns(
          () => rideWorld({ hours: false }),
          () => gone,
        );
        if (!world) return;
        const scene = new StoryScene(canvas, {
          step: first.current,
          world,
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
        scene.onHands = setHands;
        scene.onRoar = (k) => score.roar(k);
        scene.onHit = () => score.hit();
        scene.onAnswer = (who) => calls.current.onAnswer(who);
        scene.onTale = (e) => {
          follow(score, e);
          if (e.type !== 'step') return;
          if (e.step === 'outpost') calls.current.onEnd();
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
      quieter?.();
      sound.dispose();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [score, narrator, skip]);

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
  const mouth = useCallback(() => sceneRef.current?.face() ?? null, []);
  const goOn = useCallback(() => sceneRef.current?.goOn(), []);
  const say = useCallback((id: string) => sceneRef.current?.say(id), []);
  const film = status?.film ?? null;
  const talks = film === 'talk';
  const play = status !== null && !film && !status.lost;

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
      {!failed && <AtomWait line="Falling" done={status !== null} />}
      {film && <Bars />}
      {status?.line && !talks && <Said {...status.line} film={film !== null} />}
      {play && (
        <header
          style={{
            position: 'absolute',
            top: 'calc(16px + env(safe-area-inset-top))',
            left: 16,
            right: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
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
          {status.task && <Task {...status.task} />}
        </header>
      )}
      {play && <ThumbStick hint={touch} onPush={push} />}
      {play && <div data-testid="aim" {...aim(false)} style={AIM_ZONE} />}
      {play && hands.aims && <Cross on={hands.on} full={hands.full} />}
      {play && <KeyLine game="story" only={['fire', 'roll', 'punch']} />}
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
      {film && !talks && (
        <button
          type="button"
          {...tap(skip)}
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
      {status && talks && (
        <Talk
          line={status.line}
          coat={COATS.chief}
          choices={status.choices}
          mouth={mouth}
          onNext={goOn}
          onPick={say}
        />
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
