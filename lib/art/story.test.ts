import { describe, expect, it } from 'vitest';
import { COVER_STAGES } from './cover-fight';
import {
  begin,
  after as beyond,
  CAMP,
  CHIEF_TIME,
  CLIMB,
  CREST,
  type Desert,
  type DesertEvent,
  endFilm,
  FILM_LINES,
  FILM_TIME,
  type Film,
  GAP,
  goalOf,
  HOLLOW,
  isAnswer,
  isStep,
  lineAt,
  newDesert,
  RUSHES,
  STEP_LINES,
  STEPS,
  startOf,
  stepDesert,
  stretchOf,
  TALK,
} from './story';

const AWAY: [number, number] = [0, 0];
const quiet = { you: AWAY, foes: 0, down: false };
/** Runs it on, and what happened. */
function run(d: Desert, secs: number, see: Partial<typeof quiet> = {}): DesertEvent[] {
  const out: DesertEvent[] = [];
  for (let t = 0; t < secs; t += 0.1) out.push(...stepDesert(d, { ...quiet, ...see }, 0.1));
  return out;
}
const films = (out: DesertEvent[]) => out.flatMap((e) => (e.type === 'film' ? [e.film] : []));
const steps = (out: DesertEvent[]) => out.flatMap((e) => (e.type === 'step' ? [e.step] : []));

describe('the steps', () => {
  it('know themselves and their order', () => {
    expect(isStep('ambush')).toBe(true);
    expect(isStep('moon')).toBe(false);
    expect(beyond('gap', 'walk')).toBe(true);
    expect(beyond('walk', 'walk')).toBe(false);
  });

  it('come down from the fight into the crash, wake, and see the wide view from the crest', () => {
    const d = newDesert('fight');
    expect(d.film?.id).toBe('crash');
    const out = run(d, FILM_TIME.crash + 0.2);
    expect(steps(out)).toEqual(['walk']);
    expect(films(out)).toEqual(['wake']);
    expect(goalOf(d)).toBeNull();
    run(d, FILM_TIME.wake + 0.2);
    expect(goalOf(d)?.at).toEqual(CREST);
    expect(films(run(d, 0.2, { you: CREST }))).toEqual(['vista']);
    expect(steps(run(d, FILM_TIME.vista + 0.2))).toEqual(['sand']);
  });

  it('send both rushes of the sand, each only once the one before is beaten', () => {
    const d = newDesert('sand');
    const first = run(d, 3);
    expect(first).toEqual([{ type: 'rush', foes: RUSHES.sand?.[0].foes, n: 0 }]);
    expect(run(d, 20, { foes: 1 })).toEqual([]);
    expect(run(d, 6)).toEqual([{ type: 'rush', foes: RUSHES.sand?.[1].foes, n: 1 }]);
    expect(steps(run(d, 4))).toEqual(['ambush']);
    expect(goalOf(d)?.at).toEqual(HOLLOW);
  });

  it('spring the ambush only when you come near, and hold the men back while it is filmed', () => {
    const d = newDesert('ambush');
    expect(run(d, 30)).toEqual([]);
    const out = run(d, 0.1, { you: HOLLOW });
    expect(out.map((e) => e.type)).toEqual(['rush', 'film']);
    expect(goalOf(d)).toBeNull();
    run(d, FILM_TIME.rise + 0.2, { foes: 3 });
    expect(d.film).toBeNull();
    const more = run(d, 2);
    expect(more.map((e) => e.type)).toEqual(['rush']);
    const next = run(d, 4);
    expect(steps(next)).toEqual(['chief']);
    expect(films(next)).toEqual(['chief']);
  });

  it('are lost to the chief by design: when you go down, or when he has had enough', () => {
    for (const [secs, down] of [
      [0.2, true],
      [CHIEF_TIME + 0.2, false],
    ] as const) {
      const d = newDesert('chief');
      begin(d, 'chief');
      run(d, FILM_TIME.chief + 0.2, { foes: 1 });
      expect(films(run(d, secs, { foes: 1, down }))).toEqual(['talk']);
      expect(d.lost).toBe(false);
      // He waits for your answer as long as it takes.
      expect(run(d, 300)).toEqual([]);
      const out = endFilm(d);
      expect(steps(out)).toEqual(['camp']);
      expect(films(out)).toEqual(['camp']);
    }
  });

  it('take you home to their fire, where the chief shows you the mountain and then the rocks', () => {
    const d = newDesert('camp');
    run(d, FILM_TIME.camp + 0.2);
    expect(goalOf(d)?.at).toEqual(CAMP);
    expect(films(run(d, 0.1, { you: CAMP }))).toEqual(['lights']);
    const out = run(d, FILM_TIME.lights + 0.2);
    expect(steps(out)).toEqual(['gap']);
    expect(films(out)).toEqual(['gap']);
  });

  it('end at the gap in the rocks, where the outpost begins', () => {
    const d = newDesert('gap');
    expect(goalOf(d)?.at).toEqual(GAP);
    expect(films(run(d, 0.1, { you: GAP }))).toEqual(['arrive']);
    expect(steps(run(d, FILM_TIME.arrive + 0.2))).toEqual(['outpost']);
    expect(run(d, 5, { down: true })).toEqual([]);
  });

  it('stop where you fall anywhere else, and begin again', () => {
    const d = newDesert('sand');
    expect(run(d, 0.1, { down: true })).toEqual([{ type: 'lost' }]);
    expect(d.lost).toBe(true);
    expect(goalOf(d)).toBeNull();
    expect(run(d, 5)).toEqual([]);
    begin(d, 'sand');
    expect(d.lost).toBe(false);
  });

  it('go up the mountain by its stretches, each one a place to go on from', () => {
    expect(CLIMB).toHaveLength(COVER_STAGES.length + 1);
    expect(CLIMB.map(stretchOf)).toEqual([0, 1, 2, 3, 4]);
    expect(stretchOf('gap')).toBe(-1);
    expect(stretchOf('done')).toBe(-1);
    for (const [i, s] of CLIMB.entries()) expect(beyond(s, CLIMB[i - 1] ?? 'gap')).toBe(true);
    expect(beyond('done', 'top')).toBe(true);
  });

  it('do nothing for a skip when no film runs', () => {
    expect(endFilm(newDesert('sand'))).toEqual([]);
  });

  it('each start somewhere, and none on top of the goal', () => {
    for (const s of STEPS) {
      const { at } = startOf(s);
      const d = newDesert(s);
      d.film = null;
      const goal = goalOf(d);
      if (goal) expect(Math.hypot(at[0] - goal.at[0], at[1] - goal.at[1])).toBeGreaterThan(30);
    }
  });
});

describe('what is said', () => {
  it('stays long enough to be read, and then goes', () => {
    const lines = [
      { at: 1, text: 'One.' },
      { at: 5, text: 'Two.' },
    ];
    expect(lineAt(lines, 0.5)).toBeNull();
    expect(lineAt(lines, 1.5)?.text).toBe('One.');
    expect(lineAt(lines, 4)).toBeNull();
    expect(lineAt(lines, 5)?.text).toBe('Two.');
    expect(lineAt(undefined, 1)).toBeNull();
  });

  it('fits inside its film', () => {
    for (const [film, lines] of Object.entries(FILM_LINES))
      for (const l of lines) expect(l.at).toBeLessThan(FILM_TIME[film as Film] - 2);
  });

  it('has an answer of the chief for everything you can say', () => {
    for (const a of TALK.answers) {
      expect(isAnswer(a.id)).toBe(true);
      expect(TALK.replies[a.id].length).toBeGreaterThan(0);
    }
    expect(isAnswer('pirate')).toBe(false);
  });

  it('is told by a man who has lost his name, and not by the detective', () => {
    const said = [...Object.values(FILM_LINES), ...Object.values(STEP_LINES)].flat();
    expect(said.some((l) => !l.who && l.text.includes('except my name'))).toBe(true);
    expect(TALK.answers.map((a) => a.text)).toContain('A man.');
    expect(said.concat(TALK.answers as never[]).some((l) => /detective/i.test(l.text))).toBe(false);
  });
});
