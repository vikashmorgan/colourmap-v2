import { describe, expect, it } from 'vitest';
import { setTo } from './bike-tune';
import { BIKES, bikeOf, raceHandling } from './bikes';
import { deckOff, deckTop } from './race-decks';
import { CANYON_TRACK, RALLY_TRACK } from './race-track';
import { SHIP_HANDLING } from './ship-feel';
import { type BattleEvent, IDLE_PAD, MARS_GROUND, newBattle, playerOf, wrapAngle } from './space';
import {
  canyonEdge,
  canyonHold,
  MOUTH,
  PASSAGE,
  PASSAGE_WALL,
  roundCanyon,
  STREAM,
  streamAt,
} from './space-canyon-land';
import {
  CANYON_LOW,
  crosses,
  ENTER_LOW,
  entersCanyon,
  entersRally,
  GATE_WIDE,
  GRID_TIME,
  LOST,
  leavePit,
  MISSED,
  newRally,
  RACERS,
  type Rally,
  RIVALS,
  raceClock,
  rallyStatus,
  shipFollows,
  standings,
  stepRally,
  tuneUp,
  wallAt,
  yourRacer,
} from './space-rally';
import { courseAt, GATES, HOT, HOT_OFF, LAKE, nearCourse, rallyFloor } from './space-rally-land';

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
    expect(s.lap).toBe(RALLY_TRACK.laps);
    expect(s.order[0]).toBe('You');
    expect(s.time).toBeGreaterThan(80);
    expect(said(seen, 'finish')).toHaveLength(1);
    expect(said(seen, 'lap')).toHaveLength(RALLY_TRACK.laps - 1);
  });

  it('stays mostly on the sand over the hills, and nobody is thrown off the way', () => {
    const r = started();
    let [flown, steps] = [0, 0];
    for (let t = 0; t < 60; t += 0.5) {
      drive(r, 0.5, true);
      steps++;
      if (yourRacer(r).air) flown++;
      for (const c of r.racers) expect(nearCourse(c.pos[0], c.pos[2]).off).toBeLessThan(80);
    }
    expect(flown / steps).toBeLessThan(0.3);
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

describe('on a hover bike', () => {
  const on = (handling = SHIP_HANDLING, track = RALLY_TRACK) => {
    const r = newRally(track, '', handling);
    while (r.phase === 'grid') stepRally(r, IDLE_PAD, DT);
    return r;
  };
  const hold = (r: Rally, turn: number, secs: number) => {
    for (let t = 0; t < secs; t += DT) stepRally(r, { ...IDLE_PAD, turn }, DT);
    return yourRacer(r);
  };
  /** Seconds from leaning well over to the one side to well over to the other. */
  const flick = (handling = SHIP_HANDLING) => {
    const r = on(handling);
    hold(r, 0, 1.5);
    hold(r, 1, 0.8);
    let t = 0;
    while (yourRacer(r).roll > -0.6 && t < 3) {
      stepRally(r, { ...IDLE_PAD, turn: -1 }, DT);
      t += DT;
    }
    return t;
  };

  it('goes over from side to side quicker than your ship, on every bike', () => {
    const ship = flick();
    for (const b of BIKES) expect(flick(raceHandling(b.feel))).toBeLessThan(ship);
    expect(flick(raceHandling(bikeOf('racer').feel))).toBeLessThan(ship * 0.75);
    expect(flick(raceHandling(bikeOf('nomad').feel))).toBeLessThan(
      flick(raceHandling(bikeOf('chopper').feel)),
    );
  });

  it('comes out of a hard turn faster, and is as fast down a straight', () => {
    const bike = raceHandling(bikeOf('racer').feel);
    const paceIn = (h: typeof bike, turn: number) => {
      const r = on(h);
      hold(r, 0, 3);
      return hold(r, turn, 1).speed;
    };
    expect(paceIn(bike, 1)).toBeGreaterThan(paceIn(SHIP_HANDLING, 1));
    expect(paceIn(bike, 0)).toBeCloseTo(paceIn(SHIP_HANDLING, 0), 0);
  });

  it.each(BIKES.map((b) => b.id))('%s: a careful player still holds the rally to its end', (id) => {
    const r = on(raceHandling(bikeOf(id).feel));
    const seen = drive(r, 400, true);
    expect(r.phase).toBe('done');
    expect(said(seen, 'lost')).toHaveLength(0);
    expect(standings(r)[0]).toBe('you');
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

describe('a gate taken wide', () => {
  /** You, this far along from gate 3 and this far off the middle, with that gate next. */
  const by = (along: number, off: number) => {
    const r = started();
    const y = yourRacer(r);
    // Close to the gate its own line is the measure, further off the bend of the track is.
    const c = Math.abs(along) < 5 ? { ...GATES[3] } : courseAt(GATES[3].s + along);
    const on = Math.abs(along) < 5 ? along : 0;
    const x = c.x + Math.cos(c.yaw) * off + Math.sin(c.yaw) * on;
    const z = c.z - Math.sin(c.yaw) * off + Math.cos(c.yaw) * on;
    y.pos = [x, MARS_GROUND + rallyFloor(x, z) + 2, z];
    y.yaw = c.yaw;
    y.heading = c.yaw;
    y.speed = 100;
    y.next = 3;
    y.passed = 3;
    y.tank = 0.2;
    return r;
  };
  const pass = (off: number) => {
    const r = by(-1.5, off);
    stepRally(r, IDLE_PAD, DT);
    return { y: yourRacer(r), seen: [...r.events] };
  };

  it('still counts, but only the way between its feet fills your flame', () => {
    const clean = pass(0);
    const wide = pass(-(GATES[3].half + 40));
    expect(GATE_WIDE).toBeGreaterThan(GATES[3].half + 40);
    expect(clean.y.next).toBe(4);
    expect(wide.y.next).toBe(4);
    expect(said(clean.seen, 'gate')).toHaveLength(1);
    expect(said(wide.seen, 'gate')).toHaveLength(0);
    expect(clean.y.tank).toBeGreaterThan(wide.y.tank + 0.05);
  });

  it('puts you back before a gate you went on without', () => {
    const r = by(MISSED + 20, 0);
    stepRally(r, IDLE_PAD, DT);
    expect(said(r.events, 'lost')).toEqual([
      { type: 'rally', what: 'lost', text: 'You missed a gate' },
    ]);
    const y = yourRacer(r);
    expect(nearCourse(y.pos[0], y.pos[2]).s).toBeLessThan(GATES[3].s);
    expect(y.next).toBe(3);
  });

  it('lets you be a little past it, or before it', () => {
    for (const along of [MISSED - 40, -200]) {
      const r = by(along, 0);
      stepRally(r, IDLE_PAD, DT);
      expect(said(r.events, 'lost')).toEqual([]);
    }
  });
});

it('fills your flame while you skim the magma, and explains it once', () => {
  const r = started();
  const y = yourRacer(r);
  const h = HOT[0];
  const skim = () => {
    // Short of the well in its middle.
    const c = courseAt(h.from + 130);
    const off = h.side * HOT_OFF;
    const [x, z] = [c.x + Math.cos(c.yaw) * off, c.z - Math.sin(c.yaw) * off];
    y.pos = [x, MARS_GROUND + rallyFloor(x, z) + 2, z];
    y.yaw = c.yaw;
    y.heading = c.yaw;
    y.air = false;
    y.vy = 0;
    y.tank = 0.1;
    stepRally(r, IDLE_PAD, DT);
    expect(y.hot).toBe(true);
    return said(r.events, 'hot');
  };
  y.next = 2;
  y.passed = 2;
  expect(skim()).toEqual([{ type: 'rally', what: 'hot', text: 'Magma fills your flame' }]);
  for (let i = 0; i < 10; i++) stepRally(r, IDLE_PAD, DT);
  expect(y.tank).toBeGreaterThan(0.25);
  // Off it, then on again.
  const c = courseAt(1000);
  y.pos = [c.x, y.pos[1], c.z];
  stepRally(r, IDLE_PAD, DT);
  expect(y.hot).toBe(false);
  expect(skim()[0]).not.toMatchObject({ text: expect.any(String) });
});

it('reads the clock in minutes, seconds and tenths', () => {
  expect(raceClock(83.4)).toBe('1:23.4');
  expect(raceClock(5)).toBe('0:05.0');
});

describe('the Canyon Race', () => {
  it('is run by the same rules on its own track, to the end, by all four', () => {
    const r = newRally(CANYON_TRACK);
    expect(rallyStatus(r).name).toBe('Canyon Race');
    const seen: BattleEvent[] = [];
    while (r.time < 330 && r.racers.some((c) => c.done === null)) {
      const y = yourRacer(r);
      const s = CANYON_TRACK.on(y.pos[0], y.pos[2]).s + 80;
      const p = CANYON_TRACK.at(s);
      const lane = CANYON_TRACK.line?.(s, 4) ?? 0;
      const to = [p.x - Math.cos(p.yaw) * lane, p.z + Math.sin(p.yaw) * lane];
      const off = wrapAngle(Math.atan2(to[0] - y.pos[0], to[1] - y.pos[2]) - y.yaw);
      const turn = Math.max(-1, Math.min(1, -off * 3));
      stepRally(r, { ...IDLE_PAD, turn, boost: Math.abs(turn) < 0.3 }, DT);
      seen.push(...r.events);
      // Nobody ever ends a step inside the rock.
      for (const c of r.racers) {
        const held = canyonHold(c.pos[0], c.pos[2], RACERS[c.id].radius);
        if (held) expect(Math.hypot(held.x - c.pos[0], held.z - c.pos[2])).toBeLessThan(4);
      }
    }
    expect(r.racers.every((c) => c.done !== null)).toBe(true);
    expect(said(seen, 'finish')).toHaveLength(1);
    expect(said(seen, 'lost')).toHaveLength(0);
    expect(said(seen, 'land').length).toBeGreaterThan(0);
  });

  it('fills your flame along the golden stream of the mine', () => {
    const r = newRally(CANYON_TRACK);
    while (r.phase === 'grid') stepRally(r, IDLE_PAD, DT);
    const s = (STREAM.from + STREAM.to) / 2;
    const p = CANYON_TRACK.at(s);
    const off = streamAt(s);
    const [x, z] = [p.x + Math.cos(p.yaw) * off, p.z - Math.sin(p.yaw) * off];
    const next = CANYON_TRACK.gates.findIndex((g) => g.s > s);
    const y = yourRacer(r);
    Object.assign(y, { yaw: p.yaw, heading: p.yaw, speed: 60, vy: 0, air: false, tank: 0.1 });
    Object.assign(y, { next, passed: next });
    y.pos = [x, MARS_GROUND + CANYON_TRACK.floor(x, z) + 2, z];
    stepRally(r, IDLE_PAD, DT);
    expect(y.hot).toBe(true);
    expect(said(r.events, 'hot')).toHaveLength(1);
    expect(y.tank).toBeGreaterThan(0.1);
  });

  it('starts when you fly low into the passage, not over it or out of it', () => {
    const p = (dx: number, up: number): [number, number, number] => [
      MOUTH.x + dx,
      MARS_GROUND + up,
      MOUTH.z,
    ];
    expect(entersCanyon(p(5, 60), p(-5, 60))).toBe(true);
    expect(entersCanyon(p(-5, 60), p(5, 60))).toBe(false);
    expect(entersCanyon(p(5, CANYON_LOW + 20), p(-5, CANYON_LOW + 20))).toBe(false);
  });
});

describe('how it rides', () => {
  /** The still floor of the yellow hall. */
  const FLAT = 4260;
  /** On the loop at `s`, as fast as you like, the count behind you. */
  function at(track: typeof CANYON_TRACK, s: number, off = 0, speed = 118) {
    const r = newRally(track);
    while (r.phase === 'grid') stepRally(r, IDLE_PAD, DT);
    const c = yourRacer(r);
    const p = track.at(s);
    const [x, z] = [p.x + Math.cos(p.yaw) * off, p.z - Math.sin(p.yaw) * off];
    Object.assign(c, { yaw: p.yaw, heading: p.yaw, speed, vy: 0, air: false });
    c.pos = [x, MARS_GROUND + track.floor(x, z) + RACERS.you.ride, z];
    // Whichever gate comes next: past the last it is the start.
    c.next = Math.max(
      0,
      track.gates.findIndex((g) => g.s > s),
    );
    c.passed = 2;
    return { r, c };
  }
  const steps = (r: Rally, secs: number, pad = {}) => {
    const seen: BattleEvent[] = [];
    for (let t = 0; t < secs; t += DT) {
      stepRally(r, { ...IDLE_PAD, ...pad }, DT);
      seen.push(...r.events);
    }
    return seen;
  };

  /** In the still hall, rolling on the ground. */
  function flat() {
    const it = at(CANYON_TRACK, FLAT, 0, 50);
    do stepRally(it.r, IDLE_PAD, DT);
    while (it.c.air || Math.abs(it.c.vy) > 1);
    return it;
  }

  it('jumps when you let go of a crouch, higher the longer you held it', () => {
    const high = (held: number) => {
      const { r, c } = flat();
      steps(r, held, { climb: 1 });
      expect(c.air).toBe(false);
      expect(said(steps(r, DT), 'hop')).toHaveLength(1);
      expect(c.air).toBe(true);
      let top = 0;
      for (let i = 0; i < 60; i++) {
        stepRally(r, IDLE_PAD, DT);
        top = Math.max(top, c.pos[1] - MARS_GROUND - CANYON_TRACK.floor(c.pos[0], c.pos[2]));
      }
      return top;
    };
    const [low, tall] = [high(0.1), high(0.7)];
    expect(tall).toBeGreaterThan(low + 2);
  });

  it('has no tricks: in the air the keys only steer', () => {
    const { r, c } = flat();
    steps(r, 0.7, { climb: 1 });
    steps(r, DT);
    c.tank = 0.2;
    steps(r, 0.5, { fire: true, turn: 1, climb: -1 });
    expect(c.flow.tumble).toBeNull();
    expect(c.flow.chain).toBe(0);
  });

  /** Into the canyon's left wall at an angle, seen for three seconds. */
  const crash = (angle: number) => {
    const it = flat();
    const { r, c } = it;
    const s = 700;
    const p = CANYON_TRACK.at(s);
    const off = canyonEdge(s) - 12;
    const [x, z] = [p.x + Math.cos(p.yaw) * off, p.z - Math.sin(p.yaw) * off];
    c.pos = [x, MARS_GROUND + CANYON_TRACK.floor(x, z) + RACERS.you.ride, z];
    Object.assign(c, { yaw: p.yaw + angle, heading: p.yaw + angle, speed: 80, vy: 0, air: false });
    c.flow.chain = 3;
    c.flow.left = 9;
    const kinds = new Set<string>();
    let down = false;
    const seen: BattleEvent[] = [];
    for (let t = 0; t < 3; t += DT) {
      seen.push(...steps(r, DT));
      if (c.flow.tumble) kinds.add(c.flow.tumble.kind);
      else if (kinds.size && !c.air) down = true;
    }
    return { c, seen, down, kinds: [...kinds] };
  };

  it('throws you over when you hit a wall hard, and sets you upright again', () => {
    const { c, seen, down, kinds } = crash(0.6);
    expect(said(seen, 'flip')).toHaveLength(1);
    // The wall was on the left, so it throws you to the right.
    expect(kinds).toEqual(['right']);
    expect(c.flow.tumble).toBeNull();
    expect(down).toBe(true);
    expect(c.speed).toBeGreaterThan(20);
    expect(crash(1.4).kinds).toContain('over');
  });

  it('only scrapes along a wall met at a low angle', () => {
    const { c, seen } = crash(0.15);
    expect(said(seen, 'flip')).toHaveLength(0);
    expect(c.flow.chain).toBeGreaterThan(0);
  });

  it('is a third slower in the canyon than on the plain', () => {
    const pace = (track: typeof CANYON_TRACK, s: number) => {
      const { r, c } = at(track, s, 0, 80);
      steps(r, 1.5);
      return c.speed;
    };
    expect(CANYON_TRACK.pace).toBeLessThan(0.7);
    expect(pace(CANYON_TRACK, FLAT)).toBeLessThan(85);
    expect(pace(RALLY_TRACK, 300)).toBeGreaterThan(85);
  });

  it.each([
    ['canyon', CANYON_TRACK],
    ['rally', RALLY_TRACK],
  ] as const)('carries you up each line of the %s and off its end', (_, track) => {
    for (const d of track.decks ?? []) {
      const { r, c } = at(track, d.from - 12, d.off[0]);
      c.tank = 0;
      const on = new Set<string>();
      let high = 0;
      for (let i = 0; i < 400; i++) {
        const { s } = track.on(c.pos[0], c.pos[2]);
        if (s > d.to + 25) break;
        const [x, , z] = deckTop(track, d, Math.min(d.to, s + 40));
        const off = wrapAngle(Math.atan2(x - c.pos[0], z - c.pos[2]) - c.yaw);
        stepRally(r, { ...IDLE_PAD, turn: Math.max(-1, Math.min(1, -off * 3)) }, DT);
        if (c.deck) on.add(c.deck);
        if (s < d.to) high = c.pos[1] - MARS_GROUND - track.floor(c.pos[0], c.pos[2]);
      }
      expect([...on]).toEqual([d.id]);
      expect(high).toBeGreaterThan(d.kind === 'ship' ? 3 : 6);
      expect(c.air).toBe(true);
      if (d.kind === 'pipe') expect(c.tank).toBeGreaterThan(0.2);
    }
  });

  /** Rides from a place with nobody steering, and gathers how far to the side it goes and leans. */
  function coast(s: number, off: number, to: number, middle: (s: number) => number) {
    const { r, c } = at(CANYON_TRACK, s, off, 110);
    const deck = (CANYON_TRACK.decks ?? []).find((d) => s > d.from && s < d.to);
    if (deck) c.pos[1] = MARS_GROUND + deckTop(CANYON_TRACK, deck, s)[1] + 6;
    const aways: number[] = [];
    let lean = 0;
    for (let i = 0; i < 300; i++) {
      stepRally(r, IDLE_PAD, DT);
      const q = CANYON_TRACK.on(c.pos[0], c.pos[2]);
      if (q.s > to) break;
      aways.push(q.off - middle(q.s));
      lean = Math.max(lean, Math.abs(c.roll));
    }
    return { aways, lean, c };
  }

  it('swings you from wall to wall in the half pipe of the ship, and tilts you', () => {
    const d = (CANYON_TRACK.decks ?? []).find((q) => q.kind === 'ship');
    if (!d) throw new Error('no ship');
    const s = d.from + 90;
    const { aways, lean } = coast(s, deckOff(d, s) + 12, d.to - 10, (q) => deckOff(d, q));
    expect(Math.max(...aways)).toBeGreaterThan(8);
    expect(Math.min(...aways)).toBeLessThan(-3);
    expect(lean).toBeGreaterThan(0.35);
  });

  it('keeps you inside the round sandy passage at no cost in speed', () => {
    const { r, c } = at(CANYON_TRACK, PASSAGE.from + 20, 0, 110);
    let far = 0;
    for (let i = 0; i < 300; i++) {
      stepRally(r, { ...IDLE_PAD, turn: 0.8 }, DT);
      const q = CANYON_TRACK.on(c.pos[0], c.pos[2]);
      if (q.s > PASSAGE.to - 5) break;
      far = Math.max(far, Math.abs(q.off));
    }
    expect(far).toBeGreaterThan(12);
    expect(far).toBeLessThan(PASSAGE_WALL.free + 1);
    // As fast as in the middle of it.
    expect(c.speed).toBeGreaterThan(118 * (CANYON_TRACK.pace ?? 1) * 0.95);
  });

  /** Rides at `to` metres beside the way's middle from `s` on, and back to `then` from `turn` on. */
  function swing(s: number, end: number, to: number, turn: number, then: number, brake = false) {
    const { r, c } = at(CANYON_TRACK, s, 0, 125);
    let top = 0;
    let air = 0;
    const said: string[] = [];
    for (let i = 0; i < 500; i++) {
      const q = CANYON_TRACK.on(c.pos[0], c.pos[2]);
      if (q.s > end) break;
      const p = CANYON_TRACK.at(q.s + 38);
      const off = q.s < turn ? to : then;
      const x = p.x + Math.cos(p.yaw) * off - c.pos[0];
      const z = p.z - Math.sin(p.yaw) * off - c.pos[2];
      const a = Math.atan2(x, z) - c.yaw;
      const want = -3 * Math.atan2(Math.sin(a), Math.cos(a));
      const fire = brake && q.s > turn;
      stepRally(r, { ...IDLE_PAD, turn: Math.max(-1, Math.min(1, want)), fire }, DT);
      top = Math.max(top, c.flow.wall.high);
      if (c.air) air++;
      for (const e of r.events)
        if (e.type === 'rally' && e.what === 'swing' && e.text) said.push(e.text);
    }
    return { c, top, air, said };
  }

  it('gives you speed when you drop off the outside of a bend, more from higher up', () => {
    const [from, end] = [PASSAGE.to - 237, PASSAGE.to + 8];
    const high = swing(from, end, -28, from + 120, 8);
    const low = swing(from, end, -17, from + 120, 8);
    const none = swing(from, end, 0, from + 120, 0);
    expect(high.top).toBeGreaterThan(low.top + 3);
    expect(high.c.speed).toBeGreaterThan(low.c.speed + 4);
    expect(low.c.speed).toBeGreaterThan(none.c.speed + 2);
    expect(high.said.length).toBeGreaterThan(0);
    expect(high.said[0]).toMatch(/^Off the wall \+\d+$/);
    // It holds the round sand all the way.
    expect(high.air).toBe(0);
    expect(swing(from, end, -28, from + 120, 8, true).c.flow.sling).toBeLessThan(2);
  });

  it('knows the outside of a bend from its inside, and a straight from both', () => {
    const spot = (s: number, off: number) => {
      const p = CANYON_TRACK.at(s);
      return wallAt(CANYON_TRACK, p.x + Math.cos(p.yaw) * off, p.z - Math.sin(p.yaw) * off, null);
    };
    // The first great bend goes to the left.
    expect(spot(540, -50).worth).toBeGreaterThan(0.9);
    expect(spot(540, -50).high).toBeGreaterThan(8);
    expect(spot(540, 50).worth).toBe(0);
    expect(spot(700, -40).worth).toBe(0);
  });

  it('says that the wind rises as the last lap of the canyon begins', () => {
    const { r, c } = at(CANYON_TRACK, CANYON_TRACK.gates[0].s - 30, 0, 110);
    c.next = 0;
    c.passed = 20;
    expect(said(steps(r, 1), 'lap')).toMatchObject([{ text: CANYON_TRACK.last }]);
    expect(CANYON_TRACK.last).toContain('wind');
    const second = at(CANYON_TRACK, CANYON_TRACK.gates[0].s - 30, 0, 110);
    second.c.next = 0;
    second.c.passed = 10;
    expect(said(steps(second.r, 1), 'lap')).toMatchObject([{ text: 'Lap 2' }]);
  });

  it('drops you off the side of a line, falling, not set down at once', () => {
    const d = (CANYON_TRACK.decks ?? []).find((q) => q.kind === 'road');
    if (!d) throw new Error('no road');
    const s = d.to - 70;
    const { r, c } = at(CANYON_TRACK, s, deckOff(d, s), 60);
    c.pos[1] = MARS_GROUND + deckTop(CANYON_TRACK, d, s)[1] + RACERS.you.ride;
    stepRally(r, IDLE_PAD, DT);
    expect(c.deck).toBe(d.id);
    c.heading = c.yaw = c.yaw + Math.PI / 2;
    while (c.deck) stepRally(r, IDLE_PAD, DT);
    expect(c.air).toBe(true);
    expect(c.pos[1] - MARS_GROUND - CANYON_TRACK.floor(c.pos[0], c.pos[2])).toBeGreaterThan(5);
  });
});

describe('the grid of the Canyon Race', () => {
  const grid = (as?: string) => newRally(CANYON_TRACK, as).racers;
  const back = (c: { pos: number[] }) => {
    const { s } = CANYON_TRACK.on(c.pos[0], c.pos[2]);
    return roundCanyon(CANYON_TRACK.gates[0].s - s);
  };

  it('has room for all six, nobody at the flags, and you last on the right', () => {
    const all = grid();
    expect(all).toHaveLength(6);
    expect(all.at(-1)?.id).toBe('you');
    for (const a of all) {
      expect(back(a)).toBeGreaterThan(20);
      expect(back(a)).toBeLessThan(70);
      expect(Math.abs(CANYON_TRACK.on(a.pos[0], a.pos[2]).off)).toBeLessThan(8);
      for (const b of all)
        if (a !== b)
          expect(Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2])).toBeGreaterThan(
            RACERS[a.id].radius + RACERS[b.id].radius,
          );
    }
  });

  it('is a tight pack in both races: everybody has somebody within a few metres', () => {
    for (const track of [CANYON_TRACK, RALLY_TRACK]) {
      const all = newRally(track).racers;
      for (const a of all) {
        const near = all
          .filter((b) => b !== a)
          .map((b) => Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2]));
        expect(Math.min(...near)).toBeLessThan(13);
      }
    }
  });

  it('fans out after the go without anybody being shoved off the way', () => {
    const r = newRally(CANYON_TRACK);
    while (r.phase === 'grid') stepRally(r, IDLE_PAD, DT);
    let bumps = 0;
    for (let i = 0; i < 4 / DT; i++) {
      stepRally(r, { ...IDLE_PAD, boost: true }, DT);
      bumps += r.events.filter((e) => e.type === 'bump').length;
    }
    expect(bumps).toBeLessThan(3);
    for (const c of r.racers) expect(c.way).toBeGreaterThan(150);
  });

  it('does not have you there twice when you race as one of them', () => {
    const spare = CANYON_TRACK.rivals[5];
    expect(grid('buzzard').map((c) => c.id)).not.toContain(spare);
    expect(grid('hask').map((c) => c.id)).not.toContain('hask');
    // Another takes the place, so there are always six.
    expect(grid('hask').map((c) => c.id)).toContain(spare);
    for (const as of ['', 'hask', spare, 'buzzard']) expect(grid(as)).toHaveLength(6);
  });
});

describe('the stop after lap one', () => {
  /** On the way to the line for the `passed`th gate, in a race with a team or without. */
  function near(passed: number, stops = true) {
    const r = newRally(CANYON_TRACK, '', SHIP_HANDLING, stops);
    while (r.phase === 'grid') stepRally(r, IDLE_PAD, DT);
    const p = CANYON_TRACK.at(CANYON_TRACK.gates[0].s - 30);
    const c = yourRacer(r);
    Object.assign(c, { yaw: p.yaw, heading: p.yaw, speed: 80, next: 0, passed });
    c.pos = [p.x, MARS_GROUND + CANYON_TRACK.floor(p.x, p.z) + RACERS.you.ride, p.z];
    const seen: BattleEvent[] = [];
    for (let i = 0; i < 30 && r.phase === 'race'; i++) {
      stepRally(r, IDLE_PAD, DT);
      seen.push(...r.events);
    }
    return { r, c, seen };
  }

  it('comes after the first lap only, and only with a team', () => {
    expect(near(10).r.phase).toBe('pit');
    expect(said(near(10).seen, 'pit')).toHaveLength(1);
    expect(near(20).r.phase).toBe('race');
    expect(near(0).r.phase).toBe('race');
    expect(near(10, false).r.phase).toBe('race');
  });

  it('holds everybody and the clock, then counts, and all go on as they were', () => {
    const { r, seen } = near(10);
    expect(said(seen, 'lap')).toHaveLength(0);
    const was = structuredClone({ time: r.time, racers: r.racers });
    const wait = (secs: number) => {
      const out: BattleEvent[] = [];
      for (let t = 0; t < secs; t += DT) {
        stepRally(r, { ...IDLE_PAD, boost: true, turn: 1 }, DT);
        out.push(...r.events);
      }
      return out;
    };
    expect(rallyStatus(r)).toMatchObject({ pit: true, lap: 2, speed: 0 });
    expect(wait(20)).toEqual([]);
    leavePit(r);
    expect(said(r.events, 'count')).toHaveLength(1);
    expect(rallyStatus(r).pit).toBe(false);
    const counted = wait(1);
    // Asked twice, the count does not begin anew.
    leavePit(r);
    counted.push(...wait(GRID_TIME - 1.2));
    expect(said(counted, 'count').map((e) => e.type === 'rally' && e.text)).toEqual(['2', '1']);
    expect({ time: r.time, racers: r.racers }).toEqual(was);
    while (r.phase === 'pit') stepRally(r, IDLE_PAD, DT);
    expect(said(r.events, 'lap')).toMatchObject([{ text: 'Lap 2' }]);
    stepRally(r, IDLE_PAD, DT);
    expect(r.time).toBeGreaterThan(was.time);
    expect(yourRacer(r).speed).toBeGreaterThan(70);
  });

  it('changes your bike there and nowhere else', () => {
    const { r } = near(10);
    const more = setTo(r.tune, 'line', 2);
    tuneUp(r, more);
    expect(rallyStatus(r).tune).toEqual(more);
    leavePit(r);
    tuneUp(r, setTo(r.tune, 'line', -2));
    expect(r.tune).toEqual(more);
    expect(newRally(CANYON_TRACK).tune.line).toBe(0);
  });

  /** How a lever changes a few seconds on the flat of the yellow hall. */
  function rides(tune: Partial<Rally['tune']>, pad: Partial<typeof IDLE_PAD>, secs: number) {
    const { r } = near(10);
    tuneUp(r, { ...r.tune, ...tune });
    leavePit(r);
    while (r.phase === 'pit') stepRally(r, IDLE_PAD, DT);
    const c = yourRacer(r);
    const s = 4600;
    const p = CANYON_TRACK.at(s);
    Object.assign(c, { yaw: p.yaw, heading: p.yaw, speed: 40, swing: 0, roll: 0, vy: 0 });
    Object.assign(c, { air: false, tank: 1, deck: null });
    c.pos = [p.x, MARS_GROUND + CANYON_TRACK.floor(p.x, p.z) + RACERS.you.ride, p.z];
    const from = c.yaw;
    for (let t = 0; t < secs; t += DT) stepRally(r, { ...IDLE_PAD, ...pad }, DT);
    return {
      speed: c.speed,
      turned: Math.abs(wrapAngle(c.yaw - from)),
      roll: Math.abs(c.roll),
      tank: c.tank,
    };
  }

  it('makes each lever give one thing for another on the way', () => {
    const [speed, turns] = [-2, 2].map((line) => ({
      straight: rides({ line }, {}, 4),
      bend: rides({ line }, { turn: 1 }, 0.3),
    }));
    expect(speed.straight.speed).toBeGreaterThan(turns.straight.speed + 2);
    expect(turns.bend.turned).toBeGreaterThan(speed.bend.turned * 1.4);
    expect(turns.bend.roll).toBeGreaterThan(speed.bend.roll * 1.2);
    const [strong, long] = [-2, 2].map((flame) => rides({ flame }, { boost: true }, 1.5));
    expect(strong.speed).toBeGreaterThan(long.speed);
    expect(long.tank).toBeGreaterThan(strong.tank + 0.2);
    const [light, heavy] = [-2, 2].map((weight) => rides({ weight }, {}, 0.6));
    expect(light.speed).toBeGreaterThan(heavy.speed);
  });
});
