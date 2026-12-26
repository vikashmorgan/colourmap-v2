import { describe, expect, it } from 'vitest';
import { BLAST } from './far-blast';
import {
  BITE,
  FOES,
  findTarget,
  hunt,
  type Land,
  LIFE,
  leap,
  NEXT_WAIT,
  newRide,
  type Ride,
  type RideEvent,
  type RidePad,
  STILL,
  stepRide,
  takeEvents,
  youAt,
} from './lizard-ride';
import { SABER } from './ride-saber';
import {
  type Boss,
  type BossAct,
  type BossPhase,
  bossFoe,
  DANCE,
  DOWN,
  EMPEROR,
  guarded,
  HUNT,
  isBossWave,
  LETTER,
  LOBSTER,
  NEXT_BLAST,
  open,
  RING,
  STARE,
  THROWN,
  whereIs,
  writing,
} from './tantrum-boss';

const FLAT: Land = { floor: () => 0, hold: (p) => p };
const start = () => newRide(FLAT, [0, 0], 0, () => 0.5, true);

function run(r: Ride, secs: number, pad: Partial<RidePad> = {}, land = FLAT): RideEvent[] {
  const out: RideEvent[] = [];
  for (let t = 0; t < secs; t += 1 / 60) {
    stepRide(r, land, { ...STILL, ...pad }, 1 / 60);
    out.push(...takeEvents(r));
  }
  return out;
}
const told = (e: RideEvent[]) => e.flatMap((x) => (x.type === 'boss' ? [x.what] : []));
const bossOf = (r: Ride): Boss => {
  if (!r.boss) throw new Error('no boss');
  return r.boss;
};
/** Straight into the fight, `d` metres in front of its claws. */
function fight(d = 20): [Ride, Boss] {
  const r = start();
  hunt(r, FLAT);
  const b = bossOf(r);
  Object.assign(b, { phase: 'ride', act: 'stalk', since: 0, t: 0, blast: 0 });
  Object.assign(b.lobster, { pos: [0, d], y: 0, yaw: Math.PI, calm: false });
  takeEvents(r);
  return [r, b];
}
const act = (b: Boss, a: BossAct) => Object.assign(b, { act: a, t: 0 });
/** And him on his own feet. */
function foot(d = 20): [Ride, Boss] {
  const [r, b] = fight(40);
  b.lobster.hp = 0;
  run(r, THROWN.buck + THROWN.fly + THROWN.dazed + 0.2);
  expect(b.phase).toBe('foot');
  if (!b.man) throw new Error('he is still in the saddle');
  Object.assign(b.man, { pos: [0, d], yaw: Math.PI });
  act(b, 'chase');
  return [r, b];
}

describe('finding him', () => {
  it('comes after the second wave and every third from then on, and holds the waves back', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].filter(isBossWave)).toEqual([2, 5, 8]);
    const r = start();
    Object.assign(r, { wave: 2, wait: -1 });
    expect(told(run(r, 0.05))).toEqual(['hunt']);
    expect(r.boss?.phase).toBe('hunt');
    run(r, NEXT_WAIT + 3);
    expect(r.wave).toBe(2);
  });

  it('never comes in the quiet ride', () => {
    const r = newRide(FLAT, [0, 0], 0, () => 0.5);
    Object.assign(r, { wave: 2, wait: -1 });
    run(r, 0.05);
    expect(r.boss).toBeNull();
  });

  it('leaves tracks from near you to him, inside the open dunes', () => {
    const r = start();
    hunt(r, FLAT);
    const { trail, lobster } = bossOf(r);
    expect(Math.hypot(trail[0][0] - youAt(r).pos[0], trail[0][1])).toBeLessThan(HUNT.near + 4);
    expect(trail.at(-1)).toEqual(lobster.pos);
    trail.slice(1).forEach((p, i) => {
      expect(Math.hypot(p[0] - trail[i][0], p[1] - trail[i][1])).toBeLessThan(12);
    });
    // With the dunes' edge right ahead, the way goes round.
    const edge: Land = { floor: () => 0, hold: ([x, z]) => [x, Math.min(z, 30)] };
    const o = newRide(edge, [0, 0], 0, () => 0.5, true);
    hunt(o, edge);
    expect(Math.hypot(...bossOf(o).lobster.pos)).toBeGreaterThan(HUNT.far * 0.8);
  });

  it('ends his tracks where there is room to fight', () => {
    // A mountain right where he would have gone.
    const peak: Land = {
      floor: (x, z) => Math.max(0, 60 - Math.hypot(x, z - HUNT.far) * 0.5),
      hold: (p) => p,
    };
    const r = newRide(peak, [0, 0], 0, () => 0.5, true);
    hunt(r, peak);
    const [x, z] = bossOf(r).lobster.pos;
    expect(Math.hypot(x, z - HUNT.far)).toBeGreaterThan(100);
  });

  it('writes a word you can read as you come along', () => {
    const lines = writing([100, 50], 0).flat();
    const wide = 4 * LETTER.wide + 3 * LETTER.gap;
    const xs = lines.map((p) => p[0]);
    const zs = lines.map((p) => p[1]);
    // Riding toward +z, your left is +x: the M is there.
    expect(lines[0][0]).toBeCloseTo(100 + wide / 2);
    expect(Math.min(...xs)).toBeCloseTo(100 - wide / 2);
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(LETTER.tall);
  });

  it('says which way he is, and walks about without ever being a target', () => {
    const r = start();
    hunt(r, FLAT);
    const b = bossOf(r);
    b.lobster.pos = [100, 0];
    expect(whereIs(b, { pos: [0, 0], yaw: 0 })).toEqual({ way: 'left', far: 100 });
    expect(whereIs(b, { pos: [0, 0], yaw: Math.PI })).toEqual({ way: 'right', far: 100 });
    expect(whereIs(b, { pos: [0, 0], yaw: Math.PI / 2 }).way).toBe('ahead');
    expect(whereIs(b, { pos: [0, 0], yaw: -Math.PI / 2 }).way).toBe('behind');
    b.lobster.pos = [DANCE.from + 40, 0];
    const { pos } = b.lobster;
    run(r, 2);
    expect(b.lobster.pos).not.toEqual(pos);
    b.lobster.pos = [0, 80];
    expect(findTarget(r)).toBeNull();
  });
});

describe('the standoff', () => {
  const meet = () => {
    const r = start();
    hunt(r, FLAT);
    const b = bossOf(r);
    b.lobster.pos = [20, STARE.from - 12];
    b.home = b.lobster.pos;
    takeEvents(r);
    return [r, b] as const;
  };

  it('dances in the distance, shown to you once, until you come near', () => {
    const [r, b] = meet();
    b.lobster.pos = [0, DANCE.seen + 20];
    b.home = b.lobster.pos;
    expect(told(run(r, DANCE.rest + 0.2))).toEqual([]);
    expect(b).toMatchObject({ phase: 'hunt', act: 'dance', pace: 0, show: null });
    b.lobster.pos = [0, DANCE.seen - 10];
    expect(told(run(r, 0.1))).toEqual(['dance']);
    // You hold still and watch.
    const { pos } = youAt(r);
    run(r, DANCE.show - 0.5, { y: 1 });
    expect(Math.hypot(youAt(r).pos[0] - pos[0], youAt(r).pos[1] - pos[1])).toBeLessThan(1);
    run(r, 0.6);
    expect(b.show).toBe(0);
    // Then he walks a little, and dances again.
    run(r, DANCE.time - DANCE.show + 0.5);
    expect(b.act).toBe('roam');
    expect(told(run(r, DANCE.rest + 0.2))).toEqual([]);
    expect(b.act).toBe('dance');
  });

  it('lets Fire cut the look at his dance short', () => {
    const [r, b] = meet();
    b.lobster.pos = [0, DANCE.seen - 10];
    run(r, STARE.skip + 0.2, { fire: true });
    expect(b.show).toBe(0);
    expect(b.act).toBe('dance');
  });

  it('dances when you are down', () => {
    for (const [r, b] of [fight(), foot()]) {
      r.over = true;
      run(r, 0.5);
      expect(b.act).toBe('dance');
    }
  });

  it('stands you both face to face with his crabs in a row behind him', () => {
    const [r, b] = meet();
    expect(told(run(r, 0.05))).toEqual(['stare']);
    // Far off behind him the desert goes up.
    expect(told(run(r, STARE.time - 0.3, { y: 1, fire: false }))).toEqual(['blast']);
    expect(b.phase).toBe('stare');
    const { pos, yaw } = youAt(r);
    const l = b.lobster;
    const d = Math.hypot(l.pos[0] - pos[0], l.pos[1] - pos[1]);
    expect(Math.abs(d - STARE.to)).toBeLessThan(3);
    expect(r.lizard.speed).toBeLessThan(1);
    expect(Math.abs(Math.atan2(l.pos[0] - pos[0], l.pos[1] - pos[1]) - yaw)).toBeLessThan(0.15);
    const crabs = r.crabs.filter((c) => c !== l);
    expect(crabs).toHaveLength(STARE.crabs);
    for (const c of crabs) {
      expect(c).toMatchObject({ calm: true, state: 'run' });
      expect(Math.hypot(c.pos[0] - pos[0], c.pos[1] - pos[1])).toBeGreaterThan(d + 5);
    }
    expect(told(run(r, 0.6))).toEqual(['fight']);
    expect(r.crabs.every((c) => !c.calm)).toBe(true);
  });

  it('waits until no rock stands between you, unless you are right by him', () => {
    const wall: Land = { floor: (_, z) => (Math.abs(z - 25) < 4 ? 20 : 0), hold: (p) => p };
    expect(open(wall, [0, 0], [0, 50])).toBe(false);
    expect(open(wall, [0, 0], [40, 0])).toBe(true);
    const post: Land = { floor: () => 0, hold: ([x, z]) => [Math.abs(z - 25) < 4 ? 9 : x, z] };
    expect(open(post, [0, 0], [0, 50])).toBe(false);
    const [r, b] = meet();
    run(r, 0.3, {}, wall);
    expect(b.phase).toBe('hunt');
    b.lobster.pos = [STARE.near - 4, 0];
    run(r, 0.05, {}, wall);
    expect(b.phase).toBe('stare');
    // Too near for him: he backs off.
    run(r, 2.5);
    const { pos } = youAt(r);
    const d = Math.hypot(b.lobster.pos[0] - pos[0], b.lobster.pos[1] - pos[1]);
    expect(Math.abs(d - STARE.to)).toBeLessThan(4);
  });

  it('sets off the far explosion again only once the sky has long been clear', () => {
    const [r, b] = meet();
    b.blast = BLAST.over - 6;
    expect(told(run(r, 4))).toEqual(['stare']);
    const [r2, b2] = fight();
    b2.blast = NEXT_BLAST - 0.05;
    expect(told(run(r2, 0.2))).toContain('blast');
    expect(b2.blast).toBeLessThan(0.2);
    b2.blast = NEXT_BLAST - 5;
    expect(told(run(r2, 0.2))).not.toContain('blast');
  });

  it('is cut short by Fire, but not by a thumb that was already down', () => {
    const [r, b] = meet();
    run(r, STARE.skip - 0.2, { fire: true });
    expect(b.phase).toBe('stare');
    run(r, 0.4, { fire: true });
    expect(b.phase).toBe('ride');
  });
});

describe('lizard against lobster', () => {
  it('blocks what comes from in front, and not from behind, above, or when it is spent', () => {
    const [, b] = fight();
    const l = b.lobster;
    expect(guarded(b, l, [0, 0, 1])).toBe(true);
    expect(guarded(b, l, [0, 0, -1])).toBe(false);
    expect(guarded(b, l, [0, -0.5, 0.85])).toBe(false);
    act(b, 'spent');
    expect(guarded(b, l, [0, 0, 1])).toBe(false);
    expect(guarded(null, l, [0, 0, 1])).toBe(false);
  });

  it('throws sparks off its claws, and loses life once it is out of breath', () => {
    const [r, b] = fight();
    const { hp } = b.lobster;
    expect(told(run(r, 0.5, { fire: true }))).toContain('block');
    expect(b.lobster.hp).toBe(hp);
    act(b, 'spent');
    run(r, 1, { fire: true });
    expect(b.lobster.hp).toBeLessThan(hp);
  });

  it('stops your lightsaber too, but not from behind, out of a leap, or when it is spent', () => {
    const swing = (o: { yaw?: number; y?: number; spent?: boolean }) => {
      const [r, b] = fight(6);
      r.gun = 'saber';
      if (o.spent) act(b, 'spent');
      b.lobster.yaw = o.yaw ?? Math.PI;
      Object.assign(r.lizard, { y: o.y ?? 0, air: !!o.y });
      const { hp } = b.lobster;
      const e = run(r, SABER.time, { fire: true });
      return { e, lost: hp - b.lobster.hp };
    };
    const front = swing({});
    expect(front.lost).toBe(0);
    expect(told(front.e)).toContain('block');
    expect(front.e.some((x) => x.type === 'cut')).toBe(false);
    for (const o of [{ yaw: 0 }, { y: 5 }, { spent: true }]) {
      const { e, lost } = swing(o);
      expect(lost).toBe(SABER.damage);
      expect(e.some((x) => x.type === 'cut' && !x.down)).toBe(true);
    }
  });

  it('is thrown off by the last cut, and does not fall in two', () => {
    const [r, b] = fight(6);
    r.gun = 'saber';
    b.lobster.hp = 1;
    act(b, 'spent');
    expect(told(run(r, 1, { fire: true }))).toContain('thrown');
    expect(b.lobster).toMatchObject({ state: 'run' });
    expect(b.lobster.cut).toBeFalsy();
  });

  it('charges the way it looked, bites once, and is out of breath after it', () => {
    const [r, b] = fight(25);
    act(b, 'wind');
    const e = run(r, LOBSTER.wind + 1.2);
    expect(told(e)).toContain('charge');
    expect(e.filter((x) => x.type === 'nip')).toHaveLength(1);
    expect(r.life).toBe(LIFE - BITE.lobster);
    expect(b.act).toBe('spent');
    // Out of its line it goes by.
    const [o, c] = fight(25);
    act(c, 'charge');
    o.lizard.pos = [16, 0];
    run(o, LOBSTER.run + 0.2);
    expect(o.life).toBe(LIFE);
    expect(c.lobster.pos[1]).toBeLessThan(-15);
  });

  it('slams a wave out of the sand that a leap clears', () => {
    const slam = (jump: boolean) => {
      const [r, b] = fight(22);
      act(b, 'raise');
      expect(told(run(r, LOBSTER.raise + 0.05))).toContain('slam');
      run(r, 0.55);
      if (jump) leap(r);
      run(r, 1.2);
      return r.life;
    };
    expect(slam(false)).toBe(LIFE - BITE.lobster);
    expect(slam(true)).toBe(LIFE);
  });

  it('lets a wave run out, and goes on from one attack to the next', () => {
    const [r, b] = fight(24);
    r.life = 1e6;
    const e = told(run(r, 22));
    expect(e.filter((x) => x === 'charge').length).toBeGreaterThan(1);
    expect(e).toContain('slam');
    run(r, RING.far / RING.speed);
    expect(b.phase).toBe('ride');
  });

  it('calls three crabs at two thirds and at one third of its life', () => {
    const [r, b] = fight();
    b.lobster.hp = FOES.lobster.hp * 0.6;
    expect(told(run(r, 0.1))).toEqual(['call']);
    expect(r.crabs).toHaveLength(1 + LOBSTER.call);
    b.lobster.hp = FOES.lobster.hp * 0.3;
    expect(told(run(r, 0.1))).toEqual(['call']);
    expect(told(run(r, 0.1))).toEqual([]);
  });

  it('goes off when you leave it behind, as hurt as it was', () => {
    const [r, b] = fight();
    b.lobster.hp = 50;
    b.calls = 1;
    b.lobster.pos = [0, HUNT.back + 10];
    expect(told(run(r, 0.02))).toContain('hunt');
    expect(bossOf(r)).toMatchObject({ phase: 'hunt', calls: 1 });
    expect(bossOf(r).lobster).toMatchObject({ hp: 50, calm: true });
  });

  it('stands between you, but you can leap over it', () => {
    const [r, b] = fight(4);
    act(b, 'spent');
    // You slide out of it, as from anything solid (foothold.ts).
    run(r, 0.3);
    const far = Math.hypot(r.lizard.pos[0] - b.lobster.pos[0], r.lizard.pos[1] - b.lobster.pos[1]);
    expect(far).toBeGreaterThan(FOES.lobster.r + 1.9);
    Object.assign(r.lizard, { air: true, y: 4, vy: 3, pos: [0, 4] });
    run(r, 0.02);
    expect(r.lizard.pos[1]).toBeCloseTo(4, 0);
  });
});

describe('off the lobster', () => {
  it('is thrown off, flies and sits dazed while the lobster digs itself away', () => {
    const [r, b] = fight(30);
    b.lobster.hp = 0;
    expect(told(run(r, 0.05))).toEqual(['thrown']);
    run(r, THROWN.buck + THROWN.fly / 2, { y: 1 });
    // You watch him go, and nothing bites.
    expect(r.lizard.speed).toBe(0);
    expect(r.crabs.every((c) => c.calm)).toBe(true);
    expect(bossFoe(b)).toBe(b.man);
    expect(b.man?.y).toBeGreaterThan(5);
    expect(told(run(r, THROWN.fly))).toEqual(['thud']);
    expect(b).toMatchObject({ act: 'dazed' });
    run(r, 2.2);
    expect(b.phase satisfies BossPhase).toBe('foot');
    expect(r.crabs).toEqual([b.man]);
    expect(b.man?.calm).toBe(false);
  });

  it('comes after you, swings twice, then has a tantrum you can hit him in', () => {
    const [r, b] = foot(14);
    const man = b.man as NonNullable<Boss['man']>;
    expect(guarded(b, man, [0, 0, 1])).toBe(true);
    const e = told(run(r, 4));
    expect(e.filter((x) => x === 'swing')).toHaveLength(2);
    expect(r.life).toBeLessThan(LIFE);
    expect(e).toContain('rage');
    expect(guarded(b, man, [0, 0, 1])).toBe(false);
    run(r, EMPEROR.rage + 0.1);
    expect(b.act).not.toBe('rage');
  });

  it('drops out of the sky ahead of you when you ride off', () => {
    const [r, b] = foot(EMPEROR.lost + 20);
    run(r, 0.1);
    expect(b.man?.y).toBeGreaterThan(15);
    expect(told(run(r, 1.2))).toContain('thud');
    expect(whereIs(b, youAt(r))).toMatchObject({ way: 'ahead' });
  });

  it('is beaten: his crabs burst, you are whole again, and the waves go on', () => {
    const [r, b] = foot();
    r.life = 20;
    b.man = Object.assign(b.man as NonNullable<Boss['man']>, { hp: 0 });
    r.crabs.push({ ...b.man, id: 999, kind: 'scuttler', hp: 4, calm: false });
    expect(told(run(r, 0.5))).toEqual(['beaten']);
    expect(r.crabs).toEqual([b.man]);
    expect(findTarget(r)).toBeNull();
    expect(told(run(r, DOWN))).toEqual(['gone']);
    expect(r).toMatchObject({ boss: null, life: LIFE, crabs: [] });
    const { wave } = r;
    run(r, NEXT_WAIT + 0.5);
    expect(r.wave).toBe(wave + 1);
  });

  it('leaves you alone once your lizard is down', () => {
    const [r, b] = fight(20);
    r.life = 1;
    act(b, 'charge');
    run(r, 2);
    expect(r.over).toBe(true);
    const [, m] = foot(10);
    run(r, 6);
    expect(b.act).toBe('dance');
    expect(m.phase).toBe('foot');
  });
});
