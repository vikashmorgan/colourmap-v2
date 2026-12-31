'use client';

/**
 * Your team after the race (docs/specs/drive-race-pit.md): they tell you how it went, you say what you
 * want for the next one, and the levers are yours. Asked 2026-12-30: "you talk to your team, and you can
 * adapt the metrics … each thing you add reduces from the other"; 2026-12-31: "make race sliders at the
 * end of the race for next one". Its rules are lib/art/bike-tune.ts and
 * race-teams.ts.
 */

import { type KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';
import Talk, { Plate, TEAM_LETTERS } from '@/components/talk/Talk';
import {
  doesNow,
  keepTune,
  LEVERS,
  type Lever,
  loadTune,
  MOST,
  moved,
  setTo,
  type Tune,
} from '@/lib/art/bike-tune';
import { ASKS, type AskId, BOX_OF, pitTalk, teamOf, WORDS } from '@/lib/art/race-teams';
import type { RacerId } from '@/lib/art/racers';
import { standing } from '@/lib/art/stand-still';
import { inkOn, type Mouth, TalkRun, YOURS } from '@/lib/art/talk';
import { type TalkTeam, TEAM_BOXES } from '@/lib/art/talk-teams';
import { tap } from '@/lib/hooks/tap';
import styles from './pit-stop.module.css';
import type { PitLook } from './pit-view';

export interface PitStopProps {
  /** Who you race as: whose team it is, and whose bike. */
  racer: RacerId;
  /** You won. */
  first: boolean;
  mouth: () => Mouth | null;
  /** What the picture should be about now. */
  onLook: (look: PitLook) => void;
  /** Done here. */
  onGo: () => void;
}

export default function PitStop({ racer, first, mouth, onLook, onGo }: PitStopProps) {
  const team = teamOf(racer);
  const [run] = useState(() => new TalkRun(pitTalk(team, first), 'ask'));
  const [tune, setTune] = useState(() => loadTune(racer));
  const [, again] = useState(0);
  const change = (next: Tune) => {
    setTune(next);
    keepTune(racer, next);
  };

  useEffect(() => {
    let raf = 0;
    let last = 0;
    let shown = '';
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
      last = t;
      if (!standing()) run.step(dt);
      const now = `${run.beat?.id} ${run.line?.text}`;
      if (now !== shown) {
        shown = now;
        again((n) => n + 1);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [run]);

  const look: PitLook = !run.beat ? 'levers' : run.choices.length ? 'choose' : 'talk';
  useEffect(() => onLook(look), [look, onLook]);

  const pick = (id: string) => {
    const by = Object.entries(ASKS[id as AskId].tune ?? {});
    if (!run.answer(id)) return;
    if (!by.length) return onGo();
    change(by.reduce((t, [lever, n]) => moved(t, lever as Lever['id'], n), tune));
    again((n) => n + 1);
  };
  const next = useCallback(() => {
    run.goOn();
    again((n) => n + 1);
  }, [run]);

  if (run.beat)
    return (
      <Talk
        line={run.line}
        coat={WORDS[team].coat}
        team={BOX_OF[team]}
        choices={run.choices}
        mouth={mouth}
        onNext={next}
        onPick={pick}
      />
    );
  return <Levers tune={tune} team={BOX_OF[team]} onTune={change} onGo={onGo} />;
}

function Levers({
  tune,
  team,
  onTune,
  onGo,
}: {
  tune: Tune;
  team: TalkTeam;
  onTune: (tune: Tune) => void;
  onGo: () => void;
}) {
  const box = useRef<HTMLFieldSetElement>(null);
  useEffect(() => box.current?.querySelector('input')?.focus({ preventScroll: true }), []);
  // Up and down go from lever to lever; left and right are the lever's own. None reaches the game.
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape') return;
    e.stopPropagation();
    const all = [...(box.current?.querySelectorAll('input') ?? [])];
    const at = all.indexOf(e.target as HTMLInputElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const by = e.key === 'ArrowDown' ? 1 : -1;
      all[(Math.max(0, at) + by + all.length) % all.length]?.focus();
    } else if (e.key === 'Enter' && at >= 0 && !e.repeat) {
      e.preventDefault();
      onGo();
    }
  };
  const { paint, ink } = TEAM_BOXES[team];
  return (
    <fieldset
      ref={box}
      data-testid="levers"
      data-team={team}
      className={`${styles.levers} ${TEAM_LETTERS}`}
      style={{ color: ink }}
      onKeyDown={key}
    >
      <Plate paint={paint} seed={11} team={team} />
      <legend className="sr-only">Your bike for the next race</legend>
      {LEVERS.map((l) => (
        <div key={l.id} className={styles.lever}>
          {([0, 1] as const).map((end) => (
            <button
              key={l.ends[end].name}
              type="button"
              className={end ? styles.right : styles.left}
              aria-label={`${l.name}: more ${l.ends[end].name.toLowerCase()}`}
              disabled={tune[l.id] === (end ? MOST : -MOST)}
              {...tap(() => onTune(moved(tune, l.id, end ? 1 : -1)))}
            >
              {l.ends[end].name}
            </button>
          ))}
          <input
            type="range"
            min={-MOST}
            max={MOST}
            step={1}
            value={tune[l.id]}
            aria-label={l.name}
            aria-valuetext={doesNow(l, tune[l.id])}
            onChange={(e) => onTune(setTo(tune, l.id, Number(e.target.value)))}
          />
          <p aria-hidden>
            {l.name}: {doesNow(l, tune[l.id])}
          </p>
        </div>
      ))}
      <button type="button" className={styles.go} style={{ color: inkOn(YOURS) }} {...tap(onGo)}>
        <Plate paint={YOURS} seed={5} />
        <span>Done</span>
      </button>
    </fieldset>
  );
}
