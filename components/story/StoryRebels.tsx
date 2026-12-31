'use client';

/**
 * The bikers of the Rebel town (docs/specs/drive-story-rebels.md): their bar, their shop and their pit.
 * One place at a time; what lies over the picture is the talk, and the few buttons each game has.
 */

import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { JukeMusic } from '@/components/biker-bar/music';
import { BladeAudio } from '@/components/blade/sound';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton, SoundCorner } from '@/components/keys/SoundButton';
import { painted } from '@/components/space/first-picture';
import { SpaceSound } from '@/components/space/sound';
import Talk from '@/components/talk/Talk';
import type { BladeCue } from '@/lib/art/blade-sound';
import { type BarStep, REBELS, type Rebel } from '@/lib/art/rebel-bar';
import type { Tune } from '@/lib/art/rebel-shop';
import { barCrowd, barCue, pitCrowd, pitCue, shopCue } from '@/lib/art/rebel-sound';
import { COATS, type Mouth, type TalkChoice, YOURS } from '@/lib/art/talk';
import { tap } from '@/lib/hooks/tap';
import { useHold } from '@/lib/hooks/use-hold';
import { meetRobot } from '@/lib/my-robot';
import { AMBER, Bar, Bars, fireLook, ink, pill, round, Stage } from './hud';
import type { RebelBarScene, RebelBarStatus } from './rebels/bar-scene';
import type { FightScene, PitStatus } from './rebels/fight-scene';
import type { StageStatus } from './rebels/stage';

/** Where you are, and what you bring there. */
export type RebelPlace =
  | { at: 'bar'; step: BarStep }
  | { at: 'shop' }
  | { at: 'pit' /** You were first home in the race. */; won: boolean };
/** What a place tells the page: the talk, and the game that is on, if any. */
type Shown = StageStatus &
  Partial<Pick<RebelBarStatus, 'game' | 'again'> & Pick<PitStatus, 'fight'>>;
/** What the page needs of a place. */
interface Place {
  now(): Shown;
  next(): void;
  answer(id: string): void;
  skip(): void;
  speaks(): Mouth | null;
  resize(w: number, h: number): void;
  dispose(): void;
}
/** Which record lies on: the lonely one while you come in, the slow one in the shop, the fast one. */
const RECORD = { fast: 0, slow: 1, lonely: 2 } as const;
const WAITS = { bar: 'The door is a hole', shop: 'Mind the paint', pit: 'They make room' } as const;
/** Punch, push, or on. */
const AGAIN = {
  bar: { says: 'Anvil has time. He has all night.', go: 'Arm up again' },
  pit: { says: 'You sit in the sand. It is warm, at least.', go: 'Get up' },
} as const;

export default function StoryRebels({
  place,
  onStep,
  onTune,
  onEnd,
  onLeave,
}: {
  place: RebelPlace;
  onStep?: (step: BarStep) => void;
  onTune?: (tune: Tune) => void;
  onEnd: () => void;
  onLeave: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Place | null>(null);
  const [status, setStatus] = useState<Shown | null>(null);
  const [failed, setFailed] = useState(false);
  const calls = useRef({ onStep, onTune, onEnd });
  calls.current = { onStep, onTune, onEnd };
  const first = useRef(place);
  const { at } = first.current;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const blows = new BladeAudio();
    const juke = new JukeMusic();
    // Only for the gang's voices round you.
    const space = new SpaceSound(undefined, undefined, false);
    let loud = 0;
    juke.nr = RECORD[at === 'bar' ? 'lonely' : at === 'shop' ? 'slow' : 'fast'];
    juke.hear(0.2);
    const wake = () => {
      blows.start();
      juke.start();
      space.start();
      space.crowd(loud);
    };
    const show = (s: Shown, part: string) => {
      setStatus(s);
      if (at === 'shop') return;
      loud = (at === 'bar' ? barCrowd : pitCrowd)(part, beatOf());
      space.crowd(loud);
    };
    let beatOf: () => string | undefined = () => undefined;
    const hear = (cue: BladeCue | null) => {
      if (cue) blows.play(cue);
    };
    /** Somebody kicks the jukebox, until the record he wants lies on. */
    const kick = (nr: number) => {
      for (let i = 0; i < 3 && juke.nr !== nr; i++) juke.kick();
    };
    const over = () => {
      if (!gone) calls.current.onEnd();
    };
    // three.js is loaded only here, in the browser.
    const open = async (): Promise<Place & { ready: Promise<void> }> => {
      const p = first.current;
      if (p.at === 'bar') {
        const { RebelBarScene } = await import('./rebels/bar-scene');
        const s = new RebelBarScene(canvas, { step: p.step });
        s.touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
        s.onTale = (e) => {
          hear(barCue(e));
          if (e.type === 'part' && e.part === 'wrestle') kick(RECORD.fast);
          if (e.type === 'part') juke.hear(e.part === 'wrestle' ? 1 : 0.2);
          if (e.type === 'step') calls.current.onStep?.(e.step);
          if (e.type === 'over') over();
        };
        beatOf = () => s.talk?.beat?.id;
        s.onStatus = (now) => show(now, now.part);
        return s;
      }
      if (p.at === 'shop') {
        const { ShopScene } = await import('./rebels/shop-scene');
        const s = new ShopScene(canvas);
        s.onTale = (e) => {
          hear(shopCue(e));
          if (e.type === 'tune') calls.current.onTune?.(e.tune);
          if (e.type === 'over') over();
        };
        s.onStatus = (now) => show(now, '');
        return s;
      }
      const { FightScene } = await import('./rebels/fight-scene');
      const s = new FightScene(canvas, { won: p.won });
      s.onTale = (e) => {
        hear(pitCue(e));
        if (e.type === 'part') juke.hear(e.part === 'fight' ? 1 : 0.2);
        if (e.type === 'leave') over();
      };
      beatOf = () => s.talk?.beat?.id;
      s.onStatus = (now) => show(now, now.part);
      return s;
    };
    meetRobot()
      .then(painted)
      .then(async () => {
        if (gone) return;
        const scene = await open();
        if (gone) return scene.dispose();
        sceneRef.current = scene;
        scene.resize(canvas.clientWidth, canvas.clientHeight);
        await scene.ready;
        if (!gone) setStatus(scene.now());
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });

    const game = () => {
      const s = sceneRef.current;
      return {
        bar: at === 'bar' ? (s as RebelBarScene | null) : null,
        pit: at === 'pit' ? (s as FightScene | null) : null,
      };
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const { bar, pit } = game();
      if (k === ' ') {
        // The space bar would press the button that has the focus as well.
        e.preventDefault();
        if (bar) bar.holds = true;
        if (!e.repeat) pit?.punch();
      }
      if (e.repeat) return;
      if (k === 's' || k === 'arrowdown') pit?.duck();
      if (k === 'e') pit?.big();
      if (k === 'enter') sceneRef.current?.skip();
    };
    const up = (e: KeyboardEvent) => {
      const { bar } = game();
      if (e.key === ' ' && bar) bar.holds = false;
    };
    const still = () => {
      const { bar } = game();
      if (bar) bar.holds = false;
    };
    const fit = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    // You tapped to come here: that is enough for the sound to begin.
    wake();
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
      blows.dispose();
      juke.dispose();
      space.dispose();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [at]);

  const push = useHold((on) => {
    const s = sceneRef.current as RebelBarScene | null;
    if (s) s.holds = on;
  });
  const pit = () => sceneRef.current as FightScene | null;
  const mouth = useCallback(() => sceneRef.current?.speaks() ?? null, []);
  const next = useCallback(() => sceneRef.current?.next(), []);
  const pick = useCallback((id: string) => sceneRef.current?.answer(id), []);

  const { talk = null, film = false, game = null, fight = null, again = false } = status ?? {};
  const who = talk?.who as Rebel | undefined;
  const plays = (game !== null || fight !== null) && !again;
  const hint = game?.hint ?? fight?.hint;

  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid="story-canvas"
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      <KeyMap game="rebels" />
      {!plays && <SoundCorner style={{ ...pill, padding: '8px 16px' }} />}
      {failed && !status && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line={WAITS[at]} done={status !== null} />}
      {film && <Bars />}
      {talk && (
        <Talk
          line={talk.says ? { text: talk.says, who: who && REBELS[who] } : null}
          coat={who ? COATS[who] : YOURS}
          choices={talk.choices as readonly TalkChoice[]}
          mouth={mouth}
          onNext={next}
          onPick={pick}
        />
      )}
      {plays && (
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
            {fight && <Bar label="You" value={fight.you / 100} />}
            {game && <Bar label="Breath" value={game.breath} />}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" {...tap(onLeave)} style={{ ...pill, padding: '8px 16px' }}>
                Leave
              </button>
              <KeysButton style={{ ...pill, padding: '8px 16px' }} />
              <SoundButton style={{ ...pill, padding: '8px 16px' }} />
            </div>
          </div>
          {fight && <Bar label="Hammer" value={fight.him / 100} />}
        </header>
      )}
      {plays && hint && (
        <p data-testid="hint" aria-live="polite" style={hintLook}>
          {hint}
        </p>
      )}
      {plays && <KeyLine game="rebels" />}
      {plays && (
        <nav
          aria-label="Controls"
          // A clicked button would keep the focus, and Space would press it again.
          onClickCapture={() => {
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
          }}
          style={{
            position: 'absolute',
            right: 16,
            left: 16,
            bottom: 'calc(40px + env(safe-area-inset-bottom))',
            display: 'flex',
            justifyContent: game ? 'center' : 'flex-end',
            alignItems: 'flex-end',
            gap: 16,
            pointerEvents: 'none',
          }}
        >
          {game && (
            <button
              type="button"
              data-testid="push"
              {...push}
              style={{
                ...round(120),
                ...lit,
                ...(game.tired && !game.spent && { background: AMBER, color: '#5C3018' }),
                opacity: game.spent ? 0.5 : 1,
              }}
            >
              {game.spent ? 'Breathe' : 'Push'}
            </button>
          )}
          {fight?.big && (
            <button
              type="button"
              data-testid="big"
              {...tap(() => pit()?.big())}
              style={{ ...round(96), ...lit, background: AMBER, color: '#5C3018' }}
            >
              Wreck him
            </button>
          )}
          {fight && (
            <button
              type="button"
              data-testid="duck"
              {...tap(() => pit()?.duck())}
              style={{
                ...round(88),
                ...(fight.shows && { background: '#F5ECDC', color: '#5C3018' }),
              }}
            >
              Duck
            </button>
          )}
          {fight && (
            <button
              type="button"
              data-testid="punch"
              {...tap(() => pit()?.punch())}
              style={fireLook}
            >
              Punch
            </button>
          )}
        </nav>
      )}
      {film && (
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
      {again && at !== 'shop' && (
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
          <p style={{ margin: 0, fontSize: 24, lineHeight: 1.2 }}>{AGAIN[at].says}</p>
          <button
            type="button"
            {...tap(() => (sceneRef.current as RebelBarScene | FightScene | null)?.retry())}
            style={{ ...pill, background: AMBER, color: '#5C3018' }}
          >
            {AGAIN[at].go}
          </button>
        </div>
      )}
    </Stage>
  );
}

const lit: CSSProperties = {
  border: '1px solid rgba(242,172,58,0.9)',
  background: 'rgba(120,48,20,0.55)',
  fontSize: 20,
};
const hintLook: CSSProperties = {
  position: 'absolute',
  left: 16,
  right: 16,
  // Over the buttons; on a phone held sideways that is where they fight, so there it goes to the top.
  bottom: 'calc(clamp(184px, (560px - 100dvh) * 99, 100dvh - 84px) + env(safe-area-inset-bottom))',
  margin: 0,
  textAlign: 'center',
  fontSize: 20,
  lineHeight: 1.5,
  color: `${ink}1)`,
  textShadow: '0 1px 2px rgba(20,12,8,0.9), 0 2px 16px rgba(20,12,8,0.9)',
  pointerEvents: 'none',
};
