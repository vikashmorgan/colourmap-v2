import { describe, expect, it } from 'vitest';

import {
  ARENA_RADIUS,
  BLOCK_ARC,
  BLOCK_LEAK,
  type Fighter,
  HOP,
  type Input,
  inSwing,
  makeFighter,
  NO_INPUT,
  SHIELD,
  STAGGER,
  startDodge,
  step,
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
