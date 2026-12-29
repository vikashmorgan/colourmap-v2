import { describe, expect, it } from 'vitest';
import { BLOCK, JUMP_CALL, SAND, SPECIAL, SPECIALS } from './blade-craft';
import {
  AIR,
  BODIES,
  type Command,
  chooseMove,
  type Duel,
  type DuelEvent,
  type Fighter,
  FLIP_TOP,
  type FoeKind,
  HANG,
  hurt,
  isLancer,
  LOCK,
  lanced,
  lands,
  newDuel,
  PAUSE,
  type Pad,
  type Power,
  paceOf,
  press,
  promptOf,
  REST,
  RING,
  retry,
  STAGES,
  STYLES,
  stepDuel,
  stickDir,
  strike,
  WEIGHTLESS,
  wrap,
} from './blade-duel';
import { CHAINS, FINISHERS, isKick, MOVES, type MoveId } from './blade-moves';
import { MOUND_HUNT } from './mound-hunt';

const DT = 1 / 60;
const pad = (o: Partial<Pad> = {}): Pad => ({ ...REST, view: Math.PI, ...o });

function run(d: Duel, secs: number, p: Pad = pad()): DuelEvent[] {
  const seen: DuelEvent[] = [];
  for (let t = 0; t < secs; t += DT) {
    stepDuel(d, p, DT);
    seen.push(...d.events);
  }
  return seen;
}
const tap = (d: Duel, what: Command, secs = DT, p = pad()) => {
  press(d, what);
  return run(d, secs, p);
};
const has = (e: DuelEvent[], type: DuelEvent['type']) => e.some((x) => x.type === type);

/** A fight against these, standing where you say, none of them starting anything. */
function facing(kind: FoeKind, gap = 2.4, stage = STAGES.findIndex((s) => s.foes[0] === kind)) {
  // 0.99: nobody guards, dodges or pushes.
  const d = newDuel(stage, () => 0.99);
  run(d, 1.1);
  d.foes = d.foes.filter((f) => f.kind === kind).slice(0, 1);
  const f = d.foes[0];
  f.pos = [0, 7 - gap];
  f.y = 0;
  f.vel = [0, 0];
  f.act = 'free';
  f.yaw = 0;
  f.wait = 99;
  f.pause = 0;
  d.pauseWait = 99;
  d.you.pos = [0, 7];
  d.turn = 99;
  run(d, DT);
  return { d, f };
}

describe('who comes', () => {
  it('is crabs, then robots, then the rival', () => {
    expect(STAGES[0].foes.every((k) => k === 'scuttler')).toBe(true);
    expect(STAGES[2].foes).toEqual(['drifter', 'sneak']);
    expect(STAGES[3].foes).toEqual(['hunter', 'stalker']);
    expect(STAGES[4].foes.every((k) => k === 'guard')).toBe(true);
    // A boss after each lot of guards, and Eclipse last of all.
    expect(STAGES.flatMap((s) => s.foes).filter((k) => STYLES[k])).toEqual([
      'regent',
      'hask',
      'rival',
    ]);
    expect(STAGES.at(-1)?.foes).toEqual(['rival']);
    const d = newDuel();
    const seen = run(d, 1.2);
    expect(seen.find((e) => e.type === 'stage')).toMatchObject({ name: 'Space crabs' });
    expect(d.foes).toHaveLength(3);
  });

  it('brings the next lot when these are gone, and mends you a little', () => {
    const { d } = facing('scuttler');
    d.you.life = 40;
    d.foes = [];
    run(d, 2.6);
    expect(d.stage).toBe(1);
    expect(d.you.life).toBeGreaterThanOrEqual(75);
  });
});

describe('jumping', () => {
  it('goes high on the first press, over on the second, round again on the third', () => {
    const { d } = facing('guard', 9);
    tap(d, 'jump', 0.3);
    expect(d.you.y).toBeGreaterThan(1.5);
    expect(d.you.turns).toBe(0);
    tap(d, 'jump', 0.1);
    expect(d.you.turns).toBe(1);
    expect(d.you.spin).toBeGreaterThan(0);
    tap(d, 'jump', 0.1);
    expect(d.you.turns).toBe(2);
    expect(d.you.spinTo).toBeCloseTo(Math.PI * 4);
    const seen = run(d, 2);
    expect(has(seen, 'land')).toBe(true);
    expect(d.you.act).toBe('free');
    expect(d.you.spin).toBe(0);
  });

  it.each([
    0.05, 0.2, 0.4,
  ])('goes high in a double flip, however quickly it is pressed: %s s', (wait) => {
    const { d } = facing('guard', 9);
    let top = 0;
    for (let i = 0; i < 3; i++) {
      press(d, 'jump');
      for (let t = 0; t < wait; t += DT) {
        stepDuel(d, pad(), DT);
        top = Math.max(top, d.you.y);
      }
    }
    // One flip alone would not get there.
    expect(top).toBeLessThan(FLIP_TOP[1]);
    for (let i = 0; i < 90; i++) {
      stepDuel(d, pad(), DT);
      top = Math.max(top, d.you.y);
    }
    expect(top).toBeGreaterThan(FLIP_TOP[1] - 0.4);
    expect(top).toBeLessThan(FLIP_TOP[1] + 0.8);
    expect(FLIP_TOP[1]).toBeGreaterThan(FLIP_TOP[0] + 2);
  });

  it('goes over three times on a fourth press, higher still, and no more than that', () => {
    const { d } = facing('guard', 9);
    for (let i = 0; i < 5; i++) tap(d, 'jump', 0.12);
    expect(d.you.turns).toBe(3);
    let top = 0;
    let left = 9;
    let land: DuelEvent | undefined;
    for (let i = 0; i < 200 && !land; i++) {
      stepDuel(d, pad(), DT);
      top = Math.max(top, d.you.y);
      if (d.you.act === 'air') left = d.you.spinTo - d.you.spin;
      land = d.events.find((e) => e.type === 'land');
    }
    expect(top).toBeGreaterThan(FLIP_TOP[2] - 0.4);
    expect(left).toBeLessThan(0.5);
    expect(land).toMatchObject({ id: 0, turns: 3 });
  });

  it('comes all the way round before the feet are down', () => {
    const { d } = facing('guard', 9);
    tap(d, 'jump', 0.25);
    tap(d, 'jump', 0.2);
    press(d, 'jump');
    let left = 9;
    for (let i = 0; i < 200 && d.you.act !== 'free'; i++) {
      stepDuel(d, pad(), DT);
      if (d.you.act === 'air') left = d.you.spinTo - d.you.spin;
    }
    expect(left).toBeLessThan(0.5);
  });

  it('flips backwards when you pull back', () => {
    const { d } = facing('guard', 3);
    const z = d.you.pos[1];
    tap(d, 'jump', 0.3, pad({ y: -1 }));
    expect(d.you.spin).toBeLessThan(0);
    expect(d.you.pos[1]).toBeGreaterThan(z + 1);
  });

  it.each([
    [0, 'fall'],
    [1, 'wheel'],
    [2, 'comet'],
    [3, 'comet'],
  ])('cuts differently out of %i turns', (turns, move) => {
    const { d } = facing('guard', 4);
    tap(d, 'jump', 0.2);
    for (let i = 0; i < turns; i++) tap(d, 'jump', 0.12);
    expect(chooseMove(d, pad()).move).toBe(move);
    const seen = tap(d, 'strike', 0.9);
    expect(seen).toContainEqual({ type: 'swing', id: 0, move });
    expect(has(seen, 'hit')).toBe(true);
    expect(d.you.y).toBe(0);
  });

  it('goes from the flip into the cut without a jerk, and takes its time', () => {
    const { d } = facing('guard', 4);
    tap(d, 'jump', 0.3);
    tap(d, 'jump', 0.25);
    press(d, 'strike');
    let [spin, rate] = [d.you.spin, d.you.spinRate];
    let turned = 0;
    for (let i = 0; i < 200 && !(d.you.act === 'strike' && d.you.struck); i++) {
      stepDuel(d, pad(), DT);
      if (d.you.act !== 'strike' || d.you.struck) continue;
      const now = (d.you.spin - spin) / DT;
      expect(now).toBeLessThan(13);
      expect(Math.abs(now - rate)).toBeLessThan(3.5);
      [spin, rate] = [d.you.spin, now];
      turned += DT;
    }
    expect(turned).toBeGreaterThan(0.6);
  });

  it('shoots back in out of a back flip', () => {
    const { d } = facing('guard', 3);
    tap(d, 'jump', 0.25, pad({ y: -1 }));
    expect(chooseMove(d, pad()).move).toBe('back');
  });

  it('carries you over a push along the floor', () => {
    const { d, f } = facing('rival', 4);
    tap(d, 'jump', 0.15);
    tap(d, 'jump', 0.05);
    f.act = 'push';
    f.t = 0.3;
    f.struck = false;
    const seen = run(d, 0.3);
    expect(seen).toContainEqual({ type: 'push', id: f.id });
    expect(has(seen, 'dodge')).toBe(true);
    expect(d.you.act).toBe('air');
  });
});

describe('cutting', () => {
  it('chains four cuts, each from the last', () => {
    const { d, f } = facing('guard');
    f.life = 999;
    const moves: MoveId[] = [];
    for (let i = 0; i < 150; i++) {
      if (i % 12 === 0 && moves.length < 4) press(d, 'strike');
      stepDuel(d, pad(), DT);
      for (const e of d.events) if (e.type === 'swing' && e.id === 0) moves.push(e.move);
    }
    expect(moves.slice(0, 4)).toEqual(['cut1', 'cut2', 'cut3', 'whirl']);
  });

  it('goes the way you push the stick when nobody is there', () => {
    const d = newDuel(0, () => 0.5);
    d.foes = [];
    d.you.yaw = 0;
    press(d, 'strike');
    stepDuel(d, { x: 0, y: 1, view: Math.PI, guard: false }, 1 / 60);
    expect(d.you.act).toBe('strike');
    expect(Math.cos(d.you.yaw)).toBeCloseTo(-1);
  });

  it('goes the other way about it the next time round', () => {
    const { d, f } = facing('guard');
    const moves: MoveId[] = [];
    for (let i = 0; i < 1600 && moves.length < CHAINS.flat().length; i++) {
      Object.assign(f, {
        life: 999,
        poise: 50,
        act: 'free',
        wait: 9,
        pos: [d.you.pos[0], d.you.pos[1] - 1.9],
      });
      if (!d.press) press(d, 'strike');
      stepDuel(d, pad(), DT);
      for (const e of d.events) if (e.type === 'swing' && e.id === 0) moves.push(e.move);
    }
    expect(moves).toEqual(CHAINS.flat());
  });

  it('is met by a guard that stays up until a slow cut has come', () => {
    const { d, f } = facing('guard');
    d.rand = () => 0;
    strike(d, d.you, 'petal', f);
    d.you.t = 0;
    const seen = run(d, MOVES.petal.hit - 3 * DT);
    expect(has(seen, 'hit')).toBe(false);
    expect(f.act).toBe('guard');
  });

  it('leaves the floor for a butterfly turn, strikes on the way and again as it lands', () => {
    const { d, f } = facing('guard');
    Object.assign(f, { life: 999, poise: 999, wait: 99 });
    strike(d, d.you, 'butterfly', f);
    let top = 0;
    const seen: DuelEvent[] = [];
    for (let t = 0; t < MOVES.butterfly.time; t += DT) {
      stepDuel(d, pad(), DT);
      top = Math.max(top, d.you.y);
      seen.push(...d.events);
    }
    expect(top).toBeGreaterThan(0.8);
    expect(seen.filter((e) => e.type === 'early')).toHaveLength(1);
    expect(d.you.y).toBe(0);
  });

  it('keeps a press made a moment too early', () => {
    const { d } = facing('guard');
    tap(d, 'strike', MOVES.cut1.hit + 0.02);
    const seen = tap(d, 'strike', 0.3);
    expect(seen).toContainEqual({ type: 'swing', id: 0, move: 'cut2' });
  });

  it('cuts a crab in two after two blows', () => {
    const { d, f } = facing('scuttler');
    expect(BODIES.scuttler.life).toBeGreaterThan(MOVES.cut1.damage);
    const first = tap(d, 'strike', 0.4);
    expect(has(first, 'hit')).toBe(true);
    expect(has(first, 'slice')).toBe(false);
    const then = tap(d, 'strike', 0.5);
    expect(then.find((e) => e.type === 'slice')).toMatchObject({ id: f.id, kind: 'scuttler' });
    expect(d.foes).toHaveLength(0);
  });

  it('runs in from afar with the stick forward', () => {
    const { d } = facing('guard', 7);
    expect(chooseMove(d, pad({ y: 1 })).move).toBe('dash');
    tap(d, 'strike', 0.4, pad({ y: 1 }));
    expect(d.you.pos[1]).toBeLessThan(3);
  });

  it('holds the world still a moment as it lands', () => {
    const { d } = facing('guard');
    press(d, 'strike');
    let slowest = 1;
    for (let i = 0; i < 30; i++) slowest = Math.min(slowest, stepDuel(d, pad(), DT));
    expect(slowest).toBeLessThan(DT * 0.1);
  });
});

describe('cuts out of something else', () => {
  const swung = (seen: DuelEvent[]) =>
    seen.flatMap((e) => (e.type === 'swing' && e.id === 0 ? [e.move] : []));

  it('lunges out of a guard', () => {
    const { d } = facing('guard', 3.6);
    run(d, 0.3, pad({ guard: true }));
    expect(chooseMove(d, pad({ guard: true })).move).toBe('lunge');
    const seen = tap(d, 'strike', 0.5);
    expect(has(seen, 'hit')).toBe(true);
  });

  it('throws the blade after somebody you pushed away', () => {
    const { d, f } = facing('guard', 6);
    d.you.act = 'push';
    expect(chooseMove(d, pad())).toEqual({ move: 'throw', at: f });
    f.pos = [0, 7 - 2.4];
    expect(chooseMove(d, pad()).move).not.toBe('throw');
  });

  it.each([2, 3, 6, 8.5])('reaches them with it from %s m, standing where you are', (gap) => {
    const { d, f } = facing('guard', gap);
    strike(d, d.you, 'throw', f);
    const seen = run(d, 1.2);
    expect(seen.some((e) => e.type === 'hit' && e.id === f.id)).toBe(true);
    expect(Math.hypot(d.you.pos[0], d.you.pos[1] - 7)).toBeLessThan(0.3);
  });

  it('cuts on the way out with the stick away from them', () => {
    const { d, f } = facing('guard');
    const seen = tap(d, 'strike', 0.7, pad({ y: -1 }));
    expect(swung(seen)[0]).toBe('part');
    expect(has(seen, 'hit')).toBe(true);
    expect(Math.hypot(d.you.pos[0] - f.pos[0], d.you.pos[1] - f.pos[1])).toBeGreaterThan(3.5);
  });

  it.each([1, -1])('steps round to their side, the way the stick goes: %s', (x) => {
    const { d } = facing('guard');
    const seen = tap(d, 'strike', 0.45, pad({ x }));
    expect(swung(seen)[0]).toBe('round');
    expect(has(seen, 'hit')).toBe(true);
    const [right] = stickDir(pad({ x: 1 }));
    expect(d.you.pos[0] * right * x).toBeGreaterThan(0.8);
  });
});

describe('last cuts', () => {
  it('take turns, and each of them ends it', () => {
    const { d, f } = facing('guard');
    const kept = { ...f };
    for (const id of FINISHERS) {
      const foe = {
        ...kept,
        id: d.nextId++,
        act: 'open' as const,
        hold: 9,
        pos: [0, 0] as [number, number],
      };
      Object.assign(d.you, { act: 'free', pos: [0, 2.4], y: 0, yaw: Math.PI });
      d.foes = [foe, { ...kept, id: d.nextId++, pos: [0, -11] }];
      d.target = foe.id;
      const seen = tap(d, 'strike', 1.9);
      expect(seen).toContainEqual({ type: 'swing', id: 0, move: id });
      expect(
        seen.some((e) => e.type === 'slice' && e.id === foe.id),
        id,
      ).toBe(true);
    }
  });

  it('go through them or over them to behind them, but never off the floor', () => {
    for (const [ended, id] of FINISHERS.entries()) {
      const { d, f } = facing('guard');
      f.act = 'open';
      d.ended = ended;
      f.pos = [0, 0];
      d.you.pos = [0, 2.4];
      expect(chooseMove(d, pad()).move).toBe(id);
      strike(d, d.you, id, f);
      expect(d.you.to[1] < 0).toBe(id === 'pass' || id === 'vault');
      // Their back to the edge there is nowhere to come down.
      f.pos = [0, -RING];
      d.you.pos = [0, 2.4 - RING];
      expect(['finish', 'lift']).toContain(chooseMove(d, pad()).move);
    }
  });

  it('are the plain one for a creature', () => {
    const { d, f } = facing('scuttler');
    f.act = 'open';
    d.ended = 1;
    expect(chooseMove(d, pad()).move).toBe('finish');
  });

  it('hold somebody off the floor before the one cut', () => {
    const { d, f } = facing('guard');
    f.act = 'open';
    f.hold = 9;
    strike(d, d.you, 'lift', f);
    run(d, 0.7);
    expect(f.y).toBeGreaterThan(0.4);
    expect(has(run(d, 0.6), 'slice')).toBe(true);
  });
});

describe('guarding', () => {
  function struckAt(t: number) {
    const { d, f } = facing('guard');
    d.you.act = 'guard';
    d.you.t = t;
    f.act = 'strike';
    f.move = 'cut1';
    f.t = MOVES.cut1.hit - 0.001;
    f.from = f.pos;
    f.to = f.pos;
    return { d, f, seen: run(d, DT * 2, pad({ guard: true })) };
  }
  it('stops a blow', () => {
    const { d, seen } = struckAt(1);
    expect(seen.find((e) => e.type === 'clash')).toMatchObject({ parry: false });
    expect(d.you.life).toBe(100);
  });

  it('turns it back when it goes up at the last moment', () => {
    const { d, f, seen } = struckAt(0.05);
    expect(seen.find((e) => e.type === 'clash')).toMatchObject({ parry: true });
    expect(f.act).toBe('reel');
    expect(d.slow).toBeGreaterThan(0);
  });

  it('meets each blow where it comes from, and stays up while they keep coming', () => {
    const { d, f } = facing('guard');
    f.act = 'guard';
    f.hold = 0.5;
    f.poise = 999;
    // The blades have only just been locked: the third cut does not lock them again.
    d.lockWait = 99;
    const met: (string | null)[] = [];
    for (let i = 0; i < 3; i++) {
      const seen = tap(d, 'strike', 0.4);
      expect(seen.find((e) => e.type === 'clash')).toMatchObject({ a: 0, b: f.id });
      expect(d.you.stopped).toBe(true);
      expect(f.act).toBe('guard');
      met.push(f.against);
    }
    expect(met).toEqual(['cut1', 'cut2', 'cut3']);
    run(d, 1);
    expect(f.act).not.toBe('guard');
    expect(f.against).toBeNull();
    // The next blow starts whole.
    f.act = 'free';
    tap(d, 'strike', DT);
    expect(d.you.stopped).toBe(false);
  });

  it('breaks at last, and then one cut ends it', () => {
    const { d, f } = facing('guard');
    f.act = 'guard';
    f.hold = 9;
    f.poise = 5;
    expect(has(tap(d, 'strike', 0.35), 'break')).toBe(true);
    expect(f.act).toBe('open');
    expect(promptOf(d)).toEqual({ kind: 'finish', foe: f.id });
    const seen = tap(d, 'strike', 1.6);
    expect(seen).toContainEqual({ type: 'swing', id: 0, move: 'finish' });
    expect(has(seen, 'slice')).toBe(true);
  });
});

describe('hung light', () => {
  it('leaves each cut in the air and throws them all with one push', () => {
    const { d, f } = facing('guard');
    f.life = 999;
    for (let i = 0; i < 3; i++) tap(d, 'strike', 0.42);
    expect(d.hung.filter((h) => h.mine)).toHaveLength(3);
    expect(promptOf(d)).toEqual({ kind: 'push', foe: f.id });
    f.pos = [0, d.you.pos[1] - 6];
    const life = f.life;
    const seen = tap(d, 'push', 1);
    expect(seen).toContainEqual({ type: 'fly', count: 3, by: 0 });
    expect(seen.filter((e) => e.type === 'hit' && e.by === 0)).toHaveLength(3);
    expect(f.life).toBeLessThan(life);
    expect(d.hung.every((h) => h.dir)).toBe(true);
  });

  it('fades by itself, and never fills the room', () => {
    const { d, f } = facing('guard');
    f.life = 9999;
    for (let i = 0; i < 9; i++) tap(d, 'strike', 0.42);
    expect(d.hung.length).toBeLessThanOrEqual(HANG.most);
    f.pos = [0, -12];
    run(d, HANG.life + 0.8);
    expect(d.hung).toHaveLength(0);
  });

  it('can be sent back with a guard raised in time', () => {
    const { d, f } = facing('rival', 6);
    d.hung.push({
      id: 77,
      by: f.id,
      mine: false,
      move: 'cut1',
      pos: [0, 4.5],
      y: 1.5,
      yaw: 0,
      age: 1,
      dir: [0, 1],
      gone: 0,
      damage: 8,
      hit: [],
    });
    const seen = run(d, 0.12, pad({ guard: true }));
    expect(seen.find((e) => e.type === 'clash')).toMatchObject({ parry: true });
    expect(d.hung[0]).toMatchObject({ mine: true });
    expect(d.hung[0].dir?.[1]).toBeLessThan(0);
  });
});

describe('the Force', () => {
  it('throws back whoever is in front', () => {
    const { d, f } = facing('guard', 3);
    const z = f.pos[1];
    tap(d, 'push', 0.6);
    expect(f.pos[1]).toBeLessThan(z - 1);
  });

  it('fills as blows land, and full it calls the place', () => {
    const { d, f } = facing('guard', 3);
    f.life = 999;
    tap(d, 'strike', 0.4);
    expect(d.charge).toBeGreaterThan(0);
    d.charge = 1;
    const seen = tap(d, 'push', 1);
    expect(seen.find((e) => e.type === 'power')).toMatchObject({ name: 'Weightless' });
    // Emptied; the light it throws has begun to fill it again.
    expect(d.charge).toBeLessThan(0.1);
    expect(f.float).toBeGreaterThan(0);
    expect(f.y).toBeGreaterThan(0.5);
    run(d, 2.5);
    expect(f.y).toBe(0);
  });

  it('strikes instead of lifting where the place says so', () => {
    const { d, f } = facing('guard', 3);
    d.power = { ...WEIGHTLESS, name: 'Bell', does: 'strike' };
    d.charge = 1;
    const life = f.life;
    tap(d, 'push', 1);
    expect(f.life).toBeLessThan(life);
  });
});

describe('the powers of the four arenas', () => {
  /** What the arenas bring: a circle on the floor, there from `wind` to `land`. */
  const power = (o: Partial<Power>): Power => ({
    ...WEIGHTLESS,
    name: 'Test',
    wind: 0.5,
    land: 1.2,
    over: 1.5,
    touches: (at, age, p) => age > 0.5 && age < 1.2 && Math.hypot(p[0] - at[0], p[1] - at[1]) < 3,
    ...o,
  });
  /** Eclipse in its second phase, about to call the place on you. */
  const calling = (o: Partial<Power>) => {
    const got = facing('rival', 4);
    got.d.power = power(o);
    Object.assign(got.f, { phase: 2, callWait: 0, wait: 0 });
    got.d.turn = 0;
    return got;
  };

  it('hold whoever the ring closes round, and barely hurt', () => {
    const { d, f } = facing('guard', 3);
    d.power = power({ does: 'hold' });
    d.charge = 1;
    const life = f.life;
    tap(d, 'push', 0.8);
    expect(f.act).toBe('reel');
    expect(life - f.life).toBeLessThan(20);
    const at = [...f.pos];
    run(d, 1);
    expect(f.act).toBe('reel');
    expect(Math.hypot(f.pos[0] - at[0], f.pos[1] - at[1])).toBeLessThan(0.6);
  });

  it('hide you behind a wall no blow comes through', () => {
    const blow = (wall: boolean) => {
      const { d, f } = facing('guard', 1.8);
      d.power = power({ does: 'wall', wind: 0, over: 9, touches: (_a, _t, p) => p[1] < 6.4 });
      if (wall) d.called = { at: [0, 5], from: [0, 7], mine: true, age: 0, hit: [] };
      f.wait = 0;
      d.turn = 0;
      run(d, 2);
      return d.you.life;
    };
    const whole = facing('guard').d.you.life;
    expect(blow(false)).toBeLessThan(whole);
    expect(blow(true)).toBe(whole);
  });

  it('are called on you by Eclipse too, for half the harm, and miss you if you walk off', () => {
    const { d } = calling({ does: 'strike' });
    const whole = d.you.life;
    const seen = run(d, 0.9);
    expect(seen.find((e) => e.type === 'power')).toMatchObject({ mine: false });
    expect(d.you.life).toBeLessThan(whole);

    const { d: e } = calling({ does: 'strike' });
    run(e, 0.1);
    expect(e.called?.at).toEqual([0, 7]);
    e.you.pos = [6, 7];
    run(e, 0.6);
    expect(e.called?.hit).toEqual([]);
  });

  it('never let Eclipse hide or float: those are yours', () => {
    for (const does of ['wall', 'lift'] as const) {
      const { d } = calling({ does });
      expect(has(run(d, 0.5), 'power')).toBe(false);
    }
  });

  it('bring up Jump as a wave along the floor comes, and jumping clears it', () => {
    const wave: Partial<Power> = {
      does: 'strike',
      fromCaller: true,
      wind: 0.5,
      over: 2,
      touches: (at, age, p, o) =>
        o.y < 0.8 &&
        age > 0.5 &&
        Math.abs(Math.hypot(p[0] - at[0], p[1] - at[1]) - (age - 0.5) * 9) < 0.6,
    };
    const { d } = calling(wave);
    const whole = d.you.life;
    let asked = false;
    for (let i = 0; i < 100; i++) {
      run(d, DT);
      if (!asked && promptOf(d)?.kind === 'jump') {
        asked = true;
        press(d, 'jump');
      }
    }
    expect(asked).toBe(true);
    expect(d.you.life).toBe(whole);
  });

  it('answer to you first: a full push takes the place back', () => {
    const { d } = calling({ does: 'strike' });
    run(d, 0.05);
    expect(d.called?.mine).toBe(false);
    d.charge = 1;
    tap(d, 'push', 0.3);
    expect(d.called?.mine).toBe(true);
  });
});

describe('blades that meet in the air', () => {
  /** Both off the floor and closing, this high; then you cut. */
  function meeting(y: number) {
    const { d, f } = facing('rival', 3);
    for (const o of [d.you, f]) {
      o.act = 'air';
      o.t = 0.3;
      o.y = y;
      o.vy = 0;
    }
    const seen = tap(d, 'strike', 0.4);
    return { d, f, seen };
  }

  it('stop each other there, and hurt nobody', () => {
    const { d, f, seen } = meeting(3);
    expect(seen.filter((e) => e.type === 'clash')).toMatchObject([{ a: 0, b: f.id, air: true }]);
    expect(has(seen, 'hit')).toBe(false);
    expect([d.you.act, f.act]).toEqual(['blown', 'blown']);
  });

  it('throw the two of them apart, over backwards, and they slide to a stop facing each other', () => {
    const { d, f } = meeting(3);
    const start = Math.hypot(d.you.pos[0] - f.pos[0], d.you.pos[1] - f.pos[1]);
    let over = 0;
    let slid = 0;
    for (let i = 0; i < 200; i++) {
      run(d, DT);
      over = Math.min(over, d.you.spin);
      slid = Math.max(slid, d.you.skid);
    }
    expect(over).toBeLessThan(-Math.PI * 1.5);
    expect(slid).toBeGreaterThan(AIR.skid - 0.1);
    expect(d.you.act).toBe('free');
    expect(d.you.spin).toBe(0);
    expect(Math.hypot(d.you.pos[0] - f.pos[0], d.you.pos[1] - f.pos[1])).toBeGreaterThan(start + 3);
  });

  it('only bend them back when there is no height to turn over in', () => {
    const { d } = meeting(1.4);
    let over = 0;
    for (let i = 0; i < 120; i++) {
      run(d, DT);
      over = Math.min(over, d.you.spin);
    }
    expect(over).toBeLessThan(-0.5);
    expect(over).toBeGreaterThan(-1.2);
  });

  it('do so again only after a while', () => {
    const { d, f } = meeting(3);
    run(d, 1.6);
    for (const o of [d.you, f]) {
      o.act = 'air';
      o.y = 3;
    }
    f.pos = [d.you.pos[0], d.you.pos[1] - 3];
    expect(tap(d, 'strike', 0.3).some((e) => e.type === 'clash' && e.air)).toBe(false);
  });

  it('come about because Eclipse leaps up to meet you', () => {
    const { d, f } = facing('rival', 3);
    d.rand = () => 0.3;
    tap(d, 'jump', 0.2);
    tap(d, 'strike', 0.1);
    expect(['air', 'blown']).toContain(f.act);
  });
});

describe('the moments in between', () => {
  it('Eclipse lets you look at it before it begins, and stands off now and then', () => {
    const d = newDuel(STAGES.length - 1, () => 0.99);
    run(d, 1.1);
    const f = d.foes[0];
    expect(f.pause).toBeGreaterThan(1);
    d.you.pos = [f.pos[0], f.pos[1] + 7];
    const seen = run(d, 1);
    expect(has(seen, 'swing')).toBe(false);
    expect(Math.hypot(...f.vel)).toBeLessThan(0.2);
    f.pause = 0;
    d.pauseWait = 0;
    run(d, DT * 2);
    expect(f.pause).toBeGreaterThan(PAUSE.time);
  });

  it('gives it up the moment you come for it', () => {
    const { d, f } = facing('rival', 2.4);
    f.pause = PAUSE.time;
    run(d, DT);
    expect(f.pause).toBe(0);
  });
});

describe('locked blades', () => {
  function locked() {
    const { d, f } = facing('rival');
    press(d, 'strike');
    run(d, MOVES.cut1.hit - 0.05);
    f.act = 'strike';
    f.move = 'cut1';
    f.t = MOVES.cut1.hit - 0.02;
    f.yaw = 0;
    f.from = f.pos;
    f.to = f.pos;
    const seen = run(d, 0.12);
    return { d, f, seen };
  }
  it('come when both cut at once, and the faster hand wins', () => {
    const { d, f, seen } = locked();
    expect(has(seen, 'lock')).toBe(true);
    expect(promptOf(d)).toEqual({ kind: 'lock', foe: f.id });
    const rest: DuelEvent[] = [];
    for (let i = 0; i < 80 && d.lock; i++) rest.push(...tap(d, 'strike', 0.1));
    expect(rest).toContainEqual({ type: 'unlock', won: true });
    expect(['reel', 'open']).toContain(f.act);
  });

  it('come out of the third cut into a guard', () => {
    const { d, f } = facing('rival');
    f.act = 'guard';
    f.hold = 9;
    const seen = [0, 1, 2].map(() => has(tap(d, 'strike', 0.4), 'lock'));
    expect(seen).toEqual([false, false, true]);
    expect([d.you.act, f.act]).toEqual(['lock', 'lock']);
  });

  it('come out of a second blow on the guard you hold, not the first, and not twice in a row', () => {
    const blow = (chain: number, wait = 0) => {
      const { d, f } = facing('rival');
      d.lockWait = wait;
      d.you.act = 'guard';
      d.you.t = 1;
      Object.assign(f, { act: 'strike', move: 'cut2', chain, t: MOVES.cut2.hit - 0.001 });
      Object.assign(f, { from: f.pos, to: f.pos } satisfies Partial<Fighter>);
      return has(run(d, DT * 2, pad({ guard: true })), 'lock');
    };
    expect(blow(1)).toBe(false);
    expect(blow(2)).toBe(true);
    expect(blow(2, LOCK.wait)).toBe(false);
  });

  it('wheel round to face the nearest view, blade on blade', () => {
    const { d, f } = facing('rival');
    // From here you look down -z; the views are to either side of that.
    d.vistas = [Math.PI - 1.2, 0.4];
    f.act = 'guard';
    f.hold = 9;
    for (let i = 0; i < 3; i++) tap(d, 'strike', 0.4);
    expect(d.lock?.face).toBeCloseTo(Math.PI - 1.2);
    // Neither gives way.
    for (let i = 0; i < 400 && d.lock && !d.lock.side; i++) {
      d.lock.push = 0;
      run(d, DT);
    }
    const yaw = Math.atan2(f.pos[0] - d.you.pos[0], f.pos[1] - d.you.pos[1]);
    expect(Math.abs(wrap(yaw - (Math.PI - 1.2)))).toBeLessThan(0.15);
    expect(Math.hypot(f.pos[0] - d.you.pos[0], f.pos[1] - d.you.pos[1])).toBeCloseTo(LOCK.gap, 1);
  });

  it('go on into a second part, seen from the side, before anyone can win', () => {
    const { d, f } = facing('rival');
    d.vistas = [Math.PI - 0.5];
    f.act = 'guard';
    f.hold = 9;
    for (let i = 0; i < 3; i++) tap(d, 'strike', 0.4);
    const seen: DuelEvent[] = [];
    let held = 0;
    let pushed = 0;
    while (d.lock && held < 12) {
      seen.push(...tap(d, 'strike', 0.05));
      held += 0.05;
      if (d.lock && !d.lock.side) pushed = Math.max(pushed, d.lock.push);
    }
    expect(
      seen.filter((e) => e.type === 'grind' || e.type === 'unlock').map((e) => e.type),
    ).toEqual(['grind', 'unlock']);
    // However fast the hand, it lasts, and the first part settles nothing.
    expect(held).toBeGreaterThan(LOCK.turn + LOCK.show);
    expect(pushed).toBeLessThanOrEqual(LOCK.least + LOCK.tap);
  });

  it('turn on into profile for the second part', () => {
    const { d, f } = facing('rival');
    d.vistas = [Math.PI - 0.5];
    f.act = 'guard';
    f.hold = 9;
    for (let i = 0; i < 3; i++) tap(d, 'strike', 0.4);
    for (let i = 0; i < 200 && d.lock; i++) {
      d.lock.push = 0;
      run(d, DT);
    }
    expect(d.lock?.side).toBe(true);
    const yaw = Math.atan2(f.pos[0] - d.you.pos[0], f.pos[1] - d.you.pos[1]);
    expect(Math.abs(wrap(yaw - (Math.PI - 0.5 - LOCK.round)))).toBeLessThan(0.15);
  });

  it('show in the bodies who is winning', () => {
    const { d, f } = locked();
    for (let i = 0; i < 3; i++) tap(d, 'strike', 0.05);
    run(d, DT);
    expect(d.you.press).toBeGreaterThan(0.1);
    expect(f.press).toBe(-d.you.press);
  });

  it('keep the views when you get up again', () => {
    const { d } = facing('rival');
    d.vistas = [1];
    retry(d);
    expect(d.vistas).toEqual([1]);
  });

  it('are lost by doing nothing', () => {
    const { d } = locked();
    expect(run(d, LOCK.most + 1)).toContainEqual({ type: 'unlock', won: false });
    expect(d.you.life).toBeLessThan(100);
  });
});

describe('walking up', () => {
  it.each([
    'drifter',
    'sneak',
    'hunter',
    'stalker',
  ] as const)('%s comes from afar at a walk', (kind) => {
    const { d, f } = facing('drifter', 9);
    f.kind = kind;
    run(d, 0.6);
    const ahead = f.vel[0] * Math.sin(f.yaw) + f.vel[1] * Math.cos(f.yaw);
    expect(ahead).toBeGreaterThan(1.4);
    expect(ahead).toBeLessThan(2.8);
  });

  it('nobody else dawdles', () => {
    const { d, f } = facing('guard', 9);
    run(d, 0.6);
    expect(Math.hypot(...f.vel)).toBeGreaterThan(BODIES.guard.speed * 0.8);
  });
});

describe('Eclipse', () => {
  it('comes back harder at two thirds and one third', () => {
    const { d, f } = facing('rival');
    const slow = paceOf(f);
    f.life = BODIES.rival.life * 0.67;
    expect(tap(d, 'strike', 0.4)).toContainEqual({ type: 'phase', phase: 2 });
    expect(paceOf(f)).toBeGreaterThan(slow);
  });

  it('only falls to the last cut', () => {
    const { d, f } = facing('rival');
    f.phase = 3;
    f.life = 5;
    tap(d, 'strike', 0.4);
    expect(f.act).toBe('open');
    expect(d.over).toBe('none');
    tap(d, 'strike', 2);
    expect(d.over).toBe('won');
    retry(d);
    expect(d).toMatchObject({ over: 'none', stage: -1 });
  });
});

describe('the bosses before it', () => {
  /** Everything one of them does in a while against somebody who only stands there. */
  const seenOf = (kind: 'hask' | 'regent') => {
    let seed = 11;
    const { d, f } = facing(kind, 5);
    d.rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    f.wait = 0;
    d.turn = 0;
    f.phase = 2;
    const seen = new Set<string>();
    let top = 0;
    for (let i = 0; i < 60 * 60; i++) {
      d.you.life = 100;
      stepDuel(d, pad(), DT);
      if (f.act === 'air') top = Math.max(top, f.y);
      for (const e of d.events) if (e.type === 'swing' && e.id === f.id) seen.add(e.move);
    }
    return { seen, top };
  };

  it('Hask brings the hammer down and never leaves the floor', () => {
    const { seen, top } = seenOf('hask');
    expect(seen).toContain('hammer');
    expect(seen).not.toContain('throw');
    expect(top).toBe(0);
  });

  it('the Regent goes point first, steps round you, and leaves behind a cut', () => {
    const { seen } = seenOf('regent');
    for (const id of ['lunge', 'round', 'part']) expect(seen).toContain(id);
    expect(seen).not.toContain('hammer');
  });

  it('Hask walks through a light cut, and a heavy one stops him', () => {
    const { d, f } = facing('hask');
    expect(has(tap(d, 'strike', 0.3), 'hit')).toBe(true);
    expect(f.act).not.toBe('reel');
    hurt(d, f, 0, 'whirl', MOVES.whirl.damage, [0, -1], 0);
    expect(f.act).toBe('reel');
  });

  it.each(['hask', 'regent'] as const)('%s only falls to a last cut', (kind) => {
    const { d, f } = facing(kind);
    f.phase = 3;
    f.life = 2;
    tap(d, 'strike', 0.4);
    expect(f.act).toBe('open');
    expect(has(tap(d, 'strike', 2), 'slice')).toBe(true);
    expect(d.over).toBe('none');
  });
});

describe('the craft of it', () => {
  /** A blow of theirs on its way, and a guard raised `before` it lands. */
  function answer(before: number, move: MoveId = 'cut1') {
    const { d, f } = facing('rival', 2.2);
    d.lockWait = 99;
    strike(d, f, move, d.you);
    const seen: DuelEvent[] = [];
    while (!f.struck && f.act === 'strike' && seen.length < 400)
      seen.push(...run(d, DT, pad({ guard: lands(f) <= before })));
    return { d, f, seen };
  }
  const turned = (seen: DuelEvent[]) =>
    seen.some((e) => e.type === 'clash' && e.b === 0 && e.parry);

  it('turns a blow back only when the guard comes up at the last moment', () => {
    const good = answer(BLOCK.window - 0.05);
    expect(turned(good.seen)).toBe(true);
    expect(good.f.poise).toBeLessThan(BODIES.rival.poise);
    expect(good.d.you.life).toBe(100);
    const early = answer(BLOCK.window + 0.2);
    expect(turned(early.seen)).toBe(false);
    expect(has(early.seen, 'clash')).toBe(true);
    expect(early.d.you.poise).toBeLessThan(BODIES.you.poise);
  });

  it('pays a blow turned back in sand, up to three handfuls', () => {
    expect(answer(0.1).d.sand).toBe(SAND.first + 1);
    const { d, f } = facing('rival', 2.2);
    d.sand = SAND.most;
    d.lockWait = 99;
    strike(d, f, 'cut1', d.you);
    for (let i = 0; i < 80; i++) run(d, DT, pad({ guard: lands(f) < 0.1 && !f.struck }));
    expect(d.sand).toBe(SAND.most);
  });

  it('warns of every blow, and says which no guard holds', () => {
    const { d, f } = facing('hask', 2.4);
    f.wait = 0;
    d.turn = 0;
    const tells = run(d, 6).filter((e) => e.type === 'tell');
    expect(tells.some((e) => e.red)).toBe(true);
    expect(tells.some((e) => !e.red)).toBe(true);
    const red = answer(0.1, 'hammer');
    expect(turned(red.seen)).toBe(false);
    expect(red.d.you.life).toBeLessThan(100);
  });

  it('calls Jump for a red blow, and one jumped costs them their balance', () => {
    const { d, f } = facing('hask', 2.4);
    strike(d, f, 'hammer', d.you);
    let jumped = false;
    const seen: DuelEvent[] = [];
    for (let i = 0; i < 150 && f.act === 'strike' && !f.struck; i++) {
      const p = promptOf(d);
      if (p?.kind === 'jump' && !jumped) {
        expect(p.left).toBeLessThanOrEqual(JUMP_CALL);
        jumped = true;
        press(d, 'jump');
      }
      seen.push(...run(d, DT));
    }
    expect(seen).toContainEqual({ type: 'dodge', id: 0, red: true });
    expect(d.you.life).toBe(100);
    expect(f.poise).toBeLessThan(BODIES.hask.poise);
  });

  it('gives balance back to whoever is left alone', () => {
    const { d, f } = facing('rival', 9);
    f.poise = 40;
    f.still = 0;
    run(d, 2);
    expect(f.poise).toBeGreaterThan(45);
  });

  const combo = (d: Duel, keys: (Command | 'guard')[]) => {
    const seen: DuelEvent[] = [];
    for (const k of keys) {
      if (k === 'guard') seen.push(...run(d, 0.1, pad({ guard: true })));
      else seen.push(...tap(d, k, 0.36));
    }
    return seen;
  };
  it.each([
    ['cyclone', ['strike', 'strike', 'push'], 'cyclone'],
    ['quiet', ['strike', 'guard', 'strike'], 'quiet'],
    ['moonrise', ['strike', 'strike', 'jump', 'strike'], 'moonfall'],
  ] as const)('knows %s by its presses, and ends it on the great blow', (id, keys, last) => {
    const { d } = facing('rival', 2.2);
    d.lockWait = 99;
    const seen = [...combo(d, [...keys]), ...run(d, 1.6)];
    expect(seen).toContainEqual({ type: 'combo', combo: id });
    expect(seen.some((e) => e.type === 'hit' && e.move === last)).toBe(true);
  });

  it('takes them up with you in Moonrise even out of a guard', () => {
    const { d, f } = facing('rival', 2.2);
    d.lockWait = 99;
    f.act = 'guard';
    f.hold = 9;
    combo(d, ['strike', 'strike', 'jump']);
    expect(f.float).toBeGreaterThan(0);
    run(d, 0.3);
    expect(f.y).toBeGreaterThan(0.2);
  });

  it('forgets a combo you were too slow for', () => {
    const { d } = facing('rival', 2.2);
    tap(d, 'strike', 0.36);
    tap(d, 'strike', 1.3);
    expect(has(tap(d, 'push', 0.3), 'combo')).toBe(false);
  });

  it('lets a boss learn: the same combo again at once is turned back', () => {
    const { d, f } = facing('rival', 2.2);
    d.lockWait = 99;
    const again = () => {
      f.pos = [d.you.pos[0], d.you.pos[1] - 2.2];
      Object.assign(f, {
        vel: [0, 0],
        y: 0,
        act: 'guard',
        t: 0,
        hold: 9,
        blocked: 0,
        float: 0,
        wait: 99,
        poise: 170,
      });
      d.you.pushWait = 0;
      return [...combo(d, ['strike', 'strike', 'push']), ...run(d, 2)];
    };
    const back = (seen: DuelEvent[]) =>
      seen.some((e) => e.type === 'clash' && e.move === 'cyclone' && e.parry);
    expect(back(again())).toBe(false);
    run(d, 0.6);
    expect(back(again())).toBe(true);
  });

  it('throws everyone near with the pulse, for one handful', () => {
    const { d, f } = facing('guard', 3);
    const from = f.pos[1];
    expect(has(tap(d, 'pulse', 0.5), 'pulse')).toBe(true);
    expect(f.pos[1]).toBeLessThan(from - 1);
    expect(d.sand).toBe(SAND.first - 1);
    // Nothing left in the hand: nothing happens.
    expect(has(tap(d, 'pulse', 0.5), 'pulse')).toBe(false);
  });

  it('blinds whoever is in front with sand in the eyes, and they hit each other', () => {
    const { d, f } = facing('guard', 3);
    const other: Fighter = {
      ...f,
      id: 77,
      pos: [0, 7 - 4.6],
      vel: [0, 0],
      from: [0, 0],
      to: [0, 0],
    };
    d.foes.push(other);
    tap(d, 'sand', 0.5);
    expect(f.blind).toBeGreaterThan(0);
    const life = other.life;
    f.pos = [0, 0];
    other.pos = [0, -1.8];
    f.yaw = Math.PI;
    strike(d, f, 'cut1', other);
    run(d, 0.8);
    expect(other.life).toBeLessThan(life);
  });

  it('staggers about when its balance breaks, and stands still for your last cut', () => {
    const { d, f } = facing('guard', 2.4);
    d.foes = [f];
    f.act = 'open';
    f.t = 0;
    f.hold = 3;
    const from = f.pos;
    run(d, 0.2);
    expect(f.drunk).toBe(0);
    let far = 0;
    for (let i = 0; i < 12; i++) {
      run(d, 0.1);
      far = Math.max(far, Math.hypot(f.pos[0] - from[0], f.pos[1] - from[1]));
    }
    expect(f.act).toBe('open');
    expect(f.drunk).toBeGreaterThan(1);
    expect(far).toBeGreaterThan(0.3);
    const seen = tap(d, 'strike', 0.1);
    expect(has(seen, 'swing')).toBe(true);
    expect(f.drunk).toBe(0);
    expect(has(run(d, 1.2), 'slice')).toBe(true);
  });

  it('staggers with sand in the eyes; a boss waiting for its last cut only kneels', () => {
    const { d, f } = facing('guard', 5);
    f.blind = 2;
    f.wait = 9;
    run(d, 0.5);
    expect(f.drunk).toBeGreaterThan(0.3);
    const boss = facing('rival', 3);
    boss.f.act = 'open';
    boss.f.hold = 99;
    run(boss.d, 1);
    expect(boss.f.drunk).toBe(0);
  });

  it('leaves the sand out of the mounds and the tower', () => {
    expect(newDuel(0, () => 0.5, undefined, MOUND_HUNT).sand).toBeNull();
    expect(newDuel(0).sand).toBe(SAND.first);
  });

  // Somebody who only taps Strike, against somebody who answers what is shown.
  function plays(blocks: boolean, seed: number) {
    let s = seed;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    const d = newDuel(STAGES.length - 1, rand);
    let next = 0;
    let up = 0;
    let leapt = false;
    for (let t = 0; t < 120 && d.over === 'none'; t += DT) {
      const f = d.foes.find((o) => o.id === d.target);
      const p = promptOf(d);
      if (blocks && p?.kind === 'guard' && (p.left ?? 1) < 0.1) up = t + 0.2;
      if (blocks && p?.kind === 'jump') {
        if (!leapt && (p.left ?? 1) < 0.3) press(d, 'jump');
        leapt ||= (p.left ?? 1) < 0.3;
      } else leapt = false;
      const busy = blocks && !d.lock && (p?.kind === 'guard' || p?.kind === 'jump' || t < up);
      if (t > next && !busy) {
        next = t + (d.lock ? 0.15 : 0.22 + rand() * 0.12);
        press(d, 'strike');
      }
      const far = f && Math.hypot(f.pos[0] - d.you.pos[0], f.pos[1] - d.you.pos[1]) > 3;
      const view = f ? Math.atan2(f.pos[0] - d.you.pos[0], f.pos[1] - d.you.pos[1]) : Math.PI;
      stepDuel(d, pad({ view, y: far ? 1 : 0, guard: t < up }), DT);
    }
    return d.over === 'won';
  }
  it('beats fast tapping, and falls to somebody who blocks', () => {
    const wins = (blocks: boolean) =>
      Array.from({ length: 10 }, (_, i) => plays(blocks, 7919 * (i + 1))).filter(Boolean).length;
    expect(wins(false)).toBeLessThanOrEqual(4);
    expect(wins(true)).toBeGreaterThanOrEqual(7);
  });
});

describe('the special button', () => {
  const kicks = (e: DuelEvent[]) =>
    e.flatMap((x) => (x.type === 'swing' && x.id === 0 && isKick(x.move) ? [x.move] : []));

  it('is not there until there is something to take, and a press then does nothing', () => {
    const { d } = facing('rival');
    run(d, 1);
    expect(d.special).toBeNull();
    expect(has(tap(d, 'special', 0.5), 'swing')).toBe(false);
  });

  it('comes up when you have stopped a blow, and answers it with a kick', () => {
    const { d, f } = facing('rival');
    run(d, 0.4, pad({ guard: true }));
    strike(d, f, 'cut1', d.you);
    run(d, MOVES.cut1.hit * 3, pad({ guard: true }));
    expect(d.special).toMatchObject({ foe: f.id, why: 'blocked' });
    const life = f.life;
    expect(kicks(tap(d, 'special', 1))).toHaveLength(1);
    expect(f.life).toBeLessThan(life);
    expect(d.special).toBeNull();
  });

  it('comes up on somebody you have had under your blade for a while', () => {
    const { d, f } = facing('hask');
    for (let i = 1; i <= SPECIAL.blows; i++) {
      expect(d.special).toBeNull();
      f.poise = BODIES.hask.poise;
      hurt(d, f, 0, 'cut1', 5, [0, -1], 0);
    }
    expect(d.special?.why).toBe('weak');
  });

  it('comes up on somebody staggering with sand in the eyes', () => {
    const { d, f } = facing('guard');
    f.blind = 4;
    f.wait = 9;
    run(d, 1);
    expect(d.special).toMatchObject({ foe: f.id, why: 'balance' });
  });

  it('stays up a good while, costs nothing to miss, and then rests', () => {
    const { d, f } = facing('rival');
    d.special = { foe: f.id, why: 'weak', left: SPECIAL.stays };
    run(d, SPECIAL.stays - 0.3);
    expect(d.special).not.toBeNull();
    const { life, poise } = d.you;
    run(d, 0.5);
    expect(d.special).toBeNull();
    expect(d.you).toMatchObject({ life, poise });
    f.blind = 9;
    run(d, SPECIAL.rest - 0.5);
    expect(d.special).toBeNull();
  });

  it('keeps the others from starting on you while it is up', () => {
    const { d, f } = facing('guard');
    d.special = { foe: f.id, why: 'weak', left: SPECIAL.stays };
    d.turn = 0;
    f.wait = 0;
    expect(has(run(d, SPECIAL.stays - 0.2), 'tell')).toBe(false);
  });

  it('kicks under a guard, and follows whoever backs away', () => {
    const { d, f } = facing('rival');
    d.special = { foe: f.id, why: 'weak', left: 4 };
    f.act = 'guard';
    f.hold = 9;
    f.vel = [0, -5];
    const { life } = f;
    tap(d, 'special', 0.8);
    expect(f.life).toBeLessThan(life);
    expect(f.act).toBe('reel');
  });

  it('is not leapt over, whatever the dice say', () => {
    const { d, f } = facing('rival');
    d.rand = () => 0;
    d.special = { foe: f.id, why: 'weak', left: 4 };
    d.specials = SPECIALS.findIndex((s) => s.move === 'flykick');
    f.pos = [d.you.pos[0], d.you.pos[1] - 5];
    const seen = tap(d, 'special', MOVES.flykick.hit + 0.1);
    expect(kicks(seen)).toEqual(['flykick']);
    expect(seen.some((e) => e.type === 'jump' && e.id === f.id)).toBe(false);
    expect(seen.some((e) => e.type === 'hit' && e.by === 0)).toBe(true);
  });

  it('is never broken off by the blow it answers', () => {
    const { d, f } = facing('rival');
    d.special = { foe: f.id, why: 'blocked', left: 4 };
    f.string = 2;
    strike(d, f, 'cut2', d.you);
    run(d, MOVES.cut2.hit * 0.5);
    const { life } = d.you;
    const seen = tap(d, 'special', 0.6);
    expect(seen.some((e) => e.type === 'hit' && e.by === 0 && isKick(e.move))).toBe(true);
    expect(d.you.life).toBe(life);
  });

  it('leaves the last of a life to the blade: a kick puts them on their knees', () => {
    const { d, f } = facing('guard');
    f.life = 3;
    d.special = { foe: f.id, why: 'weak', left: 4 };
    tap(d, 'special', 0.6);
    expect(f.act).toBe('open');
    expect(d.foes).toContain(f);
    // And the same button ends it.
    tap(d, 'special', 2);
    expect(d.foes).not.toContain(f);
  });
});

describe('the whole fight', () => {
  it('puts you down when your life is gone, and starts again where you fell', () => {
    const { d } = facing('guard');
    d.you.life = 1;
    const f = d.foes[0];
    f.act = 'strike';
    f.move = 'cut1';
    f.t = MOVES.cut1.hit - 0.001;
    f.from = f.pos;
    f.to = f.pos;
    expect(has(run(d, 0.1), 'down')).toBe(true);
    expect(promptOf(d)).toBeNull();
    const { stage } = d;
    retry(d);
    run(d, 1.2);
    expect(d.stage).toBe(stage);
    expect(d.you.life).toBe(100);
  });

  it('can be played through by somebody who just keeps at it, inside the ring', () => {
    let seed = 3;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const d = newDuel(0, rand);
    let guard = 0;
    // Wild pressing no longer beats the bosses in one go: it gets up again until it does.
    for (let i = 0; i < 60 * 900 && d.over !== 'won'; i++) {
      if (d.over === 'down') retry(d);
      const p = promptOf(d);
      if (p?.kind === 'guard' && rand() < 0.06) guard = 20;
      guard--;
      if (rand() < 0.07) {
        const r = rand();
        press(d, r < 0.65 || p?.kind === 'lock' ? 'strike' : r < 0.86 ? 'jump' : 'push');
      }
      stepDuel(d, pad({ y: 0.5, guard: guard > 0 }), DT);
      for (const f of [d.you, ...d.foes]) {
        if (Math.hypot(...f.pos) > RING + 0.01 || !Number.isFinite(f.y + f.spin + f.life))
          expect.fail(`${f.kind} left the ring at ${i}`);
      }
    }
    expect(d.over).toBe('won');
  });
});

it('reads the stick from where the camera looks', () => {
  expect(stickDir(pad({ y: 1 }))[1]).toBeCloseTo(-1);
  expect(stickDir(pad({ x: 1 }))[0]).toBeCloseTo(1);
  expect(wrap(Math.PI * 3)).toBeCloseTo(Math.PI);
});

describe('lances', () => {
  /** One of them on its way to you with this. */
  const coming = (move: MoveId, gap: number) => {
    const made = facing('hunter', gap);
    strike(made.d, made.f, move, made.d.you);
    return made;
  };

  it('are whole at first, and only theirs', () => {
    expect(isLancer('hunter') && isLancer('stalker')).toBe(true);
    expect(isLancer('drifter') || isLancer('guard')).toBe(false);
    expect(lanced(facing('stalker', 2.4, 3).f)).toBe(true);
  });

  it('reach you where your blade does not reach them', () => {
    const { d, f } = coming('jab', 5.6);
    run(d, 1);
    expect(d.you.life).toBeLessThan(100);
    const gap = Math.hypot(f.pos[0] - d.you.pos[0], f.pos[1] - d.you.pos[1]);
    expect(gap).toBeGreaterThan(MOVES.cut1.reach);
  });

  it('miss when you are inside the point', () => {
    const { d, f } = facing('hunter', 1.5);
    strike(d, f, 'jab', d.you);
    f.from = [...f.pos];
    f.to = [...f.pos];
    expect(run(d, 1.4)).toContainEqual({ type: 'dodge', id: 0 });
    expect(d.you.life).toBe(100);
  });

  it('use the other end close by', () => {
    const { d, f } = facing('hunter', 1.6);
    f.wait = 0;
    d.turn = 0;
    expect(run(d, 0.2)).toContainEqual({ type: 'swing', id: f.id, move: 'butt' });
  });

  it('leap at you from afar when they feel like it, and come down where you are', () => {
    const { d, f } = facing('hunter', 7);
    d.rand = () => 0.3;
    f.wait = 0;
    d.turn = 0;
    const seen = run(d, 0.3);
    expect(seen).toContainEqual({ type: 'swing', id: f.id, move: 'pounce' });
    d.you.pos = [2, 6];
    run(d, 1.8);
    expect(Math.hypot(f.pos[0] - d.you.pos[0], f.pos[1] - d.you.pos[1])).toBeLessThan(4);
    expect(f.y).toBe(0);
  });

  it('are beaten aside by a cut that meets the thrust', () => {
    const { d, f } = facing('hunter', 3.6);
    strike(d, f, 'jab', d.you);
    f.t = MOVES.jab.hit * 0.62;
    f.to = [...f.pos];
    d.you.yaw = Math.PI;
    strike(d, d.you, 'cut1', f);
    d.you.t = MOVES.cut1.hit - 0.01;
    const seen = run(d, 0.05);
    expect(seen.find((e) => e.type === 'clash')).toMatchObject({ a: f.id, b: 0, parry: true });
    expect(f.act).toBe('reel');
    expect(d.you.life).toBe(100);
  });

  it('go on through a light cut, not through a heavy one', () => {
    const light = coming('scythe', 3);
    hurt(light.d, light.f, 0, 'cut1', 9, [0, 1], 2);
    expect(light.f.act).toBe('strike');
    const heavy = coming('scythe', 3);
    hurt(heavy.d, heavy.f, 0, 'cut3', 20, [0, 1], 2);
    expect(heavy.f.act).not.toBe('strike');
  });

  it('are cut in two at half their life, however hard the blow', () => {
    const { d, f } = facing('hunter');
    hurt(d, f, 0, 'cut3', 90, [0, 1], 2);
    expect(f.life).toBe(BODIES.hunter.life / 2);
    expect(lanced(f)).toBe(false);
    expect(f.act).toBe('reel');
  });

  it('go first when the guard breaks; the one behind it opens the next time', () => {
    const { d, f } = facing('stalker', 2.4, 3);
    f.poise = 1;
    strike(d, f, 'jab', d.you);
    f.t = MOVES.jab.hit - 0.02;
    f.to = [...f.pos];
    d.you.pos = [f.pos[0], f.pos[1] + 3];
    const seen = run(d, 0.1, pad({ guard: true }));
    expect(seen).toContainEqual({ type: 'snapped', id: f.id });
    expect(has(seen, 'break')).toBe(false);
    expect(f.poise).toBeGreaterThan(0);
    expect(f.broken).toBe(true);
    // With the half that is left it fences like the robot ones.
    f.act = 'free';
    f.wait = 0;
    d.turn = 0;
    d.you.pos = [f.pos[0], f.pos[1] + 2.6];
    const next = run(d, 0.6).find((e) => e.type === 'swing' && e.id === f.id);
    expect(next && 'move' in next && MOVES[next.move].point).toBeFalsy();
  });

  it('never lock on a thrust', () => {
    const { d, f } = facing('hunter', 3);
    d.lockWait = 0;
    strike(d, f, 'jab', d.you);
    f.t = MOVES.jab.hit - 0.01;
    strike(d, d.you, 'cut1', f);
    d.you.t = MOVES.cut1.hit - 0.01;
    expect(has(run(d, 0.2), 'lock')).toBe(false);
  });

  it('are quicker with the other end than with the point', () => {
    const { f } = facing('hunter');
    const at = (move: MoveId) => paceOf({ ...f, move });
    expect(at('butt')).toBeGreaterThan(at('jab'));
    expect(at('pounce')).toBeGreaterThan(at('jab'));
    expect(paceOf({ ...f, move: 'jab', broken: true })).toBeLessThan(at('jab'));
  });
});
