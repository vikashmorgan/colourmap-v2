import { describe, expect, it } from 'vitest';
import {
  crabsLeft,
  findTarget,
  hunt,
  type Land,
  LIFE,
  leap,
  newRide,
  type Ride,
  type RideEvent,
  type RidePad,
  RUN,
  STILL,
  stepRide,
  takeEvents,
} from './lizard-ride';
import { SABER } from './ride-saber';
import {
  denFor,
  densOf,
  FIRST_DEN,
  newScorpion,
  RISE,
  riseAt,
  type ScorpionAct,
  SNIP,
  STING,
  stuck,
  stuckFor,
  UNDER,
} from './scorpion';

const FLAT: Land = { floor: () => 0, hold: (p) => p };
const start = (game = false, land = FLAT) => {
  const r = newRide(land, [0, 0], 0, () => 0.5, game);
  r.wait = 1e9;
  r.wild = [];
  return r;
};
function run(r: Ride, secs: number, pad: Partial<RidePad> = {}, land = FLAT): RideEvent[] {
  const out: RideEvent[] = [];
  for (let t = 0; t < secs; t += 1 / 60) {
    stepRide(r, land, { ...STILL, ...pad }, 1 / 60);
    out.push(...takeEvents(r));
  }
  return out;
}
const whats = (e: RideEvent[]) => e.flatMap((x) => (x.type === 'scorpion' ? [x.what] : []));
/** One in the open, `z` metres ahead, facing you. */
function put(r: Ride, z: number, act: ScorpionAct = 'hunt') {
  r.den = 1e9;
  const under = act === 'lurk' || act === 'tunnel';
  const s = { ...newScorpion(30), act };
  r.crabs.push({
    id: r.nextId++,
    kind: 'scorpion',
    pos: [0, z],
    y: under ? -UNDER : 0,
    hp: 30,
    yaw: Math.PI,
    state: under ? 'drop' : 'run',
    since: 0,
    side: 1,
    turnAt: 9,
    push: [0, 0],
    hurt: 0,
    calm: under,
    scorpion: s,
  });
  return { c: r.crabs[r.crabs.length - 1], s };
}

describe('a scorpion in the sand', () => {
  it('hides ahead of you after a while, outside the wave, and cannot be aimed at', () => {
    const r = start();
    run(r, FIRST_DEN - 0.5);
    expect(r.crabs).toHaveLength(0);
    run(r, 1);
    const [c] = r.crabs;
    expect(c).toMatchObject({ kind: 'scorpion', calm: true });
    expect(c.y).toBeCloseTo(-UNDER);
    expect(c.pos[1]).toBeGreaterThan(50);
    expect(crabsLeft(r)).toBe(0);
    expect(findTarget(r)).toBeNull();
  });

  it('looks for sand: never in rock, nor against what is solid', () => {
    const you = { pos: [0, 0] as [number, number], yaw: 0 };
    expect(denFor(you, { ...FLAT, sand: () => false }, () => 0.5)).toBeNull();
    expect(denFor(you, { ...FLAT, hold: ([x, z]) => [x + 5, z] }, () => 0.5)).toBeNull();
    const r = start(false, { ...FLAT, sand: () => false });
    run(r, 20, {}, { ...FLAT, sand: () => false });
    expect(r.crabs).toHaveLength(0);
  });

  it('tunnels at you, bursts out near you and hunts', () => {
    const r = start();
    const { c, s } = put(r, 40, 'lurk');
    const events = run(r, 1);
    expect(whats(events)).toEqual(['stir']);
    expect(s.act).toBe('tunnel');
    expect(c.calm).toBe(true);
    const after = run(r, 2.2);
    expect(whats(after)[0]).toBe('burst');
    expect(c.calm).toBe(false);
    expect(c.y).toBe(0);
    expect(c.pos[1]).toBeLessThan(20);
  });

  it('loses patience and comes for you when you stay away', () => {
    const r = start();
    const { s } = put(r, 80, 'lurk');
    run(r, 6);
    expect(s.act).toBe('lurk');
    run(r, 1.5);
    expect(s.act).toBe('tunnel');
  });

  it('is thrown over the sand as it comes up, and lands on it', () => {
    expect(riseAt(0)).toBeCloseTo(-UNDER);
    expect(Math.max(...[0.5, 0.6, 0.7, 0.8].map((k) => riseAt(RISE.time * k)))).toBeGreaterThan(
      0.5,
    );
    expect(riseAt(RISE.time)).toBeCloseTo(0);
  });
});

describe('its claws and its tail', () => {
  it('stabs you when you stand still, for more than its claws cost', () => {
    const r = start(true);
    const { s } = put(r, 11);
    const events = run(r, STING.wind + STING.stab + 0.3);
    expect(whats(events)).toContain('stab');
    expect(s.act).toBe('sting');
    expect(r.life).toBe(LIFE - STING.cost);
    run(r, 3);
    expect(r.life).toBeLessThanOrEqual(LIFE - STING.cost - SNIP.cost);
  });

  it('misses whoever runs on, and whoever is in the air', () => {
    const fast = start(true);
    fast.lizard.speed = RUN;
    fast.lizard.pos = [-9, 0];
    put(fast, 2);
    const e = run(fast, 1.2, { y: 1 });
    expect(e.some((x) => x.type === 'nip')).toBe(false);
    const up = start(true);
    put(up, 11);
    run(up, STING.wind - 0.3);
    leap(up);
    expect(whats(run(up, 0.6))).toContain('stab');
    expect(up.life).toBe(LIFE);
  });

  it('stays stuck in the sand when it missed, and every shot then counts twice', () => {
    const at = (since: number, missed: boolean) => {
      const r = start();
      put(r, 6, 'sting');
      const c = r.crabs[0];
      c.since = since;
      if (!c.scorpion) throw new Error('no scorpion');
      c.scorpion.missed = missed;
      return { r, c, s: c.scorpion };
    };
    const down = STING.wind + STING.stab + 0.05;
    expect(stuckFor(at(down, true).s)).toBeGreaterThan(stuckFor(at(down, false).s) + 0.5);
    const cost = (since: number) => {
      const { r, c, s } = at(since, true);
      expect(stuck(c, s)).toBe(since === down);
      const was = c.hp;
      run(r, 0.2, { fire: true });
      return was - c.hp;
    };
    expect(cost(down)).toBe(2 * cost(0.1));
  });

  it('costs only speed in the quiet ride', () => {
    const r = start();
    put(r, 11);
    expect(run(r, 2).some((x) => x.type === 'nip')).toBe(true);
    expect(r.life).toBe(LIFE);
  });

  it('is shoved aside by a running lizard, never run through', () => {
    const r = start();
    const { c } = put(r, 20);
    r.lizard.speed = RUN;
    for (let i = 0; i < 90; i++) {
      run(r, 1 / 60, { y: 1 });
      const { pos } = r.lizard;
      expect(Math.hypot(c.pos[0] - pos[0], c.pos[1] - pos[1])).toBeGreaterThan(2.4);
    }
  });
});

describe('where it comes from', () => {
  it('works its way round to your nose, where you can see it and shoot', () => {
    const r = start();
    const { c, s } = put(r, 0);
    c.pos = [14, 3];
    c.yaw = -1.6;
    s.cool = 9;
    run(r, 1.2);
    expect(Math.abs(Math.atan2(...c.pos))).toBeLessThan(1);
  });

  it('circles between snips, out from behind your own back', () => {
    const r = start();
    const { c, s } = put(r, 8);
    s.cool = 9;
    const nips = run(r, 3).filter((x) => x.type === 'nip').length;
    expect(nips).toBeGreaterThan(0);
    expect(nips).toBeLessThanOrEqual(3);
    expect(Math.abs(Math.atan2(...c.pos))).toBeGreaterThan(0.4);
  });

  it('goes under when it is left behind you, and comes up ahead', () => {
    const r = start();
    const { c, s } = put(r, -30);
    c.yaw = 0;
    const events = run(r, 2.3);
    expect(whats(events)).toEqual(['dive']);
    expect(s).toMatchObject({ act: 'tunnel', fled: false });
    expect(c.pos[1]).toBeGreaterThan(20);
  });
});

describe('beating it', () => {
  it('digs in once at half its life, and is beaten by the gun', () => {
    const r = start();
    const { c, s } = put(r, 14);
    c.hp = 14;
    expect(whats(run(r, 0.1))).toEqual(['dive']);
    expect(c.calm).toBe(true);
    const events = run(r, 12, { fire: true });
    expect(whats(events)).toContain('burst');
    expect(s.fled).toBe(true);
    expect(events.some((x) => x.type === 'pop')).toBe(true);
    expect(r.crabs).toHaveLength(0);
    expect(r.popped).toBe(1);
  });

  it("is out of your lightsaber's reach under the sand, and cut by it once it is up", () => {
    const swing = (act: ScorpionAct) => {
      const r = start();
      r.gun = 'saber';
      const { c } = put(r, 6, act);
      const e = run(r, SABER.time, { fire: true });
      return { hp: c.hp, cut: e.some((x) => x.type === 'cut') };
    };
    expect(swing('tunnel')).toEqual({ hp: 30, cut: false });
    expect(swing('hunt')).toEqual({ hp: 30 - SABER.damage, cut: true });
  });

  it('leaves you to the boss: the one that is up digs in for good, and no other comes', () => {
    const r = start(true);
    const { c } = put(r, 14);
    hunt(r, FLAT);
    run(r, 4);
    expect(r.crabs).not.toContain(c);
    r.den = 0;
    run(r, 2);
    expect(r.boss).not.toBeNull();
    expect(r.crabs.filter((x) => x.kind === 'scorpion')).toHaveLength(0);
  });

  it('does not hold up a wave, and goes under when you are done for', () => {
    const r = start(true);
    const { s } = put(r, 14);
    r.wave = 1;
    r.wait = -1;
    expect(run(r, 0.1).some((x) => x.type === 'clear')).toBe(true);
    r.over = true;
    run(r, 3);
    expect(s.act).toBe('lurk');
  });

  it('is gone when you outrun it', () => {
    const r = start();
    put(r, 200);
    run(r, 0.1);
    expect(r.crabs).toHaveLength(0);
  });

  it('has more about in the later waves of the game', () => {
    expect([densOf(false, 9), densOf(true, 1), densOf(true, 3), densOf(true, 6)]).toEqual([
      1, 1, 2, 3,
    ]);
  });
});
