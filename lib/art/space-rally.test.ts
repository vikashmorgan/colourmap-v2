import { describe, expect, it } from 'vitest';
import { type BattleEvent, IDLE_PAD, MARS_GROUND, newBattle, playerOf, wrapAngle } from './space';
import {
  crosses,
  ENTER_LOW,
  entersRally,
  GRID_TIME,
  LAPS,
  LOST,
  newRally,
  RACERS,
  type Rally,
  RIVALS,
  raceClock,
  rallyStatus,
  shipFollows,
  standings,
  stepRally,
  yourRacer,
} from './space-rally';
import { courseAt, GATES, LAKE, nearCourse, rallyFloor } from './space-rally-land';

const DT = 1 / 30;

/** Drives the loop like a careful player; `flame` asks for the boost all the way. */
function drive(r: Rally, secs: number, flame: boolean, seen: BattleEvent[] = []) {
  for (let t = 0; t < secs && r.phase !== 'done'; t += DT) {
    const y = yourRacer(r);
    const to = courseAt(nearCourse(y.pos[0], y.pos[2]).s + 110);
    const off = wrapAngle(Math.atan2(to.x - y.pos[0], to.z - y.pos[2]) - y.yaw);
    const turn = Math.max(-1, Math.min(1, -off * 3));
    stepRally(r, { ...IDLE_PAD, turn, boost: flame }, DT);
    seen.push(...r.events);
  }
  return seen;
}
const said = (events: BattleEvent[], what: string) =>
  events.filter((e) => e.type === 'rally' && e.what === what);
/** A race just started, the count behind it. */
function started() {
  const r = newRally();
  while (r.phase === 'grid') stepRally(r, IDLE_PAD, DT);
  return r;
}

describe('the grid', () => {
  it('lines up four behind the start and holds them for the count', () => {
    const r = newRally();
    expect(r.racers.map((c) => c.id).sort()).toEqual(['you', ...RIVALS].sort());
    const at = r.racers.map((c) => [...c.pos]);
    const seen: BattleEvent[] = [];
    for (let t = 0; t < GRID_TIME - 0.2; t += DT) {
      stepRally(r, { ...IDLE_PAD, boost: true }, DT);
      seen.push(...r.events);
    }
    expect(r.phase).toBe('grid');
    expect(r.racers.map((c) => c.pos)).toEqual(at);
    expect(said(seen, 'count').length).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < 10; i++) {
      stepRally(r, IDLE_PAD, DT);
      seen.push(...r.events);
    }
    expect(r.phase).toBe('race');
    expect(said(seen, 'go')).toHaveLength(1);
  });
});

describe('driving', () => {
  it('follows the sand, or flies off it, and never sinks in', () => {
    const r = started();
    let air = 0;
    for (let i = 0; i < 60 * 30; i++) {
      drive(r, DT, true);
      for (const c of r.racers)
        expect(c.pos[1]).toBeGreaterThan(MARS_GROUND + rallyFloor(c.pos[0], c.pos[2]) - 0.01);
      if (yourRacer(r).air) air++;
    }
    expect(air).toBeGreaterThan(20);
  });

  it('burns the tank for speed, then has to wait for it to fill', () => {
    const r = started();
    drive(r, 3, false);
    const cruise = yourRacer(r).speed;
    drive(r, 2.5, true);
    const c = yourRacer(r);
    expect(c.speed).toBeGreaterThan(cruise + 25);
    expect(c.tank).toBeLessThan(0.4);
    const low = c.tank;
    drive(r, 3, false);
    expect(yourRacer(r).tank).toBeGreaterThan(low);
  });

  it('brakes on Fire', () => {
    const r = started();
    drive(r, 3, false);
    const fast = yourRacer(r).speed;
    for (let i = 0; i < 30; i++) stepRally(r, { ...IDLE_PAD, fire: true }, DT);
    expect(yourRacer(r).speed).toBeLessThan(fast - 20);
  });

  it('floats your ship over the lake while the cars wade it, slowed', () => {
    const r = started();
    for (const c of r.racers) {
      c.pos = [LAKE.x + (c.id === 'you' ? 0 : 60), MARS_GROUND + 3, LAKE.z];
      c.speed = 60;
    }
    stepRally(r, IDLE_PAD, DT);
    const you = yourRacer(r);
    expect(you.wet).toBe(true);
    expect(you.pos[1]).toBeGreaterThan(MARS_GROUND + LAKE.level + 1);
    expect(said(r.events, 'splash')).toHaveLength(1);
    const ox = r.racers.find((c) => c.id === 'ox');
    expect(ox?.pos[1]).toBeLessThan(MARS_GROUND + LAKE.level);
    expect(RACERS.needle.wet).toBeLessThan(RACERS.ox.wet);
  });

  it('calls you back when you are far off, once', () => {
    const r = started();
    const you = yourRacer(r);
    const c = courseAt(0);
    const seen: BattleEvent[] = [];
    // Straight away from the loop, over the open desert to the north.
    you.pos = [c.x, you.pos[1], c.z - LOST - 400];
    for (let i = 0; i < 5; i++) {
      stepRally(r, IDLE_PAD, DT);
      seen.push(...r.events);
    }
    expect(said(seen, 'lost')).toHaveLength(1);
  });
});

describe('the race', () => {
  it('is won with the flame well used, over two laps, and says so once', () => {
    const r = newRally();
    const seen = drive(r, 160, true);
    expect(r.phase).toBe('done');
    const s = rallyStatus(r);
    expect(s.place).toBe(1);
    expect(s.lap).toBe(LAPS);
    expect(s.order[0]).toBe('You');
    expect(s.time).toBeGreaterThan(80);
    expect(said(seen, 'finish')).toHaveLength(1);
    expect(said(seen, 'lap')).toHaveLength(LAPS - 1);
  });

  it('is lost without it', () => {
    const r = newRally();
    drive(r, 200, false);
    expect(r.phase).toBe('done');
    expect(rallyStatus(r).place).toBe(4);
  });

  it('puts those home first, by their time, then the rest by how far they have come', () => {
    const r = newRally();
    const by = (id: string) => r.racers.find((c) => c.id === id) as Rally['racers'][number];
    by('ox').done = 90;
    by('rust').done = 95;
    by('you').way = 400;
    by('needle').way = 300;
    expect(standings(r)).toEqual(['ox', 'rust', 'you', 'needle']);
  });
});

describe('getting in', () => {
  const g = GATES[0];
  const at = (along: number, up: number): [number, number, number] => [
    g.x + Math.sin(g.yaw) * along,
    MARS_GROUND + rallyFloor(g.x, g.z) + up,
    g.z + Math.cos(g.yaw) * along,
  ];

  it('takes a low pass through the start the right way, not a high one or a backward one', () => {
    expect(entersRally(at(-5, 20), at(5, 20))).toBe(true);
    expect(entersRally(at(5, 20), at(-5, 20))).toBe(false);
    expect(entersRally(at(-5, ENTER_LOW + 40), at(5, ENTER_LOW + 40))).toBe(false);
  });

  it('counts a gate only between its flags', () => {
    const wide = (p: [number, number, number]): [number, number, number] => [
      p[0] + Math.cos(g.yaw) * (g.half + 20),
      p[1],
      p[2] - Math.sin(g.yaw) * (g.half + 20),
    ];
    expect(crosses(0, at(-5, 5), at(5, 5))).toBe(true);
    expect(crosses(0, wide(at(-5, 5)), wide(at(5, 5)))).toBe(false);
  });

  it('carries your ship along with your racer', () => {
    const ship = playerOf(newBattle(1));
    const c = yourRacer(newRally());
    shipFollows(ship, c);
    expect(ship.pos).toEqual(c.pos);
    expect(ship.yaw).toBe(c.yaw);
  });
});

describe('your ship drives like the Drive game', () => {
  const run = (r: ReturnType<typeof started>, turn: number, s: number) => {
    for (let t = 0; t < s; t += DT) stepRally(r, { ...IDLE_PAD, turn }, DT);
    return yourRacer(r);
  };

  it('swings into a turn, leans far over to its side, and comes level again', () => {
    const r = started();
    run(r, 0, 1.5);
    const first = run(r, 1, DT).swing;
    const c = run(r, 1, 0.8);
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(c.swing * 0.6);
    // Far more than the half radian it had.
    expect(c.roll).toBeGreaterThan(0.75);
    expect(run(r, -1, 1).roll).toBeLessThan(-0.75);
    expect(Math.abs(run(r, 0, 1.2).roll)).toBeLessThan(0.3);
  });

  it('bends its flight with the stick in a jump', () => {
    const r = started();
    const c = run(r, 0, 1);
    c.air = true;
    c.pos = [c.pos[0], c.pos[1] + 60, c.pos[2]];
    const from = c.heading;
    run(r, 1, 0.5);
    expect(c.air).toBe(true);
    expect(c.heading).toBeLessThan(from);
    expect(c.roll).toBeGreaterThan(0.6);
  });
});

describe('held against a pipe', () => {
  // On the pipeline's far side at the first factory, pushing straight at it.
  const against = () => {
    const r = started();
    const y = yourRacer(r);
    const c = courseAt(4540);
    const out = [-Math.cos(c.yaw), Math.sin(c.yaw)];
    y.pos = [c.x + out[0] * 82, y.pos[1], c.z + out[1] * 82];
    y.yaw = Math.atan2(out[0], out[1]);
    y.heading = y.yaw;
    y.next = 6;
    y.passed = 6;
    return r;
  };

  it('puts you back on the track, before the gate you still have to take', () => {
    const r = against();
    const seen: BattleEvent[] = [];
    for (let t = 0; t < 8 && !said(seen, 'lost').length; t += DT) {
      stepRally(r, IDLE_PAD, DT);
      seen.push(...r.events);
    }
    expect(said(seen, 'lost')).toEqual([
      { type: 'rally', what: 'lost', text: 'Back on the track' },
    ]);
    const y = yourRacer(r);
    const at = nearCourse(y.pos[0], y.pos[2]);
    expect(at.off).toBeLessThan(5);
    expect(at.s).toBeLessThan(GATES[6].s);
    expect(at.s).toBeGreaterThan(GATES[5].s);
    expect(y.next).toBe(6);
  });

  it('leaves you be while you brake', () => {
    const r = against();
    const seen: BattleEvent[] = [];
    for (let t = 0; t < 8; t += DT) {
      stepRally(r, { ...IDLE_PAD, fire: true }, DT);
      seen.push(...r.events);
    }
    expect(said(seen, 'lost').filter((e) => 'text' in e && e.text?.startsWith('Back'))).toEqual([]);
  });
});

it('reads the clock in minutes, seconds and tenths', () => {
  expect(raceClock(83.4)).toBe('1:23.4');
  expect(raceClock(5)).toBe('0:05.0');
});
