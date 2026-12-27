'use client';

/**
 * Story mode (docs/specs/drive-story.md): the first screen, the fight above Mars, the desert, and the
 * end of the opening. One scene at a time; the step you reach is kept as you go.
 */

import Link from 'next/link';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { MENU_HREF } from '@/lib/art/space-robots';
import {
  type Answer,
  CLIMB,
  ROAD,
  STEP_NAMES,
  type Step,
  stretchOf,
  TOWER_WON,
} from '@/lib/art/story';
import { tap } from '@/lib/hooks/tap';
import { further, loadStory, meetStory, type StorySave, saveStory } from '@/lib/story-save';
import CoverFight from './CoverFight';
import { AMBER, CREAM, ink, pill, Stage } from './story/hud';
import StoryDesert from './story/StoryDesert';
import StoryFight from './story/StoryFight';
import { Score } from './story/score';

type Phase = 'title' | 'fight' | 'desert' | 'road' | 'tower' | 'end';
/** Where a step is played. */
const phaseOf = (step: Step): Phase => {
  if (step === 'fight') return 'fight';
  if (step === 'tower') return 'road';
  if (step === 'done') return 'end';
  return stretchOf(step) > 0 ? 'tower' : 'desert';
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
  alignContent: 'end',
  justifyItems: 'center',
  padding: '24px 24px calc(48px + env(safe-area-inset-bottom))',
};

export default function StoryMode({ error = false }: { error?: boolean }) {
  const [phase, setPhase] = useState<Phase>('title');
  const [save, setSave] = useState<StorySave | null>(null);
  const [account, setAccount] = useState(false);
  const [from, setFrom] = useState<Step>('crash');
  /** The light the ship goes down in, thinning over the desert. */
  const [light, setLight] = useState(false);
  const at = useRef<StorySave | null>(null);
  const score = useRef<Score | null>(null);
  score.current ??= new Score();

  useEffect(() => {
    let gone = false;
    setSave(loadStory());
    void meetStory().then((met) => {
      if (gone) return;
      setAccount(met.account);
      // Already playing: what you play now is the story.
      if (!at.current) setSave(met.save);
    });
    return () => {
      gone = true;
      score.current?.dispose();
      score.current = null;
    };
  }, []);

  const keep = (next: StorySave) => {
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
  const begin = () => {
    hush();
    // A tap: the only moment a browser lets sound begin.
    score.current?.start();
    at.current = null;
    keep({ step: 'fight', run: Date.now() });
    setPhase('fight');
  };
  const goOn = () => {
    if (!save) return;
    at.current = save;
    setFrom(save.step);
    const next = phaseOf(save.step);
    if (next === 'fight' || next === 'desert') {
      hush();
      score.current?.start();
    }
    setPhase(next);
  };
  const reached = (step: Step) => {
    if (at.current) keep({ ...at.current, step });
  };
  const answered = (who: Answer) => {
    if (!at.current) return;
    at.current = { ...at.current, who };
    setSave(at.current);
    void saveStory(at.current);
  };

  if (phase === 'fight')
    return (
      <StoryFight
        onDown={() => {
          reached('crash');
          setFrom('crash');
          setLight(true);
          setPhase('desert');
        }}
      />
    );
  if (phase === 'desert')
    return (
      <>
        <StoryDesert
          step={from}
          score={score.current}
          onStep={reached}
          onAnswer={answered}
          onEnd={() => {
            setFrom('tower');
            setPhase('road');
          }}
        />
        {light && <Light onGone={() => setLight(false)} />}
      </>
    );

  if (phase === 'tower')
    return (
      <CoverFight
        who="yellow"
        stage={Math.max(0, stretchOf(from))}
        onStage={(n) => reached(CLIMB[n])}
        onLeave={() => setPhase('title')}
        onDone={() => {
          reached('done');
          setPhase('end');
        }}
      />
    );

  if (phase === 'road')
    return (
      <Stage>
        <div aria-hidden style={behind} />
        <section style={page}>
          <div style={{ width: '100%', maxWidth: 360, display: 'grid', gap: 16 }}>
            {ROAD.map((text) => (
              <p key={text} style={{ margin: 0, fontSize: 20, lineHeight: 1.5 }}>
                {text}
              </p>
            ))}
            <button
              type="button"
              {...tap(() => {
                score.current?.dispose();
                setPhase('tower');
              })}
              style={{ ...main, marginTop: 16 }}
            >
              Go up the mountain
            </button>
          </div>
        </section>
      </Stage>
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
            {end ? TOWER_WON : 'He comes down on Mars with a man’s memories and no name.'}
          </p>
          {error && (
            <p role="alert" style={{ margin: 0, fontSize: 16 }}>
              The sign-in did not work. Your story is still here.
            </p>
          )}
          {!end && underway && (
            <button type="button" {...tap(goOn)} style={main}>
              Continue
              <span style={{ display: 'block', fontSize: 14 }}>{STEP_NAMES[save.step]}</span>
            </button>
          )}
          <button type="button" {...tap(begin)} style={end || underway ? wide : main}>
            {end || underway ? 'Start over' : 'Begin'}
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
