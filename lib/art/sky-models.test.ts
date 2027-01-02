import { describe, expect, it } from 'vitest';
import { ROOMS, STARTERS } from './sky-company';
import {
  APPS,
  FIRST_WORDS,
  handovers,
  JOURNEY_STEPS,
  journey,
  LOOKS,
  lookOfPick,
  MISSION,
  modelOf,
  STRUCTURES,
  shared,
  TRAITS,
} from './sky-models';

const every = ROOMS.flatMap((r) => LOOKS[r.id].map((_, way) => [r.id, way] as const));

describe('the models', () => {
  it('fit in the picture of a phone, and have something to say', () => {
    for (const [room, way] of every) {
      const m = modelOf(room, way, null, 1, '', STARTERS);
      expect(m.say, `${room} ${way}`).not.toBe('');
      for (const p of m.plates) expect(Math.abs(p.at[0]) + p.w / 2, p.text).toBeLessThan(1.25);
    }
  });
});

describe('the mission', () => {
  const m = modelOf('overview', 0, null, 0, '', STARTERS);
  it('is the largest thing, ideas over it, what is decided under it', () => {
    const [it0, ...rest] = m.plates;
    expect(it0.text).toBe(MISSION);
    for (const p of rest) expect(p.w * p.h).toBeLessThan(it0.w * it0.h);
    const zone = (id: string | null) => STARTERS.find((c) => c.id === id)?.zone;
    const of = (z: string) => m.plates.filter((p) => p.id && zone(p.id) === z);
    expect(of('idea')).toHaveLength(3);
    expect(of('decided')).toHaveLength(3);
    for (const p of of('idea')) expect(p.at[1]).toBeGreaterThan(it0.at[1]);
    for (const p of of('decided')) expect(p.at[1]).toBeLessThan(it0.at[1]);
  });
  it('asks an idea what it does for it', () => {
    const idea = m.plates.find((p) => STARTERS.some((c) => c.id === p.id && c.zone === 'idea'));
    const held = modelOf('overview', 0, idea?.id ?? '', 0, '', STARTERS);
    expect(held.say).toMatch(/Does it help people who want the same things/);
    const sure = STARTERS.find((c) => c.zone === 'decided' && m.plates.some((p) => p.id === c.id));
    expect(modelOf('overview', 0, sure?.id ?? '', 0, '', STARTERS).say).toContain(sure?.body);
  });
});

describe('the three structures', () => {
  it('counts how often work is handed on', () => {
    const [loop, star] = STRUCTURES;
    expect(handovers(loop.edges, 1, 3, null)).toBe(2);
    expect(handovers(star.edges, 1, 3, null)).toBe(2);
    expect(handovers(loop.edges, 1, 3, 2)).toBeNull();
    expect([0, 1, 2].map((w) => journey(w, null).steps)).toEqual([4, 6, 5]);
  });
  it('shows who waits when a room is stuck', () => {
    // In the loop everybody after it waits, in the star everybody when the centre is stuck.
    expect(journey(0, 2).waits).toEqual([3, 4, 5]);
    expect(journey(1, 0).waits).toEqual([3, 4, 5]);
    expect(journey(1, 2).waits).toEqual([]);
    expect(modelOf('overview', 1, 'competition', 0, '').say).toBe(
      'Competition is stuck, so Design and Product and Marketing wait.',
    );
    expect(modelOf('overview', 2, 'competition', 0, '').say).toContain('still gets through');
    expect(modelOf('overview', 2, 'marketing', 0, '').say).toContain('nobody else');
  });
});

describe('the others', () => {
  it('answer the same questions', () => {
    for (const a of APPS) expect(a.has, a.name).toHaveLength(TRAITS.length);
    const lit = (way: number, picked: string | null = null) =>
      modelOf('competition', way, picked, 0, '').plates.filter((p) => !p.text && p.lit > 0.8);
    const all = APPS.reduce((n, a) => n + a.has.reduce((m, h) => m + h, 0), 0);
    expect(lit(0)).toHaveLength(all);
    expect(lit(1).length + lit(2).length).toBeLessThan(all);
    expect(lit(0, 'trait-1')).toHaveLength(1);
    expect(lit(0, 'Pie')).toHaveLength(2);
    expect(modelOf('competition', 0, 'trait-1', 0, '').say).toContain('none of the six');
    expect(shared(0)).toBe(4);
  });
});

describe('the evening', () => {
  it('brings the step you touch before you', () => {
    JOURNEY_STEPS.forEach((_, way) => {
      const { plates } = modelOf('product', way, null, 0, '');
      const front = plates.reduce((a, b) => (b.at[2] > a.at[2] ? b : a));
      expect(lookOfPick('product', front.id ?? '')).toBe(way);
    });
    expect(lookOfPick('people', 'ask')).toBeNull();
  });
});

describe('your sentence', () => {
  it('stands among the others in the feed, and goes by', () => {
    const y = (t: number) =>
      modelOf('marketing', 0, null, t, 'Come').plates.find((p) => p.text === 'Come')?.at[1] ?? 0;
    expect(y(0.5)).toBeGreaterThan(y(0));
    expect(modelOf('marketing', 1, null, 0, '').plates[0].text).toBe(FIRST_WORDS);
  });
});
