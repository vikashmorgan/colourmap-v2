import { describe, expect, it } from 'vitest';
import { canFinish, duck, finish, punch, SWINGS } from './fist-fight';
import { REBELS } from './rebel-bar';
import {
  canStandUp,
  DOWN,
  meets,
  newPit,
  nextInPit,
  type PitEvent,
  pitTalk,
  standUp,
  stepPit,
} from './rebel-pit';
import { TalkRun } from './talk';

const DT = 1 / 30;

describe('the talk round the pit', () => {
  it('leads from every beat to the end, whatever you answer', () => {
    for (const beats of [meets(true), meets(false), DOWN]) {
      const ids = beats.map((b) => b.id);
      for (const b of beats) {
        for (const to of [b.to, ...(b.choices ?? []).map((c) => c.to)])
          if (to) expect(ids).toContain(to);
        if (b.who) expect(Object.keys(REBELS)).toContain(b.who);
      }
      const n = beats.find((b) => b.choices)?.choices?.length ?? 1;
      for (let i = 0; i < n; i++) {
        const run = new TalkRun(beats, beats[0].id, () => {});
        for (let j = 0; j < 60 && run.beat; j++) {
          run.step(20);
          if (run.choices.length) run.answer(run.choices[i].id);
          else if (run.beat?.says) run.goOn();
        }
        expect(run.beat).toBeNull();
      }
    }
  });
  it('knows who was first home', () => {
    expect(meets(true)[1].says).toMatch(/cut me off/);
    expect(meets(false)[1].says).toMatch(/postman/);
  });
});

describe('the evening in the pit', () => {
  it('goes from the talk to the fight, he goes down, and it is over', () => {
    const run = newPit(true);
    expect(pitTalk(run)).toEqual(meets(true));
    expect(stepPit(run, 1)).toEqual([]);
    expect(nextInPit(run)).toEqual([{ type: 'part', part: 'fight' }]);
    expect(pitTalk(run)).toBeNull();
    expect(nextInPit(run)).toEqual([]);
    const events: PitEvent[] = [];
    for (let i = 0; i < 3000 && run.part === 'fight'; i++) {
      const { fight: f } = run;
      if (canFinish(f)) finish(f);
      else if (f.him.act === 'shows' && f.him.s > SWINGS[f.him.swing].shows - 0.1) duck(f);
      else if (f.him.act !== 'shows') punch(f);
      events.push(...stepPit(run, DT));
    }
    expect(events.at(-1)).toEqual({ type: 'part', part: 'down' });
    expect(pitTalk(run)).toBe(DOWN);
    expect(nextInPit(run)).toEqual([{ type: 'part', part: 'done' }]);
    expect(nextInPit(run)).toEqual([]);
  });
  it('lets you stand up again when you have lost, and remembers it', () => {
    const run = newPit(false);
    nextInPit(run);
    expect(standUp(run)).toBe(false);
    for (let i = 0; i < 3000 && !canStandUp(run); i++) stepPit(run, DT);
    expect(standUp(run)).toBe(true);
    expect(run.fight).toMatchObject({ losses: 1, over: null });
    expect(run.part).toBe('fight');
  });
});
