import { describe, expect, it } from 'vitest';
import { laneAt } from './outpost';
import {
  answer,
  BEFORE,
  COMES_IN,
  GUESTS,
  goalOf,
  goOn,
  LIGHT_TIME,
  LOOKS,
  newTale,
  OUTSIDE,
  saidOf,
  stepTale,
  type Tale,
  TOWER_AT,
  talkOf,
  viewOf,
} from './outpost-tale';
import type { Spot } from './town-walk';

const KEEPER: Spot = [GUESTS.keeper.x, GUESTS.keeper.z];
const HAT: Spot = [GUESTS.hat.x, GUESTS.hat.z];
const flat = () => 0;
/** Time goes by where you stand; which stages begin. */
const wait = (tale: Tale, you: Spot, secs: number) => {
  const out: string[] = [];
  for (let t = 0; t < secs; t += 0.1) out.push(...stepTale(tale, you, 0.1).map((e) => e.stage));
  return out;
};
const at = (tale: Tale, you: Spot) => {
  stepTale(tale, you, 0.01);
  return tale;
};

describe('the way in', () => {
  it('leads round the bend a stretch at a time, and then to the fire', () => {
    const tale = newTale();
    const first = goalOf(tale, COMES_IN.at);
    expect(first?.name).toBe('Their fire');
    // The arrow never points through a wall.
    for (let x = -100; x < -30; x += 5) {
      const goal = goalOf(tale, [x, laneAt(x).mid]);
      if (!goal) throw new Error('no goal');
      expect(goal.at[0]).toBeGreaterThan(x);
      expect(goal.at[1]).toBeCloseTo(laneAt(goal.at[0]).mid);
    }
    // In front of him, where you will stand, and not on him.
    expect(goalOf(tale, [-10, -10])?.at).toEqual(BEFORE.keeper);
  });

  it('keeps each mark where it is until you are there', () => {
    const tale = newTale();
    const marks = new Set<string>();
    for (let x = COMES_IN.at[0]; x < -20; x += 0.5) {
      const goal = goalOf(tale, [x, laneAt(x).mid]);
      if (goal) marks.add(goal.at.join());
    }
    expect(marks.size).toBeLessThan(8);
  });

  it('says one thing in each part of it, once', () => {
    const tale = newTale();
    wait(tale, COMES_IN.at, 1.5);
    const sand = saidOf(tale).line?.text;
    wait(tale, COMES_IN.at, 10);
    expect(saidOf(tale).line).toBeNull();
    wait(tale, [-60, 8], 1.5);
    const crack = saidOf(tale).line?.text;
    wait(tale, [-20, -10], 1.5);
    const camp = saidOf(tale).line?.text;
    expect(new Set([sand, crack, camp]).size).toBe(3);
    // Walking back out does not say it again.
    wait(tale, COMES_IN.at, 10);
    expect(saidOf(tale).line).toBeNull();
  });
});

describe('the talks', () => {
  it('wait for your answer, reply to it, and go on by themselves', () => {
    const tale = newTale();
    expect(wait(tale, KEEPER, 0.1)).toEqual(['keeper']);
    expect(goalOf(tale, KEEPER)).toBeNull();
    expect(saidOf(tale).choices).toEqual([]);
    expect(wait(tale, KEEPER, 60)).toEqual([]);
    const { choices } = saidOf(tale);
    expect(choices).toHaveLength(2);
    // Go on does not answer for you, and neither does something that is not an answer.
    expect(goOn(tale)).toEqual([]);
    answer(tale, 'nonsense');
    expect(saidOf(tale).choices).toHaveLength(2);
    answer(tale, choices[1].id);
    expect(saidOf(tale).line?.text).toBe(choices[1].reply);
    expect(wait(tale, KEEPER, 30)).toEqual(['lamp']);
    expect(goalOf(tale, [0, -10])).toMatchObject({ name: 'The one with the hat', at: BEFORE.hat });
    // The keeper has said what he had to say.
    expect(wait(tale, KEEPER, 5)).toEqual([]);
  });

  it('go faster when you press Go on', () => {
    const tale = at(newTale(), KEEPER);
    goOn(tale);
    answer(tale, 'hat');
    expect(goOn(tale)).toEqual([]);
    expect(goOn(tale)).toEqual([{ type: 'stage', stage: 'lamp' }]);
    expect(goOn(tale)).toEqual([]);
    answer(tale, 'hat');
    expect(tale.stage).toBe('lamp');
  });

  it('let you go straight to the one with the hat', () => {
    expect(at(newTale(), HAT).stage).toBe('hat');
  });

  it('remember what you told the chief you are', () => {
    const says = [undefined, 'man', 'neither', 'unknown'] as const;
    expect(new Set(says.map((s) => talkOf('hat', s).says[0])).size).toBe(4);
  });

  it('end outside, looking at the red light, and then the story goes on', () => {
    const tale = at(newTale(), HAT);
    goOn(tale);
    answer(tale, 'hand');
    goOn(tale);
    goOn(tale);
    expect(goOn(tale)).toEqual([{ type: 'stage', stage: 'light' }]);
    wait(tale, OUTSIDE.you, 2);
    expect(saidOf(tale)).toMatchObject({ line: { who: 'The detective' }, choices: [] });
    expect(wait(tale, OUTSIDE.you, LIGHT_TIME)).toEqual(['over']);
    expect(wait(tale, OUTSIDE.you, 5)).toEqual([]);
    expect(saidOf(tale).line).toBeNull();
    const quick = at(newTale(), HAT);
    quick.stage = 'light';
    expect(goOn(quick)).toEqual([{ type: 'stage', stage: 'over' }]);
  });
});

describe('the camera', () => {
  it('is yours while you walk', () => {
    expect(viewOf(newTale(), COMES_IN.at, flat, false)).toBeNull();
  });

  it.each([
    false,
    true,
  ])('has whoever speaks in the picture, past your shoulder (tall: %s)', (tall) => {
    for (const [who, spot] of [
      ['keeper', KEEPER],
      ['hat', HAT],
    ] as const) {
      const v = viewOf(at(newTale(), spot), BEFORE[who], flat, tall);
      if (!v) throw new Error('no view');
      const far = (p: Spot) => Math.hypot(p[0] - v.at[0], p[1] - v.at[2]);
      expect(far(spot)).toBeGreaterThan(far(BEFORE[who]));
      expect(Math.hypot(v.look[0] - spot[0], v.look[2] - spot[1])).toBeLessThan(0.6);
    }
  });

  it('stands behind the two of you, with the mountain between', () => {
    const tale = newTale();
    tale.stage = 'light';
    for (const tall of [false, true])
      for (const t of [0, LIGHT_TIME]) {
        const v = viewOf({ ...tale, t }, OUTSIDE.you, flat, tall);
        if (!v) throw new Error('no view');
        const to = ([x, z]: Spot) => {
          const a = Math.atan2(x - v.at[0], z - v.at[2]) - LOOKS;
          return Math.atan2(Math.sin(a), Math.cos(a));
        };
        expect(Math.abs(to(TOWER_AT))).toBeLessThan(0.02);
        expect(to(OUTSIDE.you) * to(OUTSIDE.hat)).toBeLessThan(0);
        // Both of them fit, on an upright phone too.
        const half = Math.atan(Math.tan((v.fov * Math.PI) / 360) * (tall ? 390 / 844 : 16 / 9));
        expect(Math.abs(to(OUTSIDE.you))).toBeLessThan(half * 0.85);
      }
  });
});
