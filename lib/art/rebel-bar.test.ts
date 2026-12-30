import { describe, expect, it } from 'vitest';
import {
  type BarRun,
  barHint,
  canRetry,
  newBar,
  nextPart,
  REBELS,
  retryBar,
  stepBar,
  TALKS,
} from './rebel-bar';
import { TalkRun } from './talk';

const DT = 1 / 30;
const wrestle = (run: BarRun, hold: (r: BarRun) => boolean, most = 90) => {
  const seen = [];
  for (let t = 0; t < most && run.part === 'wrestle' && !canRetry(run); t += DT)
    seen.push(...stepBar(run, hold(run), DT));
  return seen;
};

describe('the bikers’ bar in the story', () => {
  it('has talks that all come to their end, whatever you answer', () => {
    for (const beats of Object.values(TALKS)) {
      const ids = beats.map((b) => b.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const b of beats) {
        for (const to of [b.to, ...(b.choices ?? []).map((c) => c.to)])
          if (to) expect(ids).toContain(to);
        if (b.who) expect(Object.keys(REBELS)).toContain(b.who);
        if (!b.says) expect(b.hold).toBeGreaterThan(1);
      }
      for (const pick of [0, -1]) {
        const talk = new TalkRun(beats, beats[0].id);
        let s = 0;
        while (talk.beat && s < 300) {
          talk.step(DT);
          s += DT;
          const c = talk.choices.at(pick);
          if (c) talk.answer(c.id);
        }
        expect(talk.beat).toBeNull();
      }
    }
  });

  it('goes from the door to the drum, to the drinks, and is over', () => {
    const run = newBar();
    expect(run.part).toBe('hello');
    expect(stepBar(run, true, 1)).toEqual([]);
    nextPart(run);
    expect(run.part).toBe('wrestle');
    const seen = wrestle(run, (r) => r.game?.mood === 'tires' || (r.game?.at ?? 0) < -0.4);
    expect(seen).toContainEqual({ type: 'game', event: 'won' });
    expect(run.part).toBe('beaten');
    expect(nextPart(run)).toContainEqual({ type: 'step', step: 'drinks' });
    nextPart(run);
    expect(run.part).toBe('done');
    expect(nextPart(run)).toEqual([]);
  });

  it('lets you put your arm up again after you lost', () => {
    const run = newBar();
    nextPart(run);
    retryBar(run);
    expect(run.game?.losses).toBe(0);
    wrestle(run, () => false);
    expect(canRetry(run)).toBe(true);
    expect(barHint(run, true)).toBe('');
    retryBar(run);
    expect(run.game).toMatchObject({ losses: 1, over: null, at: 0 });
    expect(barHint(run, true)).not.toBe('');
  });

  it('can begin at the drinks', () => {
    const run = newBar('drinks');
    expect(run.part).toBe('drinks');
    expect(barHint(run, true)).toBe('');
  });
});
