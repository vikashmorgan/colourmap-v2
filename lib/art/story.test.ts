import { describe, expect, it } from 'vitest';
import { COVER_STAGES } from './cover-fight';
import {
  begin,
  after as beyond,
  CAMP,
  CHIEF_TIME,
  CLIMB,
  type Desert,
  type DesertEvent,
  DISH_LINES,
  endFilm,
  FILM_LINES,
  FILM_TIME,
  type Film,
  GAP,
  goalOf,
  isAnswer,
  isStep,
  LAMP,
  type Line,
  lineAt,
  newDesert,
  ROAM,
  RUSHES,
  STEP_LINES,
  STEPS,
  startOf,
  stepDesert,
  stretchOf,
  TALK,
  taskOf,
} from './story';

const AWAY: [number, number] = [0, 0];
const quiet = { you: AWAY, foes: 0, down: false, open: false };
/** Runs it on, and what happened. */
function run(d: Desert, secs: number, see: Partial<typeof quiet> = {}): DesertEvent[] {
  const out: DesertEvent[] = [];
  for (let t = 0; t < secs; t += 0.1) out.push(...stepDesert(d, { ...quiet, ...see }, 0.1));
  return out;
}
/** Walks it on, this many metres any way you like, and what happened. */
function walk(d: Desert, metres: number, way: [number, number], open = false): DesertEvent[] {
  const out: DesertEvent[] = [];
  const from = d.was ?? AWAY;
  for (let m = 0; m <= metres && !d.film; m += 0.5) {
    const you: [number, number] = [from[0] + way[0] * m, from[1] + way[1] * m];
    out.push(...stepDesert(d, { ...quiet, you, open }, 0.1));
  }
  return out;
}
const WAYS: [number, number][] = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];
const films = (out: DesertEvent[]) => out.flatMap((e) => (e.type === 'film' ? [e.film] : []));
const steps = (out: DesertEvent[]) => out.flatMap((e) => (e.type === 'step' ? [e.step] : []));

describe('the steps', () => {
  it('know themselves and their order', () => {
    expect(isStep('ambush')).toBe(true);
    expect(isStep('moon')).toBe(false);
    expect(beyond('gap', 'walk')).toBe(true);
    expect(beyond('walk', 'walk')).toBe(false);
  });

  it('come down from the fight into the crash, wake, and let you walk any way you like', () => {
    const d = newDesert('fight');
    expect(d.film?.id).toBe('crash');
    const out = run(d, FILM_TIME.crash + 0.2);
    expect(steps(out)).toEqual(['walk']);
    expect(films(out)).toEqual(['wake']);
    expect(goalOf(d)).toBeNull();
    // Somebody plays on the broken radio, once, before you may walk.
    expect(films(run(d, FILM_TIME.wake + 0.2))).toEqual(['radio']);
    expect(taskOf(d)).toBeNull();
    expect(run(d, FILM_TIME.radio + 0.2)).toEqual([{ type: 'over', film: 'radio' }]);
    // Nowhere you have to go: words, and no mark on the ground.
    expect(goalOf(d)).toBeNull();
    expect(taskOf(d)).toBe('Walk, any way you like');
    // Whoever only stands there is left alone with the music.
    expect(run(d, 300)).toEqual([]);
  });

  it('open the wide view where it lies open, whichever way you went, and at the latest anywhere', () => {
    for (const way of WAYS) {
      const d = newDesert('walk');
      d.film = null;
      expect(walk(d, ROAM.view - 5, way, true)).toEqual([]);
      expect(films(walk(d, 10, way, true))).toEqual(['vista']);
      expect(taskOf(d)).toBeNull();
      expect(steps(run(d, FILM_TIME.vista + 0.2))).toEqual(['sand']);
      const shut = newDesert('walk');
      shut.film = null;
      expect(walk(shut, ROAM.most - 5, way)).toEqual([]);
      expect(films(walk(shut, 10, way))).toEqual(['vista']);
    }
  });

  it('send both rushes of the sand, each only once the one before is beaten', () => {
    const d = newDesert('sand');
    expect(run(d, 5)).toEqual([]);
    expect(taskOf(d)).toBe('Keep walking');
    const first = run(d, 3);
    expect(first).toEqual([{ type: 'rush', foes: RUSHES.sand?.[0].foes, n: 0 }]);
    expect(run(d, 20, { foes: 1 })).toEqual([]);
    expect(run(d, 6)).toEqual([{ type: 'rush', foes: RUSHES.sand?.[1].foes, n: 1 }]);
    expect(steps(run(d, 4))).toEqual(['ambush']);
    expect(goalOf(d)).toBeNull();
    expect(taskOf(d)).toBe('Keep walking');
  });

  it('spring the ambush wherever you go, after some quiet, and on whoever only stands there', () => {
    for (const way of WAYS) {
      const d = newDesert('ambush');
      expect(walk(d, ROAM.quiet - 5, way)).toEqual([]);
      expect(walk(d, 10, way).map((e) => e.type)).toEqual(['rush', 'film']);
    }
    const still = newDesert('ambush');
    expect(run(still, ROAM.wait - 1)).toEqual([]);
    expect(films(run(still, 2))).toEqual(['rise']);
  });

  it('meet you at once when you come near their camp, so that nobody finds it empty', () => {
    const near: [number, number] = [CAMP[0] - ROAM.home + 5, CAMP[1]];
    for (const step of ['walk', 'sand', 'ambush'] as const) {
      const d = newDesert(step);
      d.film = null;
      const out = run(d, 0.1, { you: near });
      expect(d.step).toBe('ambush');
      expect(films(out)).toEqual(['rise']);
      expect(out.some((e) => e.type === 'rush')).toBe(true);
    }
  });

  it('hold the men back while they are filmed, and end with the chief', () => {
    const d = newDesert('ambush');
    walk(d, ROAM.quiet + 5, [1, 0]);
    expect(d.film?.id).toBe('rise');
    expect(taskOf(d)).toBeNull();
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
    // You are sent to a place beside the fire, not into it.
    const goal = goalOf(d);
    if (!goal) throw new Error('no goal');
    expect(goal.name).toBe('Their fire');
    const off = Math.hypot(goal.at[0] - CAMP[0], goal.at[1] - CAMP[1]);
    expect(off).toBeGreaterThan(4);
    expect(off).toBeLessThan(6.5);
    expect(films(run(d, 0.1, { you: goal.at }))).toEqual(['lights']);
    const out = run(d, FILM_TIME.lights + 0.2);
    expect(steps(out)).toEqual(['gap']);
    expect(films(out)).toEqual(['gap']);
  });

  it('end at the canyon, where the outpost begins', () => {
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
    expect(stretchOf('lake')).toBe(-1);
    for (const [i, s] of CLIMB.entries()) expect(beyond(s, CLIMB[i - 1] ?? 'gap')).toBe(true);
    expect(beyond('lake', 'top')).toBe(true);
    expect(beyond('guest', 'lake')).toBe(true);
    // Then the station, and the way to the Rebel town.
    for (const [i, s] of LAMP.entries()) expect(beyond(s, LAMP[i - 1] ?? 'guest')).toBe(true);
    expect(beyond('rebels', 'bike')).toBe(true);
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

  it('leaves the nine seconds to the saxophone, and the hole in the minute', () => {
    const quiet = (lines: Line[], a: number, b: number) => {
      for (let t = a; t < b; t += 0.1) expect(lineAt(lines, t), `at ${t}`).toBeNull();
    };
    quiet(FILM_LINES.radio, 3.6, 10.6);
    quiet(DISH_LINES, 17, 35.7);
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
