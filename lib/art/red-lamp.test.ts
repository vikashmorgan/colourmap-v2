import { describe, expect, it } from 'vitest';
import { DUNES } from './lizard-land';
import type { Vec2 } from './lizard-ride';
import { LONE } from './lone-buildings';
import {
  againLamp,
  alongRoad,
  BIKE_AT,
  beginLamp,
  byStation,
  CHIEF_AT,
  decide,
  endLampFilm,
  holdAtStation,
  holdOnRoof,
  inPlan,
  isLampStep,
  LAMP_FILM_LINES,
  LAMP_FILM_TIME,
  LAMP_STEPS,
  type LampEvent,
  type LampRun,
  lampGoal,
  lampStart,
  MARKS,
  newLamp,
  onRoad,
  onRoof,
  POSTMAN_AT,
  PROMPT_AFTER,
  press,
  promptOf,
  ROAD_LONG,
  ROAD_YAW,
  ROOF,
  roofFloor,
  SIGNS,
  STATION,
  SWITCHES,
  stepLamp,
  TIED_AT,
  tollFight,
  YARD,
} from './red-lamp';
import { readFor } from './story';
import { answerToll, type Fate } from './toll-talk';

const see = (you: Vec2, foes = 0, down = false) => ({ you, foes, down });
const skip = (d: LampRun) => {
  const out: LampEvent[] = [];
  while (d.film) out.push(...endLampFilm(d));
  return out;
};
/** Fights what is out: first it is up, then it is down and the quiet passes. */
const win = (d: LampRun, you: Vec2) => {
  stepLamp(d, see(you, 2), 0.1);
  return stepLamp(d, see(you), 5);
};

describe('the road to the Red Lamp Station', () => {
  it('lies inside the open dunes, and knows how far along you are', () => {
    for (const a of [0, 280, 568]) {
      const [x, z] = onRoad(a);
      expect(Math.hypot(x - DUNES.x, z - DUNES.z)).toBeLessThan(DUNES.r - 60);
    }
    const p = alongRoad(onRoad(120, -7));
    expect(p.ahead).toBeCloseTo(120);
    expect(p.left).toBeCloseTo(-7);
    for (const s of SIGNS) expect(Math.abs(s.left)).toBeGreaterThan(5);
  });

  it('knows its own steps', () => {
    expect(isLampStep('toll')).toBe(true);
    expect(isLampStep('lake')).toBe(false);
  });

  it('leaves every line of a film time to be read', () => {
    for (const [id, lines] of Object.entries(LAMP_FILM_LINES))
      lines.forEach((l, i) => {
        const end = lines[i + 1]?.at ?? LAMP_FILM_TIME[id as keyof typeof LAMP_FILM_TIME];
        expect(end - l.at, l.text).toBeGreaterThanOrEqual(readFor(l.text));
      });
  });
});

describe('the second mission', () => {
  /** From the first sign to the end, and every step it went through. */
  const playThrough = (fate: Fate) => {
    const d = newLamp('signs');
    const events: LampEvent[] = [];
    const go = (you: Vec2, foes = 0, dt = 0.1) => events.push(...stepLamp(d, see(you, foes), dt));
    expect(lampGoal(d)).toBeNull();
    events.push(...skip(d));
    expect(lampGoal(d)?.at).toEqual(STATION);
    go(onRoad(MARKS.stinger + 1));
    expect(d.step).toBe('stinger');
    events.push(...win(d, onRoad(140)));
    expect(d.step).toBe('toll');
    go(onRoad(MARKS.look + 1));
    expect(d.film?.id).toBe('look');
    events.push(...skip(d));
    expect(lampGoal(d)?.at).toEqual(POSTMAN_AT);
    go(POSTMAN_AT);
    expect(d.talk?.beat).toBe('help');
    return { d, events, go, fate };
  };

  it('goes from the first sign to the bike, one step after the other', () => {
    const { d, events, go, fate } = playThrough('left');
    for (const a of ['kind', 'what', 'none', 'where', 'past', 'pass']) {
      for (let i = 0; i < 99 && d.talk && !answerToll(d.talk, a); i++) go(POSTMAN_AT, 0, 1);
    }
    for (let i = 0; i < 99 && d.talk; i++) go(POSTMAN_AT, 0, 1);
    // Held down, he waits for two buttons, and never without you.
    for (const id of ['pulse', 'kick'] as const) {
      expect(promptOf(d)).toBeNull();
      expect(press(d)).toEqual([]);
      go(POSTMAN_AT, 0, PROMPT_AFTER[id]);
      go(POSTMAN_AT, 0, 300);
      expect(lampGoal(d)).toBeNull();
      expect(promptOf(d)).toBe(id);
      expect(d.out).toBe(false);
      expect(press(d)).toEqual([{ type: 'film', film: id }]);
      events.push(...skip(d));
    }
    expect(d.out).toBe(true);
    events.push(...win(d, POSTMAN_AT));
    expect(d.film?.id).toBe('key');
    events.push(...skip(d));
    expect(d.asks).toBe(true);
    // He waits as long as you need.
    go(POSTMAN_AT, 0, 500);
    expect(d.step).toBe('toll');
    events.push(...decide(d, fate));
    expect(d).toMatchObject({ step: 'yard', fate: 'left' });
    go(YARD);
    events.push(...win(d, YARD));
    expect(d.step).toBe('lamps');
    for (const s of SWITCHES) {
      expect(lampGoal(d)?.name).toBe(s.name);
      go(s.at);
    }
    expect(d.film?.id).toBe('lit');
    events.push(...endLampFilm(d));
    expect(d.step).toBe('mast');
    events.push(...endLampFilm(d));
    events.push(...win(d, STATION));
    expect(d.step).toBe('bike');
    events.push(...skip(d));
    expect(d.done).toBe(true);
    expect(events.filter((e) => e.type === 'step').map((e) => e.step)).toEqual(LAMP_STEPS.slice(1));
    expect(events.at(-1)).toEqual({ type: 'done' });
    expect(stepLamp(d, see(YARD), 1)).toEqual([]);
  });

  it('begins the fight with the kick, him and the two who held you on the ground', () => {
    const { d, go } = playThrough('left');
    if (!d.talk) throw new Error('no talk');
    d.talk.beat = 'enjoyed';
    answerToll(d.talk, 'fourth');
    go(POSTMAN_AT);
    expect(d).toMatchObject({ talk: null, prompt: { id: 'pulse' }, out: false });
    go(POSTMAN_AT, 0, 9);
    press(d);
    expect(endLampFilm(d)).toContainEqual({ type: 'prompt', prompt: 'kick' });
    go(POSTMAN_AT, 0, 9);
    press(d);
    const [, fight] = endLampFilm(d);
    expect(fight).toMatchObject({ type: 'rush', fight: { down: 3, hurt: 0.3 } });
  });

  it('has the pumps running when you saved the postman', () => {
    const d = newLamp('lamps', 'saved');
    expect(stepLamp(d, see(onRoad(500)), 0.1)).toEqual([{ type: 'lit', n: 1 }]);
    const left = newLamp('lamps', 'left');
    expect(stepLamp(left, see(onRoad(500)), 0.1)).toEqual([]);
  });

  it('begins the step again when you are down', () => {
    const d = newLamp('yard', 'saved');
    stepLamp(d, see(YARD), 0.1);
    expect(stepLamp(d, see(YARD, 3, true), 0.1)).toEqual([{ type: 'lost' }]);
    expect(lampGoal(d)).toBeNull();
    beginLamp(d, 'yard');
    // What you did with him stays done.
    expect(d).toMatchObject({ lost: false, out: false, fate: 'saved' });
  });

  it('decides nothing before he asks', () => {
    const d = newLamp('toll');
    expect(decide(d, 'finished')).toEqual([]);
    expect(d.fate).toBeNull();
  });

  it('starts each step on the road, in the yard facing the door, or on the roof facing the chief', () => {
    for (const s of LAMP_STEPS) {
      const { at, yaw } = lampStart(s);
      const up = s === 'mast' || s === 'bike';
      if (up) expect(roofFloor(at)).toBe(ROOF.deck);
      if (yaw === ROAD_YAW) expect(Math.abs(alongRoad(at).left)).toBeLessThan(1);
      else {
        const to = up ? CHIEF_AT : STATION;
        const [dx, dz] = [to[0] - at[0], to[1] - at[1]];
        expect((dx * Math.sin(yaw) + dz * Math.cos(yaw)) / Math.hypot(dx, dz)).toBeGreaterThan(
          0.85,
        );
      }
    }
  });

  it('keeps you on the roof, outside the pipe, and lets you walk over the dome', () => {
    const far = (p: readonly number[], q: readonly number[]) =>
      Math.hypot(p[0] - q[0], p[1] - q[1]);
    expect(far(holdOnRoof(onRoof(1, 40), 0.6), ROOF.at)).toBeLessThan(ROOF.out);
    expect(
      far(holdOnRoof([ROOF.pipe.at[0] + 0.5, ROOF.pipe.at[1]], 0.6), ROOF.pipe.at),
    ).toBeCloseTo(ROOF.pipe.r + 0.6);
    expect(holdOnRoof(CHIEF_AT, 0.6)).toEqual(CHIEF_AT);
    // It goes up without a step you could not take, to its middle.
    let was = roofFloor(onRoof(0.3, 12));
    for (let r = 12; r >= 0; r -= 0.05) {
      const y = roofFloor(onRoof(0.3, r));
      expect(y).toBeGreaterThanOrEqual(was - 1e-6);
      expect(y - was).toBeLessThan(0.15);
      was = y;
    }
    expect(roofFloor(TIED_AT)).toBeGreaterThan(ROOF.deck);
  });

  it('knows a place in the station’s own plan, and walks you round what stands there', () => {
    const [x, z] = inPlan(byStation(4, -7));
    expect(x).toBeCloseTo(4);
    expect(z).toBeCloseTo(-7);
    // In the middle of the hall you are put out of it; in the yard you are left alone.
    const out = inPlan(holdAtStation(byStation(-10, 5), 0.6));
    expect(Math.hypot(out[0] + 10, out[1] - 5)).toBeGreaterThan(1);
    expect(holdAtStation(YARD, 0.6)[0]).toBeCloseTo(YARD[0]);
    expect(holdAtStation(BIKE_AT, 0.6)[1]).toBeCloseTo(BIKE_AT[1]);
  });

  it('gets you up in the fight, not in the talk you have had', () => {
    const d = newLamp('toll');
    Object.assign(d, { talked: true, effects: ['magpie-gone'], lost: true });
    const events = againLamp(d);
    expect(events.map((e) => e.type)).toEqual(['step', 'rush']);
    expect(d).toMatchObject({ lost: false, talk: null, out: true, effects: ['magpie-gone'] });
    // Before the talk it is the step again.
    const early = newLamp('toll');
    early.lost = true;
    expect(againLamp(early).map((e) => e.type)).toEqual(['step']);
  });

  it('has the station beside the road, which goes on past it', () => {
    const { ahead, left } = alongRoad(STATION);
    expect(ahead).toBeLessThan(ROAD_LONG - 150);
    expect(left).toBeGreaterThan(40);
    // Its front looks to the road: the pumps are nearer to it than the door.
    expect(alongRoad(YARD).left).toBeLessThan(left);
    // What you switch on can be reached: none of it is inside something.
    const free = (x: number, z: number) =>
      LONE.station.parts.every((p) =>
        'post' in p
          ? p.post[3] > 2 || Math.hypot(x - p.post[0], z - p.post[1]) > p.post[2]
          : p.box[2] > 2 || x < p.box[0] || x > p.box[1] || z < p.box[4] || z > p.box[5],
      );
    for (const at of [YARD, ...SWITCHES.map((w) => w.at)]) {
      const q = alongRoad(at);
      expect(free(q.ahead - ahead, left - q.left)).toBe(true);
    }
  });
});

describe('the fight your answers make', () => {
  it('is five against one if you gave nothing away, three of them on the ground', () => {
    expect(tollFight([])).toMatchObject({
      single: false,
      down: 3,
      hurt: 0.3,
      slow: 0,
      bare: false,
    });
    expect(tollFight([]).foes).toHaveLength(5);
  });
  it('is smaller by whoever ran off, but never without Treads or the gun', () => {
    const { foes } = tollFight(['magpie-gone', 'small-gone']);
    expect(foes).toEqual(['treads', 'scavenger', 'gunner']);
  });
  it('goes the way your answers bent it', () => {
    expect(tollFight(['gun-gone'])).toMatchObject({ bare: true, slow: 2.5 });
    expect(tollFight(['gunner-seen', 'one-by-one'])).toMatchObject({ seen: true, single: true });
  });

  it('has a short way on foot from each switch to the next, the back door too', () => {
    const free = (p: Vec2) => {
      const q = holdAtStation(p, 0.8);
      return Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.01;
    };
    const steps = (from: Vec2, to: Vec2) => {
      const seen = new Set(['0,0']);
      let ring: Vec2[] = [[0, 0]];
      for (let n = 0; n < 90; n++) {
        const next: Vec2[] = [];
        for (const [i, j] of ring) {
          if (Math.hypot(from[0] + i - to[0], from[1] + j - to[1]) < 3) return n;
          for (const [a, b] of [
            [i + 1, j],
            [i - 1, j],
            [i, j + 1],
            [i, j - 1],
          ]) {
            if (seen.has(`${a},${b}`) || !free([from[0] + a, from[1] + b])) continue;
            seen.add(`${a},${b}`);
            next.push([a, b]);
          }
        }
        ring = next;
      }
      return Number.POSITIVE_INFINITY;
    };
    const way = [YARD, ...SWITCHES.map((x) => x.at)];
    for (let i = 1; i < way.length; i++) expect(steps(way[i - 1], way[i])).toBeLessThan(60);
  });
});
