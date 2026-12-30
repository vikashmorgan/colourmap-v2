'use client';

/**
 * Story mode (docs/specs/drive-story.md): the first screen, the fight above Mars, the desert, the first
 * mission up the mountain, Jack's lake, the old biker's station, and the bikers he belongs
 * to. One scene at a time; the step you reach is kept as you go.
 */

import Link from 'next/link';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import WaitLink from '@/components/WaitLink';
import { JOB } from '@/lib/art/jack-lake';
import { isLampStep } from '@/lib/art/red-lamp';
import { MENU_HREF, ROAM_HREF } from '@/lib/art/space-robots';
import {
  type Answer,
  CLIMB,
  DISH_LINES,
  isRebelStep,
  LAMP,
  ONE_OF_US,
  type RebelStep,
  RIDDEN_OUT,
  ROAD,
  SOUTH,
  STEP_NAMES,
  type Step,
  stretchOf,
} from '@/lib/art/story';
import { tap } from '@/lib/hooks/tap';
import { further, loadStory, meetStory, type StorySave, saveStory } from '@/lib/story-save';
import CoverFight from './CoverFight';
import JackFloat from './JackFloat';
import JackLake from './JackLake';
import { AMBER, CREAM, ink, pill, Stage } from './story/hud';
import { loadNarrator, Narrator, NarratorHere, saveNarrator, useNarrator } from './story/narrator';
import StoryDesert from './story/StoryDesert';
import StoryFight from './story/StoryFight';
import StoryLamp from './story/StoryLamp';
import StoryOutpost from './story/StoryOutpost';
import StoryRace from './story/StoryRace';
import StoryRebels, { type RebelPlace } from './story/StoryRebels';
import { Score } from './story/score';

type Phase =
  | 'wait'
  | 'title'
  | 'fight'
  | 'desert'
  | 'outpost'
  | 'road'
  | 'tower'
  | 'south'
  | 'lake'
  | 'water'
  | 'lamp'
  | 'ridden'
  | 'rebels'
  | 'end';
/** Where a step is played. */
const phaseOf = (step: Step): Phase => {
  if (step === 'fight') return 'fight';
  if (step === 'outpost') return 'outpost';
  if (step === 'tower') return 'road';
  if (step === 'lake') return 'south';
  if (step === 'guest') return 'water';
  if (isLampStep(step)) return 'lamp';
  if (isRebelStep(step)) return 'rebels';
  if (step === 'downed') return 'end';
  return stretchOf(step) > 0 ? 'tower' : 'desert';
};
/** Where the bikers are at a step: in their bar, their shop, or round their pit. */
const placeOf = (step: RebelStep, first = false): RebelPlace => {
  if (step === 'shop') return { at: 'shop' };
  if (step === 'pit') return { at: 'pit', won: first };
  return { at: 'bar', step: step === 'drinks' ? 'drinks' : 'rebels' };
};
/** One picture of the wide view, behind the first and the last screen. */
export const PICTURE = '/story/wide-view.webp';

const wide: CSSProperties = { ...pill, width: '100%', padding: '16px 24px', fontSize: 20 };
const main: CSSProperties = {
  ...wide,
  background: AMBER,
  color: '#5C3018',
  border: `1px solid ${AMBER}`,
};

/** The picture behind a page of words, and the page over it. */
const behind: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: `linear-gradient(rgba(28,14,8,0.1), rgba(28,14,8,0.75) 75%), url(${PICTURE}) center / cover`,
};
const page: CSSProperties = {
  position: 'absolute',
  inset: 0,
  overflowY: 'auto',
  touchAction: 'pan-y',
  display: 'grid',
  alignContent: 'safe end',
  justifyItems: 'center',
  padding: '24px 24px calc(48px + env(safe-area-inset-bottom))',
};

/** How long the account may take to say where you are, before the story goes on without it (ms). */
export const PATIENCE = 2500;

/** The story, and he who tells it. */
export default function StoryMode(props: StoryProps) {
  const [narrator] = useState(() => new Narrator());
  useEffect(() => {
    // Whichever tap comes first: the main menu may have begun the story without one here.
    const wake = () => narrator.start();
    const wakes = ['pointerdown', 'keydown'] as const;
    for (const w of wakes) window.addEventListener(w, wake);
    return () => {
      for (const w of wakes) window.removeEventListener(w, wake);
      narrator.dispose();
    };
  }, [narrator]);
  return (
    <NarratorHere.Provider value={narrator}>
      <Told {...props} />
    </NarratorHere.Provider>
  );
}

interface StoryProps {
  error?: boolean;
  /** Go straight on from the save, or begin, without the first screen. */
  play?: boolean;
  /** Show the story from this step on, and keep nothing of it. */
  only?: Step;
}

function Told({ error = false, play = false, only }: StoryProps) {
  const narrator = useNarrator();
  const [spoken, setSpoken] = useState(true);
  const [phase, setPhase] = useState<Phase>(play || only ? 'wait' : 'title');
  const [save, setSave] = useState<StorySave | null>(null);
  const [account, setAccount] = useState(false);
  const [from, setFrom] = useState<Step>('crash');
  /** The light the ship goes down in, thinning over the desert. */
  const [light, setLight] = useState(false);
  /** Start over was pressed once: the next press means it. */
  const [sure, setSure] = useState(false);
  const at = useRef<StorySave | null>(null);
  /** Only looking: your own story stays where it is. */
  const looking = useRef(only !== undefined);
  const score = useRef<Score | null>(null);
  score.current ??= new Score();
  useEffect(() => narrator?.whileSpeaking((on) => score.current?.duck(on)), [narrator]);
  useEffect(() => setSpoken(loadNarrator()), []);

  const straight = useRef<(saved: StorySave | null) => void>(() => {});
  useEffect(() => {
    let gone = false;
    if (only) straight.current({ step: only, run: 0 });
    let waiting = play && !only;
    const go = (saved: StorySave | null) => {
      if (gone || !waiting) return;
      waiting = false;
      straight.current(saved);
    };
    const late = setTimeout(() => go(loadStory()), PATIENCE);
    setSave(loadStory());
    void meetStory().then((met) => {
      if (gone) return;
      setAccount(met.account);
      // Already playing: what you play now is the story.
      if (!at.current) setSave(met.save);
      go(met.save);
    });
    return () => {
      gone = true;
      clearTimeout(late);
      score.current?.dispose();
      score.current = null;
    };
  }, [play, only]);

  const keep = (next: StorySave) => {
    if (looking.current) return;
    const now = further(at.current, next) ?? next;
    const same = now.step === at.current?.step && now.who === at.current?.who;
    at.current = now;
    setSave(now);
    if (!same) void saveStory(now);
  };
  /** The mountain has music of its own; what comes after it begins afresh. */
  const hush = () => {
    score.current?.dispose();
    score.current = new Score();
  };
  /** Back to the first screen; what was reached is saved already. */
  const leave = () => {
    narrator?.hush();
    hush();
    setLight(false);
    setSure(false);
    if (looking.current) {
      looking.current = false;
      at.current = null;
      setSave(loadStory());
    }
    setPhase('title');
  };
  const begin = () => {
    hush();
    looking.current = false;
    // A tap: the only moment a browser lets sound begin.
    score.current?.start();
    narrator?.start();
    at.current = null;
    keep({ step: 'fight', run: Date.now() });
    setPhase('fight');
  };
  const goOn = (saved: StorySave) => {
    at.current = saved;
    setFrom(saved.step);
    const next = phaseOf(saved.step);
    narrator?.start();
    if (next === 'fight' || next === 'desert' || next === 'outpost' || next === 'lamp') {
      hush();
      score.current?.start();
    }
    setPhase(next);
  };
  straight.current = (saved) => {
    if (saved && saved.step !== 'fight') goOn(saved);
    else begin();
  };
  const reached = (step: Step) => {
    if (at.current) keep({ ...at.current, step });
  };
  /** What you said or did, for what comes later. */
  const note = (what: Pick<StorySave, 'who' | 'fate' | 'tune' | 'first'>) => {
    if (!at.current) return;
    at.current = { ...at.current, ...what };
    setSave(at.current);
    if (!looking.current) void saveStory(at.current);
  };

  if (phase === 'wait')
    return (
      <Stage>
        <div aria-hidden style={behind} />
      </Stage>
    );
  if (phase === 'fight')
    return (
      <StoryFight
        onDown={() => {
          reached('crash');
          setFrom('crash');
          setLight(true);
          setPhase('desert');
        }}
        onLeave={leave}
      />
    );
  if (phase === 'desert')
    return (
      <>
        <StoryDesert
          step={from}
          score={score.current}
          onStep={reached}
          onAnswer={(who: Answer) => note({ who })}
          onEnd={() => {
            setFrom('outpost');
            setPhase('outpost');
          }}
          onLeave={leave}
        />
        {light && <Light onGone={() => setLight(false)} />}
      </>
    );

  if (phase === 'outpost')
    return (
      <StoryOutpost
        score={score.current}
        told={at.current?.who}
        onEnd={() => {
          reached('tower');
          setFrom('tower');
          setPhase('road');
        }}
        onLeave={leave}
      />
    );
  if (phase === 'tower')
    return (
      <CoverFight
        who="yellow"
        stage={Math.max(0, stretchOf(from))}
        heard={DISH_LINES}
        onStage={(n) => reached(CLIMB[n])}
        onLeave={leave}
        onDone={() => {
          reached('lake');
          setPhase('south');
        }}
      />
    );

  if (phase === 'lake')
    return (
      <JackLake
        who="yellow"
        told={at.current?.who ?? 'unknown'}
        onLeave={leave}
        onDone={() => {
          reached('guest');
          hush();
          setPhase('water');
        }}
      />
    );
  if (phase === 'water')
    return (
      <JackFloat
        talk={JOB}
        onLeave={leave}
        onDone={() => {
          reached('signs');
          setFrom('signs');
          hush();
          score.current?.start();
          setPhase('lamp');
        }}
      />
    );
  if (phase === 'lamp')
    return (
      <StoryLamp
        step={isLampStep(from) ? from : LAMP[0]}
        fate={at.current?.fate}
        score={score.current}
        onStep={reached}
        onFate={(fate) => note({ fate })}
        onEnd={() => {
          reached('rebels');
          setFrom('rebels');
          hush();
          setPhase('ridden');
        }}
        onLeave={leave}
      />
    );

  if (phase === 'ridden')
    return <Words text={[RIDDEN_OUT]} go="To the Rebel town" onGo={() => setPhase('rebels')} />;
  if (phase === 'rebels') {
    const on = (step: Step) => {
      reached(step);
      setFrom(step);
    };
    if (from === 'lap')
      return (
        <StoryRace
          tune={at.current?.tune ?? 'steady'}
          onEnd={(place) => {
            note({ first: place === 1 });
            on('pit');
          }}
          onLeave={leave}
        />
      );
    return (
      <StoryRebels
        key={placeOf(from as RebelStep).at}
        place={placeOf(from as RebelStep, at.current?.first)}
        onStep={reached}
        onTune={(tune) => note({ tune })}
        onEnd={() => {
          if (from !== 'pit') return on(from === 'shop' ? 'lap' : 'shop');
          on('downed');
          setPhase('end');
        }}
        onLeave={leave}
      />
    );
  }

  if (phase === 'road')
    return (
      <Words
        text={ROAD}
        go="Go up the mountain"
        onGo={() => {
          score.current?.dispose();
          setPhase('tower');
        }}
      />
    );
  if (phase === 'south')
    return (
      <Words
        text={SOUTH}
        go="Go to the lake"
        onGo={() => {
          // The lake has a song of its own.
          hush();
          setPhase('lake');
        }}
      />
    );

  const end = phase === 'end';
  const underway = save !== null && save.step !== 'fight';
  return (
    <Stage>
      <div aria-hidden style={behind} />
      <section style={page}>
        <div style={{ width: '100%', maxWidth: 360, display: 'grid', gap: 16 }}>
          <h1 style={{ margin: 0, fontSize: 48, lineHeight: 1.2, fontWeight: 400 }}>
            {end ? 'To be continued' : 'Story'}
          </h1>
          <p style={{ margin: '0 0 16px', fontSize: 20, lineHeight: 1.5 }}>
            {end
              ? ONE_OF_US
              : 'You have a man’s memories and no name, and you remember one song. Somebody on Mars plays it. Find him.'}
          </p>
          {error && (
            <p role="alert" style={{ margin: 0, fontSize: 16 }}>
              The sign-in did not work. Your story is still here.
            </p>
          )}
          {!end && underway && (
            <button type="button" {...tap(() => goOn(save))} style={main}>
              Continue
              <span style={{ display: 'block', fontSize: 14 }}>{STEP_NAMES[save.step]}</span>
            </button>
          )}
          <button
            type="button"
            {...tap(() => (!end && underway && !sure ? setSure(true) : begin()))}
            style={end || underway ? wide : main}
          >
            {!end && underway && sure
              ? 'Yes, from the very beginning'
              : end || underway
                ? 'Start over'
                : 'Begin'}
          </button>
          {!end && (
            <WaitLink
              href={ROAM_HREF}
              line="Free roam"
              style={{ ...wide, textAlign: 'center', textDecoration: 'none' }}
            >
              Free roam
            </WaitLink>
          )}
          <button
            type="button"
            aria-pressed={spoken}
            {...tap(() => {
              if (spoken) narrator?.dispose();
              saveNarrator(!spoken);
              setSpoken(!spoken);
            })}
            style={{ ...wide, fontSize: 16 }}
          >
            {spoken ? 'Narrator on' : 'Narrator off'}
          </button>
          {account ? (
            <p style={{ margin: 0, fontSize: 14, textAlign: 'center' }}>
              Signed in. Your story is kept in your account.
            </p>
          ) : (
            <form action="/login/google" method="post" style={{ display: 'grid', gap: 8 }}>
              <input type="hidden" name="next" value="/story" />
              <button type="submit" style={{ ...wide, fontSize: 16, touchAction: 'manipulation' }}>
                Continue with Google
              </button>
              <span style={{ fontSize: 14, textAlign: 'center', color: `${ink}0.9)` }}>
                Once, and your story is there on every device.
              </span>
            </form>
          )}
          <Link
            href={MENU_HREF}
            style={{ justifySelf: 'center', padding: '12px 16px', fontSize: 16, color: CREAM }}
          >
            Main menu
          </Link>
        </div>
      </section>
    </Stage>
  );
}

/** A page of words between two places, and the way on. */
function Words({ text, go, onGo }: { text: string[]; go: string; onGo: () => void }) {
  const narrator = useNarrator();
  useEffect(() => {
    narrator?.read(text);
    return () => narrator?.hush();
  }, [narrator, text]);
  return (
    <Stage>
      <div aria-hidden style={behind} />
      <section style={page}>
        <div style={{ width: '100%', maxWidth: 360, display: 'grid', gap: 16 }}>
          {text.map((line) => (
            <p key={line} style={{ margin: 0, fontSize: 20, lineHeight: 1.5 }}>
              {line}
            </p>
          ))}
          <button type="button" {...tap(onGo)} style={{ ...main, marginTop: 16 }}>
            {go}
          </button>
        </div>
      </section>
    </Stage>
  );
}

/** What is left of the light, over the first shot of the desert. */
function Light({ onGone }: { onGone: () => void }) {
  const [thin, setThin] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setThin(true), 60);
    return () => clearTimeout(id);
  }, []);
  return (
    <div
      aria-hidden
      data-testid="light"
      onTransitionEnd={onGone}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1301,
        background: CREAM,
        opacity: thin ? 0 : 1,
        transition: 'opacity 1.6s ease-out',
        pointerEvents: 'none',
      }}
    />
  );
}
