import { describe, expect, it } from 'vitest';
import {
  BUBBLE,
  BURIED,
  CROWD,
  dropEgg,
  EGG_TIME,
  type Eggs,
  eggLineAt,
  eggPosts,
  FINDS,
  freeSand,
  freeSky,
  hangEgg,
  MIDDLE,
  MYSTERY_SAY,
  newEggs,
  nextFind,
  nextGold,
  RIDDLE_SAY,
  RIDDLES,
  type RiddleId,
  riddleNow,
  SAND_SLOTS,
  SKY_SLOTS,
  sandEggAt,
  sayOf,
  skyHigh,
  stepEggs,
  TOUCH,
  TREASURE_SAY,
} from './dali-eggs';
import { GREAT, SCALE } from './dali-stroll';
import { DUNES, START } from './lizard-land';
import type { Vec2 } from './lizard-ride';
import { MARS_EGGS } from './mars-eggs';

const FAR: Vec2 = [9999, 9999];
const run = (e: Eggs, you: Vec2, secs: number) => {
  const out: ReturnType<typeof stepEggs> = [];
  for (let t = 0; t < secs - 1e-6; t += 0.1) out.push(...stepEggs(e, you, 0.1));
  return out;
};
const beside = (slot: number): Vec2 => {
  const { pos, half } = SAND_SLOTS[slot];
  return [pos[0] + half + TOUCH - 0.1, pos[1]];
};
/** Opens eggs until this find has come. */
const until = (id: string) => {
  const e = newEggs();
  e.left = FINDS.filter((f) => f.id === id);
  const events = run(e, beside(2), 0.1);
  return { e, events };
};

describe('where his eggs may be', () => {
  it('keeps those on the sand clear of the way he rides, of each other and of your start', () => {
    const wide = 0.24 * SCALE * GREAT.size;
    SAND_SLOTS.forEach((a, i) => {
      const out = Math.hypot(a.pos[0] - MIDDLE[0], a.pos[1] - MIDDLE[1]);
      expect(out - a.half).toBeGreaterThan(GREAT.r + wide + 1);
      expect(Math.hypot(a.pos[0] - START.at[0], a.pos[1] - START.at[1])).toBeGreaterThan(20);
      for (const b of SAND_SLOTS.slice(i + 1))
        expect(Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1])).toBeGreaterThan(10);
    });
  });

  it('keeps those in the sky off the sand, off each other and off the ones that were there', () => {
    const all = [
      ...SKY_SLOTS.map(({ pos, high, half }) => [pos[0], high, pos[1], half]),
      ...MARS_EGGS,
    ];
    SKY_SLOTS.forEach((s, i) => {
      expect(s.high - s.half).toBeGreaterThan(8);
      const [x, y, z, r] = all[i];
      all.forEach(([x2, y2, z2, r2], j) => {
        if (j !== i) expect(Math.hypot(x - x2, y - y2, z - z2)).toBeGreaterThan(r + r2);
      });
    });
  });

  it('takes the free place nearest ahead, and none when all are taken', () => {
    const e = newEggs();
    const first = freeSand(e, SAND_SLOTS[0].round);
    expect(first).toBe(0);
    for (let i = 0; i < 5; i++) dropEgg(e, freeSand(e, 1), { pos: MIDDLE, high: 3 });
    expect(new Set(e.sand.map((s) => s.slot)).size).toBe(8);
    expect(freeSand(e, 1)).toBe(-1);
    const near = freeSky(e, 0);
    hangEgg(e, near);
    expect(freeSky(e, 0)).not.toBe(near);
    for (const i of SKY_SLOTS.keys()) hangEgg(e, i);
    expect(freeSky(e, 0)).toBe(-1);
  });
});

describe('too many in the sky', () => {
  const crowd = () => {
    const e = newEggs();
    for (let i = 0; i < CROWD.many - 1; i++) hangEgg(e, i);
    return e;
  };

  it('stay, all of them, while there are few', () => {
    const e = crowd();
    expect(run(e, FAR, 60)).toEqual([]);
    expect(e.sky).toHaveLength(CROWD.many - 1);
  });

  it('burst like bubbles, the oldest first, one after another, until a few are left', () => {
    const e = crowd();
    hangEgg(e, 9);
    const said = run(e, FAR, 1.8 + BUBBLE.burst);
    expect(said.filter((x) => x.type === 'bubble').length).toBeLessThan(CROWD.many - CROWD.few);
    said.push(...run(e, FAR, 20));
    const gone = said.filter((x) => x.type === 'bubble');
    expect(gone.map((x) => x.pos)).toEqual([0, 1, 2, 3].map((i) => SKY_SLOTS[i].pos));
    expect(gone.map((x) => x.first)).toEqual([true, false, false, false]);
    expect(e.sky.map((s) => s.slot)).toEqual([4, 5, 6, 9]);
    // Their places are free again.
    expect(freeSky(e, SKY_SLOTS[1].round - 0.7)).toBe(1);
  });

  it("leaves a riddle's great egg and the moon", () => {
    const e = newEggs();
    e.sky.push({ id: 90, kind: 'moon', pos: [0, 0], high: 40, half: 3, since: 0 });
    e.riddle = { id: 'comb', since: 0 };
    run(e, RIDDLES.comb.at, 0.1);
    for (let i = 0; i < CROWD.many; i++) hangEgg(e, i);
    run(e, FAR, 20);
    expect(e.sky).toHaveLength(CROWD.few + 2);
    expect(e.sky[0].kind).toBe('moon');
    expect(e.sky[1].half).toBe(9);
  });
});

describe('an egg that falls', () => {
  it('goes up a little, comes down in its place, and thuds a quarter under the sand', () => {
    const e = newEggs();
    dropEgg(e, 0, { pos: MIDDLE, high: 3.5 });
    const egg = e.sand[3];
    expect(sandEggAt(egg)).toMatchObject({ pos: MIDDLE, high: 3.5 });
    run(e, FAR, EGG_TIME.fall / 3);
    expect(sandEggAt(egg).high).toBeGreaterThan(4);
    const { pos, half } = SAND_SLOTS[0];
    expect(run(e, FAR, EGG_TIME.fall)).toEqual([{ type: 'thud', pos, half }]);
    const now = sandEggAt(egg);
    expect(now.pos).toEqual(pos);
    // Its foot is a quarter of its whole length down.
    expect(half - now.high).toBeCloseTo(BURIED * 2 * half);
  });

  it('is of gold, but every third is plain shell', () => {
    const e = newEggs();
    const said: boolean[] = [];
    for (let i = 0; i < 5; i++) {
      said.push(nextGold(e));
      dropEgg(e, freeSand(e, 0), { pos: MIDDLE, high: 3 });
    }
    expect(e.sand.map((s) => s.gold)).toEqual([true, false, true, ...said]);
    expect(e.sand.filter((s) => !s.gold)).toHaveLength(3);
  });

  it('is drawn from the foot, up one side and down the other', () => {
    expect(eggLineAt(0)[1]).toBe(-1);
    expect(eggLineAt(0.25)[0]).toBeLessThan(-0.6);
    expect(eggLineAt(0.5)[1]).toBe(1);
    expect(eggLineAt(0.75)[0]).toBeGreaterThan(0.6);
    expect(eggLineAt(2)[1]).toBeCloseTo(-1);
  });
});

describe('what is in them', () => {
  it('opens when you come right up to it, and not before', () => {
    const e = newEggs();
    const { pos, half } = SAND_SLOTS[2];
    expect(run(e, [pos[0] + half + TOUCH + 0.5, pos[1]], 1)).toEqual([]);
    expect(run(e, beside(2), 1)).toEqual([{ type: 'crack', find: FINDS[0], pos, gold: true }]);
    expect(e.sand[0]).toMatchObject({ state: 'open', find: FINDS[0] });
  });

  it('is solid while it lies there, lower once open, and gone once it has sunk', () => {
    const e = newEggs();
    const floor = () => 5;
    expect(eggPosts(e, floor)).toHaveLength(3);
    const whole = eggPosts(e, floor)[0].top as number;
    run(e, beside(2), 0.1);
    expect(eggPosts(e, floor)[0].top).toBeLessThan(whole);
    const lay = sandEggAt(e.sand[0]).high;
    run(e, FAR, EGG_TIME.sink + EGG_TIME.sunk / 2);
    expect(eggPosts(e, floor)).toHaveLength(2);
    expect(sandEggAt(e.sand[0]).high).toBeLessThan(lay);
    run(e, FAR, EGG_TIME.sunk);
    expect(e.sand).toHaveLength(2);
  });

  it('brings every find once, no second riddle while you are at one, then the rest again', () => {
    const e = newEggs();
    const got = FINDS.map(() => nextFind(e));
    expect(got).toEqual(FINDS);
    expect(nextFind(e)).toEqual(FINDS[0]);
    const held = newEggs();
    held.riddle = { id: 'hats', since: 0 };
    const kinds = Array.from({ length: 9 }, () => nextFind(held).kind);
    expect(kinds).not.toContain('riddle');
    held.riddle = null;
    expect(nextFind(held).kind).toBe('riddle');
  });

  it('has words for each', () => {
    const said = FINDS.map(sayOf);
    expect(new Set(said).size).toBe(7);
    expect(said).toContain(TREASURE_SAY.watch);
    expect(said).toContain(MYSTERY_SAY.moon);
    expect(said).toContain(RIDDLE_SAY);
  });

  it('lets an egg and a moon climb out and stay up', () => {
    for (const [id, kind] of [
      ['nest', 'egg'],
      ['moon', 'moon'],
    ]) {
      const { e } = until(id);
      expect(e.sky).toHaveLength(1);
      expect(e.sky[0]).toMatchObject({ kind, rises: true });
      expect(skyHigh(e.sky[0])).toBeLessThan(1);
      run(e, FAR, 60);
      expect(skyHigh(e.sky[0])).toBeCloseTo(e.sky[0].high);
    }
    expect(until('butterflies').e.sky).toHaveLength(0);
  });
});

describe('his riddles', () => {
  it('stay with you, with a hint after a while, until you stand at the answer', () => {
    const { e } = until('comb');
    const { text, hint, at, near } = RIDDLES.comb;
    expect(riddleNow(e)).toBe(text);
    run(e, FAR, EGG_TIME.hint + 1);
    expect(riddleNow(e)).toBe(`${text} ${hint}`);
    expect(run(e, [at[0], at[1] + near - 1], 0.1)).toEqual([{ type: 'solved', id: 'comb' }]);
    expect(riddleNow(e)).toBeNull();
    // A great egg comes up on the way to the answer.
    const prize = e.sky[0];
    expect(prize.rises).toBe(true);
    expect(prize.pos[1]).toBeLessThan(at[1] + near - 40);
    expect(prize.pos[1]).toBeGreaterThan(at[1]);
  });

  it('are all answered by a place you can ride to, but not by where you start', () => {
    for (const id of Object.keys(RIDDLES) as RiddleId[]) {
      const { at, near } = RIDDLES[id];
      expect(Math.hypot(at[0] - DUNES.x, at[1] - DUNES.z)).toBeLessThan(DUNES.r);
      expect(Math.hypot(at[0] - START.at[0], at[1] - START.at[1])).toBeGreaterThan(near + 100);
    }
  });
});
