'use client';

/**
 * Your first race (docs/specs/drive-story-rebels.md): the gang's own line through the desert, with your
 * place, your speed, the numbers at the start, and an arrow back when you have lost the line.
 */

import { useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { JukeMusic } from '@/components/biker-bar/music';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { padOf } from '@/components/Mothership';
import type { RideWorld } from '@/components/ride/world';
import { openPlace } from '@/components/space/first-picture';
import { SpaceSound } from '@/components/space/sound';
import { bikeCue, bikeTone } from '@/lib/art/bike-sound';
import { PLACES } from '@/lib/art/gang-race';
import type { Tune } from '@/lib/art/rebel-shop';
import { raceCue } from '@/lib/art/rebel-sound';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';
import { AMBER, Bars, fireLook, pill, round, Stage, ThumbStick } from './hud';
import type { RaceScene, RaceStatus } from './rebels/race-scene';

/** How long the name of a place you pass is written up (ms). */
const PASSING = 2600;
const SHADE = '0 1px 2px rgba(20,12,8,0.9), 0 2px 16px rgba(20,12,8,0.9)';

/** What this page needs of a race: the bikers' own, or another one on its own line. */
export type Raced = Pick<
  RaceScene,
  | 'pad'
  | 'leap'
  | 'fire'
  | 'skip'
  | 'start'
  | 'now'
  | 'resize'
  | 'dispose'
  | 'onRace'
  | 'onTale'
  | 'onEvents'
  | 'onRun'
  | 'renderer'
  | 'scene'
  | 'camera'
>;
export type MakeRace = (canvas: HTMLCanvasElement, world: RideWorld, tune: Tune) => Raced;
const bikersRace = async (): Promise<MakeRace> => {
  const { RaceScene } = await import('./rebels/race-scene');
  return (canvas, world, tune) => new RaceScene(canvas, { world, tune });
};

export default function StoryRace({
  tune,
  onEnd,
  onLeave,
  race = bikersRace,
  line = 'Their own line through the sand',
}: {
  /** Loads the race to ride; left out, the bikers' own. */
  race?: () => Promise<MakeRace>;
  /** What stands under the atom while it opens. */
  line?: string;
  /** What the mechanic made of your bike. */
  tune: Tune;
  onEnd: (place: number) => void;
  onLeave: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Raced | null>(null);
  const [status, setStatus] = useState<RaceStatus | null>(null);
  const [passed, setPassed] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);
  const done = useRef(onEnd);
  done.current = onEnd;
  const first = useRef(tune);
  const load = useRef(race);

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    let late: ReturnType<typeof setTimeout> | undefined;
    const keys = new Set<string>();
    const sound = new SpaceSound(undefined, undefined, undefined, false);
    const juke = new JukeMusic();
    juke.hear(0.6);
    const wake = () => {
      sound.start();
      juke.start();
    };
    const steer = () => {
      const s = sceneRef.current;
      if (!s) return;
      const { x, y } = padOf(keys);
      s.pad = { x, y };
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const s = sceneRef.current;
      if (!e.repeat && s) {
        if (k === ' ') s.leap();
        if (k === 'shift') s.fire();
        if (k === 'enter') s.skip();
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
    Promise.all([load.current(), import('@/components/ride/world'), meetRobot()])
      .then(async ([make, { rideWorld }]) => {
        const scene = await openPlace(
          () => rideWorld({ hours: false }),
          (world) => make(canvas, world, first.current),
          () => gone,
        );
        if (!scene) return;
        sceneRef.current = scene;
        scene.onRace = setStatus;
        scene.onTale = (e) => {
          const cue = raceCue(e);
          if (cue) sound.play(cue);
          if (e.type === 'mark') {
            setPassed(e.name);
            clearTimeout(late);
            late = setTimeout(() => setPassed(null), PASSING);
          }
          if (e.type === 'over') done.current(e.place);
        };
        scene.onEvents = (events) => {
          for (const e of events) sound.play(bikeCue(e));
        };
        scene.onRun = (b, gas) => sound.engine(bikeTone(b, gas));
        scene.resize(canvas.clientWidth, canvas.clientHeight);
        scene.start();
        setStatus(scene.now());
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    wake();
    const wakes = ['pointerdown', 'keydown'] as const;
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', still);
    for (const w of wakes) window.addEventListener(w, wake);
    return () => {
      gone = true;
      clearTimeout(late);
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      for (const w of wakes) window.removeEventListener(w, wake);
      sound.dispose();
      juke.dispose();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  const phase = status?.phase;
  const rides = phase === 'ride' || phase === 'count';
  const big =
    phase === 'count'
      ? String(status?.count)
      : phase === 'home'
        ? PLACES[status?.place ?? 1]
        : null;

  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid="story-canvas"
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      <KeyMap game="bike" />
      {failed && !status && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line={line} done={status !== null} />}
      {status && !rides && <Bars />}
      {big && (
        <p
          data-testid="big-word"
          aria-live="assertive"
          style={{
            position: 'absolute',
            top: '22%',
            width: '100%',
            margin: 0,
            textAlign: 'center',
            fontSize: 96,
            lineHeight: 1.2,
            textShadow: SHADE,
            pointerEvents: 'none',
          }}
        >
          {big}
        </p>
      )}
      {status && rides && (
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
            textShadow: SHADE,
            fontVariantNumeric: 'tabular-nums',
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" {...tap(onLeave)} style={{ ...pill, padding: '8px 16px' }}>
              Leave
            </button>
            <KeysButton style={{ ...pill, padding: '8px 16px' }} />
          </div>
          <div style={{ display: 'grid', justifyItems: 'end', gap: 8 }}>
            <span data-testid="place" style={{ fontSize: 16 }}>
              <strong style={{ fontSize: 32, fontWeight: 400 }}>{PLACES[status.place]}</strong> of{' '}
              {status.riders}
            </span>
            <span style={{ fontSize: 16 }}>{status.speed} km/h</span>
            <Line along={status.along} />
          </div>
        </header>
      )}
      {rides && (passed || status?.back != null) && (
        <p
          data-testid="line"
          aria-live="polite"
          style={{
            position: 'absolute',
            top: 'calc(136px + env(safe-area-inset-top))',
            left: 16,
            right: 16,
            margin: 0,
            display: 'grid',
            justifyItems: 'center',
            gap: 8,
            fontSize: 20,
            textShadow: SHADE,
            pointerEvents: 'none',
          }}
        >
          {status?.back != null ? (
            <>
              <svg
                aria-hidden
                width={40}
                height={40}
                viewBox="-16 -16 32 32"
                style={{ transform: `rotate(${status.back}rad)` }}
              >
                <path d="M0 -13 L9 10 L0 5 L-9 10 Z" fill={AMBER} />
              </svg>
              The line is over there
            </>
          ) : (
            passed
          )}
        </p>
      )}
      {rides && (
        <ThumbStick
          hint={touch}
          onPush={(x, y) => {
            if (sceneRef.current) sceneRef.current.pad = { x, y };
          }}
        />
      )}
      {rides && <KeyLine game="bike" />}
      {rides && (
        <nav
          aria-label="Controls"
          // A clicked button would keep the focus, and Space, the leap, would press it again.
          onClickCapture={() => {
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
          }}
          style={{
            position: 'absolute',
            right: 16,
            bottom: 'calc(40px + env(safe-area-inset-bottom))',
            display: 'flex',
            alignItems: 'flex-end',
            gap: 16,
          }}
        >
          <button type="button" {...tap(() => sceneRef.current?.leap())} style={round(72)}>
            Leap
          </button>
          <button
            type="button"
            data-testid="boost"
            disabled={!status?.ready}
            {...tap(() => sceneRef.current?.fire())}
            style={{ ...fireLook, opacity: status?.ready ? 1 : 0.5 }}
          >
            Boost
          </button>
        </nav>
      )}
      {phase === 'film' && (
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
    </Stage>
  );
}

/** How much of the line lies behind you. */
function Line({ along }: { along: number }) {
  return (
    <div
      style={{
        width: 'min(32vw, 160px)',
        height: 8,
        borderRadius: 999,
        background: 'rgba(28,20,14,0.6)',
        overflow: 'hidden',
      }}
    >
      <div style={{ width: `${Math.round(along * 100)}%`, height: '100%', background: AMBER }} />
      <meter className="sr-only" aria-label="How far you are" max={1} value={along} />
    </div>
  );
}
