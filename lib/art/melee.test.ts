import { describe, expect, it } from 'vitest';

import {
  ARENA_RADIUS,
  applyEffect,
  BLOCK_ARC,
  BLOCK_LEAK,
  BOLT,
  BOLTS,
  BURN_TIME,
  CHARGE,
  COMBO,
  COUNTER,
  EFFECTS,
  enraged,
  type Fighter,
  freeze,
  HOP,
  type Input,
  inSwing,
  isFinisher,
  LOCK_ON,
  MOVES,
  makeBolt,
  makeFighter,
  NO_INPUT,
  nearestFoe,
  REGEN_DELAY,
  SHIELD,
  SOAK,
  STAGGER,
  startDodge,
  step,
  stepBolts,
  strike,
  strikeAmount,
  strikeBlend,
  teamsStanding,
  think,
  timing,
  WEAPONS,
} from './melee';

const dt = 1 / 60;
const noRnd = () => 0.99;

function base() {
  return {
    id: 'c',
    team: 'lizards' as const,
    weapon: 'sword' as const,
    hp: 50,
    speed: 4,
    radius: 0.45,
    x: 0,
    z: 0,
  };
}

function duo(): [Fighter, Fighter] {
  const a = makeFighter({
    id: 'a',
    team: 'player',
    weapon: 'sword',
    hp: 100,
    speed: 4,
    radius: 0.45,
    x: 0,
    z: 0,
  });
  const b = makeFighter({
    id: 'b',
    team: 'goblins',
    weapon: 'cleaver',
    hp: 60,
    speed: 4,
    radius: 0.45,
    x: 0,
    z: 1.5,
  });
  a.yaw = 0;
  b.yaw = Math.PI;
  return [a, b];
}

const press = (over: Partial<Input>): Input => ({ ...NO_INPUT, ...over });

function run(all: Fighter[], secs: number, inputs: Record<string, Input>) {
  const events = [];
  for (let t = 0; t < secs; t += dt) events.push(...step(all, dt, inputs, noRnd));
  return events;
}

describe('an attack', () => {
  it('winds up, lands once in the swing, then recovers', () => {
    const [a, b] = duo();
    step([a, b], dt, { a: press({ attack: 'slash' }), b: NO_INPUT }, noRnd);
    expect(a.state).toBe('windup');
    expect(b.hp).toBe(60);
    const events = run([a, b], timing(a).windup + 0.05, { a: NO_INPUT, b: NO_INPUT });
    expect(events.filter((e) => e.kind === 'hit')).toHaveLength(1);
    expect(b.hp).toBe(60 - WEAPONS.sword.damage);
    expect(b.state).toBe('stagger');
  });

  it('knocks the target back, further with a heavy', () => {
    const [a, b] = duo();
    strike(a, b);
    const light = Math.hypot(b.vx, b.vz);
    const [c, d] = duo();
    c.attack = 'heavy';
    strike(c, d);
    expect(light).toBeGreaterThan(0);
    expect(Math.hypot(d.vx, d.vz)).toBeGreaterThan(light);
    expect(d.vz).toBeGreaterThan(0);
  });

  it('misses someone behind or out of reach', () => {
    const [a, b] = duo();
    b.z = -1.5;
    expect(inSwing(a, b)).toBe(false);
    b.z = 9;
    expect(inSwing(a, b)).toBe(false);
    b.z = 1.5;
    expect(inSwing(a, b)).toBe(true);
  });

  it('never hits a teammate', () => {
    const [a, b] = duo();
    b.side = 'player';
    expect(strike(a, b)).toBeNull();
  });

  it('a stagger cancels the target own wind-up', () => {
    const [a, b] = duo();
    b.state = 'windup';
    strike(a, b);
    expect(b.state).toBe('stagger');
    run([a, b], STAGGER + 0.05, { a: NO_INPUT, b: NO_INPUT });
    expect(b.state).toBe('idle');
  });

  it('sets the arm through the attack', () => {
    const [a] = duo();
    expect(strikeAmount(a)).toBe(0);
    a.state = 'windup';
    a.t = timing(a).windup;
    expect(strikeAmount(a)).toBeCloseTo(0.4);
    a.state = 'swing';
    a.t = timing(a).swing;
    expect(strikeAmount(a)).toBeCloseTo(0.8);
    a.state = 'recover';
    a.t = timing(a).recover / 2;
    expect(strikeAmount(a)).toBeCloseTo(0.9);
    a.t = timing(a).recover;
    expect(strikeAmount(a)).toBeCloseTo(1);
  });
});

describe('strikeBlend', () => {
  it('goes rest → loaded → hit → rest', () => {
    expect(strikeBlend(0)).toEqual({ load: 0, hit: 0 });
    expect(strikeBlend(0.4)).toEqual({ load: 1, hit: 0 });
    expect(strikeBlend(0.8).hit).toBeCloseTo(1);
    expect(strikeBlend(0.8).load).toBeCloseTo(0);
    expect(strikeBlend(1).hit).toBeCloseTo(0);
  });

  it('never mixes the wind-up back in after the swing', () => {
    for (let s = 0.8; s <= 1; s += 0.05) expect(strikeBlend(s).load).toBe(0);
  });

  it('clamps outside 0..1', () => {
    expect(strikeBlend(-1)).toEqual(strikeBlend(0));
    expect(strikeBlend(3)).toEqual(strikeBlend(1));
  });
});

describe('blocking', () => {
  it('takes most of the damage away and staggers the attacker', () => {
    const [a, b] = duo();
    b.state = 'block';
    const ev = strike(a, b);
    expect(ev?.kind).toBe('block');
    expect(b.hp).toBe(60 - Math.round(WEAPONS.sword.damage * BLOCK_LEAK));
    expect(a.state).toBe('stagger');
  });

  it('does not cover your back', () => {
    const [a, b] = duo();
    b.state = 'block';
    b.yaw = 0;
    expect(strike(a, b)?.kind).toBe('hit');
  });

  it('is broken by a heavy', () => {
    const [a, b] = duo();
    b.state = 'block';
    a.attack = 'heavy';
    strike(a, b);
    expect(b.state).toBe('stagger');
    expect(a.state).not.toBe('stagger');
  });
});

describe('combos', () => {
  /** Runs a's attacks: a slash pressed every frame, b standing far off. */
  const slashAway = (a: Fighter, b: Fighter, secs: number) => {
    const seen: number[] = [];
    b.x = 20;
    for (let t = 0; t < secs; t += dt) {
      const was = a.state;
      step([a, b], dt, { a: press({ attack: 'slash' }), b: NO_INPUT }, noRnd);
      if (a.state === 'windup' && was !== 'windup') seen.push(a.combo);
    }
    return seen;
  };

  it('chains five different cuts, then starts over', () => {
    const [a, b] = duo();
    const seen = slashAway(a, b, 4);
    expect(seen.slice(0, 7)).toEqual([0, 1, 2, 3, 4, 0, 1]);
  });

  it('winds a follow-up up quicker than the first cut', () => {
    const [a] = duo();
    const first = timing(a).windup;
    a.combo = 2;
    expect(timing(a).windup).toBeCloseTo(first * COMBO.windup);
    a.attack = 'heavy';
    expect(timing(a, 'heavy').windup).toBeGreaterThan(first);
  });

  it('starts over after a pause or a heavy', () => {
    const [a, b] = duo();
    b.x = 20;
    step([a, b], dt, { a: press({ attack: 'slash' }), b: NO_INPUT }, noRnd);
    run([a, b], 1.5, { a: NO_INPUT, b: NO_INPUT });
    step([a, b], dt, { a: press({ attack: 'slash' }), b: NO_INPUT }, noRnd);
    expect(a.combo).toBe(0);
    run([a, b], 0.5, { a: NO_INPUT, b: NO_INPUT });
    a.chain = 0.2;
    step([a, b], dt, { a: press({ attack: 'heavy' }), b: NO_INPUT }, noRnd);
    expect(a.combo).toBe(0);
  });

  it('hits hardest with the finisher, which breaks a block', () => {
    const [a, b] = duo();
    a.attack = 'slash';
    a.combo = 0;
    strike(a, b);
    const plain = 60 - b.hp;
    const [c, d] = duo();
    c.attack = 'slash';
    c.combo = COMBO.length - 1;
    expect(isFinisher(c)).toBe(true);
    strike(c, d);
    expect(60 - d.hp).toBeGreaterThan(plain * 1.5);
    const [e, g] = duo();
    e.attack = 'slash';
    e.combo = COMBO.length - 1;
    g.state = 'block';
    strike(e, g);
    expect(g.state).toBe('stagger');
    expect(e.state).not.toBe('stagger');
  });
});

describe('levels in the rules', () => {
  it('multiplies damage by power', () => {
    const [a, b] = duo();
    a.power = 1.5;
    strike(a, b);
    expect(60 - b.hp).toBe(Math.round(WEAPONS.sword.damage * 1.5));
  });
});

describe('regeneration', () => {
  it('wins health back only after a while without being hit', () => {
    const [a, b] = duo();
    b.x = 20;
    a.regen = 3;
    a.hp = 50;
    a.hurt = 0;
    run([a, b], REGEN_DELAY - 0.5, { a: NO_INPUT, b: NO_INPUT });
    expect(a.hp).toBe(50);
    run([a, b], 2, { a: NO_INPUT, b: NO_INPUT });
    expect(a.hp).toBeGreaterThan(53);
    a.hp = a.maxHp - 0.1;
    run([a, b], 1, { a: NO_INPUT, b: NO_INPUT });
    expect(a.hp).toBe(a.maxHp);
  });

  it('heals no one who has no regeneration', () => {
    const [a, b] = duo();
    b.x = 20;
    a.hp = 50;
    run([a, b], 6, { a: NO_INPUT, b: NO_INPUT });
    expect(a.hp).toBe(50);
  });
});

describe('perfect defence and counters', () => {
  it('a block raised just in time is perfect: a longer stagger and a counter window', () => {
    const [a, b] = duo();
    b.state = 'block';
    b.t = 0.05;
    const ev = strike(a, b);
    expect(ev?.perfect).toBe(true);
    expect(b.counter).toBeGreaterThan(0);
    run([a, b], STAGGER + 0.05, { a: NO_INPUT, b: NO_INPUT });
    expect(a.state).toBe('stagger');
  });

  it('a block held long before is not perfect', () => {
    const [a, b] = duo();
    b.state = 'block';
    b.t = 1;
    expect(strike(a, b)?.perfect).toBeFalsy();
    expect(b.counter).toBe(0);
  });

  it('a dodge just before the swing is perfect; a late swing passes through', () => {
    const [a, b] = duo();
    a.state = 'swing';
    a.t = 0;
    a.landed = false;
    b.state = 'dodge';
    b.t = 0.05;
    b.dodgeMove = { kind: 'hop', side: 0 };
    const evs = step([a, b], dt, { a: NO_INPUT, b: NO_INPUT }, noRnd);
    const ev = evs.find((e) => e.kind === 'evade');
    expect(ev?.perfect).toBe(true);
    expect(b.counter).toBeGreaterThan(0);
    expect(b.hp).toBe(60);
  });

  it('a counter winds up fast, hits harder and breaks a block', () => {
    const [a, b] = duo();
    const plainWindup = timing(a).windup;
    a.counter = COUNTER.window;
    step([a, b], dt, { a: press({ attack: 'slash' }), b: NO_INPUT }, noRnd);
    expect(a.countering).toBe(true);
    expect(a.counter).toBe(0);
    expect(timing(a).windup).toBeCloseTo(plainWindup * COUNTER.windup);
    b.state = 'block';
    b.t = 1;
    strike(a, b);
    expect(b.state).toBe('stagger');
    const [c, d] = duo();
    c.attack = 'slash';
    c.countering = true;
    strike(c, d);
    expect(60 - d.hp).toBe(Math.round(WEAPONS.sword.damage * COUNTER.damage));
  });
});

describe('fighting styles', () => {
  const foe = (over: Partial<Parameters<typeof makeFighter>[0]>) =>
    makeFighter({ ...base(), id: 'f', side: 'x', ...over });
  const you = (x = 0, z = 0) =>
    makeFighter({ ...base(), id: 'you', team: 'player', side: 'you', x, z });

  it('a goblin swarms round to a flank instead of walking straight in', () => {
    const g = foe({ style: 'swarm', z: -6, weapon: 'twinDaggers' });
    g.yaw = 0;
    const y = you();
    const inp = think(g, [g, y], noRnd);
    // Straight in would be pure +z; a flank pulls it sideways.
    expect(Math.abs(inp.mx)).toBeGreaterThan(0.2);
  });

  it('a lizardman rears back, then rushes in fast and swings a heavy', () => {
    const l = foe({ style: 'charge', z: -6.5 });
    l.yaw = 0;
    l.chargeReady = 0;
    const y = you();
    think(l, [l, y], () => 0);
    expect(l.rearing).toBeGreaterThan(0);
    const z0 = l.z;
    run([l, y], CHARGE.tell - 0.05, { you: NO_INPUT });
    expect(l.z - z0).toBeLessThan(0.1);
    run([l, y], 0.1, { you: NO_INPUT });
    expect(l.rush).toBeGreaterThan(0);
    const z1 = l.z;
    run([l, y], 0.3, { you: NO_INPUT });
    expect(l.z - z1).toBeGreaterThan(0.3 * l.speed * 1.5);
  });

  it('a robot reads a wind-up and holds its guard through it', () => {
    const r = foe({ style: 'guard', z: -1.2, guard: 0.9 });
    r.yaw = 0;
    const y = you();
    y.yaw = Math.PI;
    y.state = 'windup';
    y.target = 'f';
    expect(think(r, [r, y], () => 0.1).block).toBe(true);
    expect(think(r, [r, y], () => 0.99).block).toBe(true);
  });

  it('hits back at a staggered foe in reach', () => {
    const r = foe({ style: 'guard', z: -1.2 });
    r.yaw = 0;
    const y = you();
    y.state = 'stagger';
    expect(think(r, [r, y], noRnd).attack).not.toBeNull();
  });

  it('the mage backs off when crowded and comes closer when far', () => {
    const m = foe({ style: 'caster', z: -2, weapon: 'staff' });
    m.yaw = 0;
    const y = you();
    expect(think(m, [m, y], noRnd).mz).toBeLessThan(0);
    m.z = -12;
    expect(think(m, [m, y], noRnd).mz).toBeGreaterThan(0);
  });

  it('the mage throws a fire bolt instead of swinging', () => {
    const m = foe({ style: 'caster', z: -5, weapon: 'staff' });
    m.yaw = 0;
    m.state = 'swing';
    m.landed = false;
    const y = you();
    const evs = step([m, y], dt, { you: NO_INPUT, f: NO_INPUT }, noRnd);
    expect(evs.map((e) => e.kind)).toEqual(['cast']);
    expect(timing(m).windup).toBeCloseTo(WEAPONS.staff.windup * BOLT.windup);
  });
});

describe('fire bolts', () => {
  const caster = () => {
    const m = makeFighter({
      ...base(),
      id: 'm',
      side: 'x',
      weapon: 'staff',
      style: 'caster',
      z: -4,
    });
    m.yaw = 0;
    return m;
  };
  const target = () => makeFighter({ ...base(), id: 'you', team: 'player', side: 'you', hp: 80 });
  const fly = (m: Fighter, t: Fighter, secs: number) => {
    const bolts = [
      makeBolt(m, {
        kind: 'cast',
        by: 'm',
        on: 'you',
        x: 0,
        z: -3.4,
        damage: 0,
        heavy: false,
        yaw: 0,
      }),
    ];
    const evs = [];
    for (let s = 0; s < secs; s += dt) evs.push(...stepBolts(bolts, [m, t], dt));
    return { bolts, evs };
  };

  it('flies and burns the first enemy it reaches', () => {
    const m = caster();
    const t = target();
    const { bolts, evs } = fly(m, t, 1);
    expect(evs[0]?.kind).toBe('hit');
    expect(t.hp).toBeLessThan(80);
    expect(bolts).toHaveLength(0);
  });

  it('is mostly stopped by a block from the front', () => {
    const m = caster();
    const t = target();
    t.yaw = Math.PI;
    t.state = 'block';
    const { evs } = fly(m, t, 1);
    expect(evs[0]?.kind).toBe('block');
    expect(80 - t.hp).toBeLessThan(5);
  });

  it('passes through someone mid-dodge, and burns out', () => {
    const m = caster();
    const t = target();
    t.state = 'dodge';
    t.t = 5;
    t.dodgeMove = { kind: 'roll', side: 1 };
    const { bolts, evs } = fly(m, t, BOLT.life + 0.1);
    expect(evs.some((e) => e.kind === 'evade')).toBe(true);
    expect(t.hp).toBe(80);
    expect(bolts).toHaveLength(0);
  });
});

describe('shields', () => {
  it('a spear and shield carries one; others only when given', () => {
    const [a] = duo();
    expect(a.shield).toBe(false);
    expect(makeFighter({ ...base(), weapon: 'spearShield' }).shield).toBe(true);
    expect(makeFighter({ ...base(), shield: true }).shield).toBe(true);
  });

  it('lets less through a block', () => {
    const [a, b] = duo();
    b.shield = true;
    b.state = 'block';
    strike(a, b);
    expect(b.hp).toBe(60 - Math.round(WEAPONS.sword.damage * SHIELD.leak));
    expect(SHIELD.leak).toBeLessThan(BLOCK_LEAK);
  });

  it('covers a wider front than a bare block', () => {
    const [a, b] = duo();
    const dir = Math.atan2(b.x - a.x, b.z - a.z);
    b.yaw = dir + Math.PI + (BLOCK_ARC + SHIELD.arc) / 2;
    b.state = 'block';
    expect(strike(a, b)?.kind).toBe('hit');
    b.state = 'block';
    b.shield = true;
    expect(strike(a, b)?.kind).toBe('block');
  });
});

describe('dodging', () => {
  it('dashes the way you move and cannot be hit while dashing', () => {
    const [a, b] = duo();
    step([a, b], dt, { a: NO_INPUT, b: press({ dodge: 'move', mx: 1 }) }, noRnd);
    expect(b.state).toBe('dodge');
    expect(b.vx).toBeGreaterThan(5);
    expect(strike(a, b)).toBeNull();
  });

  it('rolls to either side while keeping its eyes on the enemy', () => {
    const [, b] = duo();
    // b faces −z (toward a); its left is −x, its right +x.
    startDodge(b, 'left');
    expect(b.vx).toBeLessThan(-5);
    expect(b.dodgeMove).toEqual({ kind: 'roll', side: -1 });
    expect(b.yaw).toBeCloseTo(Math.PI);
    const [, c] = duo();
    startDodge(c, 'right');
    expect(c.vx).toBeGreaterThan(5);
    expect(c.dodgeMove.side).toBe(1);
  });

  it('hops backwards, short and quick, away from where it faces', () => {
    const [a] = duo();
    startDodge(a, 'back');
    expect(a.dodgeMove.kind).toBe('hop');
    expect(a.vz).toBeCloseTo(-HOP.speed);
    run([a], HOP.time + 0.02, { a: NO_INPUT });
    expect(a.state).toBe('idle');
    expect(a.z).toBeLessThan(-0.8);
  });

  it('can cut a recovery short', () => {
    const [a, b] = duo();
    a.state = 'recover';
    step([a, b], dt, { a: press({ dodge: 'back' }), b: NO_INPUT }, noRnd);
    expect(a.state).toBe('dodge');
  });

  it('has a cooldown', () => {
    const [a, b] = duo();
    step([a, b], dt, { a: NO_INPUT, b: press({ dodge: 'left' }) }, noRnd);
    run([a, b], 0.35, { a: NO_INPUT, b: NO_INPUT });
    step([a, b], dt, { a: NO_INPUT, b: press({ dodge: 'left' }) }, noRnd);
    expect(b.state).toBe('idle');
  });
});

describe('falling', () => {
  it('goes down at zero health and counts the kill', () => {
    const [a, b] = duo();
    b.hp = 5;
    expect(strike(a, b)?.kind).toBe('down');
    expect(b.state).toBe('dead');
    expect(a.kills).toBe(1);
    expect(teamsStanding([a, b])).toEqual(['player']);
  });
});

describe('the ring', () => {
  it('keeps everyone inside and pushes bodies apart', () => {
    const [a, b] = duo();
    a.x = ARENA_RADIUS + 5;
    b.x = 0.1;
    b.z = 0;
    const c = makeFighter({
      id: 'c',
      team: 'goblins',
      weapon: 'staff',
      hp: 50,
      speed: 4,
      radius: 0.45,
      x: 0,
      z: 0,
    });
    step([a, b, c], dt, { a: NO_INPUT, b: NO_INPUT, c: NO_INPUT }, noRnd);
    expect(Math.hypot(a.x, a.z)).toBeLessThanOrEqual(ARENA_RADIUS);
    expect(Math.hypot(b.x - c.x, b.z - c.z)).toBeCloseTo(0.9);
  });
});

describe('the AI', () => {
  it('walks toward the nearest enemy', () => {
    const me = makeFighter({
      id: 'm',
      team: 'lizards',
      weapon: 'glaive',
      hp: 80,
      speed: 3,
      radius: 0.5,
      x: 0,
      z: 0,
    });
    const near = makeFighter({
      id: 'n',
      team: 'goblins',
      weapon: 'staff',
      hp: 50,
      speed: 4,
      radius: 0.4,
      x: 6,
      z: 0,
    });
    const far = makeFighter({
      id: 'f',
      team: 'robots',
      weapon: 'sword',
      hp: 50,
      speed: 4,
      radius: 0.4,
      x: -11,
      z: 0,
    });
    const input = think(me, [me, near, far], () => 0.5);
    expect(me.target).toBe('n');
    expect(input.mx).toBeGreaterThan(0.9);
  });

  it('ignores friends and stands still when no enemy is left', () => {
    const me = makeFighter({
      id: 'm',
      team: 'goblins',
      weapon: 'staff',
      hp: 50,
      speed: 4,
      radius: 0.4,
      x: 0,
      z: 0,
    });
    const pal = makeFighter({
      id: 'p',
      team: 'goblins',
      weapon: 'cleaver',
      hp: 50,
      speed: 4,
      radius: 0.4,
      x: 3,
      z: 0,
    });
    expect(think(me, [me, pal], () => 0.5)).toEqual(NO_INPUT);
  });

  it('fights to a finish between teams on its own', () => {
    const all = [
      makeFighter({
        id: 'g',
        team: 'goblins',
        weapon: 'cleaver',
        hp: 40,
        speed: 4,
        radius: 0.4,
        x: -3,
        z: 0,
      }),
      makeFighter({
        id: 'l',
        team: 'lizards',
        weapon: 'glaive',
        hp: 40,
        speed: 3,
        radius: 0.5,
        x: 3,
        z: 0,
      }),
    ];
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 60 * 60 && teamsStanding(all).length > 1; i++) step(all, dt, {}, rnd);
    expect(teamsStanding(all)).toHaveLength(1);
  });
});

describe('getting out from under an attack', () => {
  it('raises your block out of your own wind-up', () => {
    const [a, b] = duo();
    step([a, b], dt, { a: press({ attack: 'heavy' }), b: NO_INPUT }, noRnd);
    expect(a.state).toBe('windup');
    step([a, b], dt, { a: press({ block: true }), b: NO_INPUT }, noRnd);
    expect(a.state).toBe('block');
  });

  it('raises your block out of the second half of a stagger, not the first', () => {
    const [a, b] = duo();
    a.state = 'stagger';
    a.t = 0;
    step([a, b], dt, { a: press({ block: true }), b: NO_INPUT }, noRnd);
    expect(a.state).toBe('stagger');
    a.t = STAGGER * 0.6;
    step([a, b], dt, { a: press({ block: true }), b: NO_INPUT }, noRnd);
    expect(a.state).toBe('block');
  });

  it('hops back out of your own wind-up', () => {
    const [a, b] = duo();
    step([a, b], dt, { a: press({ attack: 'heavy' }), b: NO_INPUT }, noRnd);
    step([a, b], dt, { a: press({ dodge: 'back' }), b: NO_INPUT }, noRnd);
    expect(a.state).toBe('dodge');
    const z = a.z;
    run([a, b], HOP.time, { a: NO_INPUT, b: NO_INPUT });
    expect(a.z).toBeLessThan(z - 1.5);
  });

  it('keeps facing the nearest enemy while you back away', () => {
    const [a, b] = duo();
    expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(LOCK_ON);
    run([a, b], 0.4, { a: press({ mz: -1 }), b: NO_INPUT });
    expect(a.z).toBeLessThan(0);
    expect(Math.abs(a.yaw)).toBeLessThan(0.2);
    expect(nearestFoe(a, [a, b], LOCK_ON)).toBe(b);
    expect(nearestFoe(a, [a, b], 0.5)).toBeNull();
  });
});

function boss(moves: string[], over = {}) {
  const f = makeFighter({
    id: 'boss',
    team: 'delta',
    weapon: 'claws',
    hp: 400,
    speed: 3,
    radius: 0.6,
    x: 0,
    z: 3,
    boss: true,
    moves: moves as never,
    ...over,
  });
  f.yaw = Math.PI;
  // A boss opens with a short wait before his first special; skip it here.
  f.special = 0;
  return f;
}

describe('Delta Hero moves', () => {
  it('throws a beer that soaks and slows', () => {
    const [a] = duo();
    const jim = boss(['beer']);
    step([a, jim], dt, { a: NO_INPUT, boss: press({ move: 'beer' }) }, noRnd);
    expect(jim.state).toBe('windup');
    expect(jim.move).toBe('beer');
    const events = run([a, jim], MOVES.beer.windup + 0.05, { a: NO_INPUT, boss: NO_INPUT });
    const casts = events.filter((e) => e.kind === 'cast');
    expect(casts).toHaveLength(1);
    expect(casts[0].bolt).toBe('beer');
    expect(events.some((e) => e.kind === 'move' && e.move === 'beer')).toBe(true);
    const bolts = [makeBolt(jim, casts[0])];
    const hits = [];
    for (let t = 0; t < BOLTS.beer.life && bolts.length; t += dt)
      hits.push(...stepBolts(bolts, [a, jim], dt));
    expect(hits.some((e) => e.on === 'a' && e.ink)).toBe(true);
    expect(a.slowed).toBe(SOAK.time);
  });

  it('throws three when enraged', () => {
    const [a] = duo();
    const jim = boss(['beer']);
    jim.hp = 100;
    expect(enraged(jim)).toBe(true);
    step([a, jim], dt, { a: NO_INPUT, boss: press({ move: 'beer' }) }, noRnd);
    const events = run([a, jim], MOVES.beer.windup + 0.05, { a: NO_INPUT, boss: NO_INPUT });
    expect(events.filter((e) => e.kind === 'cast')).toHaveLength(3);
  });

  it('waits out the cooldown before another special', () => {
    const [a] = duo();
    const jim = boss(['beer']);
    step([a, jim], dt, { a: NO_INPUT, boss: press({ move: 'beer' }) }, noRnd);
    run([a, jim], 2, { a: NO_INPUT, boss: NO_INPUT });
    step([a, jim], dt, { a: NO_INPUT, boss: press({ move: 'beer' }) }, noRnd);
    expect(jim.move).toBeNull();
  });

  it('makes everyone near dance in the crab rave', () => {
    const [a, b] = duo();
    const krabir = boss(['rave'], { x: 0, z: 1 });
    applyEffect(krabir, 'rave', [a, b, krabir]);
    expect(a.dancing).toBe(EFFECTS.dance);
    expect(a.state).toBe('stagger');
  });

  it('slows your time in the Matrix', () => {
    const [a, b] = duo();
    const tunnel = boss(['matrix']);
    applyEffect(tunnel, 'matrix', [a, b, tunnel]);
    step([a, b, tunnel], dt, { a: NO_INPUT, b: NO_INPUT, boss: NO_INPUT }, noRnd);
    expect(a.tempo).toBe(EFFECTS.matrixTempo);
  });

  it('freezes the nearest in tunnel vision and hurts them, but never kills', () => {
    const [a, b] = duo();
    const tunnel = boss(['tunnel']);
    a.hp = 5;
    const events = applyEffect(tunnel, 'tunnel', [a, b, tunnel]);
    expect(events.find((e) => e.on === 'a')?.damage).toBe(4);
    expect(a.hp).toBe(1);
    expect(a.frozen).toBe(EFFECTS.tunnelFreeze);
    const x = a.x;
    run([a, b, tunnel], 1, { a: press({ mx: 1 }), b: NO_INPUT, boss: NO_INPUT });
    expect(a.x).toBe(x);
  });

  it('makes Tunnel Man untouchable in bullet time', () => {
    const tunnel = boss(['bullet']);
    applyEffect(tunnel, 'bullet', [tunnel]);
    expect(tunnel.untouchable).toBe(EFFECTS.bullet);
    expect(tunnel.counter).toBeGreaterThan(0);
  });

  it('heals the professor and his side with the tonic', () => {
    const [a] = duo();
    const profx = boss(['tonic']);
    profx.hp = 100;
    applyEffect(profx, 'tonic', [a, profx]);
    expect(profx.hp).toBe(100 + 400 * EFFECTS.tonic);
    expect(a.hp).toBe(100);
  });

  it('stuns everyone round a burst potion', () => {
    const [a] = duo();
    const profx = boss(['potion']);
    const bolts = [
      makeBolt(profx, {
        kind: 'cast',
        by: 'boss',
        on: 'a',
        x: 0,
        z: 0.2,
        damage: 0,
        heavy: false,
        yaw: 0,
        bolt: 'potion',
      }),
    ];
    const events = stepBolts(bolts, [a, profx], dt);
    expect(events.some((e) => e.kind === 'move' && e.bolt === 'potion')).toBe(true);
    expect(a.frozen).toBeGreaterThan(0);
  });

  it('can be held still by freeze', () => {
    const [a] = duo();
    freeze(a, 2);
    expect(a.frozen).toBe(2);
    expect(a.state).toBe('stagger');
  });
});

describe('the fire edge', () => {
  it('sets an unblocked target burning, and the burn wears it down', () => {
    const [a, b] = duo();
    a.burn = 4;
    step([a, b], dt, { a: press({ attack: 'slash' }), b: NO_INPUT }, noRnd);
    run([a, b], timing(a).windup + 0.05, { a: NO_INPUT, b: NO_INPUT });
    expect(b.burning).toBeGreaterThan(BURN_TIME - 0.2);
    const hp = b.hp;
    run([a, b], 1, { a: NO_INPUT, b: NO_INPUT });
    expect(b.hp).toBeLessThan(hp - 3);
  });
});
